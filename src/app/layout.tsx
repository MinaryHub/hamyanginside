import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SITE_URL } from "@/lib/site";
import { Suspense } from "react";
import ServiceWorker from "@/components/ServiceWorker";
import VisitTracker from "@/components/VisitTracker";


const googleVerification = process.env.GOOGLE_SITE_VERIFICATION?.trim();
const naverVerification = process.env.NAVER_SITE_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "함양 인사이드 — 지리산·함양 8경·3D 공공데이터 지도",
  description:
    "경상남도 함양군 지리산·산양삼·함양 8경(상림공원·남계서원·개평한옥마을·거연정·농월정·광풍루·용추폭포·칠선계곡·대봉산 모노레일·오도재) 정밀 3D 투어와 둘레길·5일장·실시간 버스·날씨·병원·인구 공공데이터를 로그인 없이 한 장의 지도로 확인하세요.",
  alternates: {
    canonical: "/",
    types: {
      "application/rss+xml": "/rss.xml",
    },
  },
  ...(googleVerification || naverVerification
    ? {
        verification: {
          ...(googleVerification ? { google: googleVerification } : {}),
          ...(naverVerification
            ? { other: { "naver-site-verification": naverVerification } }
            : {}),
        },
      }
    : {}),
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
    "함양 8경",
    "지리산",
    "산양삼",
    "상림공원",
    "남계서원",
    "개평한옥마을",
    "거연정",
    "농월정",
    "광풍루",
    "용추폭포",
    "칠선계곡",
    "대봉산 모노레일",
    "오도재",
    "지안재",
    "선비문화탐방로",
    "지리산 둘레길",
    "함양 5일장",
    "함양 버스",
    "함양사랑상품권",
    "함양 공공데이터",
  ],
  openGraph: {
    title: "함양 인사이드 — 지리산·함양 8경·3D 공공데이터 지도",
    description:
      "함양 8경·선비문화 정밀 3D 투어, 사계절 천년숲, 지리산 둘레길·산양삼·5일장·실시간 버스와 날씨를 로그인 없이 지도 한 장에.",
    url: SITE_URL,
    siteName: "함양 인사이드",
    locale: "ko_KR",
    type: "website",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "함양 인사이드 — 지리산·산양삼·함양 8경·선비문화 3D 공공데이터 지도",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "함양 인사이드 — 지리산·함양 8경·3D 공공데이터 지도",
    description:
      "함양 8경 정밀 3D 투어와 지리산·산양삼·5일장·실시간 공공데이터를 로그인 없이 한 장의 지도로.",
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
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: "함양 인사이드",
      alternateName: "Hamyang Inside",
      url: SITE_URL,
      inLanguage: "ko-KR",
      description:
        "경상남도 함양군 지리산·산양삼·함양 8경 정밀 3D 투어와 1읍·10면 생활·공공데이터 포털",
    },
    {
      "@type": "WebApplication",
      "@id": `${SITE_URL}/#webapp`,
      name: "함양 인사이드",
      alternateName: "Hamyang Inside",
      url: SITE_URL,
      isPartOf: { "@id": `${SITE_URL}/#website` },
      description:
        "경상남도 함양군의 함양 8경·선비문화 3D 투어, 둘레길·산양삼·5일장, 날씨·미세먼지·버스·병원·약국·전기차 충전소·쉼터·도서관·함양사랑상품권·인구 공공데이터를 지도 한 장에 모아 제공하는 포털",
      applicationCategory: "UtilitiesApplication",
      operatingSystem: "All",
      inLanguage: "ko-KR",
      isAccessibleForFree: true,
      image: `${SITE_URL}/og-image.png`,
      areaServed: {
        "@type": "AdministrativeArea",
        name: "함양군",
        addressRegion: "경상남도",
        addressCountry: "KR",
      },
    },
  ],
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
