/**
 * 함양군 정류소·노선 카탈로그 (Overture Maps 2026-11-18.0 + TAGO cityCode=38380 연동용).
 *
 * - 함양군 경계 내부 정류소·터미널 23곳을 정적으로 내장한다.
 * - TAGO_SERVICE_KEY 설정 시 국토교통부 TAGO (cityCode=38380) 실시간 도착·버스 위치와 결합된다.
 */

export type BusRouteCategory = "city" | "village" | "intercity" | "express" | "airport";

export interface HamyangBusRouteMeta {
  id: string;
  name: string;
  category: BusRouteCategory;
  seq: string[];
}

export interface HamyangBusStopStatic {
  stationId: string;
  name: string;
  ars: string;
  lat: number;
  lng: number;
  routes: string[];
}

export const HAMYANG_BUS_ROUTES: readonly HamyangBusRouteMeta[] = [];

export const HAMYANG_BUS_STOPS: readonly HamyangBusStopStatic[] = [{"stationId": "ov:47116f61-d0c", "name": "함양군내버스터미널", "ars": "", "lat": 35.521422, "lng": 127.731785, "routes": []}, {"stationId": "ov:e23e439c-a98", "name": "함양읍 정류소", "ars": "", "lat": 35.521425, "lng": 127.731775, "routes": []}, {"stationId": "ov:2bdb014c-902", "name": "함양시외버스터미널", "ars": "", "lat": 35.521049, "lng": 127.732955, "routes": []}, {"stationId": "ov:c30e80c6-44d", "name": "함양읍 정류소", "ars": "", "lat": 35.520957, "lng": 127.732865, "routes": []}, {"stationId": "ov:7f070ec9-374", "name": "함양읍 정류소", "ars": "", "lat": 35.516948, "lng": 127.730552, "routes": []}, {"stationId": "ov:767822ba-80a", "name": "함양읍 정류소", "ars": "", "lat": 35.525039, "lng": 127.765067, "routes": []}, {"stationId": "ov:c9ee0667-41a", "name": "함양읍 정류소", "ars": "", "lat": 35.524894, "lng": 127.765407, "routes": []}, {"stationId": "ov:ad441a8c-e4e", "name": "대방(신촌방면)", "ars": "", "lat": 35.590009, "lng": 127.640145, "routes": []}, {"stationId": "ov:d39b5531-a64", "name": "대방(운산방면)", "ars": "", "lat": 35.590133, "lng": 127.64006, "routes": []}, {"stationId": "ov:4f060e67-2f2", "name": "중기마을", "ars": "", "lat": 35.599597, "lng": 127.622803, "routes": []}, {"stationId": "ov:eb85b8a9-f68", "name": "서상면 정류소", "ars": "", "lat": 35.680315, "lng": 127.687708, "routes": []}, {"stationId": "ov:52b28ae1-213", "name": "용추사", "ars": "", "lat": 35.683233, "lng": 127.766642, "routes": []}, {"stationId": "ov:d992aace-481", "name": "안심", "ars": "", "lat": 35.651675, "lng": 127.800075, "routes": []}, {"stationId": "ov:9f533476-779", "name": "안심", "ars": "", "lat": 35.651726, "lng": 127.800151, "routes": []}, {"stationId": "ov:7b4cb8e4-f26", "name": "함양시외버스안의공용정류장", "ars": "", "lat": 35.628476, "lng": 127.813337, "routes": []}, {"stationId": "ov:59eabad4-280", "name": "안의시외버스터미널", "ars": "", "lat": 35.628462, "lng": 127.813228, "routes": []}, {"stationId": "ov:d436e8f1-106", "name": "안의면 정류소", "ars": "", "lat": 35.651335, "lng": 127.813934, "routes": []}, {"stationId": "ov:27250bad-e58", "name": "백무동시외버스터미널", "ars": "", "lat": 35.363199, "lng": 127.680752, "routes": []}, {"stationId": "ov:8ade1bee-1df", "name": "금계정류장", "ars": "", "lat": 35.40375, "lng": 127.68577, "routes": []}, {"stationId": "ov:664c059d-837", "name": "하정마을버스정류소", "ars": "", "lat": 35.36601, "lng": 127.651863, "routes": []}, {"stationId": "ov:cd2eeedc-c0f", "name": "음정마을버스정류소", "ars": "", "lat": 35.359756, "lng": 127.645487, "routes": []}, {"stationId": "ov:62e6de21-158", "name": "양정마을종점버스정류소", "ars": "", "lat": 35.361957, "lng": 127.643817, "routes": []}, {"stationId": "ov:43b37ebd-bbb", "name": "육십령", "ars": "", "lat": 35.71804, "lng": 127.66232, "routes": []}];

export const HAMYANG_BORDER_STATIONS: Readonly<Record<string, readonly [number, number, string]>> = {};
