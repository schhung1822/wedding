# Hướng dẫn tạo thiệp cưới mới

Mỗi đám cưới gồm **1 file cấu hình** (`weddings/<slug>.ts`) và **1 thư mục ảnh** (`public/weddings/<slug>/`).
Giao diện dùng chung, chỉ nội dung thay đổi. Mỗi đám cưới có 3 trang:

| Trang | Địa chỉ |
|---|---|
| Trang chủ 3D | `/<slug>` |
| Thiệp nhà trai | `/<slug>/groom` |
| Thiệp nhà gái | `/<slug>/bride` |

> Có 2 cách tạo thiệp: sửa mã nguồn theo hướng dẫn dưới đây, hoặc cho một webapp khác tạo qua API
> (ảnh lưu trên Cloudflare R2, không cần build lại): xem [API.md](API.md).

`<slug>` là tên đường dẫn bạn tự đặt, chỉ gồm chữ thường không dấu, số và dấu `-` (VD: `an-binh`, `tuan-mai-2026`).

Trang gốc `/`, `/groom`, `/bride` hiển thị đám cưới mặc định (hiện là `son-trang`).

---

## Tạo thiệp mới: 5 bước

### 1. Tạo đám cưới

```bash
npm run wedding:new -- an-binh
```

Lệnh này tạo file cấu hình `weddings/an-binh.ts`, thêm đám cưới vào danh sách và tạo thư mục `wedding-assets/an-binh/` để bỏ ảnh gốc vào.

### 2. Bỏ ảnh gốc vào `wedding-assets/an-binh/`

Đặt **đúng tên** như bảng dưới. Đuôi `.jpg`, `.jpeg`, `.png` hay `.webp` đều được; ảnh to bao nhiêu cũng được vì script tự thu nhỏ.

| Tên file | Dùng cho | Yêu cầu |
|---|---|---|
| `background` | Ảnh nền trang thiệp | Ảnh dọc. Script tự chuyển trắng đen và làm mờ |
| `photo-1` | Ảnh cặp đôi phần 1 (tên và logo) | **PNG đã tách nền** (nền trong suốt) |
| `photo-2` | Ảnh cặp đôi phần 2 (bông hoa mừng cưới) | **PNG đã tách nền** |
| `photo-3` | Ảnh cặp đôi phần 3 (giờ và địa chỉ) | **PNG đã tách nền** |
| `groom` | Ảnh chú rể ở trang chủ 3D | Ảnh dọc, tỉ lệ 2:3 |
| `bride` | Ảnh cô dâu ở trang chủ 3D | Ảnh dọc, tỉ lệ 2:3 |
| `logo` | Chữ lồng tên trong khung vòm | PNG nền trong suốt |
| `qr-groom` | Mã QR mừng cưới nhà trai | Ảnh QR rõ nét |
| `qr-bride` | Mã QR mừng cưới nhà gái | Ảnh QR rõ nét |
| `music.mp3` | Nhạc nền trang chủ | Nên dưới 5MB (nén 128kbps) |
| `share` *(không bắt buộc)* | Ảnh hiện khi gửi link Zalo/Facebook | Mặc định lấy ảnh nền |

### 3. Tối ưu ảnh

```bash
npm run wedding:images -- an-binh
```

Script thu nhỏ và nén ảnh vào `public/weddings/an-binh/`, mỗi ảnh còn khoảng 10–110KB. Nếu thiếu file hoặc ảnh không đúng yêu cầu, script sẽ báo.

Muốn giữ **ảnh nền có màu** thay vì trắng đen thì chạy:

```bash
npm run wedding:images -- an-binh --bg-color
```

### 4. Sửa nội dung trong `weddings/an-binh.ts`

Mở file, sửa các chỗ có ghi `TODO`. Khi gõ, VS Code sẽ gợi ý và báo lỗi nếu bạn gõ sai tên mục hoặc thiếu thông tin.

