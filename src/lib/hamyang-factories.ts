/**
 * 함양군 제조업·공장 현황 (Overture Maps 2026-11-18.0 실측 POI).
 * 공공데이터포털 공장 현황 CSV/API 연동 시 `npm run factories:fetch` 로 대체할 수 있다.
 */

export interface Factory {
  name: string;
  industry: string;
  employees: number | null;
  product: string;
  address: string;
  /** 읍·면 — DONG_BOUNDARIES 이름과 같다 */
  dong: string;
  lat: number;
  lng: number;
}

export const FACTORIES_AS_OF: string | null = "2026-11-18";

export const HAMYANG_FACTORIES: Factory[] = [
  {
    "name": "마천석재",
    "industry": "manufacturer",
    "employees": null,
    "product": "",
    "address": "마천면 가흥리 74",
    "dong": "마천면",
    "lat": 35.399204,
    "lng": 127.676734
  },
  {
    "name": "Ocksujung Bamboo Salt",
    "industry": "manufacturer",
    "employees": null,
    "product": "",
    "address": "Byeonggok-myeon, Dabyeot-gil, 109-6 KR",
    "dong": "병곡면",
    "lat": 35.559253,
    "lng": 127.700342
  },
  {
    "name": "에디슨모터스",
    "industry": "auto manufacturer",
    "employees": null,
    "product": "",
    "address": "수동면 산업단지길 148",
    "dong": "수동면",
    "lat": 35.545827,
    "lng": 127.79849
  },
  {
    "name": "인산가",
    "industry": "manufacturer",
    "employees": null,
    "product": "",
    "address": "23-26 Sudongnonggong-gil, Sudong-myeon",
    "dong": "수동면",
    "lat": 35.525461,
    "lng": 127.786975
  },
  {
    "name": "선광제지",
    "industry": "manufacturer",
    "employees": null,
    "product": "",
    "address": "경상남도 함양군 함양읍",
    "dong": "함양읍",
    "lat": 35.51053,
    "lng": 127.729368
  },
  {
    "name": "양지약초마을",
    "industry": "manufacturer",
    "employees": null,
    "product": "",
    "address": "함양읍 죽림리 1515-2번지 함양군 경상남도 KR",
    "dong": "함양읍",
    "lat": 35.471287,
    "lng": 127.644067
  },
  {
    "name": "천우모타",
    "industry": "manufacturer",
    "employees": null,
    "product": "",
    "address": "함양읍 용평리 595-6",
    "dong": "함양읍",
    "lat": 35.516495,
    "lng": 127.729396
  },
  {
    "name": "감인대",
    "industry": "manufacturer",
    "employees": null,
    "product": "",
    "address": "휴천면 문정리 견불마을 1226-3",
    "dong": "휴천면",
    "lat": 35.424019,
    "lng": 127.717891
  }
];
