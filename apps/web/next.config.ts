import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  redirects: async () => [
    {
      source: "/",
      destination: "/shop",
      permanent: false,
    },
  ],
  images: {
    remotePatterns: [
      // 範例商品圖，換成正式圖床（例如 R2）後加上對應網域
      { protocol: "https", hostname: "placehold.co" },
      { protocol: "https", hostname: "profile.line-scdn.net" },
    ],
  },
};

export default nextConfig;
