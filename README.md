<div align="center">

# 함양 인사이드 (Hamyang Inside)

**경상남도 함양군의 모든 공공데이터와 지리산·상림숲 풍경을 입체 3D 지도 한 장에**

회원가입·로그인·광고 없이 누구나 열람할 수 있는 함양군 실시간 3D 공공데이터 지도입니다.  
화면의 모든 수치와 상태는 공공기관이 공개한 실시간 API와 공식 통계(미연동 시 Open-Meteo · Google News RSS · Overture Maps 등 공개 대체 소스)에서 옵니다.

</div>

---

## 주요 기능

### 1. 3D WebGL 디지털 트윈 지도 (`MapLibre GL`)
- **함양 전역 정밀 3D 건축물**: Overture Maps 기반 건물 형상(8,014동)·층수·실제 높이를 내장하고, **낮·노을**에는 용도별 자동 생성 외벽을, **야경**에는 창문 불빛·가로등·원경 불빛을 입힙니다.
- **디지털 트윈 모드**: 청록빛 발광 건축 매스와 간선도로·실시간 소통 빛줄기가 흐르는 디지털 트윈 뷰를 지원합니다.
- **지리산·덕유산·남계서원·상림숲 입체 지형**: 3D 고도(DEM)와 산악 음영(Hillshade), 함양군 1읍 10면 경계 바깥을 감쇠하는 원경 안개로 함양군의 지형과 경계를 또렷이 보여줍니다. (**2D 평면 지도(카카오맵 / OpenStreetMap 폴백)**로 언제든 전환할 수 있습니다.)

### 2. 실시간 기상 · 대기 · 해와 달 천문 동기화
- **함양군 전용 기상 캔버스**: 기상청 실황·예보(또는 Open-Meteo)를 기반으로 함양군 경계 **내부에만** 구름·구름 그림자·풍향/풍속 유선(스트림라인)·비·눈을 그립니다.
- **기온·습도·바람·대기 통합 확인**: 우상단 요약바와 모바일 상단 칩에 실시간 기온·상대습도(`💧`)·풍향/풍속·미세먼지 등급을 상시 표시하며, 날씨 패널에서는 **상대습도 원형 게이지(쾌적도·이슬점)**, **풍향 컴퍼스**, **시간별 예상 습도·강수확률**을 제공합니다.
- **해(태양) & 달 실시간 시각화**: 외부 API 없이 함양군청 좌표(`35.5205°N, 127.7252°E`) 기준 태양·달 위치를 계산해 3D 광원(`anchor: "map"`), 건물 그림자, 산악 음영을 일조 방향에 실시간 연동하며, **정밀 달 위상 디스크**와 달빛 대기 번짐을 표시합니다.

### 3. 실시간 대중교통 · 상공 항공기 · 도로 소통
- **함양군 정류소 · TAGO 3D 버스**: Overture Maps 내장 정류소·터미널(23곳) 및 국토교통부 TAGO (`cityCode=38380`) 연동으로 실시간 도착 정보와 정류소 즐겨찾기(`⭐`), 도착 임계 알림(`🔔`)을 지원합니다.
- **함양 상공 실시간 항공기**: 공개 ADS-B 피드(`adsb.lol` · `adsb.fi`)로 함양 상공 통과 및 인근 접근 항로의 항공기 고도·속도·항적을 3D 아이콘으로 표시합니다.
- **도로 소통·돌발·CCTV·충전소**: 국토교통부 ITS 실시간 교통량(통영대전고속도로·광주대구고속도로·국도3호선/24호선 등)·사고/공사·고속도로 CCTV와 한국환경공단 전기차 충전소 잔여 기기를 지도에서 바로 확인합니다.

### 4. 생활 · 의료 · 인구 변화 · 지역 뉴스
- **의료·안전**: 인근 응급실 실시간 가용병상(거창·진주·남원 등 권역 포함), 지금 문 연 병원·약국 및 요일별 진료시간, 계절 쉼터를 안내합니다.
- **생활·교육·지역화폐**: 음식점·카페·마트·관공서·공공도서관(Overture · `library.kr`)·공원·공중화장실·방범 CCTV·학교 기본정보/급식(NEIS 경남 `S10`)·쓰레기 배출 안내·함양사랑상품권(Chak) 가맹점 안내를 한 번에 찾습니다.
- **함양 정보 & 함양의 변화**: 연도별 인구·세대·연령대·읍면별·산업 추이 그래프 및 행정 연혁(`HistoryPanel`), 1읍 10면(11개 읍·면) 생활 인프라 비교, 등록 공장 분포를 확인합니다.
- **뉴스·생활소식**: 네이버 지역 뉴스(미입력 시 Google News RSS `함양군` · `hygn.go.kr`) 소식을 기본 사이드 패널에서 바로 읽을 수 있습니다.

