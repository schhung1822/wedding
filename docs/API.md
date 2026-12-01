# API tạo và quản lý thiệp cưới

API cho phép một webapp khác tạo, sửa, đăng và xóa thiệp mà không cần sửa mã nguồn hay build lại website.
Dữ liệu và ảnh lưu trên Cloudflare R2, không cần database.

- [Cài đặt](#cài-đặt) (làm 1 lần)
- [Gọi API](#gọi-api) (cho người làm webapp)

---

## Cài đặt

### 1. Tạo 2 bucket trên Cloudflare R2

| Bucket (tên gợi ý) | Chứa | Truy cập công khai |
|---|---|---|
| `wedding-data` | Dữ liệu thiệp (JSON), ảnh gốc đang chờ xử lý | **Không bật** |
| `wedding-assets` | Ảnh và nhạc đã tối ưu | Bật |

Với `wedding-assets`, vào **Settings → Custom Domains** và gắn một tên miền (VD `assets.tenmien.com`).
Địa chỉ `r2.dev` bị Cloudflare giới hạn tốc độ nên chỉ nên dùng để thử.

### 2. Cấu hình CORS cho 2 bucket (**Settings → CORS Policy**)

`wedding-assets`: bắt buộc, thiếu thì **ảnh trên trang chủ 3D không tải được**.
Thay bằng đúng địa chỉ website thiệp (thêm tên miền riêng nếu có):

```json
[
  {
    "AllowedOrigins": ["https://wedding-zeta-dun.vercel.app", "http://localhost:3000"],
    "AllowedMethods": ["GET", "HEAD"],
    "AllowedHeaders": ["*"],
    "MaxAgeSeconds": 86400
  }
]
```

`wedding-data`: chỉ cần khi **trình duyệt** của webapp tải ảnh thẳng lên R2.
Điền địa chỉ của webapp đó. (Nếu server của webapp tải lên thì không cần.)

```json
[
  {
    "AllowedOrigins": ["https://webapp-cua-ban.com"],
    "AllowedMethods": ["PUT"],
    "AllowedHeaders": ["content-type"],
    "MaxAgeSeconds": 3600
  }
]
```

Nên thêm **Object lifecycle rule** cho `wedding-data`: tự xóa file có tiền tố `uploads/` sau 7 ngày
(ảnh tải lên nhưng không được xử lý).

### 3. Tạo API token của R2

**R2 → Manage API Tokens → Create**: quyền **Object Read & Write**, chỉ cho 2 bucket trên.
Lưu lại Access Key ID, Secret Access Key và Account ID.

### 4. Khai báo biến môi trường

Danh sách biến và giải thích nằm trong [.env.example](../.env.example).

- Chạy ở máy: sao chép thành `.env.local` rồi điền.
- Vercel: **Settings → Environment Variables**, sau đó **Redeploy**. `R2_PUBLIC_URL` được dùng lúc build,
  nên đổi biến này thì phải build lại.

Tạo `WEDDING_API_KEY`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Khi chưa khai báo, website vẫn chạy bình thường với các thiệp trong mã nguồn, còn API trả về lỗi 503.

---

## Gọi API

Địa chỉ gốc: `https://wedding-zeta-dun.vercel.app/api/v1`

Mọi request cần header:

```
Authorization: Bearer <WEDDING_API_KEY>
```

> **Chỉ gọi API từ server của webapp.** Không đặt API key trong code chạy trên trình duyệt: ai có key
> đều sửa và xóa được mọi thiệp, kể cả đổi mã QR nhận tiền. API không bật CORS nên trình duyệt ở tên miền khác
> không gọi trực tiếp được.

### Quy trình tạo 1 thiệp

| Bước | Request | Việc |
|---|---|---|
| 1 | `POST /weddings` | Tạo thiệp (trạng thái `draft`, khách chưa xem được) |
| 2 | `POST /weddings/{slug}/uploads` | Xin link tải lên |
| 3 | `PUT <url vừa nhận>` | Tải từng file thẳng lên R2 |
| 4 | `POST /weddings/{slug}/process` | Tối ưu ảnh |
| 5 | `POST /weddings/{slug}/publish` | Đăng thiệp |

### Tất cả endpoint

| Method | Đường dẫn | Việc |
|---|---|---|
| GET | `/weddings?limit=50&cursor=` | Danh sách (`nextCursor` khác `null` thì còn trang sau) |
| POST | `/weddings` | Tạo mới |
| GET | `/weddings/{slug}` | Xem 1 thiệp |
| PATCH | `/weddings/{slug}` | Sửa nội dung |
| DELETE | `/weddings/{slug}` | Xóa thiệp và toàn bộ ảnh. **Không khôi phục được** |
| POST | `/weddings/{slug}/uploads` | Xin link tải lên |
| POST | `/weddings/{slug}/process` | Xử lý file đã tải lên |
| POST | `/weddings/{slug}/publish` | Đăng |
| DELETE | `/weddings/{slug}/publish` | Gỡ về nháp (trang trả về 404) |

Thiệp viết trong mã nguồn (VD `son-trang`) không quản lý được qua API.

### 1. Tạo thiệp

`slug` là bắt buộc: chữ thường không dấu, số và dấu `-`, tối đa 60 ký tự. Các mục khác có thể bổ sung sau bằng `PATCH`.

```json
{
  "slug": "an-binh",
  "meta": { "title": "Lễ cưới An & Bình", "description": "Mời bạn đến chung vui!" },
  "events": [
    { "label": "Tiệc thân mật vào hồi", "time": "17h00 - 12/07/2027" },
    { "label": "Tổ chức hôn lễ vào hồi", "time": "11h00 - 13/07/2027" }
  ],
  "groom": {
    "fullName": "Lê Văn An",
    "shortName": "Văn An",
    "address": "Xã ..., Tỉnh ...",
    "mapUrl": "https://maps.app.goo.gl/...",
    "gift": { "accountName": "Lê Văn An" }
  },
  "bride": {
    "fullName": "Trần Thị Bình",
    "shortName": "Thị Bình",
    "address": "Xã ..., Tỉnh ...",
    "mapUrl": "https://maps.app.goo.gl/..."
  }
}
```

**Bắt buộc trước khi đăng:** `fullName`, `shortName`, `address`, `mapUrl` của cả 2 bên, và `events`
(dùng chung, hoặc riêng trong cả `groom` và `bride`).

**Không bắt buộc** (bỏ trống thì lấy theo thiệp mẫu `weddings/_template.ts`):

| Mục | Nội dung |
|---|---|
| `meta.title`, `meta.description` | Tiêu đề, mô tả khi gửi link. **Nên điền**, nếu không mọi thiệp có cùng tiêu đề |
| `theme.colors` | 1–8 màu nền trang chủ, màu đầu là mặc định |
| `music.volume` | 0 đến 1 |
| `home.*` | `heroTitle`, `heroSubtitle`, `windowText`, `sectionTitle`, `message`, `viewMore` |
| `invitation.*` | `title`, `giftMessage` (1–5 dòng), `thankYou`, `scrollHint`, `colors` |
| `invitation.colors.*` | `card`, `giftCard`, `accent`, `flowerOuter`, `flowerInner` |
| `groom.*`, `bride.*` | `nameColor`, `gift.accountName` (mặc định = `shortName`), `events`, `invitation` (chữ và màu riêng cho bên đó) |

- Màu: `#rrggbb`, `#rgb` hoặc tên màu CSS.
- `mapUrl` phải bắt đầu bằng `https://`.
- `events` luôn có đúng 2 mốc.
- Tên trường lạ bị từ chối (lỗi 400), để gõ sai không bị bỏ qua âm thầm.
- Font chữ và đường dẫn ảnh không đổi được qua API.

### 2. Xin link tải lên

```json
{
  "files": [
    { "name": "background", "contentType": "image/jpeg", "size": 2483921 },
    { "name": "music", "contentType": "audio/mpeg", "size": 3145728 }
  ]
}
```

`size` là số byte **đúng bằng** file sẽ tải lên (trình duyệt: `file.size`). Sai số này thì R2 từ chối.

| `name` | Dùng cho | Yêu cầu |
|---|---|---|
| `background` | Ảnh nền trang thiệp | Ảnh dọc |
| `photo-1`, `photo-2`, `photo-3` | Ảnh cặp đôi 3 phần của thiệp | **PNG đã tách nền** |
| `groom`, `bride` | Ảnh ở trang chủ 3D | Ảnh dọc, tỉ lệ 2:3 |
| `logo` | Chữ lồng tên | PNG nền trong suốt |
| `qr-groom`, `qr-bride` | QR mừng cưới | Ảnh rõ nét |
| `music` | Nhạc nền | mp3, tối đa 12MB, nên dưới 5MB |
| `share` *(không bắt buộc)* | Ảnh xem trước khi gửi link | Mặc định lấy từ ảnh nền |

Ảnh: JPEG, PNG hoặc WebP, tối đa 25MB và khoảng 60 megapixel. Tất cả file trừ `share` đều bắt buộc để đăng.

Trả về:

```json
{
  "uploads": [
    { "name": "background", "method": "PUT", "url": "https://...", "headers": { "Content-Type": "image/jpeg" } }
  ],
  "expiresIn": 900
}
```

### 3. Tải file lên R2

Gửi nội dung file tới `url` bằng `PUT` kèm đúng `headers` đã nhận. **Không** gửi header `Authorization`.
Bước này chạy được từ trình duyệt (cần CORS cho `wedding-data`), nên server webapp chỉ cần chuyển `url` cho trình duyệt.

```js
await fetch(upload.url, { method: 'PUT', headers: upload.headers, body: file });
```

### 4. Xử lý ảnh

Body có thể để trống để xử lý mọi file đang chờ.

```json
{ "names": ["background"], "keepBackgroundColor": false }
```

Ảnh nền mặc định chuyển **trắng đen**, đặt `keepBackgroundColor: true` để giữ màu. Muốn đổi lựa chọn này sau
khi đã xử lý thì phải tải lại ảnh nền.

```json
{ "processed": ["background"], "failed": [], "warnings": [], "wedding": { } }
```

Luôn kiểm tra `failed`: một số file có thể lỗi trong khi các file khác thành công. `warnings` nên hiện cho người dùng
(VD ảnh chưa tách nền).

Server có tối đa 60 giây cho mỗi lần gọi. Nếu bị quá thời gian với ảnh rất lớn, hãy gọi nhiều lần, mỗi lần vài file qua `names`.

**Thay ảnh:** làm lại bước 2 → 4 với đúng file cần thay. Không cần đăng lại.

### Sửa nội dung (`PATCH`)

Chỉ gửi phần cần đổi. Object được ghép từng mục, **mảng bị thay cả**, gửi `null` để xóa 1 mục (quay về mặc định).

```json
{ "groom": { "address": "Địa chỉ mới" }, "invitation": { "colors": { "card": "#eef4fb" } }, "home": { "message": null } }
```

Thiệp đang đăng không cho xóa mục bắt buộc. Slug không đổi được: muốn đổi thì tạo thiệp mới.

### Dữ liệu trả về của 1 thiệp

```json
{
  "slug": "an-binh",
  "status": "draft",
  "content": { },
  "assets": { "logo": { "logo.webp": "https://assets.tenmien.com/weddings/an-binh/logo.1a2b3c4d5e.webp" } },
  "missing": ["assets.music"],
  "urls": {
    "home": "https://wedding-zeta-dun.vercel.app/an-binh",
    "groom": "https://wedding-zeta-dun.vercel.app/an-binh/groom",
    "bride": "https://wedding-zeta-dun.vercel.app/an-binh/bride"
  },
  "createdAt": "...",
  "updatedAt": "..."
}
```

`missing` rỗng nghĩa là đăng được. `urls` lấy theo `SITE_URL` trong `weddings/index.ts`.

Thay đổi hiện lên trang ngay ở lượt xem tiếp theo sau khi API trả lời.

Bản nháp chưa xem trước được trên website.

### Lỗi

```json
{ "error": { "code": "not_ready", "message": "...", "details": { "missing": ["assets.music"] } } }
```

| HTTP | `code` | Nguyên nhân |
|---|---|---|
| 400 | `invalid_data`, `invalid_json`, `invalid_slug`, `invalid_file_type`, `file_too_large` | Dữ liệu sai (`details` chỉ rõ trường nào) |
| 401 | `unauthorized` | Thiếu hoặc sai API key |
| 404 | `not_found` | Không có thiệp này |
| 409 | `slug_taken` | Slug đã dùng |
| 422 | `not_ready`, `nothing_to_process`, `processing_failed` | Chưa đủ để đăng, hoặc không xử lý được file |
| 503 | `api_disabled`, `storage_not_configured` | Thiếu biến môi trường |
| 500 | `internal_error` | Lỗi máy chủ, xem log Vercel |

### Ví dụ (Node.js, chạy trên server)

```js
const BASE = 'https://wedding-zeta-dun.vercel.app/api/v1/weddings';

async function api(method, path = '', body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { Authorization: `Bearer ${process.env.WEDDING_API_KEY}`, 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw Object.assign(new Error(data.error.message), data.error);
  return data;
}

// files: [{ name: 'logo', contentType: 'image/png', data: Buffer }]
async function createWedding(content, files) {
  const { slug } = content;
  await api('POST', '', content);

  const { uploads } = await api('POST', `/${slug}/uploads`, {
    files: files.map((f) => ({ name: f.name, contentType: f.contentType, size: f.data.length })),
  });
  for (const upload of uploads) {
    const file = files.find((f) => f.name === upload.name);
    const res = await fetch(upload.url, { method: 'PUT', headers: upload.headers, body: file.data });
    if (!res.ok) throw new Error(`Tải ${upload.name} thất bại: ${res.status}`);
  }

  const { failed } = await api('POST', `/${slug}/process`);
  if (failed.length) throw new Error(`File lỗi: ${failed.map((f) => f.name).join(', ')}`);

  return api('POST', `/${slug}/publish`);
}
```
