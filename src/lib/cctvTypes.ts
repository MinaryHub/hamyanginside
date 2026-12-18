export interface Cctv {
  /** 카메라 고유 id */
  id: string;
  /** 카메라 이름 */
  name: string;
  /** 노선·구역 */
  road: string;
  lat: number;
  lng: number;
  /** 시내 교차로 / 국도 / 고속도로 구분 */
  category?: "city" | "expressway" | "highway";
}

export interface CctvPayload {
  cameras: Cctv[];
  source?: "its";
  updatedAt: string;
}

export interface CctvStreamPayload {
  id: string;
  name: string;
  road: string;
  streamUrl: string;
  format: "hls" | "mp4";
  provider: string;
  popupUrl: string;
}
