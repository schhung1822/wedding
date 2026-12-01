// Kết nối Cloudflare R2 (giao thức tương thích S3). Chỉ chạy ở server.
//
// Dùng 2 bucket:
//   - private: dữ liệu thiệp (JSON) và ảnh gốc khách tải lên. KHÔNG bật truy cập công khai.
//   - public : ảnh/nhạc đã tối ưu, khách xem thiệp tải trực tiếp từ đây.
import {
  DeleteObjectsCommand,
  GetObjectCommand,
  HeadObjectCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
  S3ServiceException,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export type BucketKind = 'private' | 'public';

interface R2Config {
  endpoint: string;
  accessKeyId: string;
  secretAccessKey: string;
  buckets: Record<BucketKind, string>;
  publicUrl: string;
}

function readConfig(): R2Config | null {
  const env = process.env;
  const endpoint = env.R2_ENDPOINT || (env.R2_ACCOUNT_ID ? `https://${env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com` : '');
  const accessKeyId = env.R2_ACCESS_KEY_ID;
  const secretAccessKey = env.R2_SECRET_ACCESS_KEY;
  const privateBucket = env.R2_PRIVATE_BUCKET;
  const publicBucket = env.R2_PUBLIC_BUCKET;
  const publicUrl = env.R2_PUBLIC_URL?.replace(/\/+$/, '');
  if (!endpoint || !accessKeyId || !secretAccessKey || !privateBucket || !publicBucket || !publicUrl) return null;
  // Nếu 2 bucket trùng nhau thì dữ liệu và ảnh gốc sẽ bị công khai
  if (privateBucket === publicBucket) {
    throw new Error('[r2] R2_PRIVATE_BUCKET và R2_PUBLIC_BUCKET phải là 2 bucket khác nhau.');
  }
  return {
    endpoint,
    accessKeyId,
    secretAccessKey,
    buckets: { private: privateBucket, public: publicBucket },
    publicUrl,
  };
}

export function isR2Configured(): boolean {
  return readConfig() !== null;
}

export class R2NotConfiguredError extends Error {
  constructor() {
    super('Chưa cấu hình Cloudflare R2 (xem .env.example).');
  }
}

let cached: { client: S3Client; config: R2Config } | undefined;

function r2() {
  if (!cached) {
    const config = readConfig();
    if (!config) throw new R2NotConfiguredError();
    cached = {
      config,
      client: new S3Client({
        region: 'auto',
        endpoint: config.endpoint,
        forcePathStyle: true,
        credentials: { accessKeyId: config.accessKeyId, secretAccessKey: config.secretAccessKey },
        // R2 không hỗ trợ checksum mặc định của AWS SDK mới (làm hỏng link tải lên ký sẵn)
        requestChecksumCalculation: 'WHEN_REQUIRED',
        responseChecksumValidation: 'WHEN_REQUIRED',
      }),
    };
  }
  return cached;
}

const bucketName = (kind: BucketKind) => r2().config.buckets[kind];

export function publicUrlFor(key: string): string {
  return `${r2().config.publicUrl}/${key}`;
}

const statusOf = (error: unknown) => (error instanceof S3ServiceException ? error.$metadata.httpStatusCode : undefined);

/** 412 (điều kiện không thỏa) hoặc 409 (2 lần ghi cùng lúc). */
export const isWriteConflict = (error: unknown) => statusOf(error) === 412 || statusOf(error) === 409;

const isMissing = (error: unknown) =>
  error instanceof S3ServiceException && (error.name === 'NoSuchKey' || error.name === 'NotFound');

export async function getText(kind: BucketKind, key: string): Promise<{ text: string; etag: string } | null> {
  try {
    const result = await r2().client.send(new GetObjectCommand({ Bucket: bucketName(kind), Key: key }));
    return { text: await result.Body!.transformToString(), etag: result.ETag! };
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}

export async function getBytes(kind: BucketKind, key: string): Promise<Buffer> {
  const result = await r2().client.send(new GetObjectCommand({ Bucket: bucketName(kind), Key: key }));
  return Buffer.from(await result.Body!.transformToByteArray());
}

export async function getSize(kind: BucketKind, key: string): Promise<number | null> {
  try {
    const result = await r2().client.send(new HeadObjectCommand({ Bucket: bucketName(kind), Key: key }));
    return result.ContentLength ?? 0;
  } catch (error) {
    if (isMissing(error)) return null;
    throw error;
  }
}

export async function put(
  kind: BucketKind,
  key: string,
  body: string | Buffer,
  options: { contentType: string; cacheControl?: string; ifMatch?: string; ifNoneMatch?: '*' }
): Promise<void> {
  await r2().client.send(
    new PutObjectCommand({
      Bucket: bucketName(kind),
      Key: key,
      Body: body,
      ContentType: options.contentType,
      CacheControl: options.cacheControl,
      IfMatch: options.ifMatch,
      IfNoneMatch: options.ifNoneMatch,
    })
  );
}

export async function listKeys(
  kind: BucketKind,
  prefix: string,
  options: { limit?: number; cursor?: string } = {}
): Promise<{ keys: string[]; cursor?: string }> {
  const result = await r2().client.send(
    new ListObjectsV2Command({
      Bucket: bucketName(kind),
      Prefix: prefix,
      MaxKeys: options.limit,
      ContinuationToken: options.cursor,
    })
  );
  return {
    keys: (result.Contents ?? []).map((item) => item.Key!),
    cursor: result.IsTruncated ? result.NextContinuationToken : undefined,
  };
}

export async function deleteKeys(kind: BucketKind, keys: string[]): Promise<void> {
  // DeleteObjects nhận tối đa 1000 key mỗi lần
  for (let i = 0; i < keys.length; i += 1000) {
    const result = await r2().client.send(
      new DeleteObjectsCommand({
        Bucket: bucketName(kind),
        Delete: { Objects: keys.slice(i, i + 1000).map((Key) => ({ Key })), Quiet: true },
      })
    );
    if (result.Errors?.length) throw new Error(`[r2] Không xóa được ${result.Errors.length} file.`);
  }
}

export async function deletePrefix(kind: BucketKind, prefix: string): Promise<void> {
  let cursor: string | undefined;
  do {
    const page = await listKeys(kind, prefix, { cursor });
    await deleteKeys(kind, page.keys);
    cursor = page.cursor;
  } while (cursor);
}

/** Link tải lên tạm thời (PUT). Dung lượng và loại file được ký kèm nên không thể tải file khác. */
export function presignUpload(key: string, contentType: string, size: number, expiresIn: number): Promise<string> {
  return getSignedUrl(
    r2().client,
    new PutObjectCommand({ Bucket: bucketName('private'), Key: key, ContentType: contentType, ContentLength: size }),
    { expiresIn, signableHeaders: new Set(['content-type', 'content-length']) }
  );
}