| Muốn đổi | Sửa ở đâu |
|---|---|
| Tên cô dâu, chú rể | `groom` / `bride` → `fullName` (trang chủ), `shortName` (thiệp) |
| Ngày giờ | `events` ở đầu file (mỗi mốc gồm `label` và `time`) |
| Địa chỉ, bản đồ | `groom` / `bride` → `address`, `mapUrl` (link Google Maps) |
| Tên trên mã QR | `groom` / `bride` → `gift.accountName` |
| Màu nền trang chủ | `theme.colors`: màu đầu tiên là mặc định, nút đổi màu chuyển lần lượt sang các màu sau |
| Màu thiệp | `invitation.colors`: `card` (khung vòm), `giftCard` (khung phần 2), `accent` (nút bản đồ), `flowerOuter` / `flowerInner` (bông hoa) |
| Màu chữ tên trên ảnh trang chủ | `groom.nameColor`, `bride.nameColor` (chọn màu nổi trên ảnh) |
| Lời chào, tiêu đề, lời nhắn | `home` (trang chủ) và `invitation` (thiệp) |
| Tiêu đề và mô tả khi gửi link | `meta.title`, `meta.description` |
| Âm lượng nhạc | `music.volume` (từ 0 đến 1) |
| Font chữ | `fonts`: bỏ file font vào `public/` rồi ghi đường dẫn. Font phải có tiếng Việt |

Ví dụ đổi màu thiệp:

```ts
colors: { ...DEFAULT_INVITATION_COLORS, card: '#eef4fb', giftCard: '#1f3b57', accent: '#c9a227' },
```

### 5. Xem thử rồi đăng lên

```bash
npm run dev
```

Mở `http://localhost:3000/an-binh`, kiểm tra cả trang chủ, `/an-binh/groom` và `/an-binh/bride`. Nhớ xem cả trên điện thoại.

Khi ổn thì commit và push lên GitHub, Vercel sẽ tự build. Link gửi khách:

- Trang chủ: `https://wedding-zeta-dun.vercel.app/an-binh`
- Thiệp nhà trai: `https://wedding-zeta-dun.vercel.app/an-binh/groom`
- Thiệp nhà gái: `https://wedding-zeta-dun.vercel.app/an-binh/bride`

---

## Tùy chỉnh nâng cao

**Nhà trai và nhà gái có giờ khác nhau:** trong `groom` / `bride`, thay `events,` bằng danh sách riêng:

```ts
events: [
  { label: 'Tiệc thân mật vào hồi', time: '17h00 - 12/07/2026' },
  { label: 'Tổ chức hôn lễ vào hồi', time: '09h00 - 13/07/2026' },
],
```

**Thiệp nhà gái dùng ảnh hoặc màu khác nhà trai:** thêm `invitation` vào `bride` (hoặc `groom`). Chỉ cần ghi phần muốn khác:

```ts
bride: {
  // ...
  invitation: {
    colors: { giftCard: '#5b3a52' },
    giftMessage: ['Chạm vào bông hoa', 'để gửi lời chúc tới nhà gái nhé.'],
  },
},
```

**Đổi đám cưới hiển thị ở trang gốc `/`:** sửa `DEFAULT_WEDDING_SLUG` trong `weddings/index.ts`.

**Xóa một đám cưới:** xóa `weddings/<slug>.ts`, thư mục `public/weddings/<slug>/`, rồi xóa 2 dòng của nó (`import ...` và tên trong danh sách `WEDDINGS`) trong `weddings/index.ts`.

## Lưu ý

- Thư mục `wedding-assets/` chứa ảnh gốc **không được đưa lên GitHub** vì quá nặng. Hãy tự lưu trữ ảnh gốc của khách ở chỗ khác (Google Drive…).
- Nếu đặt sai slug (có dấu, chữ hoa, trùng tên), build sẽ báo lỗi rõ ràng thay vì tạo ra trang hỏng.
- `weddings/son-trang.ts` là ví dụ hoàn chỉnh để tham khảo; `weddings/_template.ts` là mẫu mà lệnh `wedding:new` sao chép.
