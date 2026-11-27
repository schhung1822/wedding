import type { InvitationColors, ResponsiveImage, WeddingFonts } from './types';

/** Font mặc định của mẫu thiệp. */
export const DEFAULT_FONTS: WeddingFonts = {
  display: '/a2.otf',
  script: '/kyten2.otf',
  accent: '/mon.ttf',
  decorative: '/soria-font.ttf',
};

/** Bảng màu nền trang chủ mặc định: hồng nhạt → vàng nâu → xám đậm. */
export const DEFAULT_THEME_COLORS = ['#eea2b8', '#69594a', '#272727'];

/** Màu trang thiệp mặc định. */
export const DEFAULT_INVITATION_COLORS: InvitationColors = {
  card: '#fcf8ef',
  giftCard: '#343434',
  accent: '#53484E',
  flowerOuter: '#6B8E23',
  flowerInner: '#9eb46c',
};

/**
 * Đường dẫn chuẩn của các file do script `npm run wedding:images -- <slug>` tạo ra
 * trong public/weddings/<slug>/.
 */
export function weddingAssets(slug: string) {
  const base = `/weddings/${slug}`;
  const photo = (n: number): ResponsiveImage => ({
    mobile: `${base}/photo-${n}-1200.webp`,
    desktop: `${base}/photo-${n}-1800.webp`,
  });

  return {
    background: {
      mobile: `${base}/bg-mobile.webp`,
      desktop: `${base}/bg-desktop.webp`,
    } as ResponsiveImage,
    photos: [photo(1), photo(2), photo(3)] as [ResponsiveImage, ResponsiveImage, ResponsiveImage],
    logo: `${base}/logo.webp`,
    groomPortrait: `${base}/groom.jpg`,
    bridePortrait: `${base}/bride.jpg`,
    groomQr: `${base}/qr-groom.png`,
    brideQr: `${base}/qr-bride.png`,
    music: `${base}/music.mp3`,
    ogImage: `${base}/og.jpg`,
  };
}
