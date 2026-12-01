// Phần dùng chung của API /api/v1: kiểm tra API key, đọc JSON, trả lỗi, làm mới trang thiệp.
import { createHash, timingSafeEqual } from 'node:crypto';
import { revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getWedding, RESERVED_SLUGS, SITE_URL, SLUG_PATTERN } from '@/weddings';
import { R2NotConfiguredError } from './r2';
import { missingForPublish, readDoc, type WeddingDoc } from './wedding-store';

const MIN_KEY_LENGTH = 32;

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: unknown
  ) {
    super(message);
  }
}

const sha256 = (value: string) => createHash('sha256').update(value).digest();

function assertAuthorized(request: Request) {
  const expected = process.env.WEDDING_API_KEY;
  if (!expected || expected.length < MIN_KEY_LENGTH) {
    throw new ApiError(503, 'api_disabled', `API đang tắt: cần đặt WEDDING_API_KEY dài ít nhất ${MIN_KEY_LENGTH} ký tự.`);
  }
  const given = request.headers.get('authorization')?.match(/^Bearer\s+(.+)$/i)?.[1] ?? '';
  // So sánh trên bản băm để thời gian trả lời không tiết lộ gì về key
  if (!timingSafeEqual(sha256(given), sha256(expected))) {
    throw new ApiError(401, 'unauthorized', 'Thiếu hoặc sai API key (header "Authorization: Bearer <key>").');
  }
}

type SlugContext = { params: Promise<{ slug: string }> };

/** Bọc 1 route: kiểm tra API key trước, đổi lỗi thành JSON. */
export function handle<C = unknown>(run: (request: Request, context: C) => Promise<NextResponse>) {
  return async (request: Request, context: C) => {
    try {
      assertAuthorized(request);
      return await run(request, context);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

function errorResponse(error: unknown) {
  const body = (status: number, code: string, message: string, details?: unknown) =>
    NextResponse.json({ error: { code, message, details } }, { status });

  if (error instanceof ApiError) return body(error.status, error.code, error.message, error.details);
  if (error instanceof z.ZodError) {
    const details = error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }));
    return body(400, 'invalid_data', 'Dữ liệu không hợp lệ.', details);
  }
  if (error instanceof R2NotConfiguredError) return body(503, 'storage_not_configured', error.message);
  console.error('[api]', error);
  return body(500, 'internal_error', 'Lỗi máy chủ, xem log để biết chi tiết.');
}

export async function readJsonObject(request: Request): Promise<Record<string, unknown>> {
  const value: unknown = await request.json().catch(() => undefined);
  if (!isPlainObject(value)) throw new ApiError(400, 'invalid_json', 'Body phải là 1 object JSON.');
  return value;
}

export const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

/** Slug hợp lệ cho thiệp tạo qua API (không trùng trang có sẵn hay thiệp trong mã nguồn). */
export function assertSlugAvailable(slug: string) {
  if (slug.length > 60 || !SLUG_PATTERN.test(slug)) {
    throw new ApiError(400, 'invalid_slug', 'Slug chỉ gồm a-z, 0-9 và dấu "-", tối đa 60 ký tự (VD: an-binh).');
  }
  if (RESERVED_SLUGS.has(slug) || getWedding(slug)) {
    throw new ApiError(409, 'slug_taken', `Slug "${slug}" đã được dùng.`);
  }
}

const notFound = (slug: string) => new ApiError(404, 'not_found', `Không có thiệp "${slug}" (chỉ quản lý được thiệp tạo qua API).`);

export async function slugFrom(context: SlugContext): Promise<string> {
  const { slug } = await context.params;
  // Chặn sớm để slug lạ không lọt vào đường dẫn file trên R2
  if (slug.length > 60 || !SLUG_PATTERN.test(slug)) throw notFound(slug);
  return slug;
}

export async function requireDoc(slug: string): Promise<WeddingDoc> {
  const found = await readDoc(slug);
  if (!found) throw notFound(slug);
  return found.doc;
}

export function assertFound(doc: WeddingDoc | null, slug: string): WeddingDoc {
  if (!doc) throw notFound(slug);
  return doc;
}

export function assertPublishable(doc: WeddingDoc) {
  const missing = missingForPublish(doc);
  if (missing.length) {
    throw new ApiError(422, 'not_ready', 'Thiệp còn thiếu thông tin nên không thể đăng.', { missing });
  }
}

export function toResponse(doc: WeddingDoc) {
  const base = `${SITE_URL}/${doc.slug}`;
  const { slug, status, content, assets, createdAt, updatedAt } = doc;
  return {
    slug,
    status,
    content,
    assets,
    createdAt,
    updatedAt,
    missing: missingForPublish(doc),
    urls: { home: base, groom: `${base}/groom`, bride: `${base}/bride` },
  };
}

/** Xóa bản trang đã lưu đệm để thay đổi hiện ra ngay. */
export function refreshPages(slug: string) {
  for (const path of [`/${slug}`, `/${slug}/groom`, `/${slug}/bride`]) revalidatePath(path);
}
