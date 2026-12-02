// 인물 데이터 (16~17장). 이름은 기획서 기준 가안.
window.LS = window.LS || {};

LS.CHARACTERS = {
  yoon_jaeha: {
    name: '윤재하',
    role: '주인공 · 전직 소방관',
    canDrive: true,
    traits: ['일반 운전', '응급처치', '장애물 제거 2시간 → 1시간 30분', '상처·물림 판별에 유리']
  },
  park_seoyun: {
    name: '박서윤',
    role: '전직 아파트 관리소 직원',
    canDrive: false,
    traits: ['건물 구조·수색에 익숙', '기본 수리', '운전 불가']
  },
  han_jungsu: {
    name: '한정수',
    role: '전직 버스 기사',
    canDrive: true,
    expert: 'driver',
    traits: ['운전 기력 시간당 -4', '본인이 운전한 구간 이동 시간 -10%', '합류 조건: 하루 운전 8시간까지'],
    joinCondition: '하루 운전 8시간까지',
    condition: 'drive8',
    warnLine: '하루 여덟 시간이라고 했잖소. 눈이 감겨서 사고 나면 다 죽어요.',
    leaveLine: '약속을 두 번이나 어겼으니 다음에 서는 곳에서 내리겠소.'
  },
  // 정비원 (16장 인물 목록: 외곽 고물상). 운전 여부는 기획서에 없어 임시로 불가
  oh_taeseok: {
    name: '오태석',
    role: '정비원 · 외곽 고물상 주인',
    canDrive: false,
    expert: 'mechanic',
    traits: ['정비원: 수리하면 내구도 +5 더', '고물·부품에 밝다', '운전 불가'],
    request: '주유소 빚 연료 1 대신 상환 · 5일'
  },
  // ---------- 주거 지역 (5단계, 16장 인물 목록) ----------
  kim_narae: {
    name: '김나래',
    role: '배달 경험 · 상인 · 주거 편의점',
    canDrive: true,                // 임시값: 배달 일을 했으니 운전 가능
    expert: 'local',
    traits: ['지역 경험자: 경로 정찰 2시간 → 1시간', '골목길을 잘 안다', '합류 조건: 하루 두 끼 정상 배급'],
    joinCondition: '하루 두 끼 정상 배급',
    condition: 'twoMeals',
    warnLine: '두 끼는 제대로 먹자고 했잖아요. 배고프면 다리가 안 움직여요.',
    leaveLine: '약속이 자꾸 깨지네요. 다음에 서는 곳에서 내릴게요.',
    request: '동생 집 조사 · 2인 2시간'
  },
  jung_minkyung: {
    name: '정민경',
    role: '하율 엄마 · 주거 아파트',
    canDrive: false,
    traits: ['아이와 함께 다닌다', '합류 조건: 가족을 떼어 놓지 않는다'],
    joinCondition: '가족을 분리하지 않는다',
    condition: 'family'
  },
  jung_hayul: {
    name: '정하율',
    role: '정민경의 딸 · 아홉 살',
    canDrive: false,
    child: true,                   // 아이는 일을 맡지 않는다 (잠·휴식만)
    traits: ['아이: 일을 맡지 않는다', '버스 창문에 그림을 그린다']
  },
  seo_dongjin: {
    name: '서동진',
    role: '약사 · 의료 · 주거 약국',
    canDrive: false,
    expert: 'pharmacist',
    traits: ['약사: 약국을 뒤지면 의약품 +1', '억제제 재료를 안다'],
    request: '억제제 재료 확보 · 5일 · 억제제 1 보상'
  },
  // 임시 인물 (2026-11-11, Claude 추가): 임시 동행과 검사(상처 판별)를 익히는 정직한 사람
  lee_junghoon: {
    name: '이정훈',
    role: '약을 구하러 나왔던 아버지',
    canDrive: false,
    traits: ['주거 지역 입구까지만 같이 간다', '주거 지역에 가족이 있다', '팔에 붕대를 감았다']
  },
  // 임시 인물 (2026-11-11, Claude 추가): 22장 '어디까지만 태워주세요'의 도로변 두 사람. 기획서에 이름이 없어 임시로 붙임
  go_mansik: {
    name: '고만식',
    role: '도로변에서 만난 형',
    canDrive: false,
    traits: ['다음 마을까지 태워 달라고 했다']
  },
  go_mansu: {
    name: '고만수',
    role: '도로변에서 만난 동생',
    canDrive: false,
    traits: ['형을 따라다닌다']
  },
  // 기획서 v3.3의 간호사 (첫 만남은 원래 도심 진료소). 2026-11-11: 첫 동료 분기에서 외곽 주유소에서 만나도록 바꿈
  lee_sua: {
    name: '이수아',
    role: '간호사 · 도심 진료소 출신',
    canDrive: true,              // 임시값: 기획서에 운전 여부가 없음
    expert: 'medic',
    traits: [
      '간호사: 약으로 치료하면 HP +20 (보통 +15)',
      '운전 가능'
    ],
    joinCondition: '감염자를 버리지 않는다',
    condition: 'noAbandon',
    warnLine: '물렸다고 길에 버리는 거, 저는 못 봐요. 한 번만 더 그러면 저도 내릴 거예요.',
    leaveLine: '약속했잖아요. 다음에 서는 곳에서 내릴게요.',
    request: '환자 1명을 의료대피소로 이송 · 좌석 1 · 3일'
  }
};

