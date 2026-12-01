// Kiểm tra dữ liệu mà webapp bên ngoài gửi vào API.
// Các giá trị này được đưa thẳng lên trang thiệp (CSS, link mở tab mới) nên phải kiểm tra chặt.
// Đường dẫn ảnh/nhạc/font KHÔNG nhận từ API: ảnh và nhạc đi qua bước tải lên, font dùng mặc định.
import { z } from 'zod';

const text = (max: number) => z.string().trim().min(1).max(max);

/** Màu dạng "#rgb", "#rrggbb" hoặc tên màu CSS ("white"). */
const color = z
  .string()
  .regex(/^(#(?:[0-9a-f]{3}|[0-9a-f]{6})|[a-z]{3,30})$/i, 'Màu phải có dạng "#rrggbb", "#rgb" hoặc tên màu CSS.');

/** Chỉ cho phép https để chặn link kiểu "javascript:". */
const httpsUrl = z
  .string()
  .max(1000)
  .refine((value) => {
    try {
      return new URL(value).protocol === 'https:';
    } catch {
      return false;
    }
  }, 'Phải là link bắt đầu bằng https://');

const event = z.strictObject({ label: text(80), time: text(80) });
const events = z.tuple([event, event]);
const giftMessage = z.array(text(120)).min(1).max(5);

const invitationColors = z
  .strictObject({ card: color, giftCard: color, accent: color, flowerOuter: color, flowerInner: color })
  .partial();

const invitationText = z.strictObject({
  title: text(60).optional(),
  giftMessage: giftMessage.optional(),
  thankYou: text(60).optional(),
  scrollHint: text(60).optional(),
  colors: invitationColors.optional(),
});

const side = z.strictObject({
  fullName: text(60).optional(),
  shortName: text(30).optional(),
  nameColor: color.optional(),
  gift: z.strictObject({ accountName: text(60).optional() }).optional(),
  events: events.optional(),
  address: text(200).optional(),
  mapUrl: httpsUrl.optional(),
  invitation: invitationText.optional(),
});

export const weddingContentSchema = z.strictObject({
  meta: z.strictObject({ title: text(120).optional(), description: text(300).optional() }).optional(),
  theme: z.strictObject({ colors: z.array(color).min(1).max(8).optional() }).optional(),
  music: z.strictObject({ volume: z.number().min(0).max(1).optional() }).optional(),
  home: z
    .strictObject({
      heroTitle: text(80),
      heroSubtitle: text(80),
      windowText: text(40),
      sectionTitle: text(40),
      message: text(200),
      viewMore: text(30),
    })
    .partial()
    .optional(),
  invitation: invitationText.optional(),
  /** Giờ dùng chung cho 2 bên. Bên nào có "events" riêng thì lấy của bên đó. */
  events: events.optional(),
  groom: side.optional(),
  bride: side.optional(),
});

export type WeddingContent = z.infer<typeof weddingContentSchema>;
