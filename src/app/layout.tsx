import type { Metadata, Viewport } from "next";
import { APP_CONFIG } from "@/lib/appConfig";
import { AppStoreProvider } from "@/context/AppStoreContext";
import { PwaRegistrar } from "@/components/PwaRegistrar";
import { PullToRefresh } from "@/components/PullToRefresh";
import "./globals.css";

export const metadata: Metadata = {
  title: APP_CONFIG.defaultAppName,
  description:
    "Ứng dụng giúp bố mẹ dạy con quản lý tiền qua việc nhà, tích xu và theo dõi lộ trình mua đồ.",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: APP_CONFIG.shortName,
  },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/icons/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F7F9F4",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-dvh bg-[#EFF3EA] text-[#1E3D13] antialiased">
        <AppStoreProvider>
          <PwaRegistrar />
          <div className="relative mx-auto min-h-dvh w-full max-w-[430px] bg-[#F7F9F4] sm:my-4 sm:min-h-[calc(100dvh-2rem)] sm:rounded-[38px] sm:border sm:border-[#DCE6D5] sm:shadow-[0_22px_60px_-24px_rgba(30,61,19,0.22)] overflow-x-clip">
            <PullToRefresh>{children}</PullToRefresh>
          </div>
        </AppStoreProvider>
      </body>
    </html>
  );
}
