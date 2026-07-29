import type { Metadata } from "next";
import { headers } from "next/headers";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ??
    requestHeaders.get("host") ??
    "mie-map.chatgpt.site";
  const protocol =
    requestHeaders.get("x-forwarded-proto") ??
    (host.startsWith("localhost") ? "http" : "https");
  const origin = `${protocol}://${host}`;
  const title = "みえマプ | ベビーカーで迷わない施設ナビ";
  const description =
    "屋外2D地図と屋内3Dマップをつなぎ、階段を避けた移動を案内するスマートフォン向けナビゲーション。";

  return {
    metadataBase: new URL(origin),
    title: {
      default: title,
      template: "%s | みえマプ",
    },
    description,
    applicationName: "みえマプ",
    manifest: "/manifest.webmanifest",
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: "みえマプ",
    },
    formatDetection: {
      telephone: false,
    },
    icons: {
      icon: "/favicon.svg",
      shortcut: "/favicon.svg",
      apple: "/favicon.svg",
    },
    openGraph: {
      type: "website",
      locale: "ja_JP",
      url: origin,
      siteName: "みえマプ",
      title,
      description,
      images: [
        {
          url: `${origin}/og.png`,
          width: 1728,
          height: 910,
          alt: "みえマプ — 屋外から屋内まで、迷わずつなぐ。",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${origin}/og.png`],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body>{children}</body>
    </html>
  );
}
