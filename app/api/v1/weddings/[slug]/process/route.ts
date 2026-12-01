// POST /api/v1/weddings/:slug/process
// Tối ưu các file đã tải lên rồi đưa sang bucket công khai.
// Body (không bắt buộc): { "names": ["background"], "keepBackgroundColor": false }
// Không gửi "names" thì xử lý tất cả file đang chờ.
import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError, assertFound, handle, isPlainObject, refreshPages, requireDoc, slugFrom, toResponse } from '@/lib/server/api';
import { deleteKeys, getBytes, getSize, listKeys, publicUrlFor, put } from '@/lib/server/r2';
import { ASSET_NAMES, looksLikeMp3, uploadRules } from '@/lib/server/wedding-assets';
import { publicPrefix, updateDoc, uploadPrefix, type AssetMap } from '@/lib/server/wedding-store';
import { renderImageAsset, renderShareImage } from '@/lib/wedding-image-pipeline.mjs';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';
/** Xử lý đủ 11 file cần thời gian hơn mặc định. */
export const maxDuration = 60;

type Context = { params: Promise<{ slug: string }> };

const bodySchema = z.strictObject({
  names: z.array(z.enum(ASSET_NAMES as [string, ...string[]])).min(1).optional(),
  keepBackgroundColor: z.boolean().optional(),
});

/** Tên file kèm mã băm nội dung: thay ảnh mới là có link mới, nên trình duyệt lưu đệm lâu được. */
async function publish(slug: string, file: string, data: Buffer, contentType: string): Promise<string> {
  const hash = createHash('sha256').update(data).digest('hex').slice(0, 10);
  const dot = file.lastIndexOf('.');
  const key = `${publicPrefix(slug)}${file.slice(0, dot)}.${hash}${file.slice(dot)}`;
  await put('public', key, data, { contentType, cacheControl: 'public, max-age=31536000, immutable' });
  return publicUrlFor(key);
}

async function processOne(slug: string, name: string, keepBgColor: boolean) {
  const key = `${uploadPrefix(slug)}${name}`;
  const size = await getSize('private', key);
  if (size === null) throw new Error('Chưa tải file này lên.');
  if (size > uploadRules(name).maxBytes) throw new Error('File quá lớn.');
  const input = await getBytes('private', key);

  if (name === 'music') {
    if (!looksLikeMp3(input)) throw new Error('File không phải mp3.');
    const warnings = size > 5 * 1024 * 1024 ? ['music lớn hơn 5MB — nên nén lại (VD: 128kbps) để trang tải nhanh hơn.'] : [];
    return { files: { 'music.mp3': await publish(slug, 'music.mp3', input, 'audio/mpeg') }, warnings };
  }

  const { outputs, warnings } = await renderImageAsset(name, input, { keepBgColor }).catch((error) => {
    console.error(`[api] ${slug}/${name}`, error);
    throw new Error('Không đọc được ảnh (file hỏng, sai định dạng hoặc quá nhiều điểm ảnh).');
  });
  // Ảnh nền cũng là ảnh xem trước mặc định khi gửi link
  if (name === 'background') outputs.push(await renderShareImage(input));

  const files: Record<string, string> = {};
  for (const output of outputs) files[output.file] = await publish(slug, output.file, output.buffer, output.contentType);
  return { files, warnings };
}

export const POST = handle<Context>(async (request, context) => {
  const slug = await slugFrom(context);
  await requireDoc(slug);

  const raw = await request.text();
  let json: unknown = {};
  if (raw.trim()) {
    try {
      json = JSON.parse(raw);
    } catch {
      json = null;
    }
  }
  if (!isPlainObject(json)) throw new ApiError(400, 'invalid_json', 'Body phải là 1 object JSON.');
  const body = bodySchema.parse(json);

  const pending = async () =>
    (await listKeys('private', uploadPrefix(slug))).keys
      .map((key) => key.slice(uploadPrefix(slug).length))
      .filter((name) => ASSET_NAMES.includes(name));
  const names = body.names ? [...new Set(body.names)] : await pending();
  if (!names.length) throw new ApiError(422, 'nothing_to_process', 'Không có file nào đang chờ xử lý.');

  const assets: AssetMap = {};
  const warnings: string[] = [];
  const failed: { name: string; error: string }[] = [];
  // Lần lượt từng file để không tốn quá nhiều bộ nhớ
  for (const name of names) {
    try {
      const result = await processOne(slug, name, body.keepBackgroundColor ?? false);
      assets[name] = result.files;
      warnings.push(...result.warnings);
    } catch (error) {
      console.error(`[api] ${slug}/${name}`, error);
      failed.push({ name, error: error instanceof Error ? error.message : 'Lỗi không xác định.' });
    }
  }

  const processed = Object.keys(assets);
  if (!processed.length) throw new ApiError(422, 'processing_failed', 'Không xử lý được file nào.', { failed });

  const updated = await updateDoc(slug, (doc) => ({ ...doc, assets: { ...doc.assets, ...assets } }));
  const doc = assertFound(updated, slug);

  // Chỉ xóa ảnh gốc sau khi đã lưu thành công. File lỗi được giữ lại để kiểm tra.
  await deleteKeys('private', processed.map((name) => `${uploadPrefix(slug)}${name}`));

  refreshPages(slug);
  return NextResponse.json({ processed, failed, warnings, wedding: toResponse(doc) });
});
