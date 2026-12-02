// 지역·장소·경로 데이터 (05장). 2단계는 도시 외곽만 연다.
window.LS = window.LS || {};

// 전체 지역 (지도 오른쪽 위 작은 전체도에 표시)
LS.REGIONS = {
  outskirts:   { name: '도시 외곽' },
  residential: { name: '주거 지역' },
  downtown:    { name: '도심' },
  military:    { name: '군부대 주변' },
  airport:     { name: '공항 지역' }
};

// 장소. map: 지역 지도 좌표(1600x900 기준), spots: 정차 외부 화면의 건물 (x, y는 화면 백분율)
// type 'shelter'는 잠자리 건물 후보: 게임마다 60% 확률로 있다 (없으면 화면에 안 보인다)
LS.LOCATIONS = {
  start_firestation: {
    name: '버려진 소방서', region: 'outskirts', bg: 'outskirts', map: { x: 220, y: 640 },
    spots: [
      { id: 'fs_dorm', label: '소방서 2층 숙직실', type: 'house', x: 30, y: 30 },
      { id: 'fs_truck', label: '차고의 소방차', type: 'roadside_car', x: 20, y: 54 },
      { id: 'fs_lobby', label: '길 건너 교회', type: 'shelter', x: 48, y: 28 }
    ]
  },
  bus_garage: {
    name: '외곽 버스 차고지', region: 'outskirts', bg: 'street', map: { x: 300, y: 330 },
    spots: [
      { id: 'gr_office', label: '차고지 뒤 여관', type: 'shelter', x: 30, y: 42 },
      { id: 'gr_bus', label: '폐버스', type: 'roadside_car', x: 14, y: 64 }
    ]
  },
  outskirts_gas: {
    name: '외곽 주유소', region: 'outskirts', bg: 'street', map: { x: 560, y: 560 },
    spots: [
      { id: 'gs_pump', label: '주유소', type: 'gas_station', x: 22, y: 46 },
      { id: 'gs_shop', label: '주유소 편의점', type: 'convenience', x: 52, y: 40 },
      { id: 'gs_office', label: '언덕 위 모텔', type: 'shelter', x: 36, y: 22 }
    ]
  },
  outskirts_houses: {
    name: '외곽 주택가', region: 'outskirts', bg: 'street', map: { x: 560, y: 250 },
    spots: [
      { id: 'hs_a', label: '주택 A', type: 'house', x: 14, y: 42 },
      { id: 'hs_b', label: '주택 B', type: 'house', x: 34, y: 38 },
      { id: 'hs_c', label: '골목 끝 빈집', type: 'shelter', x: 54, y: 40 }
    ]
  },
  outskirts_pharmacy: {
    name: '외곽 약국 거리', region: 'outskirts', bg: 'street', map: { x: 880, y: 690 },
    spots: [
      { id: 'ph_store', label: '약국', type: 'pharmacy', x: 30, y: 42 },
      { id: 'ph_car', label: '도로변 차량', type: 'roadside_car', x: 14, y: 64 },
      { id: 'ph_room', label: '골목 안 원룸', type: 'shelter', x: 50, y: 30 }
    ]
  },
  outskirts_junkyard: {
    name: '외곽 고물상', region: 'outskirts', bg: 'street', map: { x: 900, y: 300 },
    spots: [
      { id: 'jk_yard', label: '고물상', type: 'junkyard', x: 30, y: 44 },
      { id: 'jk_office', label: '고물상 뒤 컨테이너', type: 'shelter', x: 56, y: 40 }
    ]
  },
  outskirts_mart: {
    name: '외곽 마트', region: 'outskirts', bg: 'street', map: { x: 1110, y: 520 },
    spots: [
      { id: 'mt_mart', label: '마트', type: 'mart', x: 28, y: 40 },
      { id: 'mt_house', label: '마트 옆 주택', type: 'house', x: 54, y: 42 },
      { id: 'mt_staff', label: '마트 뒤 빌라', type: 'shelter', x: 42, y: 20 }
    ]
  },
  // ---------- 주거 지역 (5단계) ----------
  // map: 그 지역 지도 좌표, alt: 이웃 지역 지도에도 보이는 경계 장소의 좌표
  residential_gate: {
    name: '주거 지역 입구', region: 'residential', bg: 'street', map: { x: 150, y: 470 }, alt: { outskirts: { x: 1440, y: 380 } },
    spots: [
      { id: 'rg_post', label: '검문 초소 잔해', type: 'roadside_car', x: 18, y: 62 },
      { id: 'rg_house', label: '길가 주택', type: 'house', x: 34, y: 38 },
      { id: 'rg_shelter', label: '초소 옆 컨테이너', type: 'shelter', x: 52, y: 28 }
    ]
  },
  res_conv: {
    name: '주거 편의점', region: 'residential', bg: 'street', map: { x: 400, y: 250 },
    spots: [
      { id: 'rc_store', label: '24시 편의점', type: 'convenience', x: 28, y: 42 },
      { id: 'rc_room', label: '편의점 위층 원룸', type: 'house', x: 50, y: 38 },
      { id: 'rc_shelter', label: '상가 2층 학원', type: 'shelter', x: 40, y: 20 }
    ]
  },
  res_apart: {
    name: '주거 아파트 단지', region: 'residential', bg: 'street', map: { x: 430, y: 690 },
    spots: [
      { id: 'ra_101', label: '101동', type: 'apartment', x: 22, y: 40 },
      { id: 'ra_102', label: '102동', type: 'apartment', x: 44, y: 36 },
      { id: 'ra_car', label: '지하 주차장 차량', type: 'roadside_car', x: 16, y: 64 },
      { id: 'ra_shelter', label: '관리사무소', type: 'shelter', x: 54, y: 22 }
    ]
  },
  res_pharm: {
    name: '주거 약국 거리', region: 'residential', bg: 'street', map: { x: 720, y: 450 },
    spots: [
      { id: 'rp_store', label: '큰길 약국', type: 'pharmacy', x: 28, y: 42 },
      { id: 'rp_mart', label: '동네 마트', type: 'mart', x: 50, y: 38 },
      { id: 'rp_shelter', label: '건너편 의원 대기실', type: 'shelter', x: 40, y: 20 }
    ]
  },
  res_school: {
    name: '초등학교', region: 'residential', bg: 'street', map: { x: 760, y: 170 },
    spots: [
      { id: 'rs_meal', label: '급식실', type: 'school', x: 28, y: 42 },
      { id: 'rs_gym', label: '체육관 대피소', type: 'refuge', x: 50, y: 30 }
    ]
  },
  res_cross: {
    name: '큰 교차로', region: 'residential', bg: 'street', map: { x: 1010, y: 560 },
    spots: [
      { id: 'rx_gas', label: '교차로 주유소', type: 'gas_station', x: 24, y: 44 },
      { id: 'rx_cars', label: '사고 차량들', type: 'roadside_car', x: 46, y: 60 },
      { id: 'rx_bar', label: '교차로 바리케이드', type: 'barricade', x: 64, y: 40 }
    ]
  },
  res_village: {
    name: '자급 마을', region: 'residential', bg: 'outskirts', map: { x: 880, y: 770 },
    spots: [
      { id: 'rv_field', label: '마을 밭 옆 창고', type: 'house', x: 30, y: 44 },
      { id: 'rv_hall', label: '마을회관 (연합 거점)', type: 'refuge', x: 48, y: 30 }
    ]
  },
  res_bridge: {
    name: '하천 다리', region: 'residential', bg: 'street', map: { x: 1260, y: 330 },
    spots: [
      { id: 'rb_truck', label: '다리 위 버려진 트럭', type: 'roadside_car', x: 30, y: 56 }
    ]
  },
  // ---------- 도심 앞부분 (5단계 4차). 도심은 무리가 크다 (35%, 중·대규모) ----------
  downtown_gate: {
    name: '도심 입구', region: 'downtown', bg: 'street', map: { x: 160, y: 330 }, alt: { residential: { x: 1500, y: 300 } },
    spots: [
      { id: 'dg_check', label: '버려진 검문소 차량', type: 'roadside_car', x: 18, y: 62 },
      { id: 'dg_shop', label: '입구 상가 편의점', type: 'convenience', x: 34, y: 40 },
      { id: 'dg_shelter', label: '상가 2층 사무실', type: 'shelter', x: 54, y: 26 }
    ]
  },
  dt_stop: {
    name: '도심 정류장', region: 'downtown', bg: 'street', map: { x: 470, y: 210 },
    spots: [
      { id: 'ds_kiosk', label: '정류장 매점', type: 'convenience', x: 26, y: 44 },
      { id: 'ds_bus', label: '멈춘 시내버스', type: 'roadside_car', x: 14, y: 64 },
      { id: 'ds_shelter', label: '지하상가 관리실', type: 'shelter', x: 50, y: 28 }
    ]
  },
  dt_clinic: {
    name: '도심 진료소', region: 'downtown', bg: 'street', map: { x: 440, y: 640 },
    spots: [
      { id: 'dc_clinic', label: '진료소 (의료 거점)', type: 'refuge', x: 44, y: 28 },
      { id: 'dc_pharm', label: '진료소 앞 약국', type: 'pharmacy', x: 22, y: 44 },
      { id: 'dc_snack', label: '골목 분식집', type: 'convenience', x: 66, y: 46 }   // 밸런스 2026-12-02: 도심~공항 구간 식량 [임시]
    ]
  },
  dt_market: {
    name: '도심 교환 거점', region: 'downtown', bg: 'street', map: { x: 800, y: 430 },
    spots: [
      { id: 'dm_base', label: '주차 빌딩 교환 거점', type: 'refuge', x: 40, y: 28 },
      { id: 'dm_house', label: '뒷골목 주택', type: 'house', x: 18, y: 46 }
    ]
  },
  dt_mall: {
    name: '도심 백화점', region: 'downtown', bg: 'street', map: { x: 1120, y: 250 },
    spots: [
      { id: 'dl_mart', label: '지하 식품관', type: 'mart', x: 24, y: 42 },
      { id: 'dl_parking', label: '주차장 차량', type: 'roadside_car', x: 14, y: 64 },
      { id: 'dl_shelter', label: '옥상 직원 휴게실', type: 'shelter', x: 50, y: 22 }
    ]
  },
  dt_tower: {
    name: '도심 방송탑 사거리', region: 'downtown', bg: 'street', map: { x: 1150, y: 680 },
    spots: [
      { id: 'dw_gas', label: '사거리 주유소', type: 'gas_station', x: 24, y: 44 },
      { id: 'dw_house', label: '방송탑 관리동', type: 'house', x: 46, y: 36 },
      { id: 'dw_shelter', label: '관리동 숙직실', type: 'shelter', x: 56, y: 22 },
      { id: 'dw_store', label: '사거리 편의점', type: 'convenience', x: 72, y: 46 }   // 밸런스 2026-12-02 [임시]
    ]
  },
  // ---------- 공항 지역 (2026-11-25, 기말: 공항에서 끝나는 한 판) ----------
  // 공항은 무리가 크다 (40%, 21일째부터 45%, 중·대규모). 검문소를 지나야 접수대에 갈 수 있다
  airport_road: {
    name: '공항 고속도로 입구', region: 'airport', bg: 'street', map: { x: 160, y: 450 }, alt: { downtown: { x: 1400, y: 460 } },
    spots: [
      { id: 'ar_cars', label: '고속도로 정체 차량', type: 'roadside_car', x: 16, y: 64 },
      { id: 'ar_rest', label: '휴게소 편의점', type: 'convenience', x: 32, y: 40 },
      { id: 'ar_shelter', label: '휴게소 숙직실', type: 'shelter', x: 52, y: 26 }
    ]
  },
  ap_market: {
    name: '공항 앞 교환소', region: 'airport', bg: 'street', map: { x: 540, y: 270 },
    spots: [
      { id: 'am_base', label: '렌터카 주차장 교환소', type: 'refuge', x: 40, y: 28 },
      { id: 'am_hotel', label: '공항 호텔 주방', type: 'mart', x: 20, y: 44 }
    ]
  },
  ap_cargo: {
    name: '화물 터미널', region: 'airport', bg: 'street', map: { x: 560, y: 690 },
    spots: [
      { id: 'ac_fuel', label: '항공 급유 차량', type: 'gas_station', x: 22, y: 46 },
      { id: 'ac_shed', label: '정비 창고', type: 'junkyard', x: 46, y: 38 },
      { id: 'ac_shelter', label: '화물 사무실', type: 'shelter', x: 58, y: 22 },
      { id: 'ac_kiosk', label: '화물 터미널 매점', type: 'convenience', x: 74, y: 46 }   // 밸런스 2026-12-02 [임시]
    ]
  },
  ap_checkpoint: {
    name: '공항 검문소', region: 'airport', bg: 'street', map: { x: 960, y: 460 },
    spots: [
      { id: 'ap_gate', label: '군 검문소', type: 'checkpoint', x: 44, y: 30 }
    ]
  },
  ap_terminal: {
    name: '공항 대피 접수대', region: 'airport', bg: 'street', map: { x: 1360, y: 460 }, terminal: true,
    spots: []
  },
  // ---------- 군부대 주변 (2026-12-02, 05장·14장·16장). 무리 30%·중규모 ----------
  // 주거 지역에서 도심과 다리를 거치지 않고 공항 화물 터미널로 이어지는 다른 길 [해석: 기획서는 지역만 정하고 연결은 정하지 않음]
  military_gate: {
    name: '군부대 진입로', region: 'military', bg: 'street', map: { x: 160, y: 450 }, alt: { residential: { x: 1480, y: 720 } },
    spots: [
      { id: 'mg_truck', label: '불탄 군용 트럭', type: 'roadside_car', x: 18, y: 62 },
      { id: 'mg_store', label: '진입로 구멍가게', type: 'convenience', x: 34, y: 40 },
      { id: 'mg_shelter', label: '버려진 면회객 숙소', type: 'shelter', x: 54, y: 26 }
    ]
  },
  mil_road: {
    name: '군 주변 국도', region: 'military', bg: 'street', map: { x: 470, y: 260 },
    spots: [
      { id: 'mr_cars', label: '국도 정체 차량', type: 'roadside_car', x: 16, y: 64 },
      { id: 'mr_gas', label: '국도변 주유소', type: 'gas_station', x: 30, y: 44 },
      { id: 'mr_house', label: '국도변 식당', type: 'house', x: 50, y: 38 }
    ]
  },
  mil_checkpoint: {
    name: '군 외곽 검문소', region: 'military', bg: 'street', map: { x: 470, y: 690 },
    spots: [
      { id: 'mc_jeep', label: '버려진 군용 지프', type: 'roadside_car', x: 18, y: 62 },
      { id: 'mc_post', label: '검문 초소 막사', type: 'shelter', x: 46, y: 30 }
    ]
  },
  mil_camp: {
    name: '수송대 대기 캠프', region: 'military', bg: 'outskirts', map: { x: 820, y: 500 },
    spots: [
      { id: 'mp_tent', label: '의무 텐트 (의료 네트워크)', type: 'refuge', x: 44, y: 28 },
      { id: 'mp_houses', label: '관사 아파트', type: 'apartment', x: 20, y: 42 }
    ]
  },
  mil_base: {
    name: '군부대 정문', region: 'military', bg: 'street', map: { x: 1120, y: 280 },
    spots: [
      { id: 'mb_gate', label: '정문 위병소 (군 연락망 거점)', type: 'refuge', x: 44, y: 28 },
      { id: 'mb_px', label: '부대 앞 마트', type: 'mart', x: 20, y: 42 }
    ]
  },
  mil_depot: {
    name: '군 보급창', region: 'military', bg: 'street', map: { x: 1150, y: 710 },
    spots: [
      { id: 'md_fuel', label: '보급창 급유소', type: 'gas_station', x: 22, y: 46 },
      { id: 'md_store', label: '보급 창고', type: 'depot', x: 44, y: 38 },
      { id: 'md_shelter', label: '경비 막사', type: 'shelter', x: 60, y: 22 }
    ]
  },
  mil_exit: {
    name: '비행장 옆 도로', region: 'military', bg: 'street', map: { x: 1460, y: 500 }, alt: { airport: { x: 200, y: 790 } },
    spots: [
      { id: 'mx_cars', label: '철조망 옆 차량', type: 'roadside_car', x: 16, y: 64 },
      { id: 'mx_shed', label: '비행장 정비 창고', type: 'junkyard', x: 40, y: 40 }
    ]
  }
};

