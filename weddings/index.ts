import type { WeddingConfig } from './types';
import w_son_trang from './son-trang';
// @new-wedding-imports — `npm run wedding:new` thêm dòng import phía trên dòng này. Đừng xóa dòng này.

/** Danh sách tất cả đám cưới. Mỗi đám cưới có trang /<slug>, /<slug>/groom, /<slug>/bride. */
export const WEDDINGS: WeddingConfig[] = [
  w_son_trang,
  // @new-wedding-entries — `npm run wedding:new` thêm đám cưới phía trên dòng này. Đừng xóa dòng này.
];

/** Đám cưới hiển thị ở trang gốc /, /groom, /bride. */
export const DEFAULT_WEDDING_SLUG = 'son-trang';

/** Địa chỉ website (dùng cho ảnh xem trước khi chia sẻ link). */
export const SITE_URL = 'https://wedding-zeta-dun.vercel.app';

// Tên đường dẫn trùng với trang/thư mục có sẵn của website
export const RESERVED_SLUGS = new Set(['groom', 'bride', 'weddings', 'audio', 'models', 'icons', 'api', '_next']);
export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

// Kiểm tra khi build: lỗi cấu hình sẽ dừng build thay vì tạo ra trang hỏng
const seen = new Set<string>();
for (const w of WEDDINGS) {
  if (!SLUG_PATTERN.test(w.slug)) {
    throw new Error(`[weddings] slug "${w.slug}" không hợp lệ: chỉ dùng a-z, 0-9 và dấu "-" (VD: an-binh).`);
  }
  if (RESERVED_SLUGS.has(w.slug)) {
    throw new Error(`[weddings] slug "${w.slug}" trùng với trang có sẵn, hãy đặt tên khác.`);
  }
  if (seen.has(w.slug)) {
    throw new Error(`[weddings] slug "${w.slug}" bị trùng.`);
  }
  if (w.theme.colors.length === 0) {
    throw new Error(`[weddings] "${w.slug}": theme.colors cần ít nhất 1 màu.`);
  }
  seen.add(w.slug);
}

export function getWedding(slug: string): WeddingConfig | undefined {
  return WEDDINGS.find((w) => w.slug === slug);
}

export function getDefaultWedding(): WeddingConfig {
  const wedding = getWedding(DEFAULT_WEDDING_SLUG);
  if (!wedding) throw new Error(`[weddings] Không tìm thấy đám cưới mặc định "${DEFAULT_WEDDING_SLUG}".`);
  return wedding;
}

export function getWeddingSlugs(): string[] {
  return WEDDINGS.map((w) => w.slug);
}
