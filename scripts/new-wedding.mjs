#!/usr/bin/env node
// Tạo đám cưới mới từ mẫu.
// Cách dùng:  npm run wedding:new -- <slug>      (VD: npm run wedding:new -- an-binh)
//
// Script sẽ:
//   1. Tạo weddings/<slug>.ts từ weddings/_template.ts (file cấu hình để sửa tên, ngày giờ, địa chỉ...)
//   2. Đăng ký đám cưới vào weddings/index.ts
//   3. Tạo thư mục wedding-assets/<slug>/ để bỏ ảnh gốc, QR, nhạc vào
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const slug = process.argv[2];

// Giữ đồng bộ với RESERVED_SLUGS trong weddings/index.ts
const RESERVED = new Set(['groom', 'bride', 'weddings', 'audio', 'models', 'icons', 'api', '_next']);

function fail(message) {
  console.error(`\n❌ ${message}\n`);
  process.exit(1);
}

if (!slug) fail('Thiếu tên đường dẫn. Cách dùng: npm run wedding:new -- an-binh');
if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
  fail(`"${slug}" không hợp lệ: chỉ dùng chữ thường không dấu a-z, số 0-9 và dấu "-" (VD: an-binh, tuan-mai-2026).`);
}
if (RESERVED.has(slug)) fail(`"${slug}" trùng với trang có sẵn, hãy đặt tên khác.`);

const configPath = path.join(root, 'weddings', `${slug}.ts`);
const registryPath = path.join(root, 'weddings', 'index.ts');
const templatePath = path.join(root, 'weddings', '_template.ts');
const assetsDir = path.join(root, 'wedding-assets', slug);
const publicDir = path.join(root, 'public', 'weddings', slug);

if (fs.existsSync(configPath)) fail(`Đã có weddings/${slug}.ts — chọn tên khác hoặc sửa trực tiếp file đó.`);

// 1. Config file from the template
const template = fs.readFileSync(templatePath, 'utf8');
const config = template
  .replace(/^\/\/ MẪU THIỆP[^\n]*\n\/\/[^\n]*\n\/\/[^\n]*\n/m, `// Thiệp cưới: /${slug}  (sửa các chỗ có ghi "TODO")\n`)
  .replace(/__SLUG__/g, slug);
fs.writeFileSync(configPath, config);

// 2. Register in weddings/index.ts
const id = `w_${slug.replace(/-/g, '_')}`;
let registry = fs.readFileSync(registryPath, 'utf8');
const importMarker = '// @new-wedding-imports';
const entryMarker = '  // @new-wedding-entries';
if (!registry.includes(importMarker) || !registry.includes(entryMarker)) {
  fail('Không tìm thấy dòng đánh dấu "@new-wedding-imports" / "@new-wedding-entries" trong weddings/index.ts. Hãy thêm đám cưới vào danh sách WEDDINGS bằng tay.');
}
if (!registry.includes(`from './${slug}'`)) {
  registry = registry
    .replace(importMarker, `import ${id} from './${slug}';\n${importMarker}`)
    .replace(entryMarker, `  ${id},\n${entryMarker}`);
  fs.writeFileSync(registryPath, registry);
}

// 3. Folders for source assets and optimized output
fs.mkdirSync(assetsDir, { recursive: true });
fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(
  path.join(assetsDir, 'HUONG-DAN.txt'),
  `Bỏ file gốc vào thư mục này, đặt đúng tên (đuôi .jpg / .jpeg / .png / .webp đều được):

  background   Ảnh nền trang thiệp (script tự chuyển trắng đen + làm mờ)
  photo-1      Ảnh cặp đôi ĐÃ TÁCH NỀN (PNG trong suốt) cho phần 1 (tên + logo)
  photo-2      Ảnh cặp đôi ĐÃ TÁCH NỀN cho phần 2 (bông hoa mừng cưới)
  photo-3      Ảnh cặp đôi ĐÃ TÁCH NỀN cho phần 3 (thời gian, địa chỉ)
  groom        Ảnh dọc chú rể cho trang chủ 3D (nên tỉ lệ 2:3)
  bride        Ảnh dọc cô dâu cho trang chủ 3D (nên tỉ lệ 2:3)
  logo         Logo / chữ lồng tên (PNG trong suốt)
  qr-groom     Mã QR chuyển khoản nhà trai
  qr-bride     Mã QR chuyển khoản nhà gái
  music.mp3    Nhạc nền trang chủ
  share        (không bắt buộc) Ảnh xem trước khi gửi link Zalo/Facebook — mặc định lấy ảnh nền

Sau đó chạy:  npm run wedding:images -- ${slug}
`
);

const rel = (p) => path.relative(root, p).replace(/\\/g, '/');
console.log(`
✅ Đã tạo đám cưới "${slug}"

Bước tiếp theo:
  1. Bỏ ảnh gốc, QR, nhạc vào  ${rel(assetsDir)}/   (xem HUONG-DAN.txt trong đó)
  2. Chạy:  npm run wedding:images -- ${slug}
  3. Sửa tên, ngày giờ, địa chỉ, link bản đồ, màu sắc trong  ${rel(configPath)}  (các chỗ "TODO")
  4. Chạy  npm run dev  rồi mở  http://localhost:3000/${slug}
`);
