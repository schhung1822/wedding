// Danh sách file của 1 thiệp tạo qua API và giới hạn khi tải lên.
import { IMAGE_ASSET_NAMES } from '@/lib/wedding-image-pipeline.mjs';

export const ASSET_NAMES = [...IMAGE_ASSET_NAMES, 'music'];

/** Không bắt buộc khi đăng thiệp (ảnh xem trước mặc định lấy từ ảnh nền). */
const OPTIONAL_ASSETS = new Set(['share']);

export const REQUIRED_ASSETS = ASSET_NAMES.filter((name) => !OPTIONAL_ASSETS.has(name));

const MB = 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function uploadRules(name: string): { contentTypes: string[]; maxBytes: number } {
  return name === 'music'
    ? { contentTypes: ['audio/mpeg'], maxBytes: 12 * MB }
    : { contentTypes: IMAGE_TYPES, maxBytes: 25 * MB };
}

/** mp3 bắt đầu bằng thẻ "ID3" hoặc 1 frame MPEG (11 bit đầu đều là 1). */
export function looksLikeMp3(data: Buffer): boolean {
  if (data.length < 3) return false;
  return data.subarray(0, 3).toString('latin1') === 'ID3' || (data[0] === 0xff && (data[1] & 0xe0) === 0xe0);
}
