import type { Metadata, Viewport } from "next";
import Script from "next/script";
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
    { media: "(prefers-color-scheme: light)", color: "#F8FEFF" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0d0f" }
  ]
};

const themeInitScript = `
(() => {
  try {
    const savedTheme = localStorage.getItem("relangbang-theme");
    const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const theme = savedTheme === "light" || savedTheme === "dark" ? savedTheme : prefersDark ? "dark" : "light";
    document.documentElement.classList.toggle("dark", theme === "dark");
    document.documentElement.style.colorScheme = theme;
  } catch {
    document.documentElement.classList.add("dark");
    document.documentElement.style.colorScheme = "dark";
  }
})();
`;

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <Script id="theme-init" strategy="beforeInteractive">
        {themeInitScript}
      </Script>
      <body>{children}</body>
    </html>
  );
}
