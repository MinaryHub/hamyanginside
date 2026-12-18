/**
 * 함양군 생활편의 시설 — Overture Maps (2026-11-18.0) 및 공개 표준데이터.
 *
 * 손으로 고치지 말 것. `scripts/fetch-overture-hamyang.py` / `npm run facilities:fetch` 가 만든다.
 *
 * 공원 17곳 · 주차장 108곳 · 공중화장실 31곳
 */

export interface Park {
  name: string;
  kind: string;
  addr: string;
  /** 면적 m² */
  area: number | null;
  lat: number;
  lng: number;
}

export interface ParkingLot {
  name: string;
  kind: string;
  addr: string;
  /** 주차 구획 수 */
  slots: number | null;
  /** 유료 / 무료 */
  fee: string;
  /** 평일 운영시간 "09:00~18:00" — 비어 있으면 정보 없음 */
  weekday: string;
  charge: string;
  lat: number;
  lng: number;
}

export interface SecurityCam {
  purpose: string;
  addr: string;
  cams: number;
  lat: number;
  lng: number;
}

export interface PublicToilet {
  name: string;
  addr: string;
  hours: string;
  diaper: boolean;
  bell: boolean;
  cctv: boolean;
  disabled: boolean;
  lat: number;
  lng: number;
}

export const HAMYANG_PARKS: Park[] = [
  {
    "name": "지리산국립공원",
    "kind": "공원",
    "addr": "마천면 삼정리",
    "area": null,
    "lat": 35.331092,
    "lng": 127.652893
  },
  {
    "name": "함양 학사루",
    "kind": "공원",
    "addr": "",
    "area": null,
    "lat": 35.51974,
    "lng": 127.724834
  },
  {
    "name": "Jirisan National Park",
    "kind": "공원",
    "addr": "",
    "area": null,
    "lat": 35.521101,
    "lng": 127.73252
  },
  {
    "name": "상림 이끼원",
    "kind": "공원",
    "addr": "1070 Gyosan-ri, Hamyang-eup",
    "area": null,
    "lat": 35.524357,
    "lng": 127.720354
  },
  {
    "name": "광풍루",
    "kind": "공원",
    "addr": "",
    "area": null,
    "lat": 35.629244,
    "lng": 127.812889
  },
  {
    "name": "농월정",
    "kind": "공원",
    "addr": "구서동 86-17",
    "area": null,
    "lat": 35.628697,
    "lng": 127.784104
  },
  {
    "name": "남덕유산",
    "kind": "공원",
    "addr": "",
    "area": null,
    "lat": 35.767519,
    "lng": 127.679507
  },
  {
    "name": "지리산조망공원",
    "kind": "공원",
    "addr": "Guyang-ri, Macheon-myeon",
    "area": null,
    "lat": 35.441401,
    "lng": 127.693308
  },
  {
    "name": "산청한방테마파크",
    "kind": "공원",
    "addr": "금서면 특리 1300-25",
    "area": null,
    "lat": 35.453788,
    "lng": 127.779107
  },
  {
    "name": "지리산국립공원 관리사무소 함양분소",
    "kind": "공원",
    "addr": "마천면 강청리 653-3",
    "area": null,
    "lat": 35.376829,
    "lng": 127.662742
  },
  {
    "name": "임천어린이공원",
    "kind": "근린공원",
    "addr": "경상남도 함양군 마천면",
    "area": 3070,
    "lat": 35.395256,
    "lng": 127.663831
  },
  {
    "name": "상림 잔디밭",
    "kind": "근린공원",
    "addr": "경상남도 함양군 함양읍",
    "area": 4233,
    "lat": 35.523985,
    "lng": 127.71902
  },
  {
    "name": "하림공원",
    "kind": "근린공원",
    "addr": "경상남도 함양군 함양읍",
    "area": 114605,
    "lat": 35.511328,
    "lng": 127.739131
  },
  {
    "name": "천왕할매공원",
    "kind": "근린공원",
    "addr": "경상남도 함양군 마천면",
    "area": 845,
    "lat": 35.362726,
    "lng": 127.680701
  },
  {
    "name": "지리산자연휴양림",
    "kind": "근린공원",
    "addr": "경상남도 함양군 마천면",
    "area": 281739,
    "lat": 35.345298,
    "lng": 127.643001
  },
  {
    "name": "산성자연휴양림",
    "kind": "근린공원",
    "addr": "경상남도 함양군 서상면",
    "area": 6003,
    "lat": 35.697586,
    "lng": 127.657739
  },
  {
    "name": "상림공원",
    "kind": "근린공원",
    "addr": "경상남도 함양군 함양읍",
    "area": 141220,
    "lat": 35.527581,
    "lng": 127.716887
  }
];

