import type { ModeId } from "./modes";

/**
 * 이 서비스가 보여주는 공공·개방 데이터 목록.
 */
export interface Dataset {
  id: string;
  name: string;
  /** 제공 기관 */
  provider: string;
  /** 원본을 찾아볼 수 있는 곳 */
  link: string;
  /** 얼마나 자주 새로 받는가 */
  refresh: string;
  /** 이 서비스에서 무엇을 보여주는가 */
  shows: string;
  /** 지도에서 바로 볼 수 있는 모드. 없으면 상단 요약줄에서 연다 */
  mode?: ModeId;
  /** 실시간(주기적 조회) 인가, 저장소에 굳혀 둔 스냅샷인가 */
  kind: "live" | "snapshot";
}

export interface DatasetGroup {
  title: string;
  emoji: string;
  items: Dataset[];
}

function dataGoKr(keyword: string): string {
  return `https://www.data.go.kr/tcs/dss/selectDataSetList.do?keyword=${encodeURIComponent(keyword)}`;
}

export const DATASET_GROUPS: DatasetGroup[] = [
  {
    title: "날씨 · 환경",
    emoji: "🌤️",
    items: [
      {
        id: "kma-forecast",
        name: "단기예보 · 초단기실황 (폴백: Open-Meteo)",
        provider: "기상청 · Open-Meteo",
        link: dataGoKr("기상청_단기예보 조회서비스"),
        refresh: "10분",
        shows: "함양군청 격자(74, 82) 기온·습도·풍향/풍속·강수와 시간대별 예보",
        mode: "weather",
        kind: "live",
      },
      {
        id: "kma-alerts",
        name: "기상특보",
        provider: "기상청 (부산지방기상청 관할)",
        link: dataGoKr("기상청_기상특보 조회서비스"),
        refresh: "10분",
        shows: "함양군에 발효 중인 호우·폭염·한파·대설 특보",
        mode: "weather",
        kind: "live",
      },
      {
        id: "airkorea",
        name: "대기오염정보 (폴백: Open-Meteo 대기질)",
        provider: "한국환경공단 에어코리아 · Open-Meteo",
        link: dataGoKr("한국환경공단_에어코리아_대기오염정보"),
        refresh: "10분",
        shows: "함양읍 측정소 미세먼지·초미세먼지·오존·이산화질소",
        mode: "weather",
        kind: "live",
      },
      {
        id: "airkorea-forecast",
        name: "대기질 예보통보 (경남 권역)",
        provider: "한국환경공단 에어코리아",
        link: dataGoKr("한국환경공단_에어코리아_대기오염정보"),
        refresh: "하루 4번 발표",
        shows: "오늘·내일 경남 권역 미세먼지·초미세먼지 예보 등급",
        mode: "weather",
        kind: "live",
      },
      {
        id: "shelters",
        name: "무더위 · 한파 쉼터",
        provider: "행정안전부 재난안전데이터공유플랫폼",
        link: "https://www.safetydata.go.kr",
        refresh: "6시간",
        shows: "함양군 무더위쉼터·한파쉼터·지진옥외대피장소 위치와 수용인원",
        mode: "weather",
        kind: "live",
      },
    ],
  },
  {
    title: "교통",
    emoji: "🚌",
    items: [
      {
        id: "tago-stations",
        name: "TAGO 버스정류소 · 도착 · 위치 (cityCode=38380)",
        provider: "국토교통부",
        link: dataGoKr("국토교통부_(TAGO)_버스위치정보"),
        refresh: "25초 / 하루",
        shows: "함양군 정류소·터미널 위치, 농어촌·시외버스 도착 예정 및 실시간 위치",
        mode: "transit",
        kind: "live",
      },
      {
        id: "its-events",
        name: "돌발상황 · 소통정보",
        provider: "국토교통부 국가교통정보센터(ITS)",
        link: "https://www.its.go.kr/opendata/",
        refresh: "5분 (DB 캐시)",
        shows: "통영대전·광주대구고속도로 및 국도 소통 속도와 사고·공사 안내",
        mode: "transit",
        kind: "live",
      },
      {
        id: "its-cctv",
        name: "도로 CCTV 영상",
        provider: "국토교통부 국가교통정보센터(ITS)",
        link: "https://www.its.go.kr/opendata/",
        refresh: "10초 (영상 요청 시)",
        shows: "함양군 구간 고속도로·국도 실시간 CCTV",
        mode: "transit",
        kind: "live",
      },
      {
        id: "keco-ev",
        name: "전기자동차 충전소 정보",
        provider: "한국환경공단",
        link: dataGoKr("한국환경공단_전기자동차 충전소 정보"),
        refresh: "3분",
        shows: "함양군(48870) 전기차 충전소별 실시간 충전 가능 기기·급속/완속",
        mode: "transit",
        kind: "live",
      },
      {
        id: "overture-parking",
        name: "주차장 · 공영주차장 위치",
        provider: "Overture Maps · 공공데이터",
        link: "https://overturemaps.org",
        refresh: "스냅샷 (2026-11)",
        shows: "함양읍·안의면·주요 관광지 주차장 위치",
        mode: "transit",
        kind: "snapshot",
      },
    ],
  },
  {
    title: "의료",
    emoji: "🏥",
    items: [
      {
        id: "nmc-er",
        name: "응급의료기관 정보 · 실시간 가용병상",
        provider: "국립중앙의료원",
        link: dataGoKr("국립중앙의료원_전국 응급의료기관 정보 조회 서비스"),
        refresh: "1분",
        shows: "함양군 및 인근 50km 권역 응급실 가용병상·CT·MRI·전화번호",
        mode: "medical",
        kind: "live",
      },
      {
        id: "nmc-hospital",
        name: "전국 병·의원 · 약국 정보 조회",
        provider: "국립중앙의료원",
        link: dataGoKr("국립중앙의료원_전국 병·의원 찾기 서비스"),
        refresh: "10분",
        shows: "함양군 내 지금 진료 중인 병·의원과 약국 운영시간",
        mode: "medical",
        kind: "live",
      },
    ],
  },
  {
    title: "생활 · 시설",
    emoji: "🏘️",
    items: [
      {
        id: "local-currency",
        name: "함양사랑상품권 안내",
        provider: "함양군청 · 한국조폐공사 Chak",
        link: "https://www.hygn.go.kr",
        refresh: "스냅샷",
        shows: "지류·모바일·카드형 함양사랑상품권 이용 및 환전 안내",
        mode: "life",
        kind: "snapshot",
      },
      {
        id: "libraries",
        name: "전국도서관표준데이터 · 함양 도서관",
        provider: "문화체육관광부 · 경상남도교육청",
        link: "https://hylib.gne.go.kr",
        refresh: "12시간 / 스냅샷",
        shows: "경상남도교육청 함양도서관 및 관내 도서관 위치·운영 안내",
        mode: "life",
        kind: "live",
      },
      {
        id: "overture-parks-toilets",
        name: "공원 · 공중화장실 위치",
        provider: "Overture Maps · 행정안전부",
        link: "https://overturemaps.org",
        refresh: "스냅샷 (2026-11)",
        shows: "함양군 공원(17곳) · 공중화장실(31곳)",
        mode: "life",
        kind: "snapshot",
      },
      {
        id: "neis",
        name: "학교기본정보 · 급식식단정보",
        provider: "교육부 나이스(NEIS) · 경상남도교육청(S10)",
        link: "https://open.neis.go.kr",
        refresh: "장소를 열 때",
        shows: "함양군 초·중·고 학급 수와 오늘·다음 급식 식단",
        mode: "life",
        kind: "live",
      },
      {
        id: "waste",
        name: "생활쓰레기 배출 안내",
        provider: "함양군청 환경위생과",
        link: "https://www.hygn.go.kr",
        refresh: "스냅샷",
        shows: "문전수거·거점배출 시간(18:00~06:00)과 분리배출 방법",
        mode: "waste",
        kind: "snapshot",
      },
    ],
  },
  {
    title: "산업",
    emoji: "🏭",
    items: [
      {
        id: "factories",
        name: "함양군 제조·농공단지 현황",
        provider: "Overture Maps · 공공데이터포털",
        link: dataGoKr("공장등록현황"),
        refresh: "스냅샷 (2026-11)",
        shows: "함양일반산단·수동·안의·서상 농공단지 등 제조 시설 분포",
        mode: "dong",
        kind: "snapshot",
      },
    ],
  },
  {
    title: "농업 · 임업",
    emoji: "🌾",
    items: [
      {
        id: "agri-crops",
        name: "함양군 농작물 생산 · 토지이용 현황",
        provider: "함양군 통계연보 · 한국민족문화대백과사전",
        link: "https://encykorea.aks.ac.kr/Article/E0062181",
        refresh: "스냅샷 (제63회 통계연보)",
        shows: "농경지·임야 면적, 1차산업 GRDP 비중, 채소·식량·과실류(양파·쌀·사과 등) 생산량",
        mode: "agri",
        kind: "snapshot",
      },
      {
        id: "agri-wild-ginseng",
        name: "산양삼 재배 현황",
        provider: "한국임업진흥원 (산양삼 정보 다드림)",
        link: "https://sam.kofpi.or.kr/mobile/prstus/wcgsPsstus.do",
        refresh: "스냅샷",
        shows: "함양군 산양삼 재배 임가(207임가) 및 재배면적(556.4ha)",
        mode: "agri",
        kind: "snapshot",
      },
      {
        id: "agri-facilities",
        name: "농기계임대사업소 · 산지유통센터(APC) · 로컬푸드",
        provider: "공공데이터포털 · Overture Maps · 함양군청",
        link: dataGoKr("전국농기계임대정보표준데이터"),
        refresh: "스냅샷",
        shows: "함양군농업기술센터·권역별 농기계임대(3곳)·APC·가공·로컬푸드·전통시장 15곳 위치",
        mode: "agri",
        kind: "snapshot",
      },
    ],
  },
  {
    title: "안전 · 면 단위 생활 · 관광",
    emoji: "⛰️",
    items: [
      {
        id: "mountain-safety",
        name: "산간 고개 결빙 · 산불·계곡 안전 지표",
        provider: "산림청 · 기상청 실황 연동 · 함양군",
        link: "https://www.forest.go.kr",
        refresh: "실시간 추정",
        shows: "오도재·지안재·육십령·원통재 표준감률 추정 기온 및 산불조심기간·계곡 안전 안내",
        mode: "weather",
        kind: "live",
      },
      {
        id: "rural-health-centers",
        name: "지역보건의료기관 (보건소 · 10개 면 보건지소)",
        provider: "보건복지부 · 국립중앙의료원",
        link: "https://e-health.go.kr",
        refresh: "스냅샷 (2025-12-31)",
        shows: "함양군보건소·치매안심센터·10개 면 보건지소 및 권역 응급병원 이송 시간",
        mode: "medical",
        kind: "snapshot",
      },
      {
        id: "rural-transit-markets",
        name: "시외버스 · 100원 행복택시 · 함양 5일장",
        provider: "함양군청 · 버스타고",
        link: "https://www.bustago.or.kr",
        refresh: "스냅샷 (5일장 자동 계산)",
        shows: "시외버스 주요 노선, 45개 오지마을 100원 행복택시, 함양·안의·서상·마천 장날 달력",
        mode: "transit",
        kind: "snapshot",
      },
      {
        id: "hamyang-trails-tourism",
        name: "선비문화탐방로 · 지리산 둘레길 · 칠선계곡 탐방예약",
        provider: "국립공원공단 · 두루누비 · 국가유산청",
        link: "https://reservation.knps.or.kr",
        refresh: "스냅샷",
        shows: "3D 지형 트레일 4코스(고도 프로필 포함), 칠선계곡 예약제 안내, 함양 8경·선비문화 10곳",
        mode: "tour",
        kind: "snapshot",
      },
    ],
  },
  {
    title: "인구 · 행정 · 문화",
    emoji: "📊",
    items: [
      {
        id: "population",
        name: "주민등록 인구통계 · 연도별 추이",
        provider: "행정안전부 · 통계청 KOSIS",
        link: "https://jumin.mois.go.kr",
        refresh: "스냅샷 (2025-12)",
        shows: "함양군 11개 읍·면 인구·세대수·인구밀도 및 2008~2025년 추이",
        mode: "dong",
        kind: "snapshot",
      },
      {
        id: "notices-news",
        name: "함양군 소식 · 지역 뉴스",
        provider: "네이버 검색 · Google 뉴스 RSS",
        link: "https://www.hygn.go.kr",
        refresh: "10분",
        shows: "함양군 행사·공지·모집 및 실시간 지역 뉴스",
        mode: "news",
        kind: "live",
      },
    ],
  },
];

/**
 * 공공데이터 외 함께 쓰는 개방형 지도·교통·뉴스 자료.
 */
export const OTHER_SOURCES: { name: string; use: string }[] = [
  { name: "Overture Maps · OpenFreeMap", use: "3D 건축물(8,014채), 도로·장소(295곳) 및 벡터 타일" },
  { name: "통계청 SGIS (admdongkor)", use: "함양군 및 11개 읍·면 공식 행정경계 폴리곤" },
  { name: "Open-Meteo", use: "기상청·에어코리아 인증키 미설정 시 실시간 날씨·대기질 폴백" },
  { name: "adsb.lol · adsb.fi", use: "함양군 상공 실시간 항공기 ADS-B 항적" },
  { name: "카카오맵 · 카카오 로컬", use: "2D 지도 및 장소·학교·주소 검색 (키 등록 시)" },
  { name: "Google 뉴스 RSS · 네이버 뉴스", use: "함양군 관련 최신 소식·지역 뉴스 제목" },
];
