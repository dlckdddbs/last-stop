// 부상·출혈·치료 (11장, 6단계)
// 부상 세 가지: 가벼운 상처(HP만 깎인다) · 염좌(운전·밖 일·힘든 일 불가, 누워서 8시간 쉬면 낫는다) · 출혈(시간마다 HP가 줄고 일을 못 한다)
// 치료: 약 치료(의약품 1·2시간·HP +15, 간호사 +20, 간이 의무실이면 1시간 30분) · 약 없는 임시 출혈 처치(30분) · 약 없이 간병(8시간·HP +5)
window.LS = window.LS || {};

LS.Medical = (function () {
  const R = () => LS.Rules;
  const C = () => LS.CONFIG;
  const I = () => LS.CONFIG.injury;
  const T = () => LS.CONFIG.treat;
  const josa = (w, p) => LS.Rules.josa(w, p);

  const KIND = {
    cut:    { label: '가벼운 상처', note: '' },
    sprain: { label: '염좌', note: '운전·밖 일·힘든 일 불가, 누워서 8시간 쉬면 낫는다' },
    bleed:  { label: '출혈', note: '시간마다 HP가 줄고 일을 못 한다, 치료해야 멈춘다' }
  };

  // ---------- 상태 ----------
  function bleeding(m) { return !!(m && m.bleed); }
  function sprained(m) { return !!(m && m.sprain); }
  function restricted(m) { return bleeding(m) || sprained(m); }   // 작업 제한 부상 (자연 회복이 안 된다)
  function bleedRate(m) { return m.bleed ? (m.bleed.temp ? I().bleedTempHpPerHour : I().bleedHpPerHour) : 0; }

  // 간이 의무실: 설치돼 있고 엔진이 켜져 있어야 돌아간다 (13장 전력)
  function hasFacility(state, id) { return state.bus.facilities.some((f) => f && f.id === id); }
  function infirmaryOn(state) { return hasFacility(state, 'infirmary') && state.bus.engineOn; }
  function isNurse(m) { return !!m && (LS.CHARACTERS[m.id] || {}).expert === 'medic'; }

  // 사고 심각도 → 부상 종류 [해석: 기획서는 HP 손실만 정한다]
  function accidentKind(sev) {
    if (sev === 'major') return I().majorBleed ? 'bleed' : 'cut';
    return R().chance(I().accidentSprain) ? 'sprain' : 'cut';
  }
  function zombieKind() { return R().chance(I().zombieBleed) ? 'bleed' : 'cut'; }

  // 다치게 한다: HP를 깎고 부상을 남긴다. 결과를 한 줄로 돌려준다
  function injure(state, m, hp, kind, mental, verb) {
    R().hurt(state, m, hp, mental || 0);
    const nm = R().name(m.id);
    if (!R().member(state, m.id)) return `${josa(nm, '이가')} 숨졌다`;
    if (kind === 'bleed' && !m.bleed) m.bleed = { since: state.minute, temp: false };
    if (kind === 'sprain' && !m.sprain) m.sprain = { since: state.minute, restMin: 0 };
    const k = KIND[kind] || KIND.cut;
    return `${josa(nm, '이가')} ${verb || '다쳤다'} (HP ${Math.round(hp)} · ${k.label}${k.note ? ': ' + k.note : ''})`;
  }

  // 누워 있는가 (염좌는 누워 쉰 시간을 모아서 낫는다): 잠자는 중·이동 중 침상·치료받는 중
  function lyingDown(state, m) {
    if (state.travel) return LS.Travel.restKind(state, m.id) === 'bedMoving' || patientOf(state, m);
    if (!m.task) return false;
    const t = LS.Tasks.find(state, m.task);
    if (!t) return false;
    if (t.patient === m.id) return true;
    const d = LS.Tasks.DEF[t.type];
    if (t.type === 'shelter') return t.phase === 'sleep';
    return !!d.isSleep;
  }
  function patientOf(state, m) { const t = m.task && LS.Tasks.find(state, m.task); return !!(t && t.patient === m.id); }

  // ---------- 억제제 냉장 (12장): 냉장 보관함이 돌아가지 않으면 밖에 둔 시간을 센다 ----------
  // 밖에서 24시간이면 효능 24시간, 48시간이면 폐기 → 효능 = 48시간 - 밖에 둔 시간 [해석: 두 점을 잇는 직선]
  const SUPP_H = 48;
  function suppPotencyH(state) { return Math.max(0, Math.round((SUPP_H - (state.resources.suppAge || 0) / 60) * 2) / 2); }
  function suppText(state) {
    const r = state.resources;
    if (!r.suppressant) return '';
    const age = r.suppAge || 0;
    return LS.Bus.on(state, 'fridge') ? '냉장 보관 중' : `냉장 없이 ${R().hoursLabel(age)} · 효능 ${suppPotencyH(state)}시간`;
  }
  function suppTick(state, dt, out) {
    const r = state.resources;
    if (r.suppressant > 0 && !(r.suppSeen > 0)) r.suppAge = 0;   // 가지고 있던 게 없을 때 새로 얻었다
    if (r.suppressant > 0 && !LS.Bus.on(state, 'fridge')) {
      const before = r.suppAge || 0;
      r.suppAge = before + dt;
      if (before < 24 * 60 && r.suppAge >= 24 * 60) {
        LS.State.addLog(state, '억제제가 상하기 시작했다', true, 'body', '냉장 없이 24시간 · 효능 24시간으로 줄었다 (48시간이면 못 쓴다)');
        out.push({ toast: '억제제를 냉장 없이 24시간 두었다. 효능이 줄었다 (냉장 보관함 + 엔진).' });
      }
      if (r.suppAge >= SUPP_H * 60) {
        LS.State.addLog(state, `억제제 ${r.suppressant}개를 버렸다`, true, 'body', '냉장 없이 48시간이 지나 못 쓰게 됐다');
        out.push({ stop: true, toast: `억제제 ${r.suppressant}개가 상해서 버렸다 (냉장 없이 48시간).`, important: true });
        r.suppressant = 0;
        r.suppAge = 0;
      }
    }
    r.suppSeen = r.suppressant;
  }

  // ---------- 시간 진행 (Sim이 매 구간 부른다) ----------
  function advance(state, prev, next) {
    const out = [];
    const dt = next - prev;
    suppTick(state, dt, out);
    state.crew.slice().forEach((m) => {
      const nm = R().name(m.id);
      if (m.bleed) {
        const before = m.hp;
        R().hurt(state, m, bleedRate(m) * dt / 60, 0);
        if (!R().member(state, m.id)) {
          out.push({ stop: true, toast: `${josa(nm, '이가')} 피를 너무 많이 흘렸다.`, important: true });
          return;
        }
        I().warnHp.forEach((w) => {
          if (before > w && m.hp <= w) {
            LS.State.addLog(state, `${nm}: 출혈 · HP ${Math.round(m.hp)}`, true, 'body', `시간당 HP ${bleedRate(m)} · 치료가 급하다`);
            out.push({ stop: true, toast: `${nm} 출혈 · HP ${Math.round(m.hp)} — 치료가 급하다 (동료 패널에서 치료)`, important: true });
          }
        });
      }
      if (m.sprain && lyingDown(state, m)) {
        m.sprain.restMin += dt;
        if (m.sprain.restMin >= I().sprainRestMin) {
          m.sprain = null;
          LS.State.addLog(state, `${nm}: 염좌가 나았다`, false, 'body', `누워서 ${I().sprainRestMin / 60}시간 쉬었다`);
          out.push({ toast: `${nm}의 염좌가 나았다.` });
        }
      }
    });
    return out;
  }

  // ---------- 치료 작업에서 쓰는 계산 ----------
  // 약 치료: 시간과 HP. 간이 의무실이 돌아가면 1시간 30분 (13장)
  function treatMinutes(state) { return infirmaryOn(state) ? T().infirmaryMinutes : T().minutes; }
  function treatHp(caregiver) { return isNurse(caregiver) ? T().nurseHp : T().hp; }

  // 달리는 중 치료 (11장): 간호사 + 돌아가는 간이 의무실이 함께 있어야 '안정화 환자'를 치료한다
  function movingTreatBlock(state, caregiver, patient) {
    if (!isNurse(caregiver)) return '달리는 중에는 간호사만 치료할 수 있다 (간이 의무실도 필요)';
    if (!infirmaryOn(state)) return '달리는 중 치료에는 간이 의무실이 필요하다';
    if (patient && patient.bleed && !patient.bleed.temp) return '먼저 임시 출혈 처치로 피를 멈춰야 한다 (안정화)';
    return '';
  }

  function careReady(state, m) { return state.minute - (m.lastCare == null ? -99999 : m.lastCare) >= T().careCooldownH * 60; }

  // 치료 대상의 상태 한 줄 (동료 패널)
  function statusText(state, m) {
    const parts = [];
    if (m.bleed) parts.push(m.bleed.temp ? `출혈 (임시 처치 · 시간당 HP ${I().bleedTempHpPerHour})` : `출혈 (처치 전 · 시간당 HP ${I().bleedHpPerHour})`);
    if (m.sprain) parts.push(`염좌 (누워 쉰 시간 ${R().hoursLabel(m.sprain.restMin)} / ${I().sprainRestMin / 60}시간)`);
    return parts.join(' · ');
  }

  // 의료 거점 치료 [임시]: 의료 네트워크 대피소에서 2시간. 염좌·출혈을 해결하고 HP +15. 대가는 식량(평판 가격)
  function clinicCost(state) {
    const rf = LS.Factions.refugeAt(state.locationId);
    if (!rf || rf.faction !== 'medical') return null;
    return { food: LS.Factions.price(state, rf.faction, C().clinic.food) };
  }

  // ---------- 해독제 (12장, 6단계) ----------
  // 교환만. 물자(약 3·연료 2·식량 15) 또는 일손(치료·정비 합계 20시간). 평판 가격 1점당 5%.
  // 신뢰 집단은 먼저 내주고 일손은 나중 · 보통(호의 포함)은 일손을 다 한 뒤 · 적대는 거절 · [해석] 경계는 물자로만
  const A = () => LS.ANTIDOTE;
  const D14 = 13 * 1440 + 8 * 60;   // 14일째 08시 안부 방송의 해독제 공고
  function adSource(id) { return (A().sources || {})[id] || null; }
  function adState(state, id) {
    state.antidotes = state.antidotes || {};
    return state.antidotes[id] || (state.antidotes[id] = { taken: 0, labor: 0, debt: false });
  }
  function adStock(state, id) {
    const s = adSource(id);
    if (!s) return 0;
    return Math.max(0, s.stock + (state.minute >= D14 ? s.d14 : 0) - adState(state, id).taken);
  }
  function adTerms(state, id) {
    const s = adSource(id);
    const st = LS.Factions.stanceOf(state, s.faction);
    const goods = {};
    Object.keys(A().goods).forEach((k) => { goods[k] = LS.Factions.price(state, s.faction, A().goods[k]); });
    const text = st.key === 'trusted' ? '신뢰: 먼저 내주고 일손은 나중에 받아요'
      : st.key === 'wary' ? '경계: 물자로만 바꿔 줘요'
      : st.key === 'hostile' ? '적대: 내주지 않아요' : '일손으로 하면 다 끝난 뒤에 내줘요';
    return { stance: st, goods, text, refuse: st.key === 'hostile', laborOk: st.key !== 'hostile' && st.key !== 'wary', prepay: st.key === 'trusted' };
  }
  function adBlock(state, id) {
    if (!adSource(id)) return '해독제를 바꿔 주는 곳이 아니다';
    if (adTerms(state, id).refuse) return '적대: 해독제를 내주지 않는다';
    if (adStock(state, id) <= 0) return '해독제가 다 떨어졌다';
    return '';
  }
  function adGive(state, id, how) {
    adState(state, id).taken++;
    state.resources.antidote = (state.resources.antidote || 0) + 1;
    const s = adSource(id);
    LS.State.addLog(state, '해독제를 받았다', true, 'event', `${LS.FACTIONS[s.faction].name} · ${how}`);
  }
  function buyAntidote(state, id) {
    const b = adBlock(state, id);
    if (b) return { error: b };
    const t = adTerms(state, id);
    if (!LS.Factions.canPay(state, t.goods)) return { error: `물자가 모자라다 (${LS.Factions.costText(t.goods)})` };
    LS.Factions.pay(state, t.goods);
    adGive(state, id, `물자: ${LS.Factions.costText(t.goods)}`);
    return { text: `해독제를 받았다 (${LS.Factions.costText(t.goods)})` };
  }
  function creditAntidote(state, id) {
    const b = adBlock(state, id);
    if (b) return { error: b };
    const a = adState(state, id);
    if (!adTerms(state, id).prepay) return { error: '신뢰 관계여야 먼저 내준다' };
    if (a.debt) return { error: '먼저 받은 해독제 값을 아직 다 치르지 않았다' };
    a.debt = true;
    a.labor = 0;
    adGive(state, id, `먼저 받음 · 일손 ${A().laborMin / 60}시간을 떠나기 전에 갚아야 한다`);
    return { text: `해독제를 먼저 받았다. 떠나기 전에 일손 ${A().laborMin / 60}시간을 갚아야 한다 (안 갚고 떠나면 평판 ${A().debtBreakRep}).` };
  }
  function laborLeft(state, id) { return Math.max(0, A().laborMin - adState(state, id).labor); }
  function laborBlock(state, id) {
    if (!adSource(id)) return '해독제를 바꿔 주는 곳이 아니다';
    const t = adTerms(state, id);
    if (t.refuse) return '적대: 해독제를 내주지 않는다';
    if (adState(state, id).debt) return '';
    if (!t.laborOk) return '경계: 일손으로는 바꿔 주지 않는다 (물자로만)';
    if (adStock(state, id) <= 0) return '해독제가 다 떨어졌다';
    return '';
  }
  // 일손 작업이 끝나거나 멈췄을 때 (사람×분)
  function onLabor(state, id, personMin) {
    const a = adState(state, id);
    a.labor += personMin;
    if (a.labor < A().laborMin - 1e-6) return `해독제 일손 ${R().hoursLabel(a.labor)} / ${A().laborMin / 60}시간`;
    a.labor = 0;
    if (a.debt) { a.debt = false; return '먼저 받은 해독제 값을 다 갚았다'; }
    if (adStock(state, id) <= 0) return '일손을 다 했지만 그 사이 해독제가 떨어졌다';
    adGive(state, id, `일손 ${A().laborMin / 60}시간`);
    return '일손을 다 하고 해독제를 받았다';
  }
  function onDepart(state, fromId) {
    const a = fromId && (state.antidotes || {})[fromId];
    if (!a || !a.debt) return '';
    a.debt = false;
    a.labor = 0;
    const f = adSource(fromId).faction;
    LS.Factions.changeRep(state, f, A().debtBreakRep, '먼저 받은 해독제 값을 다 치르지 않고 떠났다');
    return `해독제 값을 다 치르지 않고 떠났다. ${LS.FACTIONS[f].name} 평판 ${A().debtBreakRep}.`;
  }
  // 해독제 쓰기: 완치 (12장). 숨긴 물림은 모르니 쓸 수 없다
  function useAntidote(state, id) {
    const m = R().member(state, id);
    if (!m || m.infectedAt == null || m.infectionHidden) return { error: '감염된 사람이 아니다' };
    if (!(state.resources.antidote > 0)) return { error: '해독제가 없다' };
    state.resources.antidote--;
    m.infectedAt = null; m.pause = null; m.isolated = false;
    LS.State.addLog(state, `${R().name(id)}: 해독제로 완치`, true, 'body', '감염이 사라졌다');
    return { text: `${josa(R().name(id), '이가')} 해독제로 나았다.` };
  }

  return {
    adSource, adState, adStock, adTerms, adBlock, buyAntidote, creditAntidote, laborLeft, laborBlock, onLabor, onDepart, useAntidote,
    KIND, bleeding, sprained, restricted, bleedRate, hasFacility, infirmaryOn, isNurse,
    accidentKind, zombieKind, injure, lyingDown, advance,
    treatMinutes, treatHp, movingTreatBlock, careReady, statusText, clinicCost, suppPotencyH, suppText
  };
})();
