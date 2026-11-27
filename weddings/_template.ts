import { DEFAULT_FONTS, DEFAULT_INVITATION_COLORS, DEFAULT_THEME_COLORS, weddingAssets } from './defaults';
import type { WeddingConfig, WeddingEvent } from './types';

// MẪU THIỆP — file này được `npm run wedding:new -- <slug>` sao chép thành weddings/<slug>.ts.
// Sửa các chỗ có ghi "TODO". Ảnh/nhạc/QR lấy tự động từ public/weddings/<slug>/
// sau khi chạy `npm run wedding:images -- <slug>`.
const assets = weddingAssets('__SLUG__');

// TODO: giờ và ngày (dùng chung cho cả 2 bên; tách riêng nếu 2 bên khác nhau)
const events: [WeddingEvent, WeddingEvent] = [
  { label: 'Tiệc thân mật vào hồi', time: '17h00 - 01/01/2026' },
  { label: 'Tổ chức hôn lễ vào hồi', time: '11h00 - 02/01/2026' },
];

const wedding: WeddingConfig = {
  slug: '__SLUG__',
  meta: {
    // TODO: tiêu đề + mô tả hiện khi gửi link qua Zalo/Facebook
    title: 'Lễ cưới của tụi mình',
    description:
      'Tụi mình rất vui được chia sẻ ngày trọng đại nhất trong cuộc đời. Hãy cùng tụi mình tạo nên những kỷ niệm đẹp nhất!',
    ogImage: assets.ogImage,
  },
  theme: {
    // Màu đầu tiên là màu nền mặc định của trang chủ
    colors: DEFAULT_THEME_COLORS,
  },
  fonts: DEFAULT_FONTS,
  music: {
    src: assets.music,
    volume: 0.5,
  },
  home: {
    heroTitle: 'Xin chào, Tụi mình sắp cưới rồi !',
    heroSubtitle: '(Bạn vui lòng kéo xuống nhé)',
    windowText: 'HÀNH TRÌNH BẮT ĐẦU',
    sectionTitle: 'HAPPY WEDDING',
    message: 'Mong rằng bạn sẽ là một phần trong ngày vui của tụi mình',
    viewMore: 'xem thêm',
  },
  invitation: {
    title: 'Happy Wedding',
    logo: assets.logo,
    background: assets.background,
    photos: assets.photos,
    giftMessage: ['Chạm vào bông hoa', 'để mừng cưới cho tụi mình nha.'],
    thankYou: 'Thank Youu!',
    scrollHint: 'Lướt xuống nha',
    colors: DEFAULT_INVITATION_COLORS,
  },
  groom: {
    fullName: 'Nguyễn Văn A', // TODO
    shortName: 'Văn A', // TODO
    portrait: assets.groomPortrait,
    nameColor: 'white',
    gift: { qrImage: assets.groomQr, accountName: 'Văn A' }, // TODO
    events,
    address: 'Thôn ..., Xã ..., Huyện ..., Tỉnh ...', // TODO: địa chỉ nhà trai
    mapUrl: 'https://maps.app.goo.gl/', // TODO: link Google Maps nhà trai
  },
  bride: {
    fullName: 'Trần Thị B', // TODO
    shortName: 'Thị B', // TODO
    portrait: assets.bridePortrait,
    nameColor: 'black',
    gift: { qrImage: assets.brideQr, accountName: 'Thị B' }, // TODO
    events,
    address: 'Thôn ..., Xã ..., Huyện ..., Tỉnh ...', // TODO: địa chỉ nhà gái
    mapUrl: 'https://maps.app.goo.gl/', // TODO: link Google Maps nhà gái
  },
};

export default wedding;
