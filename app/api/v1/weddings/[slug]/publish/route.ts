// POST   /api/v1/weddings/:slug/publish   đăng thiệp (khách xem được)
// DELETE /api/v1/weddings/:slug/publish   gỡ về nháp (trang trả về 404)
import { NextResponse } from 'next/server';
import { assertFound, assertPublishable, handle, refreshPages, slugFrom, toResponse } from '@/lib/server/api';
import { updateDoc, type WeddingStatus } from '@/lib/server/wedding-store';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ slug: string }> };

const setStatus = (status: WeddingStatus) =>
  handle<Context>(async (_request, context) => {
    const slug = await slugFrom(context);
    const updated = await updateDoc(slug, (doc) => {
      if (status === 'published') assertPublishable(doc);
      return { ...doc, status };
    });
    const doc = assertFound(updated, slug);
    refreshPages(slug);
    return NextResponse.json(toResponse(doc));
  });

export const POST = setStatus('published');
export const DELETE = setStatus('draft');
