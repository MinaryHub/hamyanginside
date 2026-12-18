import type { SubwayPayload } from "./types";
import { HAMYANG } from "./hamyang";

/**
 * 철도/도시철도 스텁 모듈.
 * 함양군 내에는 도시철도(지하철) 노선이 운영되지 않는다.
 */
export const HAMYANG_STATION = {
  name: "함양군 (도시철도 없음)",
  query: "함양",
  lineName: "",
  lat: HAMYANG.center.lat,
  lng: HAMYANG.center.lng,
} as const;

export const SUBWAY_PLATFORM_DWELL_SEC = 22;
export const SUBWAY_APPROACH_SEC = 17;

export function formatKstClock(tsMs: number): string {
  return new Date(tsMs).toLocaleTimeString("ko-KR", {
    timeZone: "Asia/Seoul",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export function computeLiveArrivalEtaSec(): number | null {
  return null;
}

export async function fetchHamyangSubway(): Promise<SubwayPayload> {
  return {
    stationName: HAMYANG_STATION.name,
    lineName: HAMYANG_STATION.lineName,
    lat: HAMYANG_STATION.lat,
    lng: HAMYANG_STATION.lng,
    up: [],
    down: [],
    trains: [],
    source: "none",
    updatedAt: new Date().toISOString(),
  };
}
