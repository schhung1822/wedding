// Lưu / đọc thiệp tạo qua API. Mỗi thiệp là 1 file JSON trong bucket private: weddings/<slug>.json
import template from '@/weddings/_template';
import type { InvitationOverrides, SideKey, WeddingConfig, WeddingSide } from '@/weddings/types';
import * as r2 from './r2';
import { REQUIRED_ASSETS } from './wedding-assets';
import type { WeddingContent } from './wedding-schema';

export type WeddingStatus = 'draft' | 'published';

/** Các file đã xử lý, VD: { background: { 'bg-mobile.webp': 'https://...', ... } } */
export type AssetMap = Record<string, Record<string, string>>;

export interface WeddingDoc {
  version: 1;
  slug: string;
  status: WeddingStatus;
  content: WeddingContent;
  assets: AssetMap;
  createdAt: string;
  updatedAt: string;
}

export const docKey = (slug: string) => `weddings/${slug}.json`;
export const uploadPrefix = (slug: string) => `uploads/${slug}/`;
export const publicPrefix = (slug: string) => `weddings/${slug}/`;

const serialize = (doc: WeddingDoc) => JSON.stringify(doc, null, 2);
const JSON_TYPE = 'application/json; charset=utf-8';

export async function readDoc(slug: string): Promise<{ doc: WeddingDoc; etag: string } | null> {
  const file = await r2.getText('private', docKey(slug));
  return file ? { doc: JSON.parse(file.text) as WeddingDoc, etag: file.etag } : null;
}

/** Trả về false nếu slug đã tồn tại. */
export async function createDoc(doc: WeddingDoc): Promise<boolean> {
  try {
    await r2.put('private', docKey(doc.slug), serialize(doc), { contentType: JSON_TYPE, ifNoneMatch: '*' });
    return true;
  } catch (error) {
    if (r2.isWriteConflict(error)) return false;
    throw error;
  }
}

/**
 * Đọc, sửa rồi ghi lại. Nếu có request khác ghi chen vào giữa thì đọc lại và áp dụng thay đổi lần nữa,
 * nên 2 request cùng lúc không ghi đè mất dữ liệu của nhau. Trả về null nếu không có thiệp.
 */
export async function updateDoc(slug: string, change: (doc: WeddingDoc) => WeddingDoc): Promise<WeddingDoc | null> {
  for (let attempt = 1; ; attempt++) {
    const current = await readDoc(slug);
    if (!current) return null;
    const next = { ...change(current.doc), updatedAt: new Date().toISOString() };
    try {
      await r2.put('private', docKey(slug), serialize(next), { contentType: JSON_TYPE, ifMatch: current.etag });
      return next;
    } catch (error) {
      if (!r2.isWriteConflict(error) || attempt >= 5) throw error;
    }
  }
}

export async function deleteWedding(slug: string): Promise<void> {
  // Xóa dữ liệu trước để trang biến mất ngay cả khi bước xóa ảnh bị lỗi
  await r2.deleteKeys('private', [docKey(slug)]);
  await r2.deletePrefix('private', uploadPrefix(slug));
  await r2.deletePrefix('public', publicPrefix(slug));
}

/** Những thứ còn thiếu trước khi được đăng thiệp. */
export function missingForPublish(doc: WeddingDoc): string[] {
  const missing: string[] = [];
  const { content, assets } = doc;

  for (const side of ['groom', 'bride'] as const) {
    for (const field of ['fullName', 'shortName', 'address', 'mapUrl'] as const) {
      if (!content[side]?.[field]) missing.push(`content.${side}.${field}`);
    }
    if (!content.events && !content[side]?.events) missing.push(`content.${side}.events (hoặc content.events dùng chung)`);
  }
  for (const name of REQUIRED_ASSETS) {
    if (!assets[name]) missing.push(`assets.${name}`);
  }
  return missing;
}

/** Ghép nội dung + ảnh lên thiệp mẫu (weddings/_template.ts). Chỉ dùng cho thiệp đã đủ thông tin. */
export function buildConfig(doc: WeddingDoc): WeddingConfig {
  const { content, assets } = doc;
  const file = (name: string, output: string) => assets[name]?.[output] ?? '';
  const photo = (n: number) => ({
    mobile: file(`photo-${n}`, `photo-${n}-1200.webp`),
    desktop: file(`photo-${n}`, `photo-${n}-1800.webp`),
  });

  const buildSide = (key: SideKey, portrait: string, qrImage: string): WeddingSide => {
    const base = template[key];
    const input = content[key] ?? {};
    const shortName = input.shortName ?? base.shortName;
    return {
      fullName: input.fullName ?? base.fullName,
      shortName,
      portrait,
      nameColor: input.nameColor ?? base.nameColor,
      gift: { qrImage, accountName: input.gift?.accountName ?? shortName },
      events: input.events ?? content.events ?? base.events,
      address: input.address ?? base.address,
      mapUrl: input.mapUrl ?? base.mapUrl,
      invitation: input.invitation as InvitationOverrides | undefined,
    };
  };

  return {
    slug: doc.slug,
    meta: {
      ...template.meta,
      ...content.meta,
      ogImage: assets.share?.['og.jpg'] ?? file('background', 'og.jpg'),
    },
    theme: { colors: content.theme?.colors ?? template.theme.colors },
    fonts: template.fonts,
    music: { src: file('music', 'music.mp3'), volume: content.music?.volume ?? template.music.volume },
    home: { ...template.home, ...content.home },
    invitation: {
      ...template.invitation,
      ...content.invitation,
      colors: { ...template.invitation.colors, ...content.invitation?.colors },
      logo: file('logo', 'logo.webp'),
      background: { mobile: file('background', 'bg-mobile.webp'), desktop: file('background', 'bg-desktop.webp') },
      photos: [photo(1), photo(2), photo(3)],
    },
    groom: buildSide('groom', file('groom', 'groom.jpg'), file('qrcode-forever', 'qrcode-forever.png')),
    bride: buildSide('bride', file('bride', 'bride.jpg'), file('qrcode-forever', 'qrcode-forever.png')),
  };
}
