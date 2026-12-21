import {
  HAMYANG_HERITAGE_SPOTS,
  HAMYANG_TRAILS,
  HERITAGE_KIND_LABEL,
  CHILSEON_RESERVATION_GUIDE,
  type HeritageSpot,
  type TourismTrail,
} from "./tourism";
import { HERITAGE_3D_MONUMENTS, type HeritageMonumentSpec } from "./heritage3dMesh";
import { DONG_POPULATION, density, type DongPopulation } from "./population";
import { HAMYANG_AGRI_FACILITIES, type AgriFacility } from "./agriculture";

/**
 * 검색엔진(Google·Naver·Daum·Bing) 정적 랜딩 페이지(/tour/[slug], /area/[slug],
 * /guide, /trails, /agriculture), sitemap.xml, rss.xml 이 공유하는 정본 카탈로그.
 *
 * 모든 수치·좌표·설명은 기존 검증된 내부 데이터 모듈에서만 유도한다.
 */

export interface SeoFaqItem {
  q: string;
  a: string;
}

export interface TourSeoPage {
  slug: string;
  spot: HeritageSpot;
  monument: HeritageMonumentSpec;
  satellites: HeritageMonumentSpec[];
  summary: string;
  highlights: string[];
  faqs: SeoFaqItem[];
  ogImage: string;
  mapHref: string;
  nearbySlugs: string[];
  relatedTrails: TourismTrail[];
}

export interface AreaSeoPage {
  slug: string;
  dong: DongPopulation;
  densityPerKm2: number;
  summary: string;
  ogImage: string;
  mapHref: string;
  spots: TourSeoPage[];
  facilities: AgriFacility[];
}

const TOUR_SLUGS: Record<string, string> = {
  "spot-sangnim": "sangnim",
  "spot-namgye": "namgye",
  "spot-gaepyeong": "gaepyeong",
  "spot-geoyeonjeong": "geoyeonjeong",
  "spot-nongwoljeong": "nongwoljeong",
  "spot-gwangpungnu": "gwangpungnu",
  "spot-yongchu": "yongchu",
  "spot-chilseon": "chilseon",
  "spot-daebongsan": "daebongsan",
  "spot-odojae": "odojae",
};

const AREA_SLUGS: Record<string, string> = {
  함양읍: "hamyang",
  마천면: "macheon",
  휴천면: "hyucheon",
  유림면: "yurim",
  수동면: "sudong",
  지곡면: "jigok",
  안의면: "anui",
  서하면: "seoha",
  서상면: "seosang",
  백전면: "baekjeon",
  병곡면: "byeonggok",
};

const TOUR_NEARBY: Record<string, string[]> = {
  sangnim: ["namgye", "gaepyeong", "odojae"],
  namgye: ["gaepyeong", "sangnim", "gwangpungnu"],
  gaepyeong: ["namgye", "sangnim", "geoyeonjeong"],
  geoyeonjeong: ["nongwoljeong", "gwangpungnu", "daebongsan"],
  nongwoljeong: ["geoyeonjeong", "gwangpungnu", "yongchu"],
  gwangpungnu: ["nongwoljeong", "geoyeonjeong", "yongchu"],
  yongchu: ["gwangpungnu", "nongwoljeong", "daebongsan"],
  chilseon: ["odojae", "sangnim", "daebongsan"],
  daebongsan: ["geoyeonjeong", "sangnim", "yongchu"],
  odojae: ["chilseon", "sangnim", "gaepyeong"],
};

const TOUR_TRAIL_MATCH: Record<string, string[]> = {
  sangnim: ["jianjae-odojae"],
  namgye: ["seonbi-1"],
  gaepyeong: ["seonbi-1"],
  geoyeonjeong: ["seonbi-1"],
  nongwoljeong: ["seonbi-1"],
  gwangpungnu: ["seonbi-1"],
  yongchu: ["seonbi-1"],
  chilseon: ["chilseon-ridge", "dulle-3", "dulle-4"],
  daebongsan: ["seonbi-1"],
  odojae: ["jianjae-odojae", "dulle-4"],
};

