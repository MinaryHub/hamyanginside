import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE_URL } from "@/lib/site";
import { Suspense } from "react";
import ServiceWorker from "@/components/ServiceWorker";
import VisitTracker from "@/components/VisitTracker";


export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "함양 인사이드 — 함양군 공공데이터 지도",
  description:
    "흩어져 있는 함양군 공공데이터를 지도 한 장에 모았습니다. 날씨·미세먼지·버스·전기차 충전소·병원·약국·함양사랑상품권·도서관·인구 통계를 로그인 없이 확인하세요.",
  alternates: {
    canonical: "/",
  },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "함양 인사이드",
  },
  keywords: [
    "함양군",
    "함양",
    "함양 인사이드",
    "공공데이터",
    "함양 상림숲",
    "함양 버스 정류소",
    "함양사랑상품권",
    "함양 전기차 충전소",
    "함양 병원 약국",
    "함양 날씨 미세먼지",
  ],
  openGraph: {
    title: "함양 인사이드 — 함양군 공공데이터 지도",
    description:
      "날씨·미세먼지·버스·병원·전기차 충전소·함양사랑상품권·도서관을 로그인 없이 지도 한 장에.",
    url: SITE_URL,
    siteName: "함양 인사이드",
    locale: "ko_KR",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "함양 인사이드 — 흩어져 있는 함양군 공공데이터를 지도 한 장에",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "함양 인사이드 — 함양군 공공데이터 지도",
    description: "함양군 실시간 공공데이터를 로그인 없이 지도 한 장에",
    images: ["/og-image.png"],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // 확대를 막지 않는다. 글자를 키운 취지와 어긋나고, 저시력 이용자에게
  // 핀치 줌은 마지막 수단이다.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#edf3f9" },
    { media: "(prefers-color-scheme: dark)", color: "#070e1c" },
  ],
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "함양 인사이드",
  alternateName: "Hamyang Inside",
  url: SITE_URL,
  description:
    "경상남도 함양군의 날씨·미세먼지·버스·병원·약국·전기차 충전소·쉼터·도서관·함양사랑상품권·인구·산업 공공데이터를 지도 한 장에 모아 제공하는 군민 포털",
  applicationCategory: "UtilitiesApplication",
  operatingSystem: "All",
  inLanguage: "ko-KR",
  isAccessibleForFree: true,
  areaServed: {
    "@type": "AdministrativeArea",
    name: "함양군",
    addressRegion: "경상남도",
    addressCountry: "KR",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko">
      <body className="antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
        />
        {children}
        {/* 예전 사진 공유용 서비스워커를 걷어낸다 */}
        <ServiceWorker />
        {/* useSearchParams 를 쓰므로 Suspense 로 감싸야 정적 생성이 막히지 않는다 */}
        <Suspense fallback={null}>
          <VisitTracker />
        </Suspense>
      </body>
    </html>
  );
}
