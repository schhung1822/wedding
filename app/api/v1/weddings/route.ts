// GET  /api/v1/weddings   danh sách thiệp tạo qua API
// POST /api/v1/weddings   tạo thiệp mới (trạng thái nháp)
import { NextResponse } from 'next/server';
import { ApiError, assertSlugAvailable, handle, readJsonObject, refreshPages, toResponse } from '@/lib/server/api';
import { listKeys } from '@/lib/server/r2';
import { weddingContentSchema } from '@/lib/server/wedding-schema';
import { createDoc, readDoc, type WeddingDoc } from '@/lib/server/wedding-store';
import { getWeddingSlugs } from '@/weddings';

export const dynamic = 'force-dynamic';

export const GET = handle(async (request) => {
  const query = new URL(request.url).searchParams;
  const limit = Math.min(Math.max(Number(query.get('limit')) || 50, 1), 100);
  const page = await listKeys('private', 'weddings/', { limit, cursor: query.get('cursor') ?? undefined });

  const docs = await Promise.all(page.keys.map((key) => readDoc(key.slice('weddings/'.length, -'.json'.length))));

  return NextResponse.json({
    weddings: docs.flatMap((found) => (found ? [toResponse(found.doc)] : [])),
    nextCursor: page.cursor ?? null,
    /** Thiệp viết trong mã nguồn: không sửa được qua API, không được trùng slug. */
    builtIn: getWeddingSlugs(),
  });
});

export const POST = handle(async (request) => {
  const { slug, ...rest } = await readJsonObject(request);
  if (typeof slug !== 'string') throw new ApiError(400, 'invalid_slug', 'Thiếu "slug".');
  assertSlugAvailable(slug);

  const now = new Date().toISOString();
  const doc: WeddingDoc = {
    version: 1,
    slug,
    status: 'draft',
    content: weddingContentSchema.parse(rest),
    assets: {},
    createdAt: now,
    updatedAt: now,
  };
  if (!(await createDoc(doc))) throw new ApiError(409, 'slug_taken', `Slug "${slug}" đã được dùng.`);

  // Xóa trang 404 có thể đã được lưu đệm cho slug này
  refreshPages(slug);
  return NextResponse.json(toResponse(doc), { status: 201 });
});
