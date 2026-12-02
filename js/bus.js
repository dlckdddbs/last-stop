// 버스 설비·개조 (13장, 6단계 2026-12-02): 설치·철거·효과, 통신 공간 정보 확인
// 설치는 작업(Tasks 'install')으로 한다. 부품은 시작할 때 쓰고, 중단하면 진척을 남겨 두었다가 다시 이어 한다 (부품을 또 내지 않는다).
window.LS = window.LS || {};

LS.Bus = (function () {
  const R = () => LS.Rules;
  const FR = () => LS.FACILITY_RULES;
  const josa = (w, p) => LS.Rules.josa(w, p);

  function def(id) { return LS.FACILITIES[id] || LS.BUS_UPGRADES[id] || null; }
  function isUpgrade(id) { return !!LS.BUS_UPGRADES[id]; }
  function has(state, id) { return state.bus.facilities.some((f) => f && f.id === id); }
  // 돌아가는가: 전기를 쓰는 설비는 엔진이 켜져 있어야 한다
  function on(state, id) { const d = LS.FACILITIES[id]; return has(state, id) && (!d || !d.power || state.bus.engineOn); }
  function freeSlot(state) { return state.bus.facilities.findIndex((f) => !f); }
  function done(state, id) { return isUpgrade(id) ? !!(state.bus.upgrades || {})[id] : has(state, id); }
  function pending(state, id) { return (state.bus.pending || {})[id] || null; }
  function isMechanic(m) { return !!m && (LS.CHARACTERS[m.id] || {}).expert === 'mechanic'; }
  function canMechSave(id) { return def(id).parts >= FR().mechanicSaveMin; }

  // 설치 비용과 시간. mode: 정비원이 설치할 때 'save'(부품 1 절약) | 'fast'(시간 25% 단축)
  // 작업대 ×0.8과 정비원 ×0.75는 곱한다 (최대 40%). 작업대는 자기 설치를 줄이지 않는다 (13장)
  function plan(state, id, installer, mode) {
    const d = def(id);
    const p = pending(state, id);
    if (p) return { parts: 0, minutes: Math.max(10, Math.round(p.workTotal - p.workDone)), resume: true, note: '하던 설치를 이어 한다 (부품은 이미 냈다)' };
    let parts = d.parts;
    let minutes = d.minutes;
    const notes = [];
    if (isMechanic(installer)) {
      if (mode === 'save' && canMechSave(id)) { parts -= 1; notes.push('정비원: 부품 1개 절약'); }
      else { minutes *= FR().mechanicFast; notes.push('정비원: 시간 25% 단축'); }
    }
    if (id !== 'workbench' && on(state, 'workbench')) { minutes *= FR().workbenchFactor; notes.push('정비 작업대: 시간 -20%'); }
    return { parts, minutes: Math.round(minutes), note: notes.join(' · ') };
  }

  function installBlock(state, id) {
    const d = def(id);
    if (!d) return '없는 설비다';
    if (done(state, id)) return isUpgrade(id) ? '이미 강화했다' : '이미 달려 있다 (같은 설비는 하나만)';
    if (state.tasks.some((t) => t.type === 'install' && t.facility === id)) return '설치하는 중이다';
    if (!isUpgrade(id) && freeSlot(state) < 0) return '빈 설비 칸이 없다 (하나를 철거하면 자리가 난다)';
    if (id === 'seats' && state.bus.seats >= LS.CONFIG.start.maxSeats) return `이미 ${LS.CONFIG.start.maxSeats}석이다`;
    return '';
  }

  // 설치 완료: 칸에 넣고 효과를 적용한다
  function apply(state, id, partsPaid) {
    const d = def(id);
    const b = state.bus;
    const r = state.resources;
    if (isUpgrade(id)) {
      b.upgrades = b.upgrades || {};
      b.upgrades[id] = { partsPaid };
      if (id === 'armor') b.maxDurability += d.maxDurability;
      return `${d.name}: ${d.effect}`;
    }
    const slot = freeSlot(state);
    if (slot < 0) return '';
    b.facilities[slot] = { id, name: d.name, power: !!d.power, beds: d.beds || 0, partsPaid };
    if (id === 'seats') b.seats = LS.CONFIG.start.maxSeats;
    if (d.foodCap) r.foodCap += d.foodCap;
    if (d.fuelCap) r.fuelCap += d.fuelCap;
    return `${d.name}: ${d.effect}`;
  }

  // 철거할 수 있는가 (줄어든 칸·한도를 넘는 사람·물자가 있으면 막는다. 연료·식량을 무한히 따로 두지 않는다: 참조 B)
  function removeBlock(state, slot, except) {
    const f = state.bus.facilities[slot];
    if (!f) return '빈 칸이다';
    if (state.travel) return '달리는 중에는 뗄 수 없다';
    if (state.tasks.some((t) => t !== except && t.type === 'uninstall' && t.slot === slot)) return '떼어 내는 중이다';
    const d = LS.FACILITIES[f.id] || {};
    if (f.id === 'seats' && state.crew.length > LS.CONFIG.start.seats) return `탄 사람이 ${LS.CONFIG.start.seats}명을 넘어 좌석을 뗄 수 없다`;
    if (d.foodCap && LS.State.foodTotal(state) > state.resources.foodCap - d.foodCap + 1e-9) return `식량이 줄어든 보관 한도(${state.resources.foodCap - d.foodCap}인분)를 넘는다`;
    if (d.fuelCap && state.resources.fuel > state.resources.fuelCap - d.fuelCap + 1e-9) return `연료가 줄어든 상한(${state.resources.fuelCap - d.fuelCap}단위)을 넘는다`;
    if (f.beds && state.tasks.some((t) => t.type === 'sleep_bed')) return '누가 침상에서 자고 있다';
    if (f.id === 'infirmary' && state.tasks.some((t) => t.type === 'treat')) return '치료하는 중이다';
    if (f.id === 'radio' && state.tasks.some((t) => t.type === 'radio')) return '통신 공간을 쓰는 중이다';
    return '';
  }

  function refundOf(f) { return Math.floor((f.partsPaid || 0) * FR().refund); }

  function remove(state, slot) {
    const b = state.bus;
    const f = b.facilities[slot];
    if (!f) return '';
    const d = LS.FACILITIES[f.id] || {};
    if (f.id === 'seats') b.seats = LS.CONFIG.start.seats;
    if (d.foodCap) state.resources.foodCap -= d.foodCap;
    if (d.fuelCap) state.resources.fuelCap -= d.fuelCap;
    const back = refundOf(f);
    state.resources.parts += back;
    b.facilities[slot] = null;
    return `${f.name}을 떼어 냈다 · 부품 +${back}개 돌려받음`;
  }

  // ---------- 통신 공간 (05장 '1명·1시간: 인접 도로·보급·대피소 중 한 정보', 21장) ----------
  function radioBlock(state) {
    if (!has(state, 'radio')) return '통신 공간이 없다';
    if (!state.bus.engineOn) return '엔진을 켜야 통신 공간이 돌아간다';
    return '';
  }

  const RADIO_KIND = {
    road:   { label: '이어진 길 상태', help: '여기서 이어진 길의 차단 소식 (도로 사건 40% → 20%)' },
    supply: { label: '이웃 장소 보급', help: '이웃한 장소들의 건물별 보급 가능성 (가 보면 정찰한 것처럼 보여요)' },
    refuge: { label: '대피소 소식',   help: '근처 대피소가 어디 있고 우리를 어떻게 대할지' }
  };

  function radioInfo(state, kind) {
    const here = state.locationId;
    const near = LS.World.routesFrom(here, state);
    if (kind === 'road') {
      let n = 0;
      near.forEach((r) => { const info = state.routes[r.key]; if (info && !info.known && !info.traveled) { info.known = true; n++; } });
      return n ? `이어진 길 ${n}곳의 차단 소식을 들었다 (도로 사건 20%)` : '이어진 길은 이미 다 아는 길이다';
    }
    if (kind === 'supply') {
      const lines = [];
      near.forEach((r) => {
        const place = state.places[r.to];
        const loc = LS.LOCATIONS[r.to];
        if (!place || !loc) return;
        const spots = Object.keys(place.spots).filter((sid) => { const s = place.spots[sid]; return !s.absent && LS.SPOT_TYPES[s.type].loot && !s.farmedOnce; });
        spots.forEach((sid) => { place.spots[sid].info = 'scouted'; });
        if (spots.length) {
          const good = spots.filter((sid) => place.spots[sid].supply === 'intact').length;
          const bad = spots.filter((sid) => place.spots[sid].supply === 'looted').length;
          lines.push(`${loc.name}: 건물 ${spots.length}곳${good ? ` · 온전 ${good}` : ''}${bad ? ` · 털림 ${bad}` : ''}`);
        }
      });
      return lines.length ? lines.join(' / ') : '이웃 장소의 보급 소식은 없다';
    }
    // 대피소: 이곳·이웃 장소·같은 지역의 대피소
    const region = (LS.LOCATIONS[here] || {}).region;
    const ids = Object.keys(LS.REFUGES).filter((id) => { const L = LS.LOCATIONS[id]; return L && (L.region === region || near.some((r) => r.to === id)); });
    if (!ids.length) return '근처 대피소 소식은 없다';
    return ids.map((id) => {
      const rf = LS.REFUGES[id];
      const st = LS.Factions.stanceOf(state, rf.faction);
      return `${rf.name}(${LS.LOCATIONS[id].name}) · ${LS.FACTIONS[rf.faction].name} ${st.label}`;
    }).join(' / ');
  }

  // 지금 버스 상태 한 줄 (패널 위쪽)
  function summary(state) {
    const b = state.bus;
    const used = b.facilities.filter(Boolean).length;
    return `설비 ${used} / ${b.facilities.length}칸 · 좌석 ${b.seats}석 · 내구도 ${b.durability} / ${b.maxDurability}${(b.upgrades || {}).armor ? ' (강화)' : ''} · 엔진 ${b.engineOn ? '켬' : '끔'}`;
  }

  return { def, isUpgrade, has, on, freeSlot, done, pending, isMechanic, canMechSave, plan, installBlock, apply, removeBlock, refundOf, remove, radioBlock, radioInfo, RADIO_KIND, summary };
})();
