import { GoogleAnalytics } from "@next/third-parties/google";
import type { Metadata, Viewport } from "next";
import localFont from 'next/font/local';
import "./globals.css";
import { SITE_URL } from "@/weddings";

const soriaFont = localFont({
  src: "../public/soria-font.ttf",
  variable: "--font-soria",
});

const vercettiFont = localFont({
  src: "../public/Vercetti-Regular.woff",
  variable: "--font-vercetti",
});

// Tiêu đề, mô tả và ảnh xem trước của từng đám cưới nằm trong weddings/<slug>.ts (meta),
// mỗi trang tự đặt qua buildWeddingMetadata(). Ở đây chỉ giữ phần dùng chung.
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  keywords: "lễ cưới, đám cưới, wedding, thiệp cưới online, lễ thành hôn, kỷ niệm đám cưới, tiệc cưới",
  authors: [{ name: "Cô dâu & Chú rể" }],
  creator: "Wedding Couple",
  publisher: "Wedding Website",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  verification: {
    google: "GsRYY-ivL0F_VKkfs5KAeToliqz0gCrRAJKKmFkAxBA",
  },
};

export const viewport: Viewport = {
  themeColor: "#000000",
  initialScale: 1,
  minimumScale: 1,
  maximumScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className="overscroll-y-none">
      <body
        className={`${soriaFont.variable} ${vercettiFont.variable} font-sans antialiased`}
      >
        {children}
      </body>
      <GoogleAnalytics gaId={'G-7WD4HM3XRE'}/>
    </html>
  );
}