const TOUR_HIGHLIGHTS: Record<string, string[]> = {
  sangnim: [
    "함화루 2층 누각과 팔각정 사운정, 연꽃지·무지개 목교를 정밀 3D로 구현",
    "위천 변 1.6km 천년숲 회랑에 적송·느티나무·단풍나무 사계절 3D 숲 반영",
    "인접 상림 함양산삼축제광장 3D 산삼 조형물 및 로컬푸드 행복장터 연계",
  ],
  namgye: [
    "홍살문·풍영루·동/서재(양정재·보인재)·방지원도 애련지·명성당·내삼문·사당 4단 전학후묘 재현",
    "유네스코 세계유산 경사면 화강암 석축과 곡선 팔작·맞배 기와지붕 구현",
    "주변 언덕의 적송·느티·단풍나무 3D 산림과 낮·노을·야경 조명 반응",
  ],
  gaepyeong: [
    "국가민속문화유산 일두 정여창 고택의 솟을대문·행랑채·사랑채 누마루·중문채·ㄷ자 안채·장독대·사당 구현",
    "고택을 감싸는 전통 기와 돌담 골목과 인접 전통 한옥 경관 재현",
    "남계서원·화림동 정자길과 함께 함양 선비문화 핵심 코스로 연계",
  ],
  geoyeonjeong: [
    "명승 제86호 거연정의 화강암 반석, 곡선 무지개다리, 겹처마 팔작 누각과 에메랄드 계곡수 구현",
    "인근 화림동 군자정 3D 정자 모델 함께 수록",
    "선비문화탐방로(6.2km, 거연정~농월정~광풍루) 대표 기점",
  ],
  nongwoljeong: [
    "넓은 흰 달바위(월연암)와 에메랄드 달담소 위 4칸 겹처마 팔작 농월정 구현",
    "서측 차일암·3단 석축 위 동호정 3D 정자 모델 연계",
    "화림동 팔담팔정 선비문화탐방로 대표 경유지",
  ],
  gwangpungnu: [
    "정면 5칸 × 측면 2칸 2층 조선 누각과 18주 붉은 기둥, 단청 겹처마 팔작지붕 재현",
    "남강천 수변 석축과 돌다리, 석등·소나무 경관 포함",
    "안의시장·함양토종약초시장(5·10일장) 및 선비문화탐방로 종점과 인접",
  ],
  yongchu: [
    "15m 말굽형 기암절벽과 2단 애니메이션 폭포 물줄기·물보라·에메랄드 용추 소 구현",
    "전망 무지개 목교와 전통 단청 팔작지붕 용추사 일주문 포함",
    "기백산 심진동 청정 계곡 및 안의·기백산 산양삼 벨트 연계",
  ],
  chilseon: [
    "주탑과 포물선 케이블이 살아 있는 3D 칠선계곡 출렁다리·계류 폭포 구현",
    "추성 탐방안내소 한옥 목조 건축과 탐방 아치 수록",
    `${CHILSEON_RESERVATION_GUIDE.season} · ${CHILSEON_RESERVATION_GUIDE.days} · ${CHILSEON_RESERVATION_GUIDE.quota} 탐방예약제 안내 제공`,
  ],
  daebongsan: [
    "곡선 목재 루버 캐노피와 파노라마 유리 대합실의 산삼주제관·짚라인 출발 타워 구현",
    "국내 최장급 3.93km 순환 모노레일 궤도와 실시간 이동 열차 2편성·교각 14기 연출",
    "정상 360° 원형 스카이워크 전망대 및 지리산 천왕봉 조망선 연계",
  ],
  odojae: [
    "실제 관통 반원 홍예문 석성(14개 홍예석)과 여장 성가퀴, 5칸 2단 처마 단청 누각 지리산제일문 구현",
    "야간 조명 모드에서 황금빛 현판과 청사초롱·석등이 따뜻하게 발광",
    "인근 지안재 12굽이 전망대·야간 빛궤적 및 천왕봉 조망선 연계",
  ],
};

function buildTourFaqs(
  spot: HeritageSpot,
  monument: HeritageMonumentSpec,
  relatedTrails: TourismTrail[],
): SeoFaqItem[] {
  const base: SeoFaqItem[] = [
    {
      q: `${spot.name}은(는) 어디에 있고 해발고도가 얼마인가요?`,
      a: `경상남도 함양군 ${spot.dong}에 위치하며 해발 약 ${spot.eleM.toLocaleString("ko-KR")}m입니다. (${HERITAGE_KIND_LABEL[spot.kind]} · ${spot.season})`,
    },
    {
      q: `함양 인사이드 3D 지도에서 ${spot.name}을(를) 어떻게 볼 수 있나요?`,
      a: `로그인 없이 상단의 '3D 지도에서 바로 보기' 버튼을 누르면 ${spot.architecture ?? monument.subtitle}을(를) 정밀 3D 모델로 바로 확대해 낮·노을·야경 조명과 사계절 풍광으로 살펴볼 수 있습니다.`,
    },
  ];
  if (spot.id === "spot-chilseon") {
    base.push({
      q: "지리산 칠선계곡 탐방예약제는 어떻게 운영되나요?",
      a: `${CHILSEON_RESERVATION_GUIDE.season} 동안 ${CHILSEON_RESERVATION_GUIDE.days}, ${CHILSEON_RESERVATION_GUIDE.quota}으로 운영됩니다. 집결·출발은 ${CHILSEON_RESERVATION_GUIDE.depart}이며 예약은 국립공원공단 예약시스템(reservation.knps.or.kr) 또는 ${CHILSEON_RESERVATION_GUIDE.office}(${CHILSEON_RESERVATION_GUIDE.phone})로 확인하세요.`,
    });
  } else if (relatedTrails.length > 0) {
    const t = relatedTrails[0];
    base.push({
      q: `${spot.name}과(와) 함께 걷기 좋은 함양 트레일 코스는 무엇인가요?`,
      a: `${t.name}(${t.distanceKm}km · ${t.duration} · 난이도 ${t.difficulty})를 추천합니다. 함양 인사이드 지도에서 코스 경로와 3D 지형 고도 프로필을 함께 확인할 수 있습니다.`,
    });
  }
  return base;
}