export const HAMYANG_PARKING: ParkingLot[] = [
  {
    "name": "마천면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 마천면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.441544,
    "lng": 127.692712
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.463075,
    "lng": 127.663703
  },
  {
    "name": "휴천면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 휴천면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.444457,
    "lng": 127.700519
  },
  {
    "name": "휴천면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 휴천면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.438553,
    "lng": 127.762448
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.483446,
    "lng": 127.685637
  },
  {
    "name": "해송마을 주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.484836,
    "lng": 127.693771
  },
  {
    "name": "상림공원주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.524026,
    "lng": 127.721382
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.52494,
    "lng": 127.722802
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.529882,
    "lng": 127.718261
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.529329,
    "lng": 127.719091
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.528363,
    "lng": 127.719922
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.523882,
    "lng": 127.724434
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.52266,
    "lng": 127.727855
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.521272,
    "lng": 127.730677
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.520682,
    "lng": 127.729152
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.520627,
    "lng": 127.730134
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.520687,
    "lng": 127.731858
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.520788,
    "lng": 127.731572
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.520669,
    "lng": 127.731044
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.52134,
    "lng": 127.731404
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.520946,
    "lng": 127.732574
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.520275,
    "lng": 127.732348
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.52035,
    "lng": 127.73091
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.519401,
    "lng": 127.731671
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.519765,
    "lng": 127.732111
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.518295,
    "lng": 127.731986
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.518495,
    "lng": 127.72982
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.51854,
    "lng": 127.729393
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.518976,
    "lng": 127.729403
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.520316,
    "lng": 127.72976
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.51983,
    "lng": 127.726391
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.518562,
    "lng": 127.726061
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.519415,
    "lng": 127.726553
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.519254,
    "lng": 127.725606
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.518655,
    "lng": 127.725487
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.519551,
    "lng": 127.725996
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.520174,
    "lng": 127.724935
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.520315,
    "lng": 127.725501
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.520399,
    "lng": 127.724435
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.520602,
    "lng": 127.724686
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.521018,
    "lng": 127.724665
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.520777,
    "lng": 127.725174
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.520819,
    "lng": 127.727054
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.522216,
    "lng": 127.7274
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.522285,
    "lng": 127.726174
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.521968,
    "lng": 127.723977
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.517481,
    "lng": 127.726918
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.518187,
    "lng": 127.727475
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.517461,
    "lng": 127.729239
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.51056,
    "lng": 127.734014
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.510278,
    "lng": 127.736689
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.510877,
    "lng": 127.738807
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.510851,
    "lng": 127.740664
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.525533,
    "lng": 127.77152
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.525942,
    "lng": 127.771024
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.526439,
    "lng": 127.77048
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.524099,
    "lng": 127.754722
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.524203,
    "lng": 127.761618
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.525,
    "lng": 127.764188
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.525095,
    "lng": 127.764831
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.526631,
    "lng": 127.767204
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.52268,
    "lng": 127.736776
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.523701,
    "lng": 127.741567
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.523539,
    "lng": 127.742254
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.524383,
    "lng": 127.743642
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.523885,
    "lng": 127.74397
  },
  {
    "name": "함양읍 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 함양읍",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.529179,
    "lng": 127.751224
  },
  {
    "name": "수동면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 수동면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.54527,
    "lng": 127.796808
  },
  {
    "name": "수동면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 수동면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.545443,
    "lng": 127.793637
  },
  {
    "name": "수동면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 수동면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.546978,
    "lng": 127.78261
  },
  {
    "name": "백전면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 백전면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.556086,
    "lng": 127.614827
  },
  {
    "name": "대안리 주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 백전면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.555993,
    "lng": 127.614785
  },
  {
    "name": "백전면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 백전면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.591974,
    "lng": 127.646301
  },
  {
    "name": "백전면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 백전면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.597588,
    "lng": 127.649447
  },
  {
    "name": "백전면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 백전면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.598377,
    "lng": 127.623501
  },
  {
    "name": "산삼휴양림주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 서상면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.694395,
    "lng": 127.656702
  },
  {
    "name": "주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 서상면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.644968,
    "lng": 127.661453
  },
  {
    "name": "서상면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 서상면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.682029,
    "lng": 127.675814
  },
  {
    "name": "안의면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 안의면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.687379,
    "lng": 127.763364
  },
  {
    "name": "안의면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 안의면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.68649,
    "lng": 127.763586
  },
  {
    "name": "안의면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 안의면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.683235,
    "lng": 127.76668
  },
  {
    "name": "안의면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 안의면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.674699,
    "lng": 127.773646
  },
  {
    "name": "안의면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 안의면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.671261,
    "lng": 127.78513
  },
  {
    "name": "용추계곡",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 안의면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.668871,
    "lng": 127.787614
  },
  {
    "name": "서하면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 서하면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.650671,
    "lng": 127.738988
  },
  {
    "name": "안의면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 안의면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.623182,
    "lng": 127.782252
  },
  {
    "name": "서하면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 서하면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.621739,
    "lng": 127.742481
  },
  {
    "name": "서하면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 서하면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.59719,
    "lng": 127.663339
  },
  {
    "name": "주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 백전면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.591232,
    "lng": 127.66183
  },
  {
    "name": "병곡면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 병곡면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.569177,
    "lng": 127.714894
  },
  {
    "name": "병곡면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 병곡면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.56662,
    "lng": 127.715677
  },
  {
    "name": "지곡면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 지곡면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.588553,
    "lng": 127.744862
  },
  {
    "name": "버스주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 안의면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.628572,
    "lng": 127.813307
  },
  {
    "name": "마천면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 마천면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.392762,
    "lng": 127.700048
  },
  {
    "name": "추성리 주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 마천면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.389438,
    "lng": 127.696191
  },
  {
    "name": "마천면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 마천면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.363203,
    "lng": 127.680904
  },
  {
    "name": "마천면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 마천면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.365437,
    "lng": 127.68116
  },
  {
    "name": "마천면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 마천면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.386549,
    "lng": 127.695045
  },
  {
    "name": "마천면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 마천면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.397302,
    "lng": 127.666932
  },
  {
    "name": "마천면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 마천면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.40731,
    "lng": 127.669911
  },
  {
    "name": "주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 마천면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.403464,
    "lng": 127.685384
  },
  {
    "name": "문수사 주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 휴천면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.412255,
    "lng": 127.730722
  },
  {
    "name": "마천면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 마천면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.412754,
    "lng": 127.703785
  },
  {
    "name": "마천면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 마천면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.359438,
    "lng": 127.646389
  },
  {
    "name": "마천면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 마천면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.358437,
    "lng": 127.679432
  },
  {
    "name": "마천면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 마천면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.363118,
    "lng": 127.680269
  },
  {
    "name": "서상면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 서상면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.717945,
    "lng": 127.661891
  },
  {
    "name": "서상면 공영주차장",
    "kind": "공영/노외",
    "addr": "경상남도 함양군 서상면",
    "slots": null,
    "fee": "정보 없음",
    "weekday": "",
    "charge": "",
    "lat": 35.710659,
    "lng": 127.683389
  }
];

