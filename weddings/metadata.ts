import type { Metadata } from 'next';
import type { WeddingConfig } from './types';

/** Tiêu đề, mô tả và ảnh xem trước (Zalo/Facebook/Messenger) cho 1 trang của đám cưới. */
export function buildWeddingMetadata(wedding: WeddingConfig, path: string): Metadata {
  const { title, description, ogImage } = wedding.meta;
  const url = path || '/';

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: title,
      locale: 'vi_VN',
      type: 'website',
      images: [{ url: ogImage, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [ogImage],
    },
  };
}
