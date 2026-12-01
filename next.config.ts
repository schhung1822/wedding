import type { NextConfig } from "next";

// Cho phép next/image tải ảnh của thiệp tạo qua API từ bucket R2 công khai
const r2PublicUrl = process.env.R2_PUBLIC_URL ? new URL(process.env.R2_PUBLIC_URL) : null;

const nextConfig: NextConfig = {
  /* config options here */
  // skip strict mode
  reactStrictMode: false,
  images: {
    remotePatterns: r2PublicUrl
      ? [
          {
            protocol: r2PublicUrl.protocol === "http:" ? "http" : "https",
            hostname: r2PublicUrl.hostname,
            port: r2PublicUrl.port,
            // pathname của địa chỉ không có thư mục con là "/", bỏ dấu "/" cuối để không bị "//"
            pathname: `${r2PublicUrl.pathname.replace(/[/]+$/, "")}/weddings/**`,
          },
        ]
      : [],
  },
  env: {
    googleAnalyticsId: process.env.NODE_ENV === "production" ? process.env.GA_MEASUREMENT_ID : "",
  }
};

export default nextConfig;
