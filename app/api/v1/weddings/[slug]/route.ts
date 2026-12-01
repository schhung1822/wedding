// GET    /api/v1/weddings/:slug   xem 1 thiệp
// PATCH  /api/v1/weddings/:slug   sửa nội dung (chỉ gửi phần cần đổi; gửi null để xóa 1 mục)
// DELETE /api/v1/weddings/:slug   xóa thiệp và toàn bộ ảnh của nó
import { NextResponse } from 'next/server';
import {
  assertFound,
  assertPublishable,
  handle,
  isPlainObject,
  readJsonObject,
  refreshPages,
  requireDoc,
  slugFrom,
  toResponse,
} from '@/lib/server/api';
import { weddingContentSchema } from '@/lib/server/wedding-schema';
import { deleteWedding, updateDoc } from '@/lib/server/wedding-store';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ slug: string }> };

/** JSON Merge Patch (RFC 7386): object được ghép từng mục, mảng bị thay cả, null là xóa. */
function mergePatch(target: unknown, patch: unknown): unknown {
  if (!isPlainObject(patch)) return patch;
  const result: Record<string, unknown> = isPlainObject(target) ? { ...target } : {};
  for (const [key, value] of Object.entries(patch)) {
    if (key === '__proto__') continue;
    if (value === null) delete result[key];
    else result[key] = mergePatch(result[key], value);
  }
  return result;
}

export const GET = handle<Context>(async (_request, context) => {
  const doc = await requireDoc(await slugFrom(context));
  return NextResponse.json(toResponse(doc));
});

export const PATCH = handle<Context>(async (request, context) => {
  const slug = await slugFrom(context);
  const patch = await readJsonObject(request);

  const updated = await updateDoc(slug, (doc) => {
    const next = { ...doc, content: weddingContentSchema.parse(mergePatch(doc.content, patch)) };
    // Thiệp đang đăng thì không được sửa thành thiếu thông tin
    if (next.status === 'published') assertPublishable(next);
    return next;
  });
  const doc = assertFound(updated, slug);

  refreshPages(slug);
  return NextResponse.json(toResponse(doc));
});

export const DELETE = handle<Context>(async (_request, context) => {
  const slug = await slugFrom(context);
  await requireDoc(slug);
  await deleteWedding(slug);
  refreshPages(slug);
  return NextResponse.json({ deleted: slug });
});
