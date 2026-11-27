/**
 * Cấu trúc dữ liệu của 1 thiệp cưới.
 * Mỗi đám cưới là 1 file trong thư mục weddings/ (xem weddings/son-trang.ts làm ví dụ).
 * Mọi đường dẫn ảnh/nhạc/font đều tính từ thư mục public/ và bắt đầu bằng "/".
 */

/** Ảnh có 2 bản: bản nhỏ cho điện thoại, bản lớn cho máy tính (màn hình >= 768px). */
export interface ResponsiveImage {
  mobile: string;
  desktop: string;
}

/** Một mốc thời gian hiển thị ở phần 3 của thiệp (VD: "Tổ chức hôn lễ vào hồi" / "11h00 - 14/07/2025"). */
export interface WeddingEvent {
  label: string;
  time: string;
}

/** Màu sắc của trang thiệp (/groom và /bride). */
export interface InvitationColors {
  /** Nền khung vòm ở phần 1 và phần 3. */
  card: string;
  /** Nền khung vòm ở phần 2 (phần có bông hoa mừng cưới). */
  giftCard: string;
  /** Màu nhấn: nút bản đồ ở phần 3. */
  accent: string;
  /** Cánh hoa lớn phía ngoài của bông hoa mừng cưới. */
  flowerOuter: string;
  /** Cánh hoa nhỏ phía trong của bông hoa mừng cưới. */
  flowerInner: string;
}

/** Nội dung dùng chung cho 2 trang thiệp nhà trai (/groom) và nhà gái (/bride). */
export interface InvitationConfig {
  /** Tiêu đề lớn ở đầu trang (máy tính). */
  title: string;
  /** Logo/monogram trong khung vòm phần 1. */
  logo: string;
  /** Ảnh nền (đã làm trắng đen + mờ sẵn bằng script tối ưu ảnh). */
  background: ResponsiveImage;
  /** Ảnh cặp đôi đã tách nền (PNG trong suốt) cho 3 phần của thiệp. */
  photos: [ResponsiveImage, ResponsiveImage, ResponsiveImage];
  /** Lời nhắn ở phần 2, mỗi phần tử là 1 dòng. */
  giftMessage: string[];
  /** Dòng chữ ký tay dưới lời nhắn phần 2. */
  thankYou: string;
  /** Chữ gợi ý cuộn ở cuối trang. */
  scrollHint: string;
  colors: InvitationColors;
}

/** Ghi đè riêng cho trang nhà trai hoặc nhà gái (để trống nếu 2 trang giống nhau). */
export type InvitationOverrides = Partial<Omit<InvitationConfig, 'colors'>> & {
  colors?: Partial<InvitationColors>;
};

/** Thông tin của 1 bên (chú rể/nhà trai hoặc cô dâu/nhà gái). */
export interface WeddingSide {
  /** Tên đầy đủ, hiện trên ảnh ở trang chủ 3D. */
  fullName: string;
  /** Tên ngắn, hiện trên thiệp và trên mã QR mừng cưới. */
  shortName: string;
  /** Ảnh dọc ở trang chủ 3D (khung trái = chú rể, khung phải = cô dâu). */
  portrait: string;
  /** Màu chữ tên đè lên ảnh dọc ở trang chủ (chọn màu tương phản với ảnh). */
  nameColor: string;
  /** Mã QR chuyển khoản mừng cưới, hiện khi khách chạm vào bông hoa. */
  gift: {
    qrImage: string;
    accountName: string;
  };
  /** 2 mốc thời gian ở phần 3 (bên trái, bên phải). */
  events: [WeddingEvent, WeddingEvent];
  /** Địa chỉ tổ chức. */
  address: string;
  /** Link Google Maps, mở khi khách chạm vào khung bản đồ. */
  mapUrl: string;
  /** Ghi đè nội dung/ảnh/màu thiệp chỉ cho bên này (không bắt buộc). */
  invitation?: InvitationOverrides;
}

/** Chữ trên trang chủ 3D. */
export interface HomeConfig {
  heroTitle: string;
  heroSubtitle: string;
  /** Chữ in trên khung cửa sổ 3D. */
  windowText: string;
  /** Tiêu đề chạy từng chữ ở phần ảnh cô dâu chú rể (nên viết HOA). */
  sectionTitle: string;
  /** Lời nhắn dưới 2 ảnh (chỉ hiện trên điện thoại). */
  message: string;
  /** Chữ "xem thêm" trên ảnh (chỉ hiện trên điện thoại). */
  viewMore: string;
}

/** Font chữ (file .otf/.ttf/.woff trong public/, phải hỗ trợ tiếng Việt). */
export interface WeddingFonts {
  /** Tiêu đề và chữ thường: lời chào trang chủ, tên trên ảnh, nội dung thiệp. */
  display: string;
  /** Chữ viết tay: tên cô dâu chú rể trên thiệp, tên trên mã QR. */
  script: string;
  /** Dòng phụ dưới lời chào trang chủ. */
  accent: string;
  /** Chữ trang trí 3D: tiêu đề phần ảnh và chữ trên khung cửa sổ. */
  decorative: string;
}

export interface WeddingConfig {
  /** Tên đường dẫn: thiệp sẽ ở /<slug>, /<slug>/groom, /<slug>/bride. Chỉ dùng a-z, 0-9 và dấu "-". */
  slug: string;
  /** Tiêu đề, mô tả và ảnh xem trước khi gửi link qua Zalo/Facebook/Messenger. */
  meta: {
    title: string;
    description: string;
    /** Ảnh xem trước, nên 1200x630. */
    ogImage: string;
  };
  /** Màu nền trang chủ. Màu đầu tiên là mặc định, nút đổi màu sẽ lần lượt chuyển qua các màu còn lại. */
  theme: {
    colors: string[];
  };
  fonts: WeddingFonts;
  /** Nhạc nền trang chủ (mp3). */
  music: {
    src: string;
    /** Âm lượng 0 → 1. */
    volume: number;
  };
  home: HomeConfig;
  invitation: InvitationConfig;
  groom: WeddingSide;
  bride: WeddingSide;
}

export type SideKey = 'groom' | 'bride';
