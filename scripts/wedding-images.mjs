#!/usr/bin/env node
// Tối ưu ảnh / QR / nhạc của 1 đám cưới.
// Cách dùng:  npm run wedding:images -- <slug> [--bg-color]
//   --bg-color   giữ ảnh nền có màu (mặc định chuyển trắng đen như mẫu gốc)
//
// Đọc file gốc trong wedding-assets/<slug>/, ghi bản tối ưu vào public/weddings/<slug>/
// với đúng tên mà weddingAssets() trong weddings/defaults.ts đang dùng.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const slug = args.find((a) => !a.startsWith('--'));
const keepBgColor = args.includes('--bg-color');

if (!slug) {
  console.error('\n❌ Thiếu tên đường dẫn. Cách dùng: npm run wedding:images -- an-binh\n');
  process.exit(1);
}

const srcDir = path.join(root, 'wedding-assets', slug);
const outDir = path.join(root, 'public', 'weddings', slug);
if (!fs.existsSync(srcDir)) {
  console.error(`\n❌ Không có thư mục wedding-assets/${slug}/ — chạy "npm run wedding:new -- ${slug}" trước.\n`);
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });

const IMAGE_EXTS = ['.jpg', '.jpeg', '.png', '.webp'];
const files = fs.readdirSync(srcDir);

/** Finds "<name>.<ext>" in the source folder (case-insensitive). */
function findSource(name, exts = IMAGE_EXTS) {
  const file = files.find((f) => {
    const ext = path.extname(f).toLowerCase();
    return exts.includes(ext) && path.basename(f, path.extname(f)).toLowerCase() === name;
  });
  return file ? path.join(srcDir, file) : null;
}

const kb = (file) => `${Math.round(fs.statSync(file).size / 1024)}KB`;
const missing = [];
const warnings = [];

async function write(name, pipeline) {
  const dest = path.join(outDir, name);
  await pipeline.toFile(dest);
  const { width, height } = await sharp(dest).metadata();
  console.log(`  ✓ ${name.padEnd(20)} ${width}x${height}  ${kb(dest)}`);
}

/** rotate() applies the EXIF orientation so photos taken on phones are not sideways. */
const load = (file) => sharp(file).rotate();

async function main() {
  console.log(`\nTối ưu ảnh cho "${slug}" → public/weddings/${slug}/\n`);

  // Page background (grayscale + blur baked in; sigma matches the original CSS blur(3px))
  const background = findSource('background');
  if (background) {
    const tone = (s) => (keepBgColor ? s : s.grayscale());
    await write('bg-mobile.webp', tone(load(background).resize({ width: 900 })).blur(4.3).webp({ quality: 72, effort: 6 }));
    await write('bg-desktop.webp', tone(load(background).resize({ width: 1600 })).blur(2.3).webp({ quality: 75, effort: 6 }));
  } else missing.push('background');

  // Cut-out couple photos: phone + desktop sizes
  for (const n of [1, 2, 3]) {
    const photo = findSource(`photo-${n}`);
    if (!photo) {
      missing.push(`photo-${n}`);
      continue;
    }
    const { hasAlpha } = await sharp(photo).metadata();
    if (!hasAlpha) warnings.push(`photo-${n} không có nền trong suốt — ảnh sẽ che mất khung vòm. Nên dùng PNG đã tách nền.`);
    for (const size of [1200, 1800]) {
      await write(
        `photo-${n}-${size}.webp`,
        load(photo)
          .resize(size, size, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 82, alphaQuality: 90, effort: 6, smartSubsample: true })
      );
    }
  }

  // Portraits for the 3D home page
  for (const side of ['groom', 'bride']) {
    const portrait = findSource(side);
    if (!portrait) {
      missing.push(side);
      continue;
    }
    const { width = 0, height = 0 } = await load(portrait).metadata();
    if (width > height) warnings.push(`${side}: ảnh đang nằm ngang, khung ở trang chủ là ảnh dọc nên sẽ bị cắt nhiều.`);
    await write(`${side}.jpg`, load(portrait).resize(1024, 1536, { fit: 'inside' }).jpeg({ quality: 84, mozjpeg: true }));
  }

  // Monogram / logo (shown at ~64px)
  const logo = findSource('logo');
  if (logo) {
    await write('logo.webp', load(logo).resize({ width: 240, withoutEnlargement: true }).webp({ quality: 90, alphaQuality: 100, effort: 6 }));
  } else missing.push('logo');

  // Gift QR codes: lossless PNG so they stay scannable
  for (const side of ['groom', 'bride']) {
    const qr = findSource(`qr-${side}`);
    if (!qr) {
      missing.push(`qr-${side}`);
      continue;
    }
    await write(`qr-${side}.png`, load(qr).resize(600, 600, { fit: 'inside', withoutEnlargement: true }).png({ compressionLevel: 9 }));
  }

  // Link preview image for Zalo / Facebook / Messenger
  const share = findSource('share') ?? background;
  if (share) {
    await write('og.jpg', load(share).resize(1200, 630, { fit: 'cover', position: 'attention' }).jpeg({ quality: 82, mozjpeg: true }));
  }

  // Background music (copied as-is)
  const music = findSource('music', ['.mp3']);
  if (music) {
    const dest = path.join(outDir, 'music.mp3');
    fs.copyFileSync(music, dest);
    console.log(`  ✓ ${'music.mp3'.padEnd(20)} ${kb(dest)}`);
    if (fs.statSync(dest).size > 5 * 1024 * 1024) {
      warnings.push('music.mp3 lớn hơn 5MB — nên nén lại (VD: 128kbps) để trang tải nhanh hơn.');
    }
  } else missing.push('music.mp3');

  if (warnings.length) {
    console.log('\n⚠️  Lưu ý:');
    warnings.forEach((w) => console.log(`   - ${w}`));
  }
  if (missing.length) {
    console.log(`\n❌ Còn thiếu trong wedding-assets/${slug}/: ${missing.join(', ')}`);
    console.log('   (xem HUONG-DAN.txt trong thư mục đó). Bổ sung rồi chạy lại lệnh này.\n');
    process.exit(1);
  }
  console.log(`\n✅ Xong. Mở http://localhost:3000/${slug} để xem (cần đang chạy npm run dev).\n`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
