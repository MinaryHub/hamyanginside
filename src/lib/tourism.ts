/**
 * 함양군 3D 관광 · 선비문화(화림동 정자길·남계서원·개평) · 지리산 둘레길 · 칠선계곡 탐방 데이터.
 *
 * 출처:
 * - 국립공원공단 예약시스템 (지리산 칠선계곡 탐방예약제)
 * - 두루누비 · 숲나들e (지리산둘레길 3·4·5코스 거리/소요시간)
 * - 국가유산청 · 한국관광공사 (선비문화탐방로 6.2km, 화림동 거연정 명승 제86호, 용추폭포 명승)
 */

export type HeritageKind = "heritage" | "valley" | "drive";

export const HERITAGE_KIND_LABEL: Record<HeritageKind, string> = {
  heritage: "선비·유산",
  valley: "계곡·산",
  drive: "힐링·드라이브",
};

export interface HeritageSpot {
  id: string;
  name: string;
  kind: HeritageKind;
  dong: string;
  lat: number;
  lng: number;
  eleM: number;
  season: string;
  architecture?: string;
  zoom: number;
  pitch: number;
  bearing: number;
}

export const HAMYANG_HERITAGE_SPOTS: readonly HeritageSpot[] = [
  {
    id: "spot-sangnim",
    name: "상림공원",
    kind: "heritage",
    dong: "함양읍",
    lat: 35.527705,
    lng: 127.717528,
    eleM: 185,
    season: "연꽃(7~8월) · 꽃무릇(9월) · 단풍(10~11월)",
    architecture: "함화루 2층 누각 · 사운정 팔각정 · 연꽃지 · 무지개 목교",
    zoom: 17.7,
    pitch: 60,
    bearing: -24,
  },
  {
    id: "spot-namgye",
    name: "남계서원",
    kind: "heritage",
    dong: "수동면",
    lat: 35.548977,
    lng: 127.783512,
    eleM: 210,
    season: "유네스코 세계유산 · 연중 탐방",
    architecture: "홍살문 · 풍영루 · 동·서재 · 애련지 · 명성당 · 사당 (4단 전학후묘)",
    zoom: 17.7,
    pitch: 60,
    bearing: -16,
  },
  {
    id: "spot-gaepyeong",
    name: "개평한옥마을",
    kind: "heritage",
    dong: "지곡면",
    lat: 35.56465,
    lng: 127.76553,
    eleM: 230,
    season: "일두 정여창 고택 · 봄/가을 골목 산책",
    architecture: "일두 정여창 고택 · 솟을대문 · 사랑채 누마루 · ㄷ자 안채 · 돌담길",
    zoom: 17.7,
    pitch: 59,
    bearing: -20,
  },
  {
    id: "spot-geoyeonjeong",
    name: "화림동 거연정 · 군자정",
    kind: "heritage",
    dong: "서하면",
    lat: 35.627962,
    lng: 127.737277,
    eleM: 330,
    season: "명승 제86호 · 선비문화탐방로 1구간 기점",
    architecture: "화강암 반석 · 곡선 무지개다리 · 겹처마 팔작 거연정 · 군자정",
    zoom: 18.2,
    pitch: 62,
    bearing: 22,
  },
  {
    id: "spot-nongwoljeong",
    name: "동호정 · 농월정",
    kind: "heritage",
    dong: "안의면",
    lat: 35.628697,
    lng: 127.784104,
    eleM: 280,
    season: "화림동 팔담팔정 · 여름 계곡 피서",
    architecture: "월연암 너럭바위 · 달담소 · 팔작 농월정 · 동호정",
    zoom: 18.1,
    pitch: 61,
    bearing: -28,
  },
  {
    id: "spot-gwangpungnu",
    name: "안의 광풍루",
    kind: "heritage",
    dong: "안의면",
    lat: 35.629244,
    lng: 127.812889,
    eleM: 245,
    season: "조선 누각 · 선비문화탐방로 2구간 종점",
    architecture: "정면 5칸 2층 누각 · 18주 붉은 기둥 · 단청 팔작지붕 · 돌다리",
    zoom: 18.1,
    pitch: 61,
    bearing: -18,
  },
  {
    id: "spot-yongchu",
    name: "용추폭포 · 용추계곡",
    kind: "valley",
    dong: "안의면",
    lat: 35.687084,
    lng: 127.763939,
    eleM: 520,
    season: "국가 명승 · 심진동 기백산 계곡 · 자연휴양림",
    architecture: "15m 기암절벽 · 2단 용추폭포 · 에메랄드 소 · 용추사 일주문",
    zoom: 18.0,
    pitch: 62,
    bearing: 16,
  },
  {
    id: "spot-chilseon",
    name: "지리산 칠선계곡 (추성)",
    kind: "valley",
    dong: "마천면",
    lat: 35.389438,
    lng: 127.696191,
    eleM: 510,
    season: "5~6월·9~10월 탐방예약제 (수·목 제외, 1일 60명)",
    architecture: "칠선계곡 출렁다리 · 계류 폭포 · 추성 탐방안내소",
    zoom: 17.9,
    pitch: 61,
    bearing: -24,
  },
  {
    id: "spot-daebongsan",
    name: "대봉산 휴양밸리",
    kind: "drive",
    dong: "서하면",
    lat: 35.603682,
    lng: 127.695533,
    eleM: 720,
    season: "병곡·서하 능선 · 산악 모노레일 · 짚라인 · 치유숲",
    architecture: "산삼주제관 루버 캐노피 · 짚라인 타워 · 정상 360° 스카이워크",
    zoom: 17.8,
    pitch: 60,
    bearing: 28,
  },
  {
    id: "spot-odojae",
    name: "지안재 · 오도재",
    kind: "drive",
    dong: "휴천면",
    lat: 35.444514,
    lng: 127.700303,
    eleM: 773,
    season: "한국의 아름다운 길 100선 · 지리산제일문 조망",
    architecture: "관통 홍예문 석성 · 여장 성가퀴 · 5칸 단청 누각 · 지안재 전망대",
    zoom: 18.1,
    pitch: 62,
    bearing: -26,
  },
];

