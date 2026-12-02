// 버스 설비 (13장, 6단계 2026-12-02). 설치는 버스 안에서 1명이 한다 [결정: 침상 설치와 같은 1인]
// 설비 칸 4개 (좌석 복구 포함), 같은 설비는 두 번 달 수 없다. 차체 강화는 칸을 쓰지 않는다.
// parts·minutes: 기획서 13장 표 그대로 · power: 엔진이 켜져 있어야 돌아간다 (15장 전력)
window.LS = window.LS || {};

LS.FACILITIES = {
  seats:     { name: '좌석 복구',   parts: 3, minutes: 240, power: false, effect: '안전 좌석 6 → 8개' },
  beds:      { name: '휴식 침상',   parts: 4, minutes: 360, power: false, beds: 1, effect: '1인 · 달리는 중 기력 +2/시간 · 정차 중 수면 +3/시간' },
  infirmary: { name: '간이 의무실', parts: 5, minutes: 480, power: true,  effect: '약 치료 2시간 → 1시간 30분 · 간호사가 있으면 달리는 중에도 치료' },
  fridge:    { name: '냉장 보관함', parts: 3, minutes: 240, power: true,  foodCap: 20, effect: '식량 보관 +20인분 · 엔진을 켜면 신선식품이 96시간 가고 억제제가 상하지 않는다' },
  workbench: { name: '정비 작업대', parts: 3, minutes: 300, power: true,  effect: '버스 수리 +15 → +20 · 다른 설비 설치 시간 -20%' },
  radio:     { name: '통신 공간',   parts: 3, minutes: 240, power: true,  effect: '1명·1시간으로 주변 길·보급·대피소 정보 확인 · 부탁 연락(기한 연장)' },
  fueltank:  { name: '연료 확장',   parts: 3, minutes: 300, power: false, fuelCap: 4, effect: '연료 상한 6 → 10단위' }
};

// 칸을 쓰지 않는 개조 (13장): 한 번만
LS.BUS_UPGRADES = {
  armor: { name: '차체 강화', parts: 4, minutes: 360, maxDurability: 20, effect: '내구도 최대 100 → 120 (지금 내구도는 그대로) · 포위 피해 절반' }
};

LS.FACILITY_RULES = {
  removeMin: 120,            // 철거 2시간: 칸을 돌려받고, 실제로 쓴 부품의 50%를 내림으로 돌려받는다
  refund: 0.5,
  workbenchFactor: 0.8,      // 정비 작업대: 다른 설비 설치 시간 ×0.8 (자기 자신은 줄이지 않는다)
  mechanicFast: 0.75,        // 정비원(오태석): 설치 시간 ×0.75, 또는
  mechanicSaveMin: 3,        //   부품 3개 이상인 설비에서 부품 1개 절약 (둘 중 하나)
  workbenchRepair: 20,       // 정비 작업대가 돌아가면 기본 수리 +20 (정비원은 +5 더)
  radioMin: 60               // 통신 공간 정보 확인 1명·1시간
};