// 대피소에서 만나는 사람 (합류하지 않는다). 5단계 2차
Object.assign(LS.CHARACTERS, {
  song_jiho: {
    name: '송지호',
    role: '교사 · 주민 · 초등학교 대피소',
    host: true,
    canDrive: false,
    traits: ['학교에 남아 아이들을 돌본다 (합류하지 않음)', '아이 명단을 공항에 전해 줄 사람을 찾는다']
  },
  lim_hyejin: {
    name: '임혜진',
    role: '주민 대피소 연합 대표 · 자급 마을',
    host: true,
    canDrive: false,
    traits: ['자급 마을을 지킨다 (합류하지 않음)', '연합 무전망으로 소식을 주고받는다']
  }
});

// 권순자 · 보행 불편 노인 · 주민 · 외곽 주택 · 영구 합류 아님 (16장). 5단계 3차
LS.CHARACTERS.kwon_sunja = {
  name: '권순자',
  role: '보행 불편 노인 · 주민 · 외곽 주택',
  canDrive: false,
  elder: true,
  traits: ['다리가 불편해 일을 맡지 않는다', '자급 마을까지만 간다 (2일 안)']
};

// ---------- 도심 앞부분 (5단계 4차, 16장) ----------
Object.assign(LS.CHARACTERS, {
  bae_jinhyuk: {
    name: '배진혁',
    role: '일반 성인 · 무소속 · 도심 정류장',
    canDrive: true,                // [임시] 기획서에 운전 여부가 없음
    hiddenBite: true,              // 팔을 숨김·미열. 합류 24시간 뒤 발열 (17장)
    traits: ['먼저 태워 달라고 청했다', '팔을 잘 보여 주지 않는다', '운전 가능']
  },
  yoo_sangcheol: {
    name: '유상철',
    role: '상인 · 상인 무리 · 도심 교환 거점',
    canDrive: true,                // [임시]
    traits: ['교환품을 싣고 다닌다 (식량 보관 -10)', '합류 조건: 교환품이 식량 보관 10칸을 쓴다', '운전 가능'],
    joinCondition: '교환품이 식량 보관 10칸을 쓴다',
    condition: 'tradeGoods',
    foodCapUse: 10
  },
  // 임시 인물 (Claude 추가): 이수아의 부탁 '환자 1명 의료대피소 이송'의 환자. 기획서에 이름이 없음
  nam_gyuhyun: {
    name: '남규현',
    role: '다리를 다친 주민',
    canDrive: false,
    traits: ['다리를 다쳐 걷기 힘들다', '도심 진료소까지만 간다']
  },
  go_eunyoung: { name: '고은영', role: '의료 네트워크 대표 · 도심 진료소', host: true, canDrive: false, traits: ['합류하지 않는다'] },
  ma_deoksu: { name: '마덕수', role: '상인 무리 대표 · 도심 교환 거점', host: true, canDrive: false, traits: ['합류하지 않는다'] }
});