### 5. 탐색 편의 기능
- **통합 검색 & 명소 바로가기**: 정류소·CCTV·병원·충전소·장소 검색 및 `함양 전체 / 함양읍·군청 / 상림공원 / 안의면 / 서상·남덕유 / 마천·지리산` 카메라 프리셋 이동
- **키보드 3D 네비게이션**: `W / A / S / D`(한글 자판 `ㅈ / ㅁ / ㄴ / ㅇ` 호환) 평행 이동, `Shift` 고속 이동, `Q / E` 시점 회전
- **시점·필터·URL 공유**: `0° / 42° / 52° / 62°` 시점 전환, 정북 정렬, 다중 필터 바, 현재 화면 상태 URL 공유

---

## 공공데이터 출처 및 갱신 주기

전체 데이터 목록과 제공 기관은 서비스 내 **`/opendata`** (`src/lib/datasets.ts`), 외부 API·DB 실시간 점검 상태는 **`/status`** (`/api/health`)에서 확인할 수 있습니다.

| 분야 | 제공 데이터 | 주요 출처 | 클라이언트 갱신 주기 |
| --- | --- | --- | --- |
| **기상 · 대기** | 초단기실황(기온·습도·풍향/풍속)·단기예보·기상특보·미세먼지/예보·쉼터 | 기상청, 에어코리아, 행안부 SafetyData (폴백: Open-Meteo) | 10분 |
| **버스 · 교통** | 함양 정류소·노선 도착/위치 정보 | 국토교통부 TAGO (`cityCode=38380`), Overture Maps | 15~30초 |
| **항공 · 도로** | 함양 상공 항공기(ADS-B), 고속도로 소통·돌발·CCTV, 전기차 충전소, 주차장 | adsb.lol / adsb.fi, 국토부 ITS, 한국환경공단, 행안부 | 항공기 10초 · 교통/응급 90초 · EV 3분 |
| **의료** | 인근 권역 응급실 실시간 가용병상, 진료 중인 병·의원 및 약국·요일별 운영시간 | 국립중앙의료원 (NMC) | 응급 90초 · 병의원 10분 |
| **생활 · 교육** | 음식점·카페·마트·도서관·함양사랑상품권·학교/급식·공원·화장실·방범CCTV | 카카오 로컬, 나이스(NEIS `S10`), 행안부, Overture Maps | 6~12시간 / 스냅샷 |
| **소식 · 통계** | 지역 뉴스, 군정·행사 소식, 연도별 인구·산업 변화, 함양군 공장 현황 | 네이버 검색 / Google News RSS, 행안부 주민등록통계, ODCloud | 뉴스·공지 5분 · 통계 스냅샷 |

---

## 기술 스택

- **프레임워크**: Next.js 16.3 (`App Router`, Turbopack), React 19, TypeScript 5
- **스타일링**: Tailwind CSS v4, Pretendard 가변 서브셋 폰트, 글래스모피즘 디자인 토큰(`src/app/globals.css`)
- **지도 · 시각화**: MapLibre GL (WebGL 3D, DEM, 커스텀 GeoJSON/Canvas 레이어), Kakao Maps SDK + Leaflet/OSM (2D 모드 및 폴백), Custom SVG 차트
- **데이터 패칭 · 캐시**: SWR (전역 중복 억제·탭 숨김 시 자동 중지), Neon Serverless Postgres (`shared_cache`, 교통·CCTV·공장 좌표·방문 통계)

---

## 빠른 시작

```bash
npm install
cp .env.example .env.local   # 필요한 API 키 입력 (선택)
npm run dev                  # http://localhost:3000
```

> **API 키가 없어도 앱을 바로 실행하고 탐색할 수 있습니다.**  
> 3D 지도(OpenFreeMap + 내장 Overture 3D 건물·도로), 실시간 해·달 천문 계산, 함양 상공 항공기(ADS-B), Open-Meteo 기상·대기, Google News RSS 지역 뉴스·소식, Overture Maps 장소 검색 및 함양 인구·변화 통계는 별도 키 없이 동작하며, 키가 비어 있는 영역은 연동 안내를 표시합니다.

### 주요 스크립트

```bash
npm run dev              # 개발 서버 실행
npm run build            # 프로덕션 빌드
npm run lint             # ESLint 검사
npm run verify:geo       # 함양군·1읍 10면 경계 및 인구 데이터 무결성 검증
```

---

## 환경변수 (`.env.example`)

