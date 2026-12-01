// Cách tối ưu từng loại ảnh của thiệp cưới.
// Dùng chung cho lệnh `npm run wedding:images` và API /api/v1 để 2 đường cho ra ảnh giống nhau.
import sharp from 'sharp';

/** Giới hạn kích thước ảnh đầu vào (~60 megapixel) để tránh hết bộ nhớ. */
const MAX_INPUT_PIXELS = 60_000_000;

/** Tên các ảnh của 1 thiệp (không tính nhạc). */
export const IMAGE_ASSET_NAMES = [
  'background',
  'photo-1',
  'photo-2',
  'photo-3',
  'groom',
  'bride',
  'logo',
  'qr-groom',
  'qr-bride',
  'share',
];

/** rotate() applies the EXIF orientation so photos taken on phones are not sideways. */
const load = (input) => sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).rotate();

async function render(file, contentType, pipeline) {
  const { data, info } = await pipeline.toBuffer({ resolveWithObject: true });
  return { file, contentType, buffer: data, width: info.width, height: info.height };
}

/** Ảnh xem trước khi gửi link qua Zalo / Facebook / Messenger. */
export function renderShareImage(input) {
  return render(
    'og.jpg',
    'image/jpeg',
    load(input).resize(1200, 630, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82, mozjpeg: true })
  );
}

/**
 * Tạo các bản tối ưu của 1 ảnh gốc.
 * @param {string} name 1 trong IMAGE_ASSET_NAMES
 * @param {string | Buffer} input đường dẫn file hoặc dữ liệu ảnh
 * @param {{ keepBgColor?: boolean }} [options]
 * @returns {Promise<{ outputs: { file: string, contentType: string, buffer: Buffer, width: number, height: number }[], warnings: string[] }>}
 */
export async function renderImageAsset(name, input, { keepBgColor = false } = {}) {
  const warnings = [];
  const outputs = [];

  if (name === 'background') {
    // Page background (grayscale + blur baked in; sigma matches the original CSS blur(3px))
    const tone = (s) => (keepBgColor ? s : s.grayscale());
    outputs.push(
      await render('bg-mobile.webp', 'image/webp', tone(load(input).resize({ width: 900 })).blur(4.3).webp({ quality: 72, effort: 6 })),
      await render('bg-desktop.webp', 'image/webp', tone(load(input).resize({ width: 1600 })).blur(2.3).webp({ quality: 75, effort: 6 }))
    );
  } else if (/^photo-[123]$/.test(name)) {
    // Cut-out couple photos: phone + desktop sizes
    const { hasAlpha } = await load(input).metadata();
    if (!hasAlpha) warnings.push(`${name} không có nền trong suốt — ảnh sẽ che mất khung vòm. Nên dùng PNG đã tách nền.`);
    for (const size of [1200, 1800]) {
      outputs.push(
        await render(
          `${name}-${size}.webp`,
          'image/webp',
          load(input)
            .resize(size, size, { fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 82, alphaQuality: 90, effort: 6, smartSubsample: true })
        )
      );
    }
  } else if (name === 'groom' || name === 'bride') {
    // Portraits for the 3D home page. EXIF orientations 5-8 swap width and height.
    const { width = 0, height = 0, orientation = 1 } = await load(input).metadata();
    const landscape = orientation >= 5 ? height > width : width > height;
    if (landscape) warnings.push(`${name}: ảnh đang nằm ngang, khung ở trang chủ là ảnh dọc nên sẽ bị cắt nhiều.`);
    outputs.push(
      await render(`${name}.jpg`, 'image/jpeg', load(input).resize(1024, 1536, { fit: 'inside' }).jpeg({ quality: 84, mozjpeg: true }))
    );
  } else if (name === 'logo') {
    // Monogram / logo (shown at ~64px)
    outputs.push(
      await render(
        'logo.webp',
        'image/webp',
        load(input).resize({ width: 240, withoutEnlargement: true }).webp({ quality: 90, alphaQuality: 100, effort: 6 })
      )
    );
  } else if (name === 'qr-groom' || name === 'qr-bride') {
    // Gift QR codes: lossless PNG so they stay scannable
    outputs.push(
      await render(
        `${name}.png`,
        'image/png',
        load(input).resize(600, 600, { fit: 'inside', withoutEnlargement: true }).png({ compressionLevel: 9 })
      )
    );
  } else if (name === 'share') {
    outputs.push(await renderShareImage(input));
  } else {
    throw new Error(`Không biết loại ảnh "${name}".`);
  }

  return { outputs, warnings };
}
