// 작업 배치 (07장): 외부 확인·정찰·파밍·장애물 제거·잠자리(건물·침낭·환자용 침상)·경계·회복 대화
// 모든 작업은 '배정'만 하고, 시간은 플레이어가 흘린다. 실수는 시작할 때 한 번 판정해 저장하고 작업의 절반을 넘기면 적용한다.
window.LS = window.LS || {};

LS.Tasks = (function () {
  const R = () => LS.Rules;
  const C = () => LS.CONFIG;
  const josa = (w, p) => LS.Rules.josa(w, p);
  let seq = 1;
  let watchersAtStart = 0;   // 이번 진행 구간이 시작될 때 경계를 서던 인원

  // crew: 필요한 인원 (multi면 그 이상 가능). timed: 시간을 정해 두는 일 (잠·경계). isSleep: 깊은 잠 보너스 대상
  const DEF = {
    check_outside:   { label: '외부 확인',       crew: 1, minutes: 10,  outside: true, noSlow: true,
                       help: '창밖에서 선반이 비었는지 확인해요. 비어 있으면 긴 수색 없이 떠날 수 있어요.' },
    scout_area:      { label: '주변 정찰',       crew: 2, minutes: 60,  drain: 'scout', mistake: 'scout', heavy: true, outside: true,
                       help: '주변 건물과 보급 가능성, 근처 무리를 확인하고 경보 함정을 설치해요. 정찰한 곳에서는 침낭으로 자도 안전해요.' },
    scout_route:     { label: '경로 정찰',       crew: 1, minutes: 120, drain: 'scout', mistake: 'scout', heavy: true, outside: true,
                       help: '이 길의 차단과 우회로를 미리 확인해요. 도로 사건 40% → 20%.' },
    farm:            { label: '파밍',            crew: 2,               drain: 'heavy', mistake: 'farm', heavy: true, outside: true,
                       help: '건물 안을 뒤져 물자를 가져와요. 끝까지 못 하면 한 만큼만 가져와요.' },
    remove_obstacle: { label: '장애물 조사·제거', crew: 2,               drain: 'heavy', mistake: 'obstacle', heavy: true, outside: true,
                       help: '길을 막은 잔해를 조사하고 치워요. 끝나면 지도에서 남은 구간을 이어갈 수 있어요.' },
    // 잠자리 건물: 가는 길+내부 확인(1시간) → 잠 → 버스로 돌아오기. 확인한 뒤에는 가는 길 → 잠 → 돌아오기
    shelter:         { label: '잠자리',          crew: 1, multi: true, outside: true, noWork: true, isSleep: true },
    camp:            { label: '침낭 수면',       crew: 1, multi: true, timed: true, rest: 'sleepBag', outside: false, noWork: true, isSleep: true,
                       help: '버스 옆에 침낭을 깔고 바로 자요. 기력 +3/시간. 무리가 와도 정찰(경보 함정)이 있으면 2시간 전에, 경계 2명이 있으면 30분 전에 깨워 줘요. 둘 다 없으면 모르고 자다가 다치거나 물릴 수 있어요.' },
    watch:           { label: '경계',            crew: 1, multi: true, timed: true, drain: 'light', outside: false,
                       help: '깨어서 망을 봐요. 기력 -3/시간, 그동안 잘 수 없어요. 1명이면 버스 안의 사람(도둑 등)은 막지만, 무리에 대비해 침낭을 지키려면 2명 이상이 서야 해요.' },
    interview:       { label: '면담',            crew: 1, minutes: 60,  drain: 'light', outside: false, noSlow: true, person: true,
                       help: '1시간 이야기를 나눠요. 말이 앞뒤가 맞는지, 어디로 가려는지, 의도를 봐요.' },
    inspect:         { label: '검사',            crew: 1, minutes: 60,  drain: 'light', outside: false, noSlow: true, person: true,
                       help: '1시간 동안 짐과 몸을 살펴요. 무기·물자·상처·물린 자국을 봐요. 상처는 윤재하가 더 잘 가려봐요.' },
    sleep_bed:       { label: '환자용 침상 수면', crew: 1, multi: true, timed: true, rest: 'sleepBed', outside: false, noWork: true, isSleep: true,
                       help: '버스 안 환자용 침상(1개)에 누워서 자요. 기력 +3/시간. 식중독·부상인 사람을 먼저 눕혀요.' },
    talk:            { label: '회복 대화',       crew: 2, minutes: 60,  outside: false, noSlow: true,
                       help: '두 사람이 1시간 이야기해요. 정신력이 낮은 쪽 +5, 상대 +2 (각자 하루 1회).' },
    repair:          { label: '버스 정비',       crew: 1, minutes: 180, drain: 'heavy', mistake: 'repair', heavy: true, outside: true,
                       help: '부품 2개로 버스를 손봐요. 3시간 · 내구도 +15. 부품은 시작할 때 써요.' },
    fight:           { label: '무리 정리',       crew: 1, multi: true, minutes: 30, outside: true, noSlow: true, system: true },
    // 5단계 2차: 대피소·바리케이드
    lodge:           { label: '대피소 숙박',     crew: 1, multi: true, timed: true, rest: 'sleepBuilding', outside: true, noWork: true, isSleep: true,
                       help: '대피소 안에서 자요. 기력 +5/시간 · 깊은 잠. 묵는 동안 버스도 담장 안에 세워서 이곳에는 무리가 오지 않아요. 대가는 일행 전체 한 번이에요.' },
    helpout:         { label: '일손 돕기',       crew: 1, minutes: 120, drain: 'heavy', heavy: true, outside: true,
                       help: '2시간 동안 다친 사람을 돌보고 발전기·울타리를 손봐 줘요. 평판이 오른다 (대피소마다 하루 한 번).' },
    parley:          { label: '협상',            crew: 1, minutes: 30, drain: 'light', outside: true, noSlow: true,
                       help: '30분 동안 말로 통행료를 깎아 봐요. 실패할 수도 있어요 (한 번만).' },
    // 5단계 3차: 부탁에서 하는 일 (조사·재료 찾기·구조). 시간은 부탁마다 다르다
    errand:          { label: '부탁 일',         crew: 2, minutes: 120, drain: 'heavy', heavy: true, outside: true,
                       help: '맡은 부탁의 일을 해요. 끝나면 부탁이 완료돼요.' },
    // 6단계: 치료 (11장). patient: 돌보는 사람(crew명)을 고르고, 치료받는 사람은 task.patient로 함께 묶인다
    // moving: 달리는 중에도 할 수 있다 (약 치료는 간호사 + 간이 의무실일 때만)
    treat:           { label: '약 치료',         crew: 1, drain: 'light', outside: false, patient: true, moving: true },
    firstaid:        { label: '임시 출혈 처치',   crew: 1, drain: 'light', outside: false, patient: true, moving: true, noSlow: true,
                       help: '약 없이 상처를 눌러 묶어요 (30분). 피를 완전히 멈추지는 못해요: 시간당 HP -3 → -2. 아무나 할 수 있어요.' },
    care:            { label: '약 없이 간병',     crew: 1, drain: 'light', outside: false, patient: true, noSlow: true,
                       help: '약 없이 8시간 곁에서 돌봐요. HP +5 (한 사람당 24시간에 1번). 출혈·염좌·감염은 낫지 않고, 처치 안 한 출혈이 있으면 회복하지 못해요.' },
    clinic:          { label: '진료소 치료',     crew: 1, outside: true, noWork: true, noSlow: true, selfPatient: true,
                       help: '진료소에 들어가 2시간 치료받아요. 출혈·염좌를 고치고 HP +15.' },
    // 6단계: 버스 설비 (13장). 설치는 정비라서 정비 사고 표를 쓴다 [해석]
    install:         { label: '설비 설치',       crew: 1, drain: 'heavy', heavy: true, mistake: 'repair', outside: false, install: true },
    uninstall:       { label: '설비 철거',       crew: 1, drain: 'heavy', heavy: true, outside: false, install: true },
    radio:           { label: '통신 확인',       crew: 1, drain: 'light', outside: false, noSlow: true },
    // 6단계: 해독제 일손 (12장). 치료·정비 합계 20시간 (2명이면 각 10시간). 멈춰도 한 만큼은 남는다
    // 밸런스 (2026-12-02): 길 위에서 연료가 떨어졌을 때 빠져나갈 길 [해석]. 도로를 따라 걸으며 버려진 차의 연료를 빼 온다
    siphon:          { label: '버려진 차 연료 빼 오기', crew: 2, minutes: 180, drain: 'heavy', heavy: true, outside: true, mistake: 'farm',
                       help: '도로를 따라 걸으며 멈춘 차들의 연료를 조금씩 빼 와요. 2명 · 3시간 · 연료 0.3~0.6단위. 여러 번 할 수 있어요.' },
    // 6단계: 독자 행동 (18장, 신뢰 20~39). 불만이 쌓인 사람이 스스로 쉰다. 플레이어가 배정하지 않는다
    strike:          { label: '혼자 쉬는 중',     crew: 1, timed: true, rest: 'seatRest', outside: false, noWork: true, system: true },
    labor:           { label: '해독제 일손',     crew: 1, multi: true, drain: 'heavy', heavy: true, outside: true,
                       help: '거점의 환자를 돌보고 발전기·차량을 손봐 줘요. 모두 20시간어치 (2명이면 각 10시간). 기력이 30에 닿으면 멈추지만 한 만큼은 남아요.' }
  };

  const PHASE = { check: '확인·바리케이드 치는 중', walk: '가는 중', sleep: '자는 중', return: '돌아오는 중', hold: '위협 앞에서', clear: '정리·바리케이드 치는 중' };

  // 실수 결과 (07장 표)
  const SEVERITY = {
    scout:    { minor: { text: '소음을 냈다. 주변 위험이 커졌다.', noise: true }, injury: { hp: -5 }, major: { hp: -15 } },
    farm:     { minor: { text: '물자 일부를 잃었다. (20% 손실)', loss: 0.2 }, injury: { hp: -5 }, major: { hp: -15 } },
    obstacle: { minor: { text: '작업이 30분 늦어졌다.', delay: 30 },         injury: { hp: -8 }, major: { hp: -20 } },
    repair:   { minor: { text: '작업이 30분 늦어졌다.', delay: 30 },         injury: { hp: -5 }, major: { hp: -15 } }
  };

  function def(type) { return DEF[type]; }

  // 작업 속도: 기력 60 미만이 섞이면 느려진다. 대화·외부 확인처럼 가벼운 일은 예외 (2026-11-10)
  function speedOf(type, ms) { return DEF[type].noSlow || !ms.length ? 1 : R().speedFactor(ms); }
  function members(state, task) { return task.members.map((id) => R().member(state, id)).filter(Boolean); }
  // 일하는 사람 (치료받는 사람은 빼고): 속도·기력 소모는 이 사람들 기준
  function workers(state, task) { return members(state, task).filter((m) => m.id !== task.patient); }
  function find(state, id) { return state.tasks.find((t) => t.id === id); }
  function names(ms) { return ms.map((m) => R().name(m.id)).join('·'); }
  function spotOf(state, task) {
    const place = LS.State.place(state, task.locId);
    return task.spotId && place ? place.spots[task.spotId] : null;
  }

  // 잠자리 건물 안을 확인할 사람: 고른 사람 중 기력이 가장 많고 밖에 나갈 수 있는 사람
  function checkerOf(state, ms) {
    const ok = ms.filter((m) => R().canHeavy(state, m) && R().canOutside(state, m));
    return ok.length ? ok.reduce((a, b) => (b.energy > a.energy ? b : a)) : null;
  }

  function watchers(state) { return state.tasks.filter((t) => t.type === 'watch').reduce((n, t) => n + members(state, t).length, 0); }

  // 침낭이 안전한가: 이 장소를 정찰했거나(경보 함정), 경계가 2명 이상 서 있다
  function campSafety(state) {
    const place = LS.State.place(state);
    if (place && place.scouted) return { safe: true, why: '정찰함: 무리가 2시간 거리에 오면 경보 함정이 깨운다' };
    const w = Math.max(watchersAtStart, watchers(state));
    if (w >= 2) return { safe: true, why: `경계 ${w}명: 무리가 30분 거리에 오면 깨운다` };
    return { safe: false, why: w === 1 ? '경계 1명 (2명 이상 필요)' : '정찰·경계 없음: 무리가 와도 모른다' };
  }

  // Sim이 매 진행 구간마다 작업보다 먼저 부른다 (경계가 이번 구간에 끝나도 그 구간은 지켜 준 것으로 친다)
  function beginStep(state) { watchersAtStart = watchers(state); }

  // ---------- 작업량 ----------
  function workMinutes(state, type, ids, opts) {
    const d = DEF[type];
    if (type === 'farm') {
      const spot = LS.State.place(state).spots[opts.spotId];
      return LS.SPOT_TYPES[spot.type].hours * 60;
    }
    if (type === 'remove_obstacle') {
      if (state.roadside && state.roadside.obstacleLeft != null) return state.roadside.obstacleLeft;
      const R2 = C().road;
      return R2.investigateMin + (ids.includes('yoon_jaeha') ? R2.removeMinFirefighter : R2.removeMin);
    }
    if (type === 'errand') return LS.Requests.workMinutes(opts.purpose, state);
    if (type === 'treat') return LS.Medical.treatMinutes(state);
    if (type === 'firstaid') return C().injury.firstAidMin;
    if (type === 'care') return C().treat.careMin;
    if (type === 'clinic') return C().clinic.minutes;
    if (type === 'install') return LS.Bus.plan(state, opts.facility, R().member(state, ids[0]), opts.mode).minutes;
    if (type === 'uninstall') return LS.FACILITY_RULES.removeMin;
    if (type === 'radio') return LS.FACILITY_RULES.radioMin;
    if (type === 'labor') return Math.ceil(LS.Medical.laborLeft(state, state.locationId) / Math.max(1, ids.length));
    // 지역 경험자(김나래): 경로 정찰 2시간 → 1시간 (16장 전문가)
    if (type === 'scout_route' && ids.some((id) => (LS.CHARACTERS[id] || {}).expert === 'local')) return 60;
    return d.minutes || 0;
  }

  // ---------- 가능 여부 ----------
  function validateCore(state, type, ids, opts) {
    const d = DEF[type];
    opts = opts || {};
    if (state.travel && !d.moving) return '이동 중에는 할 수 없다';
    if (!ids.length) return '인원을 고르세요';
    if (d.multi ? ids.length < d.crew : ids.length !== d.crew) return `${d.crew}명${d.multi ? ' 이상' : ''}이 필요하다`;
    const ms = ids.map((id) => R().member(state, id));
    if (ms.some((m) => !m)) return '없는 인원이 있다';
    const busy = ms.find((m) => m.task);
    if (busy) return `${josa(R().name(busy.id), '은는')} 다른 일을 하고 있다`;
    if (state.travel && ms.some((m) => m.id === state.travel.driverId)) return '운전 중인 사람은 맡을 수 없다';
    if (d.outside && LS.Zombie.siegeActive(state)) return '포위 중에는 밖에 나갈 수 없다';
    const tempM = ms.find((m) => m.temp);
    if (tempM && !d.isSleep && !d.selfPatient) return `${josa(R().name(tempM.id), '은는')} 목적지까지 가는 동행이라 일을 맡지 않는다`;
    const kid = ms.find((m) => LS.CHARACTERS[m.id].child);
    if (kid && ((!d.isSleep && !d.selfPatient) || opts.clear)) return `${josa(R().name(kid.id), '은는')} 아이라서 일을 맡지 않는다`;
    // 출혈 중이거나 HP가 너무 낮으면 가벼운 일도 못 한다 (11장 '출혈: 작업 불가', HP 1~15 치료·휴식만)
    if (!d.isSleep && !d.selfPatient) {
      const hurt = ms.find((m) => !R().canWork(state, m));
      if (hurt) return `${josa(R().name(hurt.id), '은는')} 지금 일을 맡을 수 없다 (${R().bodyBlock(state, hurt, 'work')})`;
    }
    if (d.patient) {
      const pb = patientBlock(state, type, ms, opts);
      if (pb) return pb;
    }
    if (type === 'install') {
      const ib = LS.Bus.installBlock(state, opts.facility);
      if (ib) return ib;
      const pl = LS.Bus.plan(state, opts.facility, ms[0], opts.mode);
      if (state.resources.parts < pl.parts) return `부품 ${pl.parts}개가 필요하다 (지금 ${state.resources.parts}개)`;
    }
    if (type === 'uninstall') { const rb = LS.Bus.removeBlock(state, opts.slot); if (rb) return rb; }
    if (type === 'siphon') {
      if (state.locationId !== 'roadside') return '도로 위에서만 할 수 있다';
      if (state.resources.fuel >= LS.CONFIG.siphon.maxFuel) return `연료가 ${LS.CONFIG.siphon.maxFuel}단위 넘게 있으면 하지 않는다`;
      if (state.tasks.some((t) => t.type === 'siphon')) return '이미 연료를 빼러 갔다';
    }
    if (type === 'labor') {
      const lb = LS.Medical.laborBlock(state, state.locationId);
      if (lb) return lb;
      if (ids.length > LS.ANTIDOTE.laborCrewMax) return `일손은 ${LS.ANTIDOTE.laborCrewMax}명까지`;
      if (state.tasks.some((t) => t.type === 'labor')) return '이미 일손을 돕는 중이다';
    }
    if (type === 'radio') {
      const rb = LS.Bus.radioBlock(state);
      if (rb) return rb;
      if (!LS.Bus.RADIO_KIND[opts.purpose]) return '무엇을 확인할지 고르세요';
      if (state.tasks.some((t) => t.type === 'radio')) return '이미 누가 통신 공간을 쓰고 있다';
    }
    if (type === 'clinic') {
      const cost = LS.Medical.clinicCost(state);
      if (!cost) return '진료소가 아니다';
      if (!LS.Factions.entry(state, state.locationId).open) return LS.Factions.entry(state, state.locationId).why;
      const p = ms[0];
      if (!p.bleed && !p.sprain && p.hp >= 100) return `${josa(R().name(p.id), '은는')} 치료할 데가 없다`;
      if (!LS.Factions.canPay(state, cost)) return `치료 대가 ${LS.Factions.costText(cost)}이 모자라다`;
    }
    if (d.person) {
      const r = state.people[opts.person];
      if (!r || r.status !== 'met' || r.at !== state.locationId) return '이야기할 사람이 없다';
      if (type === 'interview' && r.interviewed) return '이미 면담했다';
      if (type === 'inspect' && r.inspected) return '이미 검사했다';
      if (state.tasks.some((t) => t.person === opts.person)) return '이미 확인하는 중이다';
      const zb = LS.People.talkBlock(state);
      if (zb) return zb;
    }
    const worse = ms.find((m) => R().infectionStage(state, m) === '악화');
    if (worse && !d.isSleep) return `${josa(R().name(worse.id), '은는')} 감염이 악화돼 누워 있어야 한다`;
    if (type === 'repair') {
      if (state.resources.parts < C().repair.parts) return `부품이 ${C().repair.parts}개 필요하다`;
      if (state.bus.durability >= state.bus.maxDurability) return '내구도가 이미 가득하다';
    }
    if (d.outside && !d.noWork) {
      const sick = ms.find((m) => !R().canOutside(state, m));
      if (sick) return `${josa(R().name(sick.id), '은는')} 밖에 나갈 수 없다 (${R().bodyBlock(state, sick, 'outside') || 'HP 낮음'})`;
    }
    if (d.heavy) {
      const tired = ms.find((m) => !R().canHeavy(state, m));
      if (tired) {
        const why = R().bodyBlock(state, tired, 'heavy');
        return why === '기력 30 이하' || !why ? `${R().name(tired.id)}의 기력이 부족하다 (30 이하)` : `${josa(R().name(tired.id), '은는')} 힘든 일을 할 수 없다 (${why})`;
      }
    }
    const place = LS.State.place(state);
    const spot = opts.spotId && place ? place.spots[opts.spotId] : null;
    if (type === 'farm' || type === 'check_outside') {
      if (!spot || !LS.SPOT_TYPES[spot.type].loot) return '수색할 수 없는 곳이다';
      if (spot.checkedEmpty === true || (spot.farmedOnce && LS.World.isEmpty(spot))) return '비어 있다';
      if (type === 'check_outside' && (spot.farmedOnce || spot.checkedEmpty != null)) return '이미 확인했다';
    }
    if (type === 'shelter') {
      if (!spot || !spot.building || spot.absent) return '잘 곳이 없다';
      if (spot.building.abandoned) return '포기한 건물이다';
      const threat = spot.building.checked && spot.building.threat;
      if (threat && !opts.clear) return '안에 좀비가 있다. 먼저 처리해야 한다';
      if (!threat && opts.clear) return '처리할 좀비가 없다';
      if (opts.clear) {
        const weak = ms.find((m) => !R().canHeavy(state, m) || !R().canOutside(state, m));
        if (weak) return `${josa(R().name(weak.id), '은는')} 지금 싸울 수 없다 (기력 30 초과·밖에 나갈 수 있어야 함)`;
      }
      // 바리케이드를 친 뒤에는 다른 사람도 나중에 따로 가서 잘 수 있다. 확인·처리하는 중에는 기다린다
      const busyHere = state.tasks.find((t) => t.type === 'shelter' && t.spotId === opts.spotId && (t.phase === 'check' || t.phase === 'hold' || t.phase === 'clear' || (t.clear && t.phase === 'walk')));
      if (busyHere) return `먼저 간 사람이 안을 ${busyHere.clear ? '처리하는' : '확인하고 바리케이드를 치는'} 중이다 (약 ${R().hoursLabel(Math.max(0, busyHere.phaseEnd - state.minute))})`;
      if (!spot.building.checked && !checkerOf(state, ms)) return '안을 확인할 사람이 없다 (기력 30 초과, 밖에 나갈 수 있어야 함)';
    }
    if (type === 'sleep_bed') {
      const n = LS.State.beds(state);
      const used = state.tasks.filter((t) => t.type === 'sleep_bed').reduce((k, t) => k + t.members.length, 0);
      if (ids.length + used > n) return `침상은 ${n}개뿐이다 (남은 침상 ${Math.max(0, n - used)}개)`;
    }
    if (type === 'scout_area' && place && place.scouted) return '이미 정찰했다';
    if (type === 'scout_route') {
      const info = state.routes[opts.routeKey];
      if (!info) return '갈 수 없는 길이다';
      if (info.known || info.traveled) return '이미 확인한 길이다';
      if (state.locationId === 'roadside') return '도로 위에서는 할 수 없다';
    }
    if (type === 'remove_obstacle' && !(state.roadside && state.roadside.blocked)) return '치울 장애물이 없다';
    if (type === 'lodge') return LS.Factions.lodgeBlock(state);
    if (type === 'errand') return LS.Requests.errandBlock(state, opts.purpose);
    if (type === 'helpout' || type === 'parley') {
      if (state.tasks.some((t) => (t.type === 'helpout' || t.type === 'parley') && t.locId === state.locationId)) return '이미 누군가 가 있다';
      if (opts.purpose === 'refuge') {
        const rf = LS.Factions.refugeAt(state.locationId);
        if (!rf) return '대피소가 아니다';
        if (!LS.Factions.entry(state, state.locationId).open) return LS.Factions.entry(state, state.locationId).why;
        const hb = LS.Factions.helpBlock(state, state.locationId);
        if (hb) return hb;
      } else {
        const b = LS.Factions.barAt(state);
        if (!b || b.resolved) return '막힌 바리케이드가 없다';
        if (type === 'helpout' && b.offer !== 'help') return '먼저 협상해야 한다';
        if (type === 'parley' && b.offer !== 'parley') return b.talkTried ? '이미 협상해 봤다' : '먼저 협상해야 한다';
        if (LS.Factions.hostileOwner(state, b)) return '적대 집단이라 상대해 주지 않는다';
      }
    }
    return '';
  }

  // 리더 신뢰에 따른 거부 (18장, 6단계): 다른 조건을 다 통과한 배치만, 위험·불공정하면 신뢰 구간에 따라 거부한다
  function validate(state, type, ids, opts) {
    const r = validateCore(state, type, ids, opts);
    return r || LS.Leader.blockReason(state, type, ids, opts || {});
  }

  // 치료받는 사람 확인 (돌보는 사람 ms는 위에서 확인했다)
  function patientBlock(state, type, ms, opts) {
    const p = R().member(state, opts.patient);
    if (!p) return '치료받을 사람이 없다';
    const pn = R().name(p.id);
    if (ms.some((m) => m.id === p.id)) return '자기 자신은 돌볼 수 없다';
    if (p.task) return `${josa(pn, '은는')} 다른 일을 하고 있다 (먼저 중단하세요)`;
    if (state.travel && state.travel.driverId === p.id) return `${josa(pn, '은는')} 운전 중이다`;
    if (state.tasks.some((t) => t.patient === p.id)) return `${josa(pn, '은는')} 이미 치료받는 중이다`;
    if (type === 'treat') {
      if (state.resources.meds < C().treat.meds) return '의약품이 없다';
      if (p.hp >= 100 && !p.bleed) return `${josa(pn, '은는')} 치료할 데가 없다`;
      if (state.travel) return LS.Medical.movingTreatBlock(state, ms[0], p);
    }
    if (type === 'firstaid') {
      if (!p.bleed) return `${josa(pn, '은는')} 피를 흘리지 않는다`;
      if (p.bleed.temp) return '이미 임시 처치를 했다 (더 멈추려면 약 치료)';
    }
    if (type === 'care') {
      if (p.hp >= 100) return `${josa(pn, '은는')} 돌볼 데가 없다`;
      if (p.bleed && !p.bleed.temp) return '처치하지 않은 출혈이 있으면 간병으로 회복하지 못한다 (먼저 임시 출혈 처치)';
      if (LS.Zombie.siegeActive(state)) return '포위 중에는 간병할 수 없다 (안전한 정차 장소에서만)';
      if (!LS.Medical.careReady(state, p)) return `${josa(pn, '은는')} 오늘 이미 간병받았다 (24시간에 1번)`;
    }
    return '';
  }

  // 모두 밖으로 나가게 되는가 (버스가 비면 엔진이 꺼진다)
  function wouldEmptyBus(state, type, ids) {
    if (!DEF[type].outside || type === 'lodge') return false;   // 대피소 숙박은 버스도 담장 안에 둔다
    return state.crew.every((m) => ids.includes(m.id) || isOutside(state, m));
  }

  function isOutside(state, m) {
    if (!m.task) return false;
    const t = find(state, m.task);
    return !!(t && DEF[t.type].outside);
  }

  // ---------- 미리보기 (배정 화면 수치) ----------
  function preview(state, type, ids, opts) {
    const d = DEF[type];
    opts = opts || {};
    const reason = validate(state, type, ids, opts);
    const ms = ids.map((id) => R().member(state, id)).filter(Boolean);
    const out = { reason, minutes: 0, drain: 0, mistake: null, checker: null };
    // 치료: 얼마나 회복하는가
    if (type === 'treat') { out.hpGain = LS.Medical.treatHp(ms[0]); out.meds = C().treat.meds; }
    if (type === 'care') out.hpGain = C().treat.careHp;
    if (type === 'clinic') { out.hpGain = C().clinic.hp; out.cost = LS.Medical.clinicCost(state); }
    if (type === 'install' && LS.Bus.def(opts.facility)) { const pl = LS.Bus.plan(state, opts.facility, ms[0], opts.mode); out.parts = pl.parts; out.note = pl.note; }
    if (type === 'shelter') { out.checker = checkerOf(state, ms); return out; }
    if (d.timed) {
      out.minutes = opts.hours ? opts.hours * 60 : 0;
      if (d.drain) out.drain = Math.round(-C().energy[d.drain] * out.minutes / 60);
      return out;
    }
    const base = workMinutes(state, type, ids, opts);
    out.minutes = Math.ceil(base / speedOf(type, ms));
    out.drain = d.drain ? Math.round(-C().energy[d.drain] * out.minutes / 60) : 0;
    if (d.mistake && ms.length) out.mistake = R().mistakeChance(ms, false);
    return out;
  }

  // ---------- 시작 ----------
  function start(state, type, ids, opts) {
    opts = opts || {};
    const reason = validate(state, type, ids, opts);
    if (reason) return { error: reason };
    const d = DEF[type];
    const ms = ids.map((id) => R().member(state, id));
    const patient = d.patient ? R().member(state, opts.patient) : null;
    const task = {
      id: 't' + (seq++),
      type,
      members: patient ? ids.concat([patient.id]) : ids.slice(),
      patient: patient ? patient.id : (d.selfPatient ? ids[0] : null),
      locId: state.locationId,
      spotId: opts.spotId || null,
      routeKey: opts.routeKey || null,
      person: opts.person || null,       // 면담·검사 대상 (만남 id)
      purpose: opts.purpose || null,     // 일손 돕기·협상: refuge | barricade | parley
      startedAt: state.minute,
      workDone: 0,
      workTotal: workMinutes(state, type, ids, opts),
      endAt: d.timed ? state.minute + Math.round(opts.hours * 60) : null,
      outcome: null,
      victimIndex: 0
    };
    if (d.mistake) {
      task.outcome = R().rollOutcome(R().mistakeChance(ms, false));
      task.victimIndex = R().randInt(0, ms.length - 1);
      if (task.outcome === 'minor' && SEVERITY[d.mistake].minor.delay) task.workTotal += SEVERITY[d.mistake].minor.delay;
    }
    let detail = names(ms);
    if (type === 'repair') {
      state.resources.parts -= C().repair.parts;
      detail += ` · 부품 -${C().repair.parts}`;
    }
    if (type === 'lodge') detail += ` · ${LS.Factions.startLodge(state, opts.hours || 8)}`;
    // 약 치료: 의약품은 시작할 때 쓰고, 출혈은 그때 멈춘다. HP는 끝나야 오른다 (11장)
    if (type === 'treat') {
      state.resources.meds -= C().treat.meds;
      detail += ` → ${R().name(patient.id)} · 의약품 -${C().treat.meds}`;
      if (patient.bleed) { patient.bleed = null; detail += ' · 출혈이 멈췄다'; }
      if (state.travel) detail += ' · 달리는 중 치료 (간호사 + 간이 의무실)';
    }
    if (type === 'treat') task.hpGain = LS.Medical.treatHp(ms[0]);   // 간호사가 하면 +20
    // 설비 설치: 부품은 시작할 때 쓴다. 중단하면 진척을 남겨 두고, 다시 시작하면 부품 없이 이어 한다
    if (type === 'install') {
      const id = opts.facility;
      const pl = LS.Bus.plan(state, id, ms[0], opts.mode);
      state.bus.pending = state.bus.pending || {};
      if (!state.bus.pending[id]) {
        state.resources.parts -= pl.parts;
        state.bus.pending[id] = { workTotal: pl.minutes, workDone: 0, parts: pl.parts };
        detail += ` · 부품 -${pl.parts}`;
      } else detail += ' · 하던 설치를 이어 한다';
      if (pl.note) detail += ` · ${pl.note}`;
      task.facility = id;
    }
    if (type === 'uninstall') { task.slot = opts.slot; task.facName = (state.bus.facilities[opts.slot] || {}).name; }
    if (type === 'firstaid' || type === 'care') detail += ` → ${R().name(patient.id)}`;
    if (type === 'clinic') {
      const cost = LS.Medical.clinicCost(state);
      LS.Factions.pay(state, cost);
      detail += ` · ${LS.Factions.costText(cost)}`;
      const p = ms[0];
      if (p.bleed) { p.bleed = null; task.stoppedBleed = true; detail += ' · 출혈이 멈췄다'; }   // 진료소는 들어가자마자 피부터 멈춘다
    }
    if (type === 'errand') LS.Requests.onErrandStart(state, opts.purpose);
    if (type === 'shelter') {
      const spot = spotOf(state, task);
      task.walk = spot.walk;
      task.hours = opts.hours || 8;
      task.clear = !!opts.clear;                         // 안의 좀비를 처리하러 가는가
      task.sleepAfter = !opts.clear || !!opts.sleepAfter; // 처리한 뒤 그대로 자는가
      if (task.clear) {
        setPhase(task, 'walk', state.minute);
        detail += ` · 안의 좀비 처리 (${ms.length}명)${task.sleepAfter ? ' 후 잠' : ''}`;
      } else if (!spot.building.checked) {
        task.checker = checkerOf(state, ms).id;
        setPhase(task, 'check', state.minute);
        detail += ` · 확인·바리케이드: ${R().name(task.checker)}`;
      } else {
        setPhase(task, 'walk', state.minute);
      }
    }
    if (d.isSleep) ms.forEach((m) => { m.sleepStreak = 0; });
    state.tasks.push(task);
    ms.forEach((m) => { m.task = task.id; });
    if (patient) patient.task = task.id;
    const share = LS.Leader.onStart(state, type, ids);   // 밖 힘든 일 기록 · 대장이 직접 나서면 부담 분담 +2 (참조 A)
    if (share) detail += ` · ${share} (부담 분담)`;
    const shelterTitle = task.clear ? `${josa(spotLabel(state, task), '으로')} 좀비를 처리하러 간다` : `${josa(spotLabel(state, task), '으로')} 자러 간다`;
    LS.State.addLog(state, type === 'shelter' ? shelterTitle : `${taskTitle(state, task)} 시작`, false, 'task', detail);
    updateBusPresence(state);
    return { task };
  }

  function setPhase(task, phase, now) {
    task.phase = phase;
    const len = phase === 'check' ? C().shelter.checkTotalMin : phase === 'sleep' ? task.hours * 60
      : phase === 'clear' ? C().zombie.fight.minutes : phase === 'hold' ? Infinity : task.walk;
    task.phaseEnd = now + len;
  }

  // 잠자리 건물 안의 숨은 위협 (08장 15%)
  // 혼자 갔으면 돌아오고, 그 건물을 포기할지 사람을 보내 처리할지 정한다.
  // 여럿이 갔으면 그 자리에서 물러나거나 처리한다. 인원이 많을수록 다칠 위험이 낮다 (2026-11-11 결정)
  function threatEvent(state, task, ms) {
    const title = spotLabel(state, task);
    const spotId = task.spotId;
    const team = ms.filter((m) => R().canHeavy(state, m) && R().canOutside(state, m));
    const giveUp = {
      label: '이 건물은 포기한다',
      run: (s) => {
        const sp = spotOf(s, task);
        if (sp) sp.building.abandoned = true;
        LS.State.addLog(s, `${title}: 포기했다`, false, 'task', '안에 좀비가 있다');
      },
      result: { lines: [{ speaker: 'narration', text: '오늘 밤은 다른 곳에서 자기로 했다.' }] }
    };
    if (ms.length === 1) {
      const who = R().name(ms[0].id);
      setPhase(task, 'return', state.minute);
      return {
        title: '안에 좀비가 있다', screen: 'outside',
        lines: [
          { speaker: 'narration', text: `${title} 안쪽에서 무언가 움직인다. 혼자서는 무리다. ${josa(who, '은는')} 조용히 문을 닫고 버스로 돌아온다.` }
        ],
        observations: [
          `${who}: 버스로 돌아오는 중 (${task.walk}분)`,
          '안에 좀비가 몇 마리 숨어 있다 (소규모)',
          `사람을 보내 처리할 수 있다 · ${LS.Zombie.clearRiskText(1)} / ${LS.Zombie.clearRiskText(2)} / ${LS.Zombie.clearRiskText(3)}`
        ],
        choices: [
          {
            label: '사람을 보내 처리한다',
            desc: '건물 패널에서 처리하러 갈 사람을 고른다',
            run: () => setTimeout(() => LS.Panel.open('spot', spotId), 0),
            result: { lines: [{ speaker: 'narration', text: '누구를 보낼지 정해야 한다.' }] }
          },
          giveUp
        ]
      };
    }
    const F = C().zombie.fight;
    const ok = team.length >= 1;
    return {
      title: '숨은 위협', screen: 'outside',
      lines: [
        { speaker: 'narration', text: `${title} 안쪽에서 무언가 움직인다. ${josa(R().name(task.checker), '이가')} 손을 들어 멈추라고 한다.` },
        { speaker: task.checker, text: '안에 몇 마리 있어요. 어떻게 할까요?' }
      ],
      observations: [
        '안에 좀비가 몇 마리 숨어 있다 (소규모)',
        ok ? `지금 처리: ${names(team)} · ${F.minutes}분 · ${LS.Zombie.clearRiskText(team.length)}` : '지금 싸울 수 있는 사람이 없다 (기력 30 초과)',
        '물러나면 나중에 사람을 보내 처리할 수 있다'
      ],
      choices: [
        {
          label: '조용히 물러난다',
          run: (s) => {
            setPhase(task, 'return', s.minute);
            LS.State.addLog(s, `${title}에서 물러났다`, false, 'task', `안에 좀비 · 버스로 돌아오는 중 (${task.walk}분)`);
          },
          result: { lines: [{ speaker: 'narration', text: '발소리를 죽이고 문을 닫았다. 버스로 돌아간다.' }] }
        },
        {
          label: '지금 처리한다',
          desc: ok ? `${names(team)} · ${F.minutes}분` : '싸울 수 있는 사람이 없다',
          disabled: !ok,
          resolve: (s) => {
            const fs = team.filter((m) => R().member(s, m.id));
            const notes = LS.Zombie.clearRoll(s, fs);
            const spot = spotOf(s, task);
            if (spot) spot.building.threat = false;
            setPhase(task, 'clear', s.minute);
            LS.State.addLog(s, `${title}: 안의 좀비를 처리했다`, true, 'task', notes.join(' · '));
            return { lines: notes.map((t) => ({ speaker: 'narration', text: t })).concat([{ speaker: 'narration', text: '정리를 마쳤다. 입구에 바리케이드를 치고 잠자리를 편다.' }]) };
          }
        }
      ]
    };
  }

  function spotLabel(state, task) {
    const loc = LS.World.location(state, task.locId);
    const sp = loc && loc.spots.find((s) => s.id === task.spotId);
    return sp ? sp.label : DEF[task.type].label;
  }

  function taskTitle(state, task) {
    const d = DEF[task.type];
    if (task.type === 'shelter') return `${spotLabel(state, task)} 잠자리`;
    if (task.type === 'errand') return `부탁: ${LS.Requests.workLabel(state, task.purpose)}`;
    if (task.patient && d.patient) return `${R().name(task.patient)} ${d.label}`;
    if (task.type === 'install') return `${LS.Bus.def(task.facility).name} ${LS.Bus.isUpgrade(task.facility) ? '작업' : '설치'}`;
    if (task.type === 'uninstall') return `${task.facName || '설비'} 철거`;
    if (task.type === 'radio') return `통신 확인: ${(LS.Bus.RADIO_KIND[task.purpose] || {}).label || ''}`;
    if (task.spotId) return `${spotLabel(state, task)} ${d.label}`;
    if (task.person) return `${LS.ENCOUNTERS[task.person].who.map((id) => R().name(id)).join('·')} ${d.label}`;
    if (task.routeKey) {
      const other = task.routeKey.split('|').find((x) => x !== task.locId);
      return `${LS.LOCATIONS[other].name} 방향 ${d.label}`;
    }
    return d.label;
  }

  // 모두 밖에 나가면 버스가 비고 엔진은 꺼진다 (07장)
  function updateBusPresence(state) {
    if (state.travel) return;
    if (state.crew.every((m) => isOutside(state, m)) && state.bus.engineOn) {
      state.bus.engineOn = false;
      LS.State.addLog(state, '버스가 비어 엔진을 껐다.', false, 'system');
    }
  }

  // ---------- 진행 ----------
  // 깊은 잠: 안전하게 연속 6시간이면 정신력 +5, 연속 8시간이면 HP +5 (기획서 9쪽)
  function sleepBonus(state, m, dt) {
    const S = C().sleep;
    m.sleepStreak += dt;
    if (m.sleepStreak >= S.mentalHours * 60 && m.mental < 100 && state.minute - m.lastMentalSleep >= S.cooldownHours * 60) {
      m.lastMentalSleep = state.minute;
      R().addMental(m, S.mentalBonus);
      LS.State.addLog(state, `${R().name(m.id)}: 푹 잤다`, false, 'body', `연속 ${S.mentalHours}시간 수면 · 정신력 +${S.mentalBonus}`);
    }
    // 자연 회복은 결핍 0 · 작업 제한 부상(출혈·염좌)이 없을 때만 (11장)
    if (m.sleepStreak >= S.hpHours * 60 && m.hp < 100 && m.deficit === 0 && !R().injured(m) && state.minute - m.lastHpSleep >= S.cooldownHours * 60) {
      m.lastHpSleep = state.minute;
      m.hp = Math.min(100, m.hp + S.hpBonus);
      LS.State.addLog(state, `${R().name(m.id)}: 몸이 조금 회복됐다`, false, 'body', `연속 ${S.hpHours}시간 수면 · HP +${S.hpBonus}`);
    }
  }

  function energyText(ms) { return `기력 ${ms.map((m) => `${R().name(m.id)} ${Math.round(m.energy)}`).join(', ')}`; }

  function advanceShelter(state, task, ms, prev, next) {
    const dt = next - prev;
    if (task.phase === 'check') {
      const ck = R().member(state, task.checker);
      if (ck) R().applyDrain(ck, C().energy.scout, dt);
    } else if (task.phase === 'sleep') {
      ms.forEach((m) => { R().applyRest(state, m, 'sleepBuilding', dt); sleepBonus(state, m, dt); });
    }
    if (task.phase === 'hold' || next < task.phaseEnd - 1e-6) return [];
    const title = spotLabel(state, task);
    const spot = spotOf(state, task);
    if (task.phase === 'check') {
      spot.building.checked = true;
      if (spot.building.threat) {
        LS.State.addLog(state, `${title}: 안에 무언가 있다`, true, 'task', `${josa(R().name(task.checker), '이가')} 확인하다 발견`);
        setPhase(task, 'hold', next);
        return [{ dialog: threatEvent(state, task, ms) }];
      }
      LS.State.addLog(state, `${title}: 바리케이드를 쳤다`, false, 'task', `${josa(R().name(task.checker), '이가')} 안을 확인하고 입구·창문을 막았다 · ${names(ms)} 잠듦 (${task.hours}시간)`);
      setPhase(task, 'sleep', next);
      ms.forEach((m) => { m.sleepStreak = 0; });
      return [{ toast: `${title}: 안전하다. 바리케이드를 치고 ${josa(names(ms), '이가')} 잠들었다 (${task.hours}시간)` }];
    }
    if (task.phase === 'walk' && task.clear) {
      // 처리하러 간 사람들이 도착: 인원에 따라 부상·물림 판정 → 30분 정리하고 바리케이드
      if (spot.building.threat) {
        const notes = LS.Zombie.clearRoll(state, ms);
        spot.building.threat = false;
        setPhase(task, 'clear', next);
        LS.State.addLog(state, `${title}: 안의 좀비를 처리했다`, true, 'task', `${ms.length}명 · ${notes.join(' · ')}`);
        return [{ stop: true, toast: `${title}: 안의 좀비를 처리했다 (${ms.length}명). ${notes.join(' · ')}`, important: true }];
      }
      setPhase(task, 'clear', next);
      return [];
    }
    if (task.phase === 'clear' && task.clear && !task.sleepAfter) {
      setPhase(task, 'return', next);
      LS.State.addLog(state, `${title}: 바리케이드를 쳤다`, false, 'task', '이제 누구든 와서 바로 잘 수 있다 · 처리한 사람들은 버스로 돌아오는 중');
      return [{ toast: `${title}: 정리하고 바리케이드를 쳤다. 이제 누구든 와서 바로 잘 수 있다.` }];
    }
    if (task.phase === 'walk' || task.phase === 'clear') {
      setPhase(task, 'sleep', next);
      ms.forEach((m) => { m.sleepStreak = 0; });
      return [];
    }
    if (task.phase === 'sleep') {
      setPhase(task, 'return', next);
      return [{ toast: `${title}: 일어났다. 버스로 돌아오는 중 (${task.walk}분)` }];
    }
    // 돌아오는 길: 버스가 포위돼 있으면 건물에서 기다린다
    const siege = state.zombie.siege;
    if (siege) {
      task.phaseEnd = siege.endsAt + task.walk;
      LS.State.addLog(state, `${title}: 버스가 포위돼 있어 기다린다`, false, 'task', '포위가 끝나면 돌아온다');
      return [];
    }
    remove(state, task);
    LS.State.addLog(state, `${title}에서 돌아왔다`, false, 'task', energyText(ms));
    return [{ stop: true, toast: `${title}에서 돌아왔다 · ${energyText(ms)}` }];
  }

  function advance(state, task, prev, next) {
    const d = DEF[task.type];
    const dt = next - prev;
    const ms = members(state, task);
    if (!ms.length) { remove(state, task); return []; }
    if (task.type === 'shelter') return advanceShelter(state, task, ms, prev, next);
    if (d.patient) {
      // 치료받는 사람이나 돌보는 사람이 없어지면 중단한다. 치료받는 사람은 누워서 쉰다
      const p = R().member(state, task.patient);
      if (!p || !workers(state, task).length) return complete(state, task, 'abort');
      R().applyRest(state, p, 'seatRest', dt);
      // 간이 의무실이 켜지거나 꺼지면 치료 시간이 바뀐다 (13장: 꺼지면 일반 치료 시간)
      if (task.type === 'treat') task.workTotal = LS.Medical.treatMinutes(state);
    }
    if (d.timed) {
      const safe = task.type !== 'camp' || campSafety(state).safe;
      ms.forEach((m) => {
        if (d.rest) R().applyRest(state, m, d.rest, dt);
        if (d.drain && !(task.type === 'watch' && m.id === 'jang_woohyun' && state.flags.jangWatch && LS.Clock.isNight(task.startedAt))) R().applyDrain(m, C().energy[d.drain], dt);   // 장우현의 자원 경계 (21장)
        if (d.isSleep) { if (safe) sleepBonus(state, m, dt); else m.sleepStreak = 0; }   // 깊은 잠은 안전할 때만
      });
      return next >= task.endAt - 1e-6 ? complete(state, task, 'done') : [];
    }
    const ws = workers(state, task);   // 치료받는 사람은 일하지 않는다
    task.workDone += dt * speedOf(task.type, ws);
    if (d.drain) ws.forEach((m) => R().applyDrain(m, C().energy[d.drain], dt));
    if (task.workDone >= task.workTotal - 1e-6) return complete(state, task, 'done');
    if (d.heavy && ms.some((m) => m.energy <= C().energy.heavyMin + 1e-6)) return complete(state, task, 'fatigue');
    return [];
  }

  // 다음으로 무언가 일어날 때까지 남은 분 (끝나거나 기력이 30에 닿는 시점). 시간 진행이 그 시각에 정확히 멈추게 한다.
  function nextMilestone(state, task) {
    const d = DEF[task.type];
    if (task.type === 'shelter') return Math.max(0, task.phaseEnd - state.minute);
    if (d.timed) return Math.max(0, task.endAt - state.minute);
    const ms = members(state, task);
    if (!ms.length) return 0;
    let t = Math.max(0, (task.workTotal - task.workDone) / speedOf(task.type, workers(state, task)));
    if (d.heavy && d.drain) {
      const rate = -C().energy[d.drain];
      const low = Math.min(...ms.map((m) => m.energy));
      t = Math.min(t, Math.max(0, (low - C().energy.heavyMin) / rate * 60));
    }
    return t;
  }

  // ---------- 보급 저장 ----------
  function addLoot(state, key, amount, freshRatio) {
    const r = state.resources;
    if (amount <= 0) return 0;
    if (key === 'food') return LS.Meals.addFood(state, amount, freshRatio || 0);
    if (key === 'fuel') {
      const room = Math.max(0, r.fuelCap - r.fuel);
      const stored = R().round1(Math.min(room, amount));
      r.fuel = R().round1(r.fuel + stored);
      return stored;
    }
    r[key] = (r[key] || 0) + amount;
    return amount;
  }

  function applyOutcome(state, task, ms) {
    const kind = DEF[task.type].mistake;
    const sev = task.outcome;
    const eff = SEVERITY[kind][sev];
    if (sev === 'minor') {
      if (eff.noise) LS.State.place(state, task.locId).noise = true;
      return eff.text;
    }
    const victim = ms[task.victimIndex % ms.length];
    // 부상 종류 (11장): 부상 → 가벼운 상처 또는 염좌, 큰 사고 → 출혈 [해석]
    if (sev === 'injury') return LS.Medical.injure(state, victim, eff.hp, LS.Medical.accidentKind('injury'), C().shock.minorInjury);
    ms.filter((m) => m !== victim).forEach((m) => R().addMental(m, C().shock.majorWitness));
    return LS.Medical.injure(state, victim, eff.hp, LS.Medical.accidentKind('major'), C().shock.majorInjury, '크게 다쳤다');
  }

  // ---------- 완료·중단 ----------
  function complete(state, task, reason) {
    const d = DEF[task.type];
    const ms = members(state, task);
    const who = names(DEF[task.type].patient ? workers(state, task) : ms);   // 치료는 돌본 사람만
    const frac = d.timed ? 1 : Math.min(1, task.workDone / task.workTotal);
    const done = reason === 'done';
    const parts = [];
    let summary = '';
    let important = false;

    // 실수는 작업의 절반을 넘긴 시점에 적용
    if (task.outcome && frac >= 0.5) {
      parts.push(applyOutcome(state, task, ms));
      important = task.outcome !== 'minor';
    }

    const place = LS.State.place(state, task.locId);
    const spot = spotOf(state, task);

    if (task.type === 'check_outside' && spot) {
      spot.checkedEmpty = spot.supply === 'looted' || LS.World.isEmpty(spot);
      summary = spot.checkedEmpty ? '선반이 비어 있다' : '물자가 남아 있는 것 같다';
    }

    if (task.type === 'farm' && spot) {
      const T = LS.SPOT_TYPES[spot.type];
      const loss = task.outcome === 'minor' && frac >= 0.5 ? 1 - SEVERITY.farm.minor.loss : 1;
      const got = [];
      Object.keys(spot.remaining).forEach((k) => {
        const avail = spot.remaining[k];
        if (avail <= 0) return;
        const planned = done ? avail : (k === 'fuel' ? R().round1(avail * frac) : Math.floor(avail * frac));
        if (planned <= 0) return;
        const take = k === 'fuel' ? R().round1(planned * loss) : Math.round(planned * loss);
        const stored = addLoot(state, k, take, T.freshRatio);
        const left = avail - planned + (take - stored);   // 잃은 몫은 사라지고, 보관 한도를 넘은 몫은 남는다
        spot.remaining[k] = k === 'fuel' ? R().round1(left) : Math.round(left);
        if (stored > 0) got.push(`${LS.LOOT_NAMES[k].name} +${stored}${LS.LOOT_NAMES[k].unit}`);
        // 약사(서동진)가 약국을 뒤지면 의약품 +1 (임시)
        if (k === 'meds' && done && ms.some((m) => LS.CHARACTERS[m.id].expert === 'pharmacist')) { state.resources.meds += 1; got.push('약사가 찾은 의약품 +1회분'); }
        if (take > stored) parts.push(`보관 한도를 넘어 ${LS.LOOT_NAMES[k].name} ${R().round1(take - stored)}${LS.LOOT_NAMES[k].unit}를 두고 왔다.`);
      });
      spot.farmedOnce = true;
      spot.checkedEmpty = null;
      summary = got.length ? got.join(', ') : '쓸 만한 물자를 찾지 못했다';
    }

    if (task.type === 'scout_area' && done && place) {
      place.scouted = true;
      Object.values(place.spots).forEach((s) => { s.info = 'scouted'; });
      summary = '건물별 보급 가능성을 확인하고 경보 함정을 설치했다 (무리가 2시간 거리에 오면 울린다)';
      const seen = LS.Zombie.onScouted(state);
      if (seen) { parts.push(seen); important = true; }
      const clue = LS.Factions.onScouted(state, ms);   // 통행료 바리케이드 단서 (23장 ⑥)
      if (clue) { parts.push(clue); important = true; }
    }

    if ((task.type === 'helpout' || task.type === 'parley') && done) {
      summary = LS.Factions.onHelpDone(state, task, ms) || '돌아왔다';
      important = true;
    }

    let extraOut = [];
    if (task.type === 'errand') {
      if (done) { const res = LS.Requests.onErrandDone(state, task, ms); summary = res.summary; extraOut = res.out; }
      else summary = '부탁 일을 마치지 못했다 (다시 할 수 있다)';
      important = true;
    }

    if (task.type === 'repair') {
      if (done) {
        const before = state.bus.durability;
        const mech = ms.some((m) => LS.CHARACTERS[m.id].expert === 'mechanic') ? 5 : 0;   // 정비원 수리 +5 (13장)
        const base = LS.Bus.on(state, 'workbench') ? LS.FACILITY_RULES.workbenchRepair : C().repair.amount;   // 정비 작업대가 돌아가면 +20
        state.bus.durability = Math.min(state.bus.maxDurability, before + base + mech);
        summary = `내구도 ${before} → ${state.bus.durability}`;
      } else {
        summary = '정비를 마치지 못했다 (부품은 이미 썼다)';
      }
    }

    if (task.type === 'fight') summary = '주변을 정리하고 돌아왔다';

    // 6단계: 버스 설비 (13장)
    if (task.type === 'install') {
      const id = task.facility;
      const pend = (state.bus.pending || {})[id];
      if (done) {
        const block = LS.Bus.isUpgrade(id) ? '' : (LS.Bus.freeSlot(state) < 0 ? '빈 칸이 없다' : '');
        if (block) { summary = `${LS.Bus.def(id).name}: ${block} (진척은 남겨 둔다)`; if (pend) pend.workDone = pend.workTotal - 10; }
        else { summary = LS.Bus.apply(state, id, pend ? pend.parts : 0); if (state.bus.pending) delete state.bus.pending[id]; }
      } else {
        if (pend) pend.workDone = Math.min(pend.workTotal - 10, pend.workDone + task.workDone);
        summary = `${LS.Bus.def(id).name} 설치를 멈췄다 (진척을 남겨 두었다가 부품 없이 이어 할 수 있다)`;
      }
      important = true;
    }
    if (task.type === 'uninstall') {
      if (done) { const rb = LS.Bus.removeBlock(state, task.slot, task); summary = rb ? `떼어 내지 못했다 (${rb})` : LS.Bus.remove(state, task.slot); }
      else summary = '철거를 멈췄다';
      important = true;
    }
    if (task.type === 'siphon') {
      if (done) { const S = C().siphon; const got = R().round1(R().rand(S.fuel[0], S.fuel[1]) * (task.outcome === 'minor' && frac >= 0.5 ? 0.8 : 1)); const stored = addLoot(state, 'fuel', got); summary = `연료 +${stored}단위 (${R().round1(state.resources.fuel)}단위)`; }
      else summary = '연료를 구하지 못했다';
      important = true;
    }
    if (task.type === 'labor') {
      // 한 만큼(사람×분)을 거점에 남긴다. 20시간이 차면 해독제를 받거나, 먼저 받은 값을 다 갚는다
      summary = LS.Medical.onLabor(state, task.locId, Math.round(task.workDone * Math.max(1, workers(state, task).length)));
      important = true;
    }
    if (task.type === 'radio') {
      summary = done ? LS.Bus.radioInfo(state, task.purpose) : '통신을 끊었다';
      important = done;
    }

    // 6단계: 치료 결과 (11장). 중단하면 약은 돌아오지 않고 HP도 오르지 않는다
    if (DEF[task.type].patient || task.type === 'clinic') {
      const p = R().member(state, task.patient);
      const pn = p ? R().name(p.id) : '';
      if (!p) summary = '치료받던 사람이 없다';
      else if (!done) summary = task.type === 'treat' ? `${pn} 치료를 멈췄다 (쓴 약은 돌아오지 않는다)` : `${pn}: 마치지 못했다`;
      else if (task.type === 'treat') {
        const before = p.hp;
        p.hp = Math.min(100, p.hp + (task.hpGain || C().treat.hp));
        summary = `${pn} HP ${Math.round(before)} → ${Math.round(p.hp)}`;
      } else if (task.type === 'firstaid') {
        if (p.bleed) { p.bleed.temp = true; summary = `${pn}: 상처를 묶었다 (출혈 시간당 HP ${C().injury.bleedHpPerHour} → ${C().injury.bleedTempHpPerHour}). 약으로 치료해야 멈춘다`; }
        else summary = `${pn}: 피는 이미 멈춰 있었다`;
      } else if (task.type === 'care') {
        p.lastCare = state.minute;
        if (p.bleed && !p.bleed.temp) summary = `${pn}: 처치하지 않은 출혈 때문에 회복하지 못했다`;
        else { const before = p.hp; p.hp = Math.min(100, p.hp + C().treat.careHp); summary = `${pn} HP ${Math.round(before)} → ${Math.round(p.hp)}`; }
      } else if (task.type === 'clinic') {
        const before = p.hp;
        p.hp = Math.min(100, p.hp + C().clinic.hp);
        const fixed = [task.stoppedBleed || p.bleed ? '출혈' : '', p.sprain ? '염좌' : ''].filter(Boolean);
        p.bleed = null; p.sprain = null;
        summary = `${pn} HP ${Math.round(before)} → ${Math.round(p.hp)}${fixed.length ? ` · ${fixed.join('·')}를 고쳤다` : ''}`;
      }
      important = true;
    }

    // 면담·검사: 결과는 사실과 단서로만 (판단은 플레이어)
    if (DEF[task.type].person && done) {
      summary = LS.People.reveal(state, task.person, task.type, ms);
      parts.push('사람 패널에서 태울지 정하세요');
      important = true;
    }

    if (task.type === 'scout_route' && done) {
      state.routes[task.routeKey].known = true;
      summary = '길을 확인했다 (도로 사건 40% → 20%)';
    }

    if (task.type === 'remove_obstacle' && state.roadside) {
      if (done) {
        state.roadside.blocked = false;
        state.roadside.obstacleLeft = null;
        summary = '길이 뚫렸다. 지도에서 남은 구간을 이어갈 수 있다';
      } else {
        state.roadside.obstacleLeft = Math.max(30, Math.round(task.workTotal - task.workDone));
        summary = `장애물이 남았다 (남은 작업 약 ${R().hoursLabel(state.roadside.obstacleLeft)})`;
      }
    }

    if (task.type === 'talk') {
      const T = C().talk;
      const sorted = ms.slice().sort((a, b) => a.mental - b.mental);
      const [target, partner] = sorted;
      const can = (m) => state.minute - m.lastTalk >= T.cooldownHours * 60;
      const got = [];
      if (target && can(target)) { R().addMental(target, T.target); got.push(`${R().name(target.id)} 정신력 +${T.target}`); }
      if (partner && can(partner)) { R().addMental(partner, T.partner); got.push(`${R().name(partner.id)} 정신력 +${T.partner}`); }
      ms.forEach((m) => { m.lastTalk = state.minute; });
      summary = got.length ? got.join(', ') : '오늘은 이미 충분히 이야기했다';
    }

    if (d.timed) summary = task.type === 'watch' ? `경계를 마쳤다 · ${energyText(ms)}` : `일어났다 · ${energyText(ms)}`;
    if (task.type === 'watch' && task.members.includes('jang_woohyun') && state.flags.jangWatch && LS.Clock.isNight(task.startedAt)) { state.flags.jangWatch = false; parts.push('장우현은 지치지 않았다 (자원 경계)'); }

    // 의미 있는 작업의 무실수 완료
    if (done && !task.outcome && (task.type === 'farm' || task.type === 'scout_area' || task.type === 'scout_route')) {
      ms.forEach((m) => R().meaningfulWork(state, m));
    }

    if (reason === 'fatigue') parts.unshift('기력이 30에 닿아 작업을 멈췄다.');
    if (reason === 'abort') parts.unshift('작업을 중단했다.');

    remove(state, task);
    const title = `${taskTitle(state, task)} ${done ? (d.timed ? '끝' : '완료') : '중단'}`;
    const detail = [who, summary].concat(parts).filter(Boolean).join(' · ');
    LS.State.addLog(state, title, important || reason !== 'done', 'task', detail);

    // 파밍 결과·중단·위협은 눌러서 닫을 때까지 알림을 남긴다
    return [{ stop: true, toast: `${title} · ${summary}${parts.length ? ' · ' + parts.join(' ') : ''}`, important: important || reason !== 'done' || task.type === 'farm' }].concat(extraOut);
  }

  function remove(state, task) {
    state.tasks = state.tasks.filter((t) => t !== task);
    task.members.forEach((id) => {
      const m = R().member(state, id);
      if (m && m.task === task.id) m.task = null;
    });
  }

  function abort(state, taskId) {
    const task = find(state, taskId);
    if (!task) return [];
    if (task.type === 'shelter') {
      if (task.phase === 'return') return [{ toast: '이미 버스로 돌아오는 중이에요.' }];
      const title = spotLabel(state, task);
      LS.State.addLog(state, `${title} 잠자리 중단`, false, 'task', `버스로 돌아오는 중 (${task.walk}분)`);
      setPhase(task, 'return', state.minute);
      return [{ toast: `${title}: 중단하고 버스로 돌아오는 중 (${task.walk}분)` }];
    }
    return complete(state, task, DEF[task.type].timed ? 'done' : 'abort');
  }

  // ---------- 표시용 ----------
  function eta(state, task) { return Math.ceil(remainingAll(state, task)); }

  // 작업이 완전히 끝날 때까지 남은 분 (잠자리는 돌아오는 길까지)
  function remainingAll(state, task) {
    const m = state.minute;
    if (task.type === 'shelter') {
      const left = Math.max(0, task.phaseEnd - m);
      const sleepMin = task.sleepAfter === false ? 0 : task.hours * 60;
      if (task.phase === 'walk' && task.clear) return left + C().zombie.fight.minutes + sleepMin + task.walk;
      if (task.phase === 'check' || task.phase === 'walk') return left + sleepMin + task.walk;
      if (task.phase === 'sleep') return left + task.walk;
      if (task.phase === 'hold') return 0;
      if (task.phase === 'clear') return left + sleepMin + task.walk;
      return left;
    }
    if (DEF[task.type].timed) return Math.max(0, task.endAt - m);
    const ms = members(state, task);
    return Math.max(0, (task.workTotal - task.workDone) / speedOf(task.type, workers(state, task)));
  }

  function labelFor(state, m) {
    const t = m.task ? find(state, m.task) : null;
    // 치료는 달리는 중에도 보여 준다
    if (t && t.patient && (DEF[t.type].patient || t.type === 'clinic')) {
      const left = R().hoursLabel(eta(state, t));
      return t.patient === m.id ? `${DEF[t.type].label} 받는 중 · ${left} 남음` : `${taskTitle(state, t)} · ${left} 남음`;
    }
    if (state.travel) {
      if (state.travel.driverId === m.id) return '운전 중';
      return LS.Travel.restKind(state, m.id) === 'bedMoving' ? '침상 휴식 (이동 중)' : '좌석 휴식 (이동 중)';
    }
    if (t && t.type === 'shelter') return `${spotLabel(state, t)} · ${PHASE[t.phase]}${t.phase === 'hold' ? '' : ' · ' + R().hoursLabel(Math.max(0, t.phaseEnd - state.minute))}`;
    if (t) return `${taskTitle(state, t)} · ${R().hoursLabel(eta(state, t))} 남음`;
    return m.energy < C().energy.seatRest.cap ? '좌석 휴식 (버스 안)' : '대기 (버스 안)';
  }

  // 버스 화면 좌석 표시용 짧은 꼬리표
  function tagFor(state, m) {
    const t = m.task ? find(state, m.task) : null;
    if (!t) return '';
    const d = DEF[t.type];
    if (d.outside) return t.type === 'shelter' && t.phase === 'sleep' ? 'zZ 밖' : '밖';
    if (t.type === 'watch') return '경계';
    if (d.isSleep) return 'zZ';
    if (d.patient) return '치료';
    if (t.type === 'strike') return '불만';
    if (d.install) return '설치';
    return '대화';
  }

  // 지금 이 사람에게 맡길 만한 일이 있는가 ('! 할 일' 표시용. 잠은 일로 치지 않는다)
  function hasWork(state, m) {
    if (state.travel || m.task || m.temp || LS.CHARACTERS[m.id].child || !R().canHeavy(state, m) || !R().canOutside(state, m) || LS.Zombie.siegeActive(state)) return false;
    const place = LS.State.place(state);
    if (!place) return false;
    if (state.locationId === 'roadside' && state.roadside && state.roadside.blocked) return true;
    if (!place.scouted) return true;
    const spotWork = Object.values(place.spots).some((s) => {
      if (s.absent) return false;
      const T = LS.SPOT_TYPES[s.type];
      return !!(T.loot && s.checkedEmpty !== true && !(s.farmedOnce && LS.World.isEmpty(s)));
    });
    if (spotWork) return true;
    if (state.locationId !== 'roadside') {
      return LS.World.routesFrom(state.locationId, state).some((r) => { const i = state.routes[r.key]; return !i.known && !i.traveled; });
    }
    return false;
  }

  // 이어하기: 저장된 작업 번호 다음부터 새 번호를 준다 (같은 번호가 겹치지 않게)
  function syncSeq(state) {
    state.tasks.forEach((t) => { const n = parseInt(String(t.id).slice(1), 10); if (n >= seq) seq = n + 1; });
  }

  return {
    DEF, def, validate, preview, start, advance, complete, abort, eta, labelFor, tagFor, find, taskTitle, members,
    nextMilestone, wouldEmptyBus, isOutside, hasWork, campSafety, beginStep, checkerOf, watchers, syncSeq
  };
})();