| 환경변수 | 발급처 | 용도 |
| --- | --- | --- |
| `KMA_SERVICE_KEY` | [data.go.kr](https://www.data.go.kr) (기상청 단기예보·특보) | 날씨·습도·바람 (미입력 시 Open-Meteo 폴백) |
| `AIRKOREA_SERVICE_KEY` | data.go.kr (에어코리아 대기오염정보) | 미세먼지·초미세먼지 (미입력 시 Open-Meteo 폴백) |
| `EMERGENCY_SERVICE_KEY` | data.go.kr (국립중앙의료원) | 응급실 병상·진료 중인 병원·약국 |
| `FACTORY_SERVICE_KEY` | data.go.kr (함양군 공장 현황 ODCloud) | 제조업 현황·공장 마커 (미입력 시 정적 스냅샷) |
| `EV_CHARGER_SERVICE_KEY` | data.go.kr (한국환경공단 충전소 정보) | 전기차 충전소 실시간 상태 |
| `LIBRARY_SERVICE_KEY` | data.go.kr (전국도서관표준데이터) | 공공도서관 정보 (미입력 시 Overture 폴백) |
| `TAGO_SERVICE_KEY` | data.go.kr (국토교통부 TAGO `38380`) | 함양군 버스 정류소·도착·실시간 위치 |
| `LOCAL_CURRENCY_API_KEY` | 한국조폐공사 Chak / 공용 포털 | 함양사랑상품권 가맹점 |
| `SAFETY_DATA_KEY` | [safetydata.go.kr](https://www.safetydata.go.kr) (`DSSP-IF-10941`) | 한파·무더위·지진 쉼터 |
| `ITS_API_KEY` | [openapi.its.go.kr](https://openapi.its.go.kr) | 도로 돌발·소통정보·고속도로 CCTV 영상 |
| `NEIS_API_KEY` | [open.neis.go.kr](https://open.neis.go.kr) | 학교 기본정보·학급 수·급식 (`S10` 경남) |
| `NAVER_CLIENT_ID` / `NAVER_CLIENT_SECRET` | [developers.naver.com](https://developers.naver.com) | 함양 지역 뉴스·소식 검색 (미입력 시 Google RSS) |
| `NEXT_PUBLIC_KAKAO_JS_KEY` / `KAKAO_REST_KEY` | [developers.kakao.com](https://developers.kakao.com) | 2D 카카오맵(미입력 시 Leaflet/OSM) · 카카오 장소 검색 |
| `DATABASE_URL` | [neon.tech](https://neon.tech) Postgres | 공용 응답 캐시(`shared_cache`), 방문자 수 |
| `STATS_TOKEN` | 임의 문자열 (선택) | 비공개 접속 통계 페이지(`/stats/<토큰>`) 활성화 |
| `PUBLIC_URL` | (선택) | 정본 URL (`canonical`, `og:url`, `sitemap`) |

모든 외부 공공 API는 **서버 Route Handler(`src/app/api/*`)** 에서만 호출되며, 클라이언트 번들에 시크릿이 노출되지 않습니다.

---

## 프로젝트 구조

```text
hamyanginside/
├─ public/
│  ├─ geo/                     # 함양 Overture 3D 건물 · 버스 노선 GeoJSON
│  └─ maplibre-gl-worker.mjs   # Next.js 번들 호환 MapLibre 워커
├─ scripts/                    # 지리 검증(verify-geo) 및 정적 데이터 수집 스크립트
└─ src/
   ├─ app/
   │  ├─ page.tsx              # SSR 초기 대중교통 캐시 프리로드 진입점
   │  ├─ layout.tsx            # SEO(OG/JSON-LD) · PWA 매니페스트 · 뷰포트 설정
   │  ├─ globals.css           # 디지털 트윈 글래스 토큰 · Pretendard 타이포그래피
   │  ├─ opendata/             # 공공데이터 출처·갱신주기 안내 페이지
   │  ├─ status/               # 외부 API·DB 연동 상태 실시간 진단 페이지
   │  ├─ stats/[token]/        # 비공개 접속 통계 페이지
   │  └─ api/                  # 공공데이터 프록시·캐시·수집 Route Handlers
   ├─ components/
   │  ├─ Dashboard.tsx         # 통합 검색·필터·시트·사이드카드·폴링 오케스트레이션
   │  ├─ Map3D.tsx             # MapLibre 3D 지형·건물·차량/항공기·실시간 해/달 광원·WASD
   │  ├─ HamyangWeatherOverlay.tsx # 함양 경계 클리핑 구름·바람·비/눈·달 위상·햇살 캔버스
   │  ├─ KakaoMap.tsx          # 2D 카카오맵 & OpenStreetMap 폴백
   │  ├─ UnifiedSearchBar.tsx  # 통합 검색 · 카메라 프리셋
   │  ├─ QuickLayerBar.tsx     # 다중 필터 & 읍·면 3D 지표 전환
   │  ├─ LayerControl3D.tsx    # 3D/2D · 레이어 · 조명(낮/노을/야경/트윈) · 화질 설정
   │  ├─ SummaryStrip.tsx      # 우상단 실시간 기온·습도·풍향·항공기·대기·사고 요약바
   │  ├─ charts/TrendCharts.tsx # 연도별 추이 SVG 라인·컬럼 차트
   │  └─ panels/               # 날씨·공기·의료·교통·함양의 변화·인구·뉴스 정보 패널
   └─ lib/                     # 천문(astronomy), 외벽(facades), 야경(nightCity), 버스물리(busCalibration),
                               # 비행기(flights), 습도/바람, 공용 DB 캐시(sharedCache) 등 핵심 모듈
```