// 소속 집단 (16장 직책·소속). 없으면 무소속
const FACTION_OF = {
  lee_sua: 'medical', seo_dongjin: 'medical', go_eunyoung: 'medical',
  oh_taeseok: 'merchant', kim_narae: 'merchant', yoo_sangcheol: 'merchant', ma_deoksu: 'merchant',
  jung_minkyung: 'residents', jung_hayul: 'residents', song_jiho: 'residents', lim_hyejin: 'residents', kwon_sunja: 'residents'
};
Object.keys(FACTION_OF).forEach((id) => { LS.CHARACTERS[id].faction = FACTION_OF[id]; });

// 대피소에 맡길 수 있는 사람의 종류 (REFUGES.handover와 맞춘다)
LS.CHARACTERS.jung_minkyung.family = 'jung';
LS.CHARACTERS.jung_hayul.family = 'jung';

// 이번 버전에서 실제로 작동하는 것만 적는다 (2026-11-25, 기말 피드백 3번).
// perks: 태우면 바로 달라지는 점 · costs: 좌석·식량 말고 감수할 것 (합류 조건 포함)
// 합류 화면과 동료 패널에 그대로 보인다. 나중에 들어갈 능력은 docs/결정사항.md 13장에 적는다
const NOW = {
  yoon_jaeha: { perks: ['장애물 제거가 빠르다 (2시간 → 1시간 30분)', '검사할 때 물린 자국을 알아본다', '운전할 수 있다'], costs: ['주인공: 숨지거나 버스를 떠나면 여정이 끝난다'] },
  park_seoyun: { perks: ['정찰·파밍·정비를 맡을 수 있다'], costs: ['운전은 못 한다'] },
  han_jungsu: { perks: ['전문 기사: 운전할 때 기력 소모가 시간당 4 (보통 5)', '본인이 운전하면 이동 시간 -10%'], costs: ['합류 조건: 하루 운전 8시간까지 (넘기면 경고, 두 번이면 내린다)'] },
  lee_sua: { perks: ['간호사: 약으로 치료하면 HP +20 (보통 +15)', '간이 의무실이 있으면 달리는 중에도 치료한다', '운전할 수 있다'], costs: ['합류 조건: 물린 동료를 버리지 않는다 (어기면 경고, 두 번이면 내린다)'] },
  oh_taeseok: { perks: ['정비원: 버스를 고치면 내구도 +5 더 (+15 → +20)'], costs: ['운전은 못 한다'] },
  kim_narae: { perks: ['지역 경험자: 경로 정찰 2시간 → 1시간', '운전할 수 있다'], costs: ['합류 조건: 하루 두 끼 정상 배급 (반 배급·거르기면 경고, 두 번이면 내린다)'] },
  jung_minkyung: { perks: ['정찰·파밍 같은 일을 맡을 수 있다'], costs: ['합류 조건: 하율과 떨어지지 않는다 (둘이 함께 타고 함께 내린다)', '운전은 못 한다'] },
  jung_hayul: { perks: [], costs: ['아이라서 일을 맡지 않는다'] },
  seo_dongjin: { perks: ['약사: 약국을 뒤지면 의약품 +1회분'], costs: ['운전은 못 한다'] },
  bae_jinhyuk: { perks: ['운전할 수 있다'], costs: [] },
  yoo_sangcheol: { perks: ['운전할 수 있다'], costs: ['합류 조건: 교환품이 식량 보관 10칸을 차지한다 (40 → 30)'] },
  kwon_sunja: { perks: [], costs: ['다리가 불편해 일을 맡지 않는다', '2일 안에 자급 마을에 데려다 달라고 한다'] },
  lee_junghoon: { perks: [], costs: ['목적지까지만 가고 일은 맡지 않는다'] },
  go_mansik: { perks: [], costs: ['목적지까지만 가고 일은 맡지 않는다'] },
  go_mansu: { perks: [], costs: ['목적지까지만 가고 일은 맡지 않는다'] },
  nam_gyuhyun: { perks: [], costs: ['다리를 다쳐 일을 맡지 않는다'] }
};
Object.keys(NOW).forEach((id) => Object.assign(LS.CHARACTERS[id], NOW[id]));

