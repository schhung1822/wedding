// Tìm thiệp theo slug cho các trang web (chỉ chạy ở server):
//   1. thiệp viết trong mã nguồn (weddings/index.ts)
//   2. thiệp tạo qua API, lưu trên Cloudflare R2 (chỉ khi đã "published")
//
// Việc lưu đệm nằm ở cấp trang (export const revalidate trong app/[slug]/): khách xem không phải đọc R2,
// còn API gọi revalidatePath khi thiệp thay đổi. Mỗi lần dựng lại trang thì đọc thẳng từ R2.
import { cache } from 'react';
import { isR2Configured } from '@/lib/server/r2';
import { buildConfig, readDoc } from '@/lib/server/wedding-store';
import { getWedding, RESERVED_SLUGS, SLUG_PATTERN } from '.';
import type { WeddingConfig } from './types';

/** cache() để generateMetadata và trang dùng chung 1 lần đọc. */
export const resolveWedding = cache(async (slug: string): Promise<WeddingConfig | undefined> => {
  const builtIn = getWedding(slug);
  if (builtIn) return builtIn;

  if (!isR2Configured() || slug.length > 60 || !SLUG_PATTERN.test(slug) || RESERVED_SLUGS.has(slug)) return undefined;

  const doc = (await readDoc(slug))?.doc;
  return doc?.status === 'published' ? buildConfig(doc) : undefined;
});