export const TOUR_SEO_PAGES: readonly TourSeoPage[] = HAMYANG_HERITAGE_SPOTS.map((spot) => {
  const slug = TOUR_SLUGS[spot.id] ?? spot.id.replace(/^spot-/, "");
  const primary =
    HERITAGE_3D_MONUMENTS.find((m) => m.id === `h3d-${slug}`) ??
    HERITAGE_3D_MONUMENTS.find((m) => m.spotId === spot.id)!;
  const satellites = HERITAGE_3D_MONUMENTS.filter(
    (m) => m.spotId === spot.id && m.id !== primary.id,
  );
  const trailIds = TOUR_TRAIL_MATCH[slug] ?? [];
  const relatedTrails = HAMYANG_TRAILS.filter((t) => trailIds.includes(t.id));

  return {
    slug,
    spot,
    monument: primary,
    satellites,
    summary: primary.desc,
    highlights: TOUR_HIGHLIGHTS[slug] ?? [
      spot.architecture ?? primary.subtitle,
      spot.season,
    ],
    faqs: buildTourFaqs(spot, primary, relatedTrails),
    ogImage: `/og/tour-${slug}.png`,
    mapHref: `/?m=tour&spot=${slug}`,
    nearbySlugs: TOUR_NEARBY[slug] ?? [],
    relatedTrails,
  };
});

export const AREA_SEO_PAGES: readonly AreaSeoPage[] = DONG_POPULATION.map((dong) => {
  const slug = AREA_SLUGS[dong.name] ?? dong.name;
  const dVal = density(dong.population, dong.area);
  const spots = TOUR_SEO_PAGES.filter((t) => t.spot.dong === dong.name);
  const facilities = HAMYANG_AGRI_FACILITIES.filter((f) => f.dong === dong.name);
  const spotNames = spots.map((s) => s.spot.name).join(", ");
  const facNames = facilities.map((f) => f.name).join(", ");
  const parts = [
    `경상남도 함양군 ${dong.name}(인구 ${dong.population.toLocaleString("ko-KR")}명 · 면적 ${dong.area.toFixed(2)}km² · 인구밀도 ${dVal.toLocaleString("ko-KR")}명/km²)`,
  ];
  if (spotNames) parts.push(`대표 명소: ${spotNames}`);
  if (facNames) parts.push(`주요 농업·장터 시설: ${facNames}`);

  return {
    slug,
    dong,
    densityPerKm2: dVal,
    summary: `${parts.join(" · ")}. 법정리 ${dong.legalDongs.length}곳의 생활·인구·관광 정보를 3D 지도에서 확인하세요.`,
    ogImage: `/og/area-${slug}.png`,
    mapHref: `/?m=dong&d=${encodeURIComponent(dong.name)}`,
    spots,
    facilities,
  };
});

export function getTourSeoBySlug(slug: string): TourSeoPage | undefined {
  return TOUR_SEO_PAGES.find((p) => p.slug === slug);
}

export function getAreaSeoBySlug(slug: string): AreaSeoPage | undefined {
  return AREA_SEO_PAGES.find((p) => p.slug === slug);
}

export function getTourSlugForSpotId(spotId: string): string | undefined {
  return TOUR_SLUGS[spotId];
}

export function getAreaSlugForDong(dongName: string): string | undefined {
  return AREA_SLUGS[dongName];
}

export function resolveHeritageSpotParam(raw: string | null): TourSeoPage | undefined {
  if (!raw) return undefined;
  const clean = raw.trim().toLowerCase().replace(/^spot-/, "");
  return TOUR_SEO_PAGES.find((p) => p.slug === clean);
}