export const HAMYANG_SECURITY_CAMS: SecurityCam[] = [];

export const HAMYANG_TOILETS: PublicToilet[] = [
  {
    "name": "화장실",
    "addr": "경상남도 함양군 함양읍",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.476231,
    "lng": 127.662041
  },
  {
    "name": "함양읍 공중화장실",
    "addr": "경상남도 함양군 함양읍",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.483383,
    "lng": 127.685671
  },
  {
    "name": "함양읍 공중화장실",
    "addr": "경상남도 함양군 함양읍",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.523727,
    "lng": 127.721865
  },
  {
    "name": "함양읍 공중화장실",
    "addr": "경상남도 함양군 함양읍",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.524659,
    "lng": 127.719684
  },
  {
    "name": "함양읍 공중화장실",
    "addr": "경상남도 함양군 함양읍",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.518417,
    "lng": 127.729519
  },
  {
    "name": "함양읍 공중화장실",
    "addr": "경상남도 함양군 함양읍",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.510822,
    "lng": 127.73789
  },
  {
    "name": "수동면 공중화장실",
    "addr": "경상남도 함양군 수동면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.550538,
    "lng": 127.80456
  },
  {
    "name": "수동면 공중화장실",
    "addr": "경상남도 함양군 수동면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.552064,
    "lng": 127.806561
  },
  {
    "name": "함양읍 공중화장실",
    "addr": "경상남도 함양군 함양읍",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.531668,
    "lng": 127.71433
  },
  {
    "name": "안의면 공중화장실",
    "addr": "경상남도 함양군 안의면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.691343,
    "lng": 127.760238
  },
  {
    "name": "안의면 공중화장실",
    "addr": "경상남도 함양군 안의면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.694792,
    "lng": 127.758251
  },
  {
    "name": "안의면 공중화장실",
    "addr": "경상남도 함양군 안의면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.686357,
    "lng": 127.763682
  },
  {
    "name": "안의면 공중화장실",
    "addr": "경상남도 함양군 안의면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.688694,
    "lng": 127.762929
  },
  {
    "name": "안의면 공중화장실",
    "addr": "경상남도 함양군 안의면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.683494,
    "lng": 127.76683
  },
  {
    "name": "안의면 공중화장실",
    "addr": "경상남도 함양군 안의면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.674689,
    "lng": 127.773411
  },
  {
    "name": "서하면 공중화장실",
    "addr": "경상남도 함양군 서하면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.621551,
    "lng": 127.74259
  },
  {
    "name": "서하면 공중화장실",
    "addr": "경상남도 함양군 서하면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.597288,
    "lng": 127.663642
  },
  {
    "name": "백전면 공중화장실",
    "addr": "경상남도 함양군 백전면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.591323,
    "lng": 127.661408
  },
  {
    "name": "마천면 공중화장실",
    "addr": "경상남도 함양군 마천면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.392689,
    "lng": 127.700806
  },
  {
    "name": "마천면 공중화장실",
    "addr": "경상남도 함양군 마천면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.391346,
    "lng": 127.696793
  },
  {
    "name": "마천면 공중화장실",
    "addr": "경상남도 함양군 마천면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.38982,
    "lng": 127.696399
  },
  {
    "name": "마천면 공중화장실",
    "addr": "경상남도 함양군 마천면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.40719,
    "lng": 127.66992
  },
  {
    "name": "마천면 공중화장실",
    "addr": "경상남도 함양군 마천면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.375219,
    "lng": 127.62712
  },
  {
    "name": "마천면 공중화장실",
    "addr": "경상남도 함양군 마천면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.36552,
    "lng": 127.622564
  },
  {
    "name": "마천면 공중화장실",
    "addr": "경상남도 함양군 마천면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.359553,
    "lng": 127.646385
  },
  {
    "name": "마천면 공중화장실",
    "addr": "경상남도 함양군 마천면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.352214,
    "lng": 127.622448
  },
  {
    "name": "마천면 공중화장실",
    "addr": "경상남도 함양군 마천면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.358276,
    "lng": 127.679651
  },
  {
    "name": "마천면 공중화장실",
    "addr": "경상남도 함양군 마천면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.363115,
    "lng": 127.680053
  },
  {
    "name": "마천면 공중화장실",
    "addr": "경상남도 함양군 마천면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.363057,
    "lng": 127.680704
  },
  {
    "name": "마천면 공중화장실",
    "addr": "경상남도 함양군 마천면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.332652,
    "lng": 127.716225
  },
  {
    "name": "서상면 공중화장실",
    "addr": "경상남도 함양군 서상면",
    "hours": "",
    "diaper": false,
    "bell": false,
    "cctv": false,
    "disabled": false,
    "lat": 35.717885,
    "lng": 127.661515
  }
];