// 경로: 기본 운전 시간(시간). road: '큰길'은 처음엔 미확인 (도로 사건 40%)
LS.ROUTES = [
  { a: 'start_firestation', b: 'bus_garage', hours: 3, road: '큰길' },
  { a: 'start_firestation', b: 'outskirts_gas', hours: 3, road: '큰길' },
  { a: 'bus_garage', b: 'outskirts_houses', hours: 4, road: '큰길' },
  { a: 'outskirts_gas', b: 'outskirts_houses', hours: 4, road: '큰길' },
  { a: 'outskirts_gas', b: 'outskirts_pharmacy', hours: 5, road: '큰길' },
  { a: 'outskirts_houses', b: 'outskirts_junkyard', hours: 5, road: '큰길' },
  { a: 'outskirts_pharmacy', b: 'outskirts_mart', hours: 3, road: '큰길' },
  { a: 'outskirts_junkyard', b: 'outskirts_mart', hours: 3, road: '큰길' },
  { a: 'outskirts_junkyard', b: 'residential_gate', hours: 6, road: '큰길' },
  { a: 'outskirts_mart', b: 'residential_gate', hours: 5, road: '큰길' },
  { a: 'outskirts_pharmacy', b: 'residential_gate', hours: 7, road: '큰길' },
  // 주거 지역 (5단계, 시간은 임시값: 입구 → 도심 입구 최단 약 15시간)
  { a: 'residential_gate', b: 'res_conv', hours: 4, road: '큰길' },
  { a: 'residential_gate', b: 'res_apart', hours: 4, road: '큰길' },
  { a: 'res_conv', b: 'res_school', hours: 3, road: '큰길' },
  { a: 'res_conv', b: 'res_pharm', hours: 4, road: '큰길' },
  { a: 'res_apart', b: 'res_pharm', hours: 3, road: '큰길' },
  { a: 'res_apart', b: 'res_village', hours: 4, road: '큰길' },
  { a: 'res_school', b: 'res_bridge', hours: 5, road: '큰길' },
  { a: 'res_pharm', b: 'res_cross', hours: 3, road: '큰길' },
  { a: 'res_cross', b: 'res_bridge', hours: 3, road: '큰길' },
  { a: 'res_cross', b: 'res_village', hours: 3, road: '큰길' },
  { a: 'res_bridge', b: 'downtown_gate', hours: 3, road: '다리', closesDay: 10 },   // D7 예고, D10부터 폐쇄 (05장)
  // 숨은 길: 다리가 닫히면 드러나는 우회로 (05장 예시 '하천 관리도로', 6~10시간 우회)
  { a: 'res_village', b: 'downtown_gate', hours: 9, road: '하천 관리도로', hidden: true },
  // 도심 앞부분 (5단계 4차, 시간은 임시값: 도심 입구 → 공항 고속도로 입구 최단 약 13시간)
  { a: 'downtown_gate', b: 'dt_stop', hours: 3, road: '큰길' },
  { a: 'downtown_gate', b: 'dt_clinic', hours: 4, road: '큰길' },
  { a: 'dt_stop', b: 'dt_market', hours: 3, road: '큰길' },
  { a: 'dt_clinic', b: 'dt_market', hours: 3, road: '큰길' },
  { a: 'dt_stop', b: 'dt_mall', hours: 4, road: '큰길' },
  { a: 'dt_market', b: 'dt_mall', hours: 3, road: '큰길' },
  { a: 'dt_market', b: 'dt_tower', hours: 4, road: '큰길' },
  { a: 'dt_clinic', b: 'dt_tower', hours: 5, road: '큰길' },
  { a: 'dt_mall', b: 'airport_road', hours: 4, road: '큰길' },
  { a: 'dt_tower', b: 'airport_road', hours: 4, road: '큰길' },
  // 공항 지역 (시간은 임시값: 고속도로 입구 → 접수대 최단 7시간 + 검문)
  { a: 'airport_road', b: 'ap_market', hours: 3, road: '큰길' },
  { a: 'airport_road', b: 'ap_cargo', hours: 3, road: '큰길' },
  { a: 'ap_market', b: 'ap_checkpoint', hours: 3, road: '큰길' },
  { a: 'ap_cargo', b: 'ap_checkpoint', hours: 4, road: '큰길' },
  { a: 'ap_checkpoint', b: 'ap_terminal', hours: 1, road: '검문 통과로', safe: true },  // 군이 지키는 길: 도로 사건 없음
  // 군부대 주변 (2026-12-02): 주거 지역 → 군부대 → 공항 화물 터미널. 도심과 다리를 거치지 않는다
  { a: 'res_village', b: 'military_gate', hours: 4, road: '큰길' },
  { a: 'res_cross', b: 'military_gate', hours: 4, road: '큰길' },
  { a: 'military_gate', b: 'mil_road', hours: 4, road: '큰길' },
  { a: 'military_gate', b: 'mil_checkpoint', hours: 3, road: '큰길' },
  { a: 'mil_road', b: 'mil_camp', hours: 4, road: '큰길' },
  { a: 'mil_checkpoint', b: 'mil_camp', hours: 3, road: '큰길' },
  { a: 'mil_road', b: 'mil_base', hours: 5, road: '큰길' },
  { a: 'mil_camp', b: 'mil_base', hours: 3, road: '큰길' },
  { a: 'mil_camp', b: 'mil_depot', hours: 4, road: '큰길' },
  { a: 'mil_base', b: 'mil_depot', hours: 4, road: '큰길' },
  { a: 'mil_base', b: 'mil_exit', hours: 6, road: '큰길' },
  { a: 'mil_depot', b: 'mil_exit', hours: 3, road: '큰길' },
  // 숨은 길 (05장 예시 '군부대 옆길'): 장우현이 합류하면 드러난다
  { a: 'mil_checkpoint', b: 'mil_depot', hours: 2, road: '군부대 옆길', hidden: true, reveal: 'sideRoad' },
  { a: 'mil_exit', b: 'ap_cargo', hours: 3, road: '큰길' }
];

// 운전 시간 배율 적용 (data/config.js routeScale). 30분 단위로 반올림
LS.ROUTES.forEach((r) => { r.hours = Math.max(1, Math.round(r.hours * (LS.CONFIG.routeScale || 1) * 2) / 2); });
