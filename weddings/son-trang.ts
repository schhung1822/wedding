import { DEFAULT_FONTS, DEFAULT_INVITATION_COLORS, DEFAULT_THEME_COLORS, weddingAssets } from './defaults';
import type { WeddingConfig, WeddingEvent } from './types';

// Đám cưới mặc định — hiển thị ở trang gốc /, /groom, /bride (và cả /son-trang).
const assets = weddingAssets('son-trang');

const events: [WeddingEvent, WeddingEvent] = [
  { label: 'Tiệc thân mật vào hồi', time: '17h00 - 13/07/2025' },
  { label: 'Tổ chức hôn lễ vào hồi', time: '11h00 - 14/07/2025' },
];

const wedding: WeddingConfig = {
  slug: 'son-trang',
  meta: {
    title: 'Lễ cưới của tụi mình',
    description:
      'Tụi mình rất vui được chia sẻ ngày trọng đại nhất trong cuộc đời. Hãy cùng tụi mình tạo nên những kỷ niệm đẹp nhất!',
    ogImage: '/opengraph-image.png',
  },
  theme: {
    colors: DEFAULT_THEME_COLORS,
  },
  fonts: DEFAULT_FONTS,
  music: {
    src: '/audio/tatnuocdaudinh.mp3',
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
    fullName: 'Ngô Hồng Sơn',
    shortName: 'Hồng Sơn',
    portrait: assets.groomPortrait,
    nameColor: 'white',
    gift: { qrImage: '/qrcode-forever.png', accountName: 'Hồng Sơn' },
    events,
    address: 'Thôn Châu Lỗ, Xã Mai Đình, Huyện Hiệp Hoà, Tỉnh Bắc Giang',
    mapUrl: 'https://maps.app.goo.gl/a1N6Auntpp1bmXGV7',
  },
  bride: {
    fullName: 'Bùi Thu Trang',
    shortName: 'Thu Trang',
    portrait: assets.bridePortrait,
    nameColor: 'black',
    gift: { qrImage: '/qrcode-forever.png', accountName: 'Thu Trang' },
    events,
    address: 'Thôn Bách Nhẫn, Xã Mai trung, Huyện Hiệp Hoà, Tỉnh Bắc Giang',
    mapUrl: 'https://maps.app.goo.gl/NnjenWecVAneT86dA',
  },
};

export default wedding;
