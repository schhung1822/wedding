// POST /api/v1/weddings/:slug/uploads
// Cấp link tạm thời để tải ảnh gốc / nhạc THẲNG lên R2 (không đi qua server nên không bị giới hạn 4.5MB).
// Tải xong thì gọi POST /api/v1/weddings/:slug/process.
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { ApiError, handle, readJsonObject, requireDoc, slugFrom } from '@/lib/server/api';
import { presignUpload } from '@/lib/server/r2';
import { ASSET_NAMES, uploadRules } from '@/lib/server/wedding-assets';
import { uploadPrefix } from '@/lib/server/wedding-store';

export const dynamic = 'force-dynamic';

type Context = { params: Promise<{ slug: string }> };

const EXPIRES_IN_SECONDS = 15 * 60;

const bodySchema = z.strictObject({
  files: z
    .array(
      z.strictObject({
        name: z.enum(ASSET_NAMES as [string, ...string[]]),
        contentType: z.string(),
        size: z.number().int().positive(),
      })
    )
    .min(1)
    .max(ASSET_NAMES.length),
});

export const POST = handle<Context>(async (request, context) => {
  const slug = await slugFrom(context);
  await requireDoc(slug);
  const { files } = bodySchema.parse(await readJsonObject(request));

  // Kiểm tra hết trước khi cấp link nào
  for (const file of files) {
    const { contentTypes, maxBytes } = uploadRules(file.name);
    if (!contentTypes.includes(file.contentType)) {
      throw new ApiError(400, 'invalid_file_type', `"${file.name}" chỉ nhận: ${contentTypes.join(', ')}.`);
    }
    if (file.size > maxBytes) {
      throw new ApiError(400, 'file_too_large', `"${file.name}" tối đa ${maxBytes / 1024 / 1024}MB.`);
    }
  }

  const uploads = await Promise.all(
    files.map(async ({ name, contentType, size }) => ({
      name,
      method: 'PUT',
      url: await presignUpload(`${uploadPrefix(slug)}${name}`, contentType, size, EXPIRES_IN_SECONDS),
      headers: { 'Content-Type': contentType },
    }))
  );

  return NextResponse.json({ uploads, expiresIn: EXPIRES_IN_SECONDS });
});
