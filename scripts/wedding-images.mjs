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
import { IMAGE_ASSET_NAMES, renderImageAsset, renderShareImage } from '../lib/wedding-image-pipeline.mjs';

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

function save({ file, buffer, width, height }) {
  const dest = path.join(outDir, file);
  fs.writeFileSync(dest, buffer);
  console.log(`  ✓ ${file.padEnd(20)} ${width}x${height}  ${kb(dest)}`);
}

async function main() {
  console.log(`
Tối ưu ảnh cho "${slug}" → public/weddings/${slug}/
`);

  // "share" không bắt buộc: không có thì lấy ảnh nền làm ảnh xem trước
  for (const name of IMAGE_ASSET_NAMES.filter((n) => n !== 'share')) {
    const source = findSource(name);
    if (!source) {
      missing.push(name);
      continue;
    }
    const result = await renderImageAsset(name, source, { keepBgColor });
    result.outputs.forEach(save);
    warnings.push(...result.warnings);
  }

  // Link preview image for Zalo / Facebook / Messenger
  const share = findSource('share') ?? findSource('background');
  if (share) save(await renderShareImage(share));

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