// 대사창에 나오는 인물이 아닌 화자
LS.SPEAKERS = {
  narration: { name: '', portrait: null },
  radio: { name: '라디오', portrait: 'radio' },
  barricade: { name: '바리케이드의 사람', portrait: null }
};

// 공항 검문소 (2026-11-25): 군 연락망 대표. 합류하지 않는다
LS.CHARACTERS.ha_junki = { name: '하준기', role: '군 연락망 · 공항 검문소 중사', host: true, canDrive: false, faction: 'military', traits: ['합류하지 않는다'] };

// ---------- 군부대 주변 (2026-12-02, 16~17장) ----------
Object.assign(LS.CHARACTERS, {
  // 16장: 장우현 · 군인/군 · 군 검문소 근처 · 무장·운전 가능 · 탈영 불명. 17장 합류 조건 '자기 무기를 소지', 부탁 없음
  jang_woohyun: {
    name: '장우현', role: '군인 · 군 연락망 · 군 외곽 검문소 근처', canDrive: true, armed: true, reveals: 'sideRoad',
    joinCondition: '자기 무기를 지닌다', condition: 'ownWeapon',
    traits: ['무장한 군인', '운전 가능', '부대 이야기를 피한다'],
    perks: ['운전할 수 있다', '자기 무기가 있다 (무기 보관함을 쓰지 않는다)', '군부대 옆길을 안다 (숨은 길이 지도에 드러난다)'],
    costs: ['합류 조건: 자기 무기를 지닌다 (무기를 맡기라고 하지 않는다)']
  },
  // 16장: 문경호 · 예비군/군 · 군 주변 도로 · 중상·작업 불가. 17장 부탁 '검문소 무전 메모·4일'
  moon_kyungho: {
    name: '문경호', role: '예비군 · 군 연락망 · 군 주변 국도', canDrive: false,
    startInjury: { hp: 45, bleed: 'temp', sprain: true },   // [해석] '중상·작업 불가'를 6단계 부상으로: 처치한 출혈 + 염좌
    traits: ['크게 다쳤다 (출혈·염좌)', '군부대에 전할 무전 메모를 지녔다'],
    perks: [],
    costs: ['크게 다쳐 있다: 출혈(시간당 HP -2)과 염좌 — 치료하기 전에는 일을 못 한다', '부탁: 4일 안에 군부대 정문에 무전 메모 전하기']
  },
  // [임시 인물] 대피소에서 이야기하는 사람 (기획서에 이름 없음)
  baek_seungho: { name: '백승호', role: '군 연락망 · 군부대 정문 하사', host: true, canDrive: false, traits: ['합류하지 않는다'] },
  cha_eunbi: { name: '차은비', role: '의료 네트워크 · 수송대 의무 텐트 간호사', host: true, canDrive: false, traits: ['합류하지 않는다'] }
});
LS.CHARACTERS.jang_woohyun.faction = 'military';
LS.CHARACTERS.moon_kyungho.faction = 'military';
LS.CHARACTERS.baek_seungho.faction = 'military';
LS.CHARACTERS.cha_eunbi.faction = 'medical';
