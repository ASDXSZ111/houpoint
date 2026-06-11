import type { Metadata, Viewport } from "next";
import "./globals.css";

const siteTitle = "热浪榜 - 中文互联网实时热点排行";
const siteDescription = "聚合微博、知乎、百度、B站等平台实时热点。";

export const metadata: Metadata = {
  title: siteTitle,
  description: siteDescription,
  applicationName: "热浪榜",
  keywords: ["热浪榜", "中文热榜", "实时热点", "微博热搜", "知乎热榜", "百度热搜", "B站热门"],
  authors: [{ name: "热浪榜" }],
  creator: "热浪榜",
  publisher: "热浪榜",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
    apple: "/favicon.svg"
  },
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    siteName: "热浪榜",
    locale: "zh_CN",
    type: "website"
  },
  twitter: {
    card: "summary",
    title: siteTitle,
    description: siteDescription
  }
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f5f7" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0d0f" }
  ]
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
