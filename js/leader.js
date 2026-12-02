// 리더 신뢰 (18장·참조 A, 6단계 2026-12-02): 명령 반응 · 불만 · 부담 분담 · 독자 행동 · 리더 교체
// 반응은 신뢰 구간과 일의 위험·불공정·피로로만 정한다 (참조 B: 낮은 신뢰를 무작위 방해로 쓰지 않는다)
window.LS = window.LS || {};

LS.Leader = (function () {
  const R = () => LS.Rules;
  const F = () => LS.Factions;
  const LR = () => LS.LEADER_RULES;
  const nm = (id) => LS.Rules.name(id);
  const josa = (w, p) => LS.Rules.josa(w, p);
  const HERO = 'yoon_jaeha';
  const DAY = 1440;

  function def(type) { return LS.Tasks.DEF[type] || {}; }
  function heavyOut(type) { const d = def(type); return !!(d.outside && d.heavy); }
  // 위험 임무 [해석]: 건물 안 좀비 처리, 소규모 전투, 밤(20~06시)의 밖 힘든 일
  function dangerous(state, type, opts) {
    if (type === 'fight') return true;
    if (type === 'shelter' && opts && opts.clear) return true;
    return heavyOut(type) && LS.Clock.isNight(state.minute);
  }
  function heavyCount(state, m) { return (m.heavyLog || []).filter((t) => state.minute - t < DAY).length; }
  function canDoHeavy(state, o) { return !o.task && !o.temp && !LS.CHARACTERS[o.id].child && R().canHeavy(state, o) && R().canOutside(state, o); }
  function unfairFor(state, m, type, ids) {
    if (!heavyOut(type) || m.id === HERO || heavyCount(state, m) < LR().unfairCount) return false;
    return state.crew.some((o) => o !== m && !ids.includes(o.id) && canDoHeavy(state, o) && heavyCount(state, o) <= 1);
  }
  function tiredFor(state, m, type) { return heavyOut(type) && m.id !== HERO && m.energy < LR().tiredEnergy; }
  function restPromised(state) { return state.minute < (state.flags.restPromiseUntil || 0); }

  // 배정할 때의 반응 (18장 표). { block } 거부 · { protest: { m, why } } 항의(그래도 맡길 수 있다) · null
  function reaction(state, type, ids, opts) {
    const d = def(type);
    if (!d || d.system || d.isSleep || d.patient || d.selfPatient) return null;
    const ms = ids.map((id) => R().member(state, id)).filter(Boolean);
    const others = ms.filter((m) => m.id !== HERO);
    if (!others.length) return null;   // 윤재하 혼자 하는 일에는 반응이 없다
    const t = state.trust;
    const heroGoes = ms.some((m) => m.id === HERO);
    const danger = dangerous(state, type, opts);
    const unfair = others.find((m) => unfairFor(state, m, type, ids));
    const tired = others.find((m) => tiredFor(state, m, type));
    // 휴식 약속 중에는 밖 힘든 일을 맡기면 약속을 어기는 것이다 (그래도 맡길 수는 있다)
    if (restPromised(state) && heavyOut(type)) return { protest: { m: others[0], why: 'promise' } };
    if (t >= 80) return null;
    if (t >= 60) {
      // 위험한 일에는 조건을 붙인다 [해석: 인원 조건 — 2명 이상이거나 윤재하가 함께]
      if (danger && ms.length < 2 && !heroGoes) return { block: `${nm(others[0].id)}: 위험한 일을 혼자는 못 간다고 한다 (2명 이상이거나 윤재하가 함께 · 리더 신뢰 ${t})` };
      if (tired) return { protest: { m: tired, why: 'tired' } };
      return null;
    }
    if (t >= 40) {
      if (danger && !heroGoes) return { protest: { m: others[0], why: 'danger' } };
      if (unfair) return { protest: { m: unfair, why: 'unfair' } };
      if (tired) return { protest: { m: tired, why: 'tired' } };
      return null;
    }
    // 20~39: 위험 임무 거부 · 0~19: 집단 불복종 (윤재하가 직접 나서야 밖 힘든 일을 한다)
    if (danger && !heroGoes) return { block: `${nm(others[0].id)}: 위험한 일은 안 하겠다고 한다 (리더 신뢰 ${t})` };
    if (unfair) return { block: `${nm(unfair.id)}: 왜 또 나냐며 거부한다 (리더 신뢰 ${t})` };
    if (t < LR().replaceTrust && heavyOut(type) && !heroGoes) return { block: `일행이 명령을 듣지 않는다: 대장이 직접 나서지 않으면 밖에 안 나간다 (리더 신뢰 ${t})` };
    if (tired) return { protest: { m: tired, why: 'tired' } };
    return null;
  }

  function blockReason(state, type, ids, opts) { const r = reaction(state, type, ids, opts); return r && r.block ? r.block : ''; }

  const WHY = {
    tired:   { text: (n) => `${josa(n, '은는')} 지쳤다며 쉬게 해 달라고 한다.`, say: '조금만 쉬고 하면 안 될까요? 이러다 쓰러져요.' },
    danger:  { text: (n) => `${josa(n, '은는')} 위험한 일에 대장 없이 가라는 거냐며 얼굴을 굳힌다.`, say: '위험한 데는 대장도 같이 가야죠. 왜 우리만 보내요?' },
    unfair:  { text: (n) => `${josa(n, '은는')} 오늘만 벌써 몇 번째냐고 묻는다.`, say: '다른 사람도 있잖아요. 왜 또 저예요?' },
    promise: { text: (n) => `${josa(n, '은는')} 쉬게 해 주겠다고 하지 않았냐고 따진다.`, say: '하루 쉬게 해 준다면서요. 약속하셨잖아요.' }
  };

  // 항의 대화창: 그래도 맡기면 신뢰가 깎이고 불만이 쌓인다 (경고 → 조건부 협력 → 거부 → 집단행동)
  function protestEvent(state, p, startIt) {
    const m = p.m;
    const n = nm(m.id);
    const w = WHY[p.why] || WHY.tired;
    const repeat = state.minute - (m.warnedAt == null ? -99999 : m.warnedAt) < DAY;
    const loss = p.why === 'promise' ? LR().restBreakTrust : repeat ? LR().repeatTrust : LR().forceTrust;
    m.warnedAt = state.minute;
    return {
      title: '항의', screen: state.screen === 'map' ? 'outside' : state.screen,
      lines: [{ speaker: 'narration', text: w.text(n) }, { speaker: m.id, text: w.say }],
      observations: [
        `리더 신뢰 ${state.trust} · ${F().trustStage(state.trust).text}`,
        p.why === 'promise' ? '휴식 약속을 어기면 신뢰가 크게 깎인다' : repeat ? '오늘 이미 한 번 항의를 들었다 (경고 뒤 반복)' : '처음 항의다',
        `그래도 맡기면: 리더 신뢰 ${loss} · ${n}의 불만이 쌓인다`
      ],
      choices: [
        {
          label: '그래도 맡긴다', desc: `리더 신뢰 ${loss}`,
          run: (s) => {
            const mm = R().member(s, m.id);
            const why = p.why === 'promise' ? '휴식 약속을 어기고 일을 시켰다' : p.why === 'tired' ? `지친 ${josa(n, '을를')} 쉬게 하지 않았다` : p.why === 'danger' ? '위험한 일에 대장은 빠졌다' : `${n}에게만 힘든 일을 몰아줬다`;
            F().changeTrust(s, loss, why);
            if (mm) addGrievance(s, mm);
            if (p.why === 'promise') s.flags.restPromiseUntil = 0;
            startIt();
          }
        },
        { label: '알았다, 다른 방법을 찾는다', desc: '맡기지 않는다 (신뢰 변화 없음)' }
      ]
    };
  }

  function addGrievance(state, m) { m.grievance = (m.grievance || 0) + 1; m.grievanceAt = state.minute; }

  // 작업을 시작할 때 (Tasks.start가 부른다): 밖 힘든 일 기록 · 부담 분담 보상
  function onStart(state, type, ids) {
    if (!heavyOut(type)) return '';
    ids.forEach((id) => { const m = R().member(state, id); if (m) { m.heavyLog = (m.heavyLog || []).filter((t) => state.minute - t < DAY).concat([state.minute]); } });
    // 실제 부담 분담 (참조 A): 윤재하가 동료와 함께 직접 나서면 +2, 24시간 최대 +4
    if (!ids.includes(HERO) || state.crew.length < 2) return '';
    const fl = state.flags;
    if (state.minute - (fl.shareDayStart || -99999) >= DAY) { fl.shareDayStart = state.minute; fl.shareToday = 0; }
    fl.lastShare = state.minute;
    if (fl.shareToday >= LR().shareDailyMax || state.trust >= 100) return '';
    fl.shareToday += LR().sharePlus;
    return F().changeTrust(state, LR().sharePlus, '대장이 직접 힘든 일에 나섰다 (부담 분담)');
  }

  // ---------- 시간 진행: 불만 줄이기 · 독자 행동 · 리더 교체 ----------
  function candidate(state) {
    const c = state.crew.filter((m) => m.id !== HERO && !m.temp && !LS.CHARACTERS[m.id].child);
    if (!c.length) return null;
    const drivers = c.filter((m) => LS.CHARACTERS[m.id].canDrive);
    return (drivers.length ? drivers : c).slice().sort((a, b) => b.mental - a.mental)[0];
  }
  function voters(state, cand) { return state.crew.filter((m) => m.id !== HERO && m !== cand && !m.temp && !LS.CHARACTERS[m.id].child); }
  function agrees(m) { return (m.grievance || 0) >= 1 || m.mental < 60; }
  function replaceCheck(state) {
    if (state.trust >= LR().replaceTrust) return null;
    if (state.record.betrayals.length < LR().replaceBetrayals) return null;
    const cand = candidate(state);
    if (!cand) return null;
    const vs = voters(state, cand);
    const yes = vs.filter(agrees);
    if (!vs.length || yes.length * 2 <= vs.length) return null;   // 다른 동료 과반이 동의해야 한다
    return { cand, vs, yes };
  }

  function advance(state, prev, next) {
    const out = [];
    // 불만은 24시간 새 불만이 없으면 하나씩 줄어든다 [임시]
    state.crew.forEach((m) => { if (m.grievance > 0 && next - (m.grievanceAt || 0) >= DAY) { m.grievance--; m.grievanceAt = next; } });
    if (state.travel || state.dialogOpen || state.gameOver) return out;
    // 독자 행동 (신뢰 20~39): 불만이 쌓인 사람이 말없이 혼자 쉰다 [임시 형태]
    if (state.trust >= LR().replaceTrust && state.trust < 40) {
      const m = state.crew.find((x) => x.id !== HERO && !x.task && !x.temp && !LS.CHARACTERS[x.id].child && (x.grievance || 0) >= LR().strikeGrievance);
      if (m) {
        const res = LS.Tasks.start(state, 'strike', [m.id], { hours: LR().strikeHours });
        if (!res.error) {
          m.grievance = 0;
          LS.State.addLog(state, `독자 행동: ${nm(m.id)}`, true, 'event', `불만이 쌓여 ${LR().strikeHours}시간 동안 아무 일도 맡지 않고 혼자 쉰다 · 리더 신뢰 ${state.trust}`);
          out.push({ stop: true, toast: `${josa(nm(m.id), '이가')} 말없이 자리를 떴다. ${LR().strikeHours}시간 동안 아무 일도 맡지 않겠다고 한다 (리더 신뢰 ${state.trust}).`, important: true });
        }
      }
    }
    // 리더 교체 (18장): 조건이 모두 맞으면 마지막 설명·협상 기회
    const fl = state.flags;
    if (state.minute >= (fl.leaderProbationUntil || 0) && !fl.leaderVoteOpen) {
      const rc = replaceCheck(state);
      if (rc) { fl.leaderVoteOpen = true; out.push({ dialog: replaceEvent(state, rc) }); }
    }
    return out;
  }

  function replaceEvent(state, rc) {
    const fl = state.flags;
    const c = rc.cand;
    const cn = nm(c.id);
    const again = !!fl.leaderVoteHeld;   // 두 번째면 협상 기회가 없다
    fl.leaderVoteHeld = true;
    const close = (s) => { s.flags.leaderVoteOpen = false; };
    const probation = (s, why, delta) => {
      close(s);
      s.flags.leaderProbationUntil = s.minute + LR().probationH * 60;
      F().changeTrust(s, delta, why);
      s.crew.forEach((m) => { if (m.grievance > 0) m.grievance--; });
    };
    const handOver = { label: '책임을 인정하고 운전대를 넘긴다', desc: `${josa(cn, '이가')} 일행을 이끈다 · 윤재하는 버스에서 내린다 (결말: 내린 리더)`, run: (s) => { close(s); setTimeout(() => LS.Time.handle([{ gameover: 'leader' }]), 0); } };
    const plea = R().member(state, HERO) && state.minute - (fl.lastShare || -99999) < 48 * 60 && state.record.betrayals.length < 3;
    const food = LS.State.foodTotal(state);
    const choices = again ? [handOver] : [
      {
        label: '잘못을 인정하고 한 번만 더 믿어 달라고 한다',
        desc: plea ? `최근에 직접 위험을 나눴다 · 리더 신뢰 +${LR().pleaTrust} · ${LR().probationH / 24}일 동안 지켜본다` : '최근 48시간 안에 직접 위험을 나눈 적이 없거나 배신 기록이 너무 많다 — 통하지 않는다',
        run: (s) => {
          if (plea) probation(s, '리더 교체 직전, 잘못을 인정하고 한 번 더 기회를 얻었다', LR().pleaTrust);
          else { close(s); setTimeout(() => LS.Time.handle([{ gameover: 'leader' }]), 0); }
        }
      },
      {
        label: `식량을 나누고 하루 쉬게 해 주겠다고 약속한다 (식량 ${LR().dealFood}인분)`,
        desc: food >= LR().dealFood ? `리더 신뢰 +${LR().dealTrust} · ${LR().restPromiseH}시간 동안 밖 힘든 일을 시키면 약속 위반 (신뢰 ${LR().restBreakTrust})` : '식량이 모자라다',
        disabled: food < LR().dealFood,
        run: (s) => {
          F().pay(s, { food: LR().dealFood });
          s.flags.restPromiseUntil = s.minute + LR().restPromiseH * 60;
          probation(s, `식량 ${LR().dealFood}인분을 나누고 하루 쉬게 해 주기로 약속했다`, LR().dealTrust);
        }
      },
      handOver
    ];
    return {
      title: '리더 교체', screen: 'bus',
      lines: [
        { speaker: 'narration', text: '버스 안 공기가 무겁다. 일행이 한쪽에 모여 있다.' },
        { speaker: c.id, text: again ? '한 번 기회를 드렸잖아요. 이제는 제가 운전대를 잡겠습니다.' : '대장, 이대로는 같이 못 가요. 이제 제가 이끌게요. 할 말이 있으면 지금 하세요.' }
      ],
      observations: [
        `리더 신뢰 ${state.trust} (20 미만) · 배신 기록 ${state.record.betrayals.length}번`,
        `대체 리더 후보: ${cn}`,
        `동의한 동료: ${rc.yes.map((m) => nm(m.id)).join('·')} (${rc.yes.length}/${rc.vs.length}명)`,
        again ? '두 번째라 협상할 기회가 없다' : '마지막으로 설명하거나 협상할 수 있다. 실패하면 윤재하가 버스에서 내린다'
      ],
      choices
    };
  }

  // 연줄 패널용: 지금 일행의 반응 한 줄과 불만
  function summary(state) {
    const t = state.trust;
    const rule = t >= 80 ? '무엇이든 따른다'
      : t >= 60 ? '위험한 일은 2명 이상이거나 대장이 함께여야 간다 · 지친 사람은 쉬게 해 달라고 한다'
      : t >= 40 ? '위험·불공정·지친 배치에 항의한다 (그래도 맡기면 신뢰가 깎인다)'
      : t >= 20 ? '위험한 일과 불공정한 배치를 거부한다 · 불만이 쌓인 사람은 혼자 쉬어 버린다'
      : '대장이 직접 나서지 않으면 밖 힘든 일을 하지 않는다 · 배신 기록이 2번 이상이면 리더 교체까지 간다';
    const grieved = state.crew.filter((m) => m.grievance > 0).map((m) => `${nm(m.id)} ${m.grievance}`);
    return { rule, grieved, restPromise: restPromised(state) ? state.flags.restPromiseUntil : null };
  }

  return { reaction, blockReason, protestEvent, onStart, advance, dangerous, summary, replaceCheck, candidate };
})();
