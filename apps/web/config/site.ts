export const siteConfig = {
  appName: "Beybladeluan",
  description: "LINE 即入口：線上選購、估價詢問、訂單查詢。",
  apiUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001/api/v1",
  env: process.env.NEXT_PUBLIC_ENV || "development",
  liffId: process.env.NEXT_PUBLIC_LIFF_ID || "",
};