export interface TrailWaypoint {
  name: string;
  lat: number;
  lng: number;
  eleM: number;
}

export interface TourismTrail {
  id: string;
  name: string;
  distanceKm: number;
  duration: string;
  difficulty: "쉬움" | "보통" | "어려움";
  color: string;
  desc: string;
  waypoints: readonly TrailWaypoint[];
}

export const HAMYANG_TRAILS: readonly TourismTrail[] = [
  {
    id: "seonbi-1",
    name: "선비문화탐방로 (거연정~농월정~광풍루)",
    distanceKm: 6.2,
    duration: "약 2시간 30분 (2구간 연계 +1시간)",
    difficulty: "쉬움",
    color: "#0ea5e9",
    desc: "화림동 계곡의 대표 정자·너럭바위를 따라 걷는 대표 힐링 코스",
    waypoints: [
      { name: "거연정", lat: 35.627962, lng: 127.737277, eleM: 330 },
      { name: "군자정", lat: 35.625643, lng: 127.738585, eleM: 322 },
      { name: "동호정", lat: 35.620529, lng: 127.751836, eleM: 300 },
      { name: "농월정", lat: 35.628697, lng: 127.784104, eleM: 275 },
      { name: "안의 광풍루", lat: 35.629244, lng: 127.812889, eleM: 245 },
    ],
  },
  {
    id: "dulle-3",
    name: "지리산 둘레길 3코스 (마천 함양구간)",
    distanceKm: 20.5,
    duration: "전체 약 8시간 (함양구간 약 3시간)",
    difficulty: "보통",
    color: "#16a34a",
    desc: "등구재~창원마을 다랑논~금계마을(안내센터)로 이어지는 산촌 길",
    waypoints: [
      { name: "창원 서부(등구재 방면)", lat: 35.392, lng: 127.638, eleM: 540 },
      { name: "창원마을", lat: 35.395, lng: 127.648, eleM: 460 },
      { name: "가흥·마천", lat: 35.401, lng: 127.6615, eleM: 340 },
      { name: "금계마을(안내센터)", lat: 35.3965, lng: 127.668, eleM: 310 },
    ],
  },
  {
    id: "dulle-4",
    name: "지리산 둘레길 4코스 (금계~동강)",
    distanceKm: 12.7,
    duration: "약 5시간",
    difficulty: "보통",
    color: "#f59e0b",
    desc: "마천면 금계마을에서 엄천강변을 따라 휴천면 동강리까지 이어지는 코스",
    waypoints: [
      { name: "금계마을", lat: 35.3965, lng: 127.668, eleM: 310 },
      { name: "의중마을", lat: 35.4055, lng: 127.696, eleM: 390 },
      { name: "운서마을(적조암)", lat: 35.423509, lng: 127.744209, eleM: 340 },
      { name: "동강마을", lat: 35.438553, lng: 127.762448, eleM: 245 },
    ],
  },
  {
    id: "dulle-5",
    name: "지리산 둘레길 5코스 (동강~유림 구간)",
    distanceKm: 12.1,
    duration: "전체 약 5시간",
    difficulty: "보통",
    color: "#8b5cf6",
    desc: "휴천면 동강리에서 유림면 방곡·화촌을 지나 수철로 이어지는 숲·강길",
    waypoints: [
      { name: "동강마을", lat: 35.438553, lng: 127.762448, eleM: 245 },
      { name: "방곡마을", lat: 35.4555, lng: 127.772, eleM: 280 },
      { name: "유림 화촌", lat: 35.466663, lng: 127.791818, eleM: 225 },
    ],
  },
  {
    id: "chilseon-ridge",
    name: "지리산 칠선계곡 ~ 천왕봉",
    distanceKm: 9.7,
    duration: "약 6시간 30분",
    difficulty: "어려움",
    color: "#0f766e",
    desc: "한국 3대 계곡 칠선 원시림에서 비선담·천왕샘을 지나 지리산 최고봉(1,915m)에 오르는 대표 종주 코스",
    waypoints: [
      { name: "추성마을", lat: 35.389438, lng: 127.696191, eleM: 510 },
      { name: "선녀탕", lat: 35.3775, lng: 127.7024, eleM: 760 },
      { name: "비선담", lat: 35.3672, lng: 127.7082, eleM: 940 },
      { name: "칠선폭포", lat: 35.3568, lng: 127.7165, eleM: 1230 },
      { name: "마폭포", lat: 35.3485, lng: 127.7215, eleM: 1470 },
      { name: "천왕샘", lat: 35.3418, lng: 127.7268, eleM: 1740 },
      { name: "천왕봉", lat: 35.337216, lng: 127.730998, eleM: 1915 },
    ],
  },
  {
    id: "jianjae-odojae",
    name: "지안재 12굽이 ~ 오도재 지리산제일문",
    distanceKm: 5.4,
    duration: "드라이브 15분 · 도보 2시간",
    difficulty: "보통",
    color: "#d97706",
    desc: "한국의 아름다운 길 100선 S자 굽이길을 지나 지리산 천왕봉 조망 명소 오도재 제일문에 닿는 관문 코스",
    waypoints: [
      { name: "구룡마을", lat: 35.4758, lng: 127.7042, eleM: 310 },
      { name: "지안재 12굽이", lat: 35.472859, lng: 127.702671, eleM: 430 },
      { name: "지안재 쉼터", lat: 35.4652, lng: 127.7019, eleM: 520 },
      { name: "오도재 중턱", lat: 35.4558, lng: 127.7014, eleM: 655 },
      { name: "지리산제일문", lat: 35.444514, lng: 127.700303, eleM: 773 },
    ],
  },
];

export const CHILSEON_RESERVATION_GUIDE = {
  title: "지리산 칠선계곡 탐방예약제",
  season: "매년 5~6월 · 9~10월 (4개월)",
  days: "수·목 제외 주 5일 운영",
  quota: "1일 최대 60명 제한",
  depart: "07:00 출발 (06:40 추성주차장 집결)",
  phone: "055-962-5354",
  office: "지리산국립공원 함양분소",
  url: "https://reservation.knps.or.kr",
  lat: 35.389438,
  lng: 127.696191,
  addr: "경상남도 함양군 마천면 추성리 340-1 (추성주차장)",
} as const;
