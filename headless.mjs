#!/usr/bin/env node
// headless.mjs <subject> — 캐치 게임 4과목 전투 플레이 회귀 (engine.js + data-<과목>.js).
// 즉시 타이머 + 최소 DOM 셸로 인카운터→정답→포획, 오답 게이팅, 레이드, 전설, 볼 등급,
// save 라운드트립을 구동해 throw·미정의 참조·통합(teraTier 등)·STORE 저장 회귀를 잡는다.
//
// 엔진 공통 흐름은 일반화, 답안 입력 방식만 과목 어댑터(DRIVER)로 분리한다:
//   - math/english/korean: MC=answerMC(el, 인덱스)  · 입력형=answerInput()  · 분할=steps
//   - social:         MC=answer(el, 인덱스/opts)   · (개념 MC만)           · 분할=보기 좁히기
//
// 사용: node headless.mjs            (4과목 전부)
//       node headless.mjs social     (한 과목)
// 종료코드: FAIL 있으면 1.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const engine = readFileSync('engine.js', 'utf8');

// 과목별 계약 어댑터. opts=현재문제 보기 필드, mcFn=답안 함수, mc=인자(값/인덱스), split=오답 분할 방식.
const SUBJECTS = {
  math:    { data: 'data-math.js',    prefix: 'pokemath-', expose: [],             opts: 'choices', mcFn: 'answerMC', mc: 'index', split: 'steps'  },
  english: { data: 'data-english.js', prefix: 'pokeeng-',  expose: [],             opts: 'choices', mcFn: 'answerMC', mc: 'index', split: 'steps'  },
  korean:  { data: 'data-korean.js',  prefix: 'pokekor-',  expose: ['STORY','READING'], opts: 'choices', mcFn: 'answerMC', mc: 'index', split: 'steps'  },
  social:  { data: 'data-social.js',  prefix: 'social41-', expose: ['PRINCIPLES'], opts: 'opts',    mcFn: 'answer',   mc: 'index', split: 'narrow' },
};

function buildContext(cfg) {
  const data = readFileSync(cfg.data, 'utf8');
  const mkEl = () => ({ innerHTML: '', textContent: '', className: '', value: '', src: '', style: {}, dataset: {},
    classList: { _s: new Set(), add(c){this._s.add(c);}, remove(c){this._s.delete(c);}, toggle(c,f){f?this._s.add(c):this._s.delete(c);}, contains(c){return this._s.has(c);} },
    offsetLeft: 0, offsetTop: 0, offsetWidth: 0, appendChild(){}, remove(){}, removeChild(){}, focus(){}, select(){}, blur(){}, setAttribute(){}, getAttribute(){ return null; } });
  const els = {};
  const doc = {
    getElementById: (id) => els[id] || (els[id] = mkEl()),
    querySelector: () => mkEl(), querySelectorAll: () => [], createElement: () => mkEl(),
    body: mkEl(), documentElement: mkEl(), addEventListener: () => {},
  };
  let depth = 0;
  const sb = {
    Math, JSON, Date, Number, String, Array, Object, Set, Map, parseInt, parseFloat, isNaN, RegExp,
    document: doc, window: {}, navigator: {}, console: { log(){}, warn(){}, error(){} },
    setTimeout: (fn) => { if (typeof fn === 'function' && depth < 400) { depth++; try { fn(); } finally { depth--; } } return 0; },
    clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
    localStorage: { _m: {}, getItem(k){ return this._m[k] ?? null; }, setItem(k, v){ this._m[k] = String(v); }, removeItem(k){ delete this._m[k]; } },
    AudioContext: function(){ return { createOscillator: () => ({ type:'', frequency:{ setValueAtTime(){} }, connect(){}, start(){}, stop(){} }), createGain: () => ({ gain:{ value:0, setValueAtTime(){}, exponentialRampToValueAtTime(){} }, connect(){} }), destination:{}, currentTime:0 }; },
    requestAnimationFrame: () => 0, getComputedStyle: () => ({ bottom: '0px' }),
  };
  sb.webkitAudioContext = sb.AudioContext;
  sb.globalThis = sb; sb.self = sb;
  const ctx = vm.createContext(sb);
  // const(game/AREAS/PRINCIPLES)은 전역객체 프로퍼티가 아니므로 노출 라인 추가(함수선언은 자동 전역).
  const expose = ['game', 'AREAS', 'RAIDS', 'TERA_CANDIDATES', 'BRIEFINGS', 'CATS', ...cfg.expose].map(n => `globalThis.${n}=${n};`).join('');
  vm.runInContext(`${engine}\n${data}\n;${expose}`, ctx, { filename: `${cfg.data}#bundle` });
  return { ctx, sb, doc, els };
}

// ── 답안 어댑터 ──
const handEl = () => ({ classList: { add(){}, remove(){} }, dataset: {} });
function pickAnswerArg(q, cfg, correct) {
  const opts = q[cfg.opts];
  if (Array.isArray(opts) && opts.length) {                 // 객관식
    const idx = correct ? opts.findIndex(o => String(o) === String(q.answer))
                        : opts.findIndex(o => String(o) !== String(q.answer));
    return { kind: 'mc', arg: cfg.mc === 'value' ? opts[idx] : idx };
  }
  return { kind: 'input', arg: correct ? String(q.answer) : String(q.answer) + 'X' }; // 입력형(trio 전용)
}
function doAnswer(env, cfg, correct) {
  const q = env.ctx.game.currentQ;
  const a = pickAnswerArg(q, cfg, correct);
  if (a.kind === 'mc') env.ctx[cfg.mcFn](handEl(), a.arg);
  else { env.doc.getElementById('qInput').value = a.arg; env.ctx.answerInput(); }
}

function runSubject(key) {
  const cfg = SUBJECTS[key];
  const env = buildContext(cfg);
  const { ctx, sb, els } = env;
  const G = () => ctx.game;
  let pass = 0, fail = 0;
  const ok = (c, m) => { c ? pass++ : fail++; console.log((c ? '  ✅ ' : '  ❌ ') + m); };
  const skip = (m) => console.log('  ⏭️  ' + m);

  // 지역 키를 동적으로 선택(단원 모델 전환 대비 — 하드코딩 제거). 현재 4게임은 grass/cave/dragon/angle/legend.
  const _akeys = Object.keys(ctx.AREAS);
  const LEGK = _akeys.find(k => k === 'legend' || ctx.AREAS[k].legend) || null; // 전설 지역(없으면 null)
  const hasLegend = !!LEGK;
  const NONLEG = hasLegend ? _akeys.filter(k => k !== LEGK) : _akeys.slice();
  const A0 = NONLEG[0], A1 = NONLEG[1] || NONLEG[0];                          // 첫째·둘째 일반 지역
  const RAIDK = NONLEG.find(k => ctx.RAIDS && ctx.RAIDS[k]) || NONLEG[0];     // 레이드 보유 지역
  const hasRaid = !!(ctx.RAIDS && ctx.RAIDS[RAIDK]);

  // ── 1) 일반 인카운터: 정답 연타 → 포획 → 도감 등록 ──
  try {
    G().briefed.add(A0);
    const before = G().caught.size;
    ctx.enterArea(A0);
    ok(G().phase === 'question' && !!G().currentQ, '인카운터 시작·문제 출제 (phase=question)');
    let guard = 0;
    while (G().phase === 'question' && guard++ < 40) doAnswer(env, cfg, true);
    ok(G().phase === 'catchReady', '정답 연타 → 포획 준비 (catchReady)');
    ctx.catchSuccess(); // throwBall은 setInterval 기반이라 셸에서 미발화 → 포획 로직 직접 검증
    ok(G().caught.size > before, '포획 성공 → 도감 등록 (caught 증가)');
    ok(G().phase === 'done', '포획 후 phase=done');
  } catch (e) { fail++; console.log('  ❌ 일반 인카운터 throw:', e.message); }

  // ── 1b) 힌트/원리카드 필드 (좌절 방지 — 엔진 showHintLine + 과목 콘텐츠) ──
  try {
    G().briefed.add(A0); G().caught = new Set(); ctx.enterArea(A0);
    const q = G().currentQ;
    ok(!!q.hint, 'currentQ에 hint 충전');
    ctx.showHintLine();
    ok(/💡/.test(els.hintLine?.textContent || ''), 'showHintLine: 힌트 표시 (undefined 아님)');
    if (key === 'social') // social은 문항마다 원리카드 3종 필드 + PRINCIPLES 매핑 보장
      ok(!!q.principle && !!q.solution && !!ctx.PRINCIPLES?.[q.cat], 'social: principle·solution·PRINCIPLES 매핑');
  } catch (e) { fail++; console.log('  ❌ 힌트/원리카드 throw:', e.message); }

  // ── 1c) 난이도 보정 통합: 실전 출제→채점이 tierStats를 채우는가 (social _tier 보존 회귀 포함) ──
  try {
    const ts = G().tierStats || {};
    const tot = Object.values(ts).reduce((a, s) => a + (s.t || 0), 0);
    ok(tot > 0, '난이도보정(통합): 실전 플레이로 _tier 각인→tierStats 누적');
  } catch (e) { fail++; console.log('  ❌ 난이도 보정 통합 throw:', e.message); }

  // ── 2) 오답 흐름 (과목별 분할 방식) ──
  try {
    G().briefed.add(A1); G().caught = new Set();
    ctx.enterArea(A1);
    const startHearts = G().hearts, enemyHpBefore = G().enemy.hp;
    doAnswer(env, cfg, false); // 첫 오답
    if (cfg.split === 'narrow') {
      // social: 첫 오답 → 보기 좁히기(3지선다) 자동 진입
      ok(G().phase === 'split' && Array.isArray(G().splitOpts) && G().splitOpts.length === 3, '오답 → 보기 좁히기 3지선다 (phase=split)');
      const si = G().splitOpts.indexOf(G().currentQ.answer);
      ctx.answerSplit(handEl(), si);
      ok(['question', 'catchReady'].includes(G().phase), '분할 정답 처리 (보조 적중)');
    } else {
      // trio: 첫 오답 → 같은 문제 재시도 게이팅 (하트 -1, 적 HP 불변, 정답 미공개, retryUsed)
      ok(G().hearts === startHearts - 1, '첫 오답 → 하트 1 감소 (반격)');
      ok(G().enemy.hp === enemyHpBefore, '첫 오답 → 적 HP 불변 (오답은 데미지 없음)');
      ok(G().retryUsed === true && G().phase !== 'done', '첫 오답 → 재시도 게이팅 (retryUsed, 즉시 종료 안 함)');
    }
  } catch (e) { fail++; console.log('  ❌ 오답 흐름 throw:', e.message); }

  // ── 3) VMAX 레이드: 풀 컴플리트 → 가용 → 정답 연타 클리어 (레이드 있는 게임만) ──
  if (!hasRaid) skip('레이드: 이 게임엔 레이드 없음(단원 모델 등) — 건너뜀');
  else try {
    for (const p of ctx.AREAS[RAIDK].pool) G().caught.add(p.id);
    G().vmaxCleared.delete(RAIDK); G().briefed.add(RAIDK);
    ok(ctx.raidAvailable(RAIDK), '레이드 가용 (풀 컴플리트)');
    ctx.startRaid(RAIDK);
    ok(G().enemy.raid === true && G().phase === 'question', '레이드 시작 (다단계 문제)');
    let guard = 0;
    while (G().phase === 'question' && guard++ < 20) doAnswer(env, cfg, true);
    ok(G().phase === 'catchReady', '레이드 단계 클리어 → 포획 준비');
  } catch (e) { fail++; console.log('  ❌ 레이드 throw:', e.message); }

  // ── 3b) 독해 보스 (korean 전용): 지문 MC 3격 → 마무리 일격(서술형) → 포획 ──
  if (key === 'korean' && typeof ctx.startReadBoss === 'function') try {
    const RBK = NONLEG.find(k => ctx.AREAS[k].tier >= 4) || A0;
    G().caught = new Set(); G().mega = false; G().combo = 0;
    ctx.startReadBoss(RBK);
    ok(G().enemy.readBoss === true && G().enemy.maxHp === 4 && G().phase === 'question', '독해 보스 시작 (지문 + 4단계)');
    ok(!G().enemy.raid, '독해 보스는 레이드 아님 (메가스톤 미지급)');
    ok(G().currentQ.type === 'mc', '1단계: 지문 독해 MC 출제');
    let guard = 0;
    while (G().phase === 'question' && G().currentQ.type === 'mc' && guard++ < 10) doAnswer(env, cfg, true);
    ok(G().currentQ.type === 'write' && G().enemy.hp === 1, 'MC 3격 후 마무리 일격(서술형) 출제 (hp=1)');
    env.doc.getElementById('qWrite').value = G().currentQ.model; // 모범답안으로 제출
    ctx.resolveWrite(true);
    ok(G().enemy.hp === 0, '마무리 일격 → 보스 HP 0 (메가 더블데미지 없이 정확히 1)');
    ctx.writeContinue();
    ok(G().phase === 'catchReady', '독해 보스 격파 → 포획 준비');
  } catch (e) { fail++; console.log('  ❌ 독해 보스 throw:', e.message); }

  // ── 3c) 독해 보스 콘텐츠 전수 검증 (korean): 모든 지문의 마무리 일격 write 모델이 자기 조건 충족 ──
  // 보스 write는 genQuestion 밖이라 verify 스모크가 안 본다 → 여기서 STORY/READING 전 지문 write를 직접 검사.
  if (key === 'korean' && Array.isArray(ctx.STORY)) try {
    const ENDING = /([다요죠까네군자라][.!?]?|[!?])\s*$/;
    const pool = [...ctx.STORY.map((x, i) => [x.write, 'STORY[' + i + ']']),
                  ...ctx.READING.filter(r => r.gist).map((x, i) => [x.write, 'READING.gist[' + i + ']'])];
    let bad = 0;
    for (const [w, tag] of pool) {
      const len = (w && w.model || '').replace(/\s/g, '').length;
      const good = w && w.model && len >= (w.minLen || 0)
        && (w.must || []).every(k => w.model.includes(k)) && ENDING.test(w.model);
      if (!good) { bad++; console.log('    ⚠️ write 모델 조건 미충족: ' + tag); }
    }
    ok(bad === 0 && pool.length >= 24, '독해 보스 write 모델 전수 검증 (' + pool.length + '편 · must·minLen·종결 100%)');
    // genReadBossSteps 표본: MC 보기 유효(정답 포함·중복 없음·≥3) + 마지막 단계 write
    let mcBad = 0;
    for (let i = 0; i < 120; i++) {
      const steps = ctx.genReadBossSteps();
      if (steps.length !== 4 || steps[3].type !== 'write') { mcBad++; continue; }
      for (let j = 0; j < 3; j++) { const q = steps[j];
        if (q.type !== 'mc' || !q.choices.includes(q.answer) || new Set(q.choices).size !== q.choices.length || q.choices.length < 3) mcBad++; }
    }
    ok(mcBad === 0, '독해 보스 MC 표본 120회 유효 (정답 포함·중복 없음·≥3보기)');
  } catch (e) { fail++; console.log('  ❌ 보스 콘텐츠 검증 throw:', e.message); }

  // ── 4) 전설 해금 게이팅 (전설 외 모든 지역 VMAX 클리어해야 열림 — 전설 있는 게임만) ──
  if (!hasLegend) skip('전설: 이 게임엔 전설 지역 없음(단원 모델 등) — 건너뜀');
  else try {
    // 단원 모델은 전설이 학기별 → 그 전설(LEGK)의 학기 단원만 해금 조건. tier 모델은 semester 없어 전 지역(기존과 동일).
    const _lsem = ctx.AREAS[LEGK].semester;
    const need = NONLEG.filter(k => !ctx.AREAS[k].legend && (!_lsem || ctx.AREAS[k].semester === _lsem));
    G().vmaxCleared = new Set(); G().phase = 'idle'; ctx.enterArea(LEGK);
    ok(G().phase === 'idle', `전설: 지역 미클리어면 입장 차단 (0/${need.length})`);
    need.slice(0, -1).forEach(k => G().vmaxCleared.add(k)); // 한 곳만 남김
    G().phase = 'idle'; ctx.enterArea(LEGK);
    ok(G().phase === 'idle', `전설: 일부만 클리어해도 차단 (${need.length - 1}/${need.length})`);
    need.forEach(k => G().vmaxCleared.add(k)); // 전부 클리어
    G().briefed.add(LEGK);
    ctx.enterArea(LEGK);
    ok(G().phase === 'question' && G().area === LEGK, `전설: 모든 지역(${need.length}) 클리어 시 입장·출제`);
  } catch (e) { fail++; console.log('  ❌ 전설 throw:', e.message); }

  // ── 4-1) 구조 불변 (P5): 새 단원·지역 추가 시 배선 누락(브리핑·테라·레이드)을 자동 검출 ──
  try {
    const A = ctx.AREAS, TC = ctx.TERA_CANDIDATES || {}, BF = ctx.BRIEFINGS || {}, RD = ctx.RAIDS || {};
    let sOK = true, sMsg = '';
    for (const k of Object.keys(A)) {
      const a = A[k];
      if (a.semester && typeof a.gen !== 'function') { sOK = false; sMsg = 'gen 없음: ' + k; break; }
      if (a.semester && !a.diffMax) { sOK = false; sMsg = 'diffMax 없음: ' + k; break; }
      if (!(k in BF)) { sOK = false; sMsg = 'BRIEFINGS 누락(브리핑 undefined): ' + k; break; }
      if (!(k in TC)) { sOK = false; sMsg = 'TERA_CANDIDATES 누락(테라 출현 시 크래시): ' + k; break; }
      const dm = a.diffMax || 5;
      if (!TC[k].every(d => d >= 1 && d <= dm)) { sOK = false; sMsg = 'TERA 난이도 범위 밖: ' + k; break; }
    }
    ok(sOK, '구조 불변: 모든 지역에 gen·diffMax·BRIEFINGS·TERA 배선' + (sOK ? '' : ' — ' + sMsg));
    let rOK = true, rMsg = '';
    for (const k of Object.keys(RD)) if (!(k in A)) { rOK = false; rMsg = k; break; }
    ok(rOK, '구조 불변: 모든 RAIDS 키가 실제 지역' + (rOK ? '' : ' — 유령 레이드: ' + rMsg));
  } catch (e) { fail++; console.log('  ❌ 구조 불변 throw: ' + e.message); }

  // ── 5) 몬스터볼 등급 (전투 단위 A안) + 빗나감 pity ──
  try {
    G().struggled = false; G().ballBonus = 0; G().combo = 0; G().masteryCombo = 0;
    G().enemy = { id: 1, name: '테스트', tera: false, shiny: false, raid: false };
    G().hearts = 3; ok(ctx.pickBall().name === '하이퍼볼', '하트3·숙달콤보<5 → 하이퍼볼');
    G().masteryCombo = 6; ok(ctx.pickBall().name === '마스터볼', '하트3·숙달콤보≥5 → 마스터볼');
    G().masteryCombo = 0;
    G().combo = 0; G().hearts = 2; ok(ctx.pickBall().name === '슈퍼볼', '하트2 → 슈퍼볼');
    G().hearts = 1; ok(ctx.pickBall().name === '몬스터볼', '하트1 → 몬스터볼');
    G().hearts = 3; G().struggled = true; ok(ctx.pickBall().name === '몬스터볼', '재시도(struggled) → 몬스터볼');
    G().struggled = false; G().enemy.shiny = true; ok(ctx.pickBall().rate <= 0.75 + 1e-9, '이로치는 포획률 −20%p');
    // 빗나감 → 본편식 도망 / 재투척 (Math.random 고정으로 결정적 검증)
    const _rand = sb.Math.random;
    G().enemy = { id: 1, name: '테스트', tera: false, shiny: false, raid: false }; G().ballBonus = 0; G().hearts = 3;
    G().ball = { name: '몬스터볼', rate: 0.6 }; G().phase = 'throwing'; sb.Math.random = () => 1; // 도망 안 함
    ctx.breakOut(2);
    ok(G().phase === 'catchReady', '빗나감(도망 안 함) → 다시 던질 수 있음');
    ok(G().ballBonus >= 0.04 - 1e-9 && G().ballBonus < 0.08, '빗나감 pity +4%p (도망이 주역)');
    G().ball = { name: '몬스터볼', rate: 0.6 }; G().phase = 'throwing'; sb.Math.random = () => 0; // 도망 확정
    ctx.breakOut(2);
    ok(G().phase === 'done', '일반 야생 빗나감 → 도망(본편식)');
    G().enemy.shiny = true; G().ball = { name: '몬스터볼', rate: 0.6 }; G().phase = 'throwing'; sb.Math.random = () => 0;
    ctx.breakOut(2);
    ok(G().phase === 'catchReady', '이로치는 빗나가도 안 도망(재투척)');
    sb.Math.random = _rand;
  } catch (e) { fail++; console.log('  ❌ 볼 등급 throw:', e.message); }

  // ── 6) save 라운드트립: STORE 프리픽스로 14키 저장 (§1 단일화 검증) ──
  // (단어 단위 SRS, 2026-06-25: wordrev 키 추가 — 영어만 채워지지만 save는 4게임 공통이라 빈 객체라도 키는 항상 기록)
  try {
    sb.localStorage._m = {};
    G().caught.add(25); G().dust = 5; G().daily = { date: 'x', streak: 1, best: 1, target: 12, count: 3, done: false };
    ctx.save();
    const keys = Object.keys(sb.localStorage._m);
    ok(keys.length === 14 && keys.every(k => k.startsWith(cfg.prefix)), `save: 14키 전부 ${cfg.prefix} 프리픽스`);
    ok(JSON.parse(sb.localStorage._m[cfg.prefix + 'dex']).includes(25), 'save: 잡은 도감 id 기록·재로드 가능');
    ok(cfg.prefix + 'review' in sb.localStorage._m, 'save: 간격 반복 스케줄(review) 키 저장');
    ok(cfg.prefix + 'tierStats' in sb.localStorage._m, 'save: 난이도(tier)별 정답률 키 저장');
    ok(cfg.prefix + 'recent' in sb.localStorage._m, 'save: 적응 난이도 윈도(recent) 키 저장');
    ok(cfg.prefix + 'wordrev' in sb.localStorage._m, 'save: 단어 단위 SRS(wordrev) 키 저장');
  } catch (e) { fail++; console.log('  ❌ save 라운드트립 throw:', e.message); }

  // ── 6b) 실물 보상 도장: 미션 완료한 날만 1개·하루 통합 dedup·부모 편집 마일스톤/지급 제외 ──
  try {
    sb.localStorage._m = {};
    ok(ctx.stampCount() === 0, '도장: 초기 0개');
    ok(ctx.recordStamp() === true && ctx.stampCount() === 1, '도장: 첫 적립(true)으로 1개');
    ok(ctx.recordStamp() === false && ctx.stampCount() === 1, '도장: 같은 날 재적립 false — 하루 통합 1개');
    ok(ctx.rewardMilestones().join(',') === '10,25,50', '보상: 기본 마일스톤 10,25,50');
    ok(/도장 <b>9<\/b>개/.test(ctx.rewardRoadmapLine()), '보상: 다음 보상까지 9개(현재 1)');
    sb.localStorage._m['edu:rewards'] = JSON.stringify({ list: [{ at: 1, label: '간식' }, { at: 3, label: '장난감' }], given: [] });
    ok(ctx.rewardMilestones().join(',') === '1,3', '보상: 부모 편집 마일스톤 반영');
    ok(/받을 차례/.test(ctx.rewardRoadmapLine()), '보상: 도달(미지급)이면 받을 차례 안내');
    sb.localStorage._m['edu:rewards'] = JSON.stringify({ list: [{ at: 1, label: '간식' }, { at: 3, label: '장난감' }], given: [1] });
    ok(/도장 <b>2<\/b>개/.test(ctx.rewardRoadmapLine()), '보상: 지급완료(1) 제외 → 다음(3)까지 2개');
    // 과목별 분리: 다른 과목 적립은 현재 과목 도장 수에 영향 없음(다과목 학습 유도 핵심)
    sb.localStorage._m = {};
    ok(ctx.recordStamp() === true && ctx.stampCount() === 1, '도장(과목별): 현재 과목 첫 적립 1개');
    ctx.recordStamp('english'); ctx.recordStamp('korean');
    ok(ctx.stampCount() === 1, '도장(과목별): 다른 과목 적립은 현재 과목 수에 영향 없음');
    sb.localStorage._m = {}; G().dust = 0;
    G().daily = { date: ctx.todayKey(), streak: 1, best: 1, target: 2, count: 1, done: false };
    ctx.gainProgress();
    ok(G().daily.done === true && ctx.stampCount() === 1, '도장: 미션 완료 시 gainProgress가 도장 적립');
    // 도장판 렌더: 모은 도장 수·보상 라벨 표시(읽기 전용 아이 화면)
    sb.localStorage._m = {};
    sb.localStorage._m['edu:stamps'] = JSON.stringify({ days: ['x', 'y', 'z'] });
    sb.localStorage._m['edu:rewards'] = JSON.stringify({ list: [{ at: 5, label: '간식 보상' }], given: [] });
    ctx.renderStampBoard();
    const board = (els.stampBoard && els.stampBoard.innerHTML) || '';
    ok(/미션 도장/.test(board) && board.includes('>3<'), '도장판: 미션 도장 3개 표시');
    ok(board.includes('간식 보상'), '도장판: 부모가 정한 보상 라벨 표시');
    // 기본 보상(부모 미설정): 라벨이 비지 않고 기본 상품명이 도장판에 나와야 함(엔진↔대시보드 기본값 일치)
    sb.localStorage._m = {};
    sb.localStorage._m['edu:stamps'] = JSON.stringify({ days: ['a'] });
    ctx.renderStampBoard();
    const dboard = (els.stampBoard && els.stampBoard.innerHTML) || '';
    ok(dboard.includes('작은 선물'), '도장판: 부모 미설정 시 기본 상품명 표시(라벨 안 빔)');
  } catch (e) { fail++; console.log('  ❌ 실물 보상 도장 throw:', e.message); }

  // ── 6b2) 파트너(외형만): 기본 25·저장 반영·이름 조회 ──
  try {
    delete sb.localStorage._m[cfg.prefix + 'partner'];
    ok(ctx.partnerId() === 25, '파트너: 기본 피카츄(25)');
    sb.localStorage._m[cfg.prefix + 'partner'] = '1';
    ok(ctx.partnerId() === 1, '파트너: 저장된 id 반영');
    ok(ctx.nameOf(25) === '피카츄', '파트너: nameOf(25)=피카츄');
    delete sb.localStorage._m[cfg.prefix + 'partner'];
  } catch (e) { fail++; console.log('  ❌ 파트너 throw:', e.message); }

  // ── 6c) 배지 루트(영어 파일럿): 영역↔tier 숙달 배지 판정 + 루트 렌더(소프트 진행) ──
  if (key === 'english') try {
    G().tierStats = { '1': { c: 9, t: 10 }, '2': { c: 3, t: 10 }, '3': { c: 0, t: 0 } };
    G().vmaxCleared = new Set();
    ok(ctx.areaBadgeState('grass') === 'badge', '배지: tier1 정답률90%·표본10 → 정착(배지)');
    ok(ctx.areaBadgeState('cave') === 'learning', '배지: tier2 정답률30% → 배우는 중');
    ok(ctx.areaBadgeState('dragon') === 'none', '배지: tier3 표본0 → 아직');
    ok(ctx.areaBadgeState('legend') === 'locked', '배지: 전설은 영역 정복 전 잠김');
    G().tierStats['1'] = { c: 1, t: 10 };
    ok(ctx.areaBadgeState('grass') === 'learning', '배지: 정답률 낮아지면 배지 해제(자기조절)');
    ctx.renderBadgeRoute();
    const rb = (els.unitMap && els.unitMap.innerHTML) || '';
    ok(/배지 <b>0\//.test(rb), '배지 루트: 헤더에 배지 수 표시');
    ok(rb.includes('다음 목표'), '배지 루트: 다음 목표 안내(소프트 진행)');
  } catch (e) { fail++; console.log('  ❌ 배지 루트 throw:', e.message); }

  // ── 7-0) 난이도(tier) 보정: markTier가 _tier·첫시도 기준으로 tier별 정답률 누적 ──
  // (단원 키잉은 블록15에서 별도 검증 — 여기선 비단원 지역으로 고정해 숫자 키 경로를 검증)
  try {
    G().area = '__nonunit'; // AREAS에 없는 키 → 단원 아님 → 숫자 키
    G().tierStats = {}; G().retryUsed = false;
    G().currentQ = { _tier: 3 }; ctx.markTier(true);   // tier3 첫시도 정답
    G().currentQ = { _tier: 3 }; ctx.markTier(false);  // tier3 첫시도 오답
    ok(G().tierStats[3] && G().tierStats[3].t === 2 && G().tierStats[3].c === 1, '난이도보정: tier별 첫시도 정답률 누적');
    G().retryUsed = true; G().currentQ = { _tier: 3 }; ctx.markTier(true); // 재시도는 제외
    ok(G().tierStats[3].t === 2, '난이도보정: 재시도는 집계 제외');
    G().retryUsed = false; G().currentQ = { cat: 'x' }; ctx.markTier(true); // _tier 없음(레이드 등) 제외
    ok(Object.keys(G().tierStats).length === 1, '난이도보정: _tier 없으면(레이드) 집계 제외');
  } catch (e) { fail++; console.log('  ❌ 난이도 보정 throw:', e.message); }

  // ── 7) 간격 반복(Leitner): 스케줄 갱신·출제 우선순위·복습 due 카운트 ──
  try {
    G().review = {}; G().stats = {};
    const T = ctx.todayNum();
    ctx.updateReview('catA', true);   // 첫 시도 정답 → 박스↑(0→1)·간격 연장(오늘+2)
    ok(G().review.catA.box === 1 && G().review.catA.due === T + 2, '간격반복: 정답 → 박스↑·간격 연장');
    ctx.updateReview('catA', false);  // 오답 → 박스0·곧 복습(오늘+1)
    ok(G().review.catA.box === 0 && G().review.catA.due === T + 1, '간격반복: 오답 → 박스0·곧 복습');
    ctx.updateReview(null, true);     // cat 없으면(레이드 단계 등) 스케줄 안 함
    ok(!('null' in G().review), '간격반복: cat 없으면 스케줄 안 함');
    G().review = { dueNow: { box: 0, due: T - 1 }, later: { box: 2, due: T + 5 } };
    ok(ctx.reviewPriority('dueNow') > ctx.reviewPriority('later'), '간격반복: 복습 due 유형이 우선순위 높음');
    ok(ctx.reviewDueCount() === 1, '간격반복: 오늘 복습 due 유형 수');
  } catch (e) { fail++; console.log('  ❌ 간격 반복 throw:', e.message); }

  // ── 8) 복습 미션: due 유형을 다시 풀면 진척, 모두 풀면 1회 완료 ──
  try {
    const T = ctx.todayNum();
    G().daily = { date: 'x', target: 12, count: 0, done: false, reviewGoal: 2, reviewDone: 0, reviewMissionDone: false };
    G().review = { r1: { box: 0, due: T - 1 }, r2: { box: 0, due: T } };
    ctx.updateReview('r1', true);                 // due였음 → 진척 1
    ok(G().daily.reviewDone === 1, '복습미션: due 유형 복습 → 진척');
    ctx.updateReview('fresh', true);              // 신규(첫 등장) → 복습 아님, 진척 없음
    ok(G().daily.reviewDone === 1, '복습미션: 신규 유형은 진척 안 함');
    ctx.updateReview('r2', false);                // 마지막 due(오답이어도 복습은 했음) → 완료
    ok(G().daily.reviewDone === 2 && G().daily.reviewMissionDone === true, '복습미션: 모든 due 복습 → 완료 플래그');
  } catch (e) { fail++; console.log('  ❌ 복습 미션 throw:', e.message); }

  // ── 9) 적응 난이도: 최근 성적으로 명목 티어 ±1 (상한 클램프) ──
  // 상한을 결정적으로: 합성 지역 diffMax=5로 고정(게임별 AREAS tier 분포에 의존 안 하게).
  try {
    ctx.AREAS.__adapt = { diffMax: 5 }; G().area = '__adapt';
    G().recent = [];
    ok(ctx.effectiveTier(3) === 3, '적응난이도: 표본 부족이면 명목 티어');
    G().recent = [1, 1, 1, 1, 1, 1]; ok(ctx.effectiveTier(3) === 4, '적응난이도: 잘하면 +1');
    G().recent = [1, 1, 1, 1, 1, 1]; ok(ctx.effectiveTier(5) === 5, '적응난이도: 최대(diffMax)에서 +1 클램프');
    G().recent = [0, 0, 0, 0, 0, 0]; ok(ctx.effectiveTier(3) === 2, '적응난이도: 어려워하면 -1');
    G().recent = [0, 0, 0, 0, 0, 0]; ok(ctx.effectiveTier(1) === 1, '적응난이도: 최소 티어에서 -1 클램프');
    G().recent = [1, 1, 1, 0, 0, 0]; ok(ctx.effectiveTier(3) === 3, '적응난이도: 중간 성적이면 명목 유지');
    delete ctx.AREAS.__adapt;
    G().recent = undefined; ctx.updateReview('adaptCat', true);
    ok(Array.isArray(G().recent) && G().recent[G().recent.length - 1] === 1, '적응난이도: 답안이 최근 성적 윈도에 기록');
    // 세션 간 유지: 어제 버거워한 윈도(0×6)가 localStorage에서 로드돼 새 세션도 낮은 tier에서 시작
    G().recent = undefined;
    sb.localStorage.setItem(cfg.prefix + 'recent', JSON.stringify([0, 0, 0, 0, 0, 0]));
    ok(JSON.stringify(ctx.recentState()) === JSON.stringify([0, 0, 0, 0, 0, 0]), '적응난이도: 새 세션이 저장된 윈도를 로드');
    ok(ctx.effectiveTier(3) === 2, '적응난이도: 어제 버거워했으면 새 세션도 완화(-1)로 시작');
  } catch (e) { fail++; console.log('  ❌ 적응 난이도 throw:', e.message); }

  // ── 10) 변형 재시도: forceCat이 있으면 같은 유형 우선 출제 + 1회 소비 ──
  // (같은 유형 보장은 best-effort: 24샘플 후 reviewPriority 폴백. 여기선 기전·소비를 결정적으로 검증.)
  try {
    G().briefed.add(A1); G().caught = new Set(); ctx.enterArea(A1);
    G().forceCat = G().currentQ.cat;
    const wq = ctx.weightedQuestion(ctx.AREAS[A1].tier);
    ok(wq && typeof wq.cat === 'string', '변형재시도: weightedQuestion 유효 문항 반환');
    ok(G().forceCat == null, '변형재시도: forceCat 1회 소비(다음은 일반 출제)');
  } catch (e) { fail++; console.log('  ❌ 변형 재시도 throw:', e.message); }

  // ── 11) 자기설명 프롬프트(2026-06-23 4과목 확장): SELF_EXPLAIN 켜진 전 과목에서 원리 있는 정답에 유도 ──
  try {
    G().currentQ = { cat: 'x', principle: '핵심 원리 설명' };
    const cue = ctx.selfExplainCue();
    ok(/머릿속으로/.test(cue), `자기설명(${key}): 원리 있는 정답에 유도 문구`);
    G().currentQ = { cat: 'x' }; // principle 없음
    ok(ctx.selfExplainCue() === '', '자기설명: 원리 없는 문항엔 유도 안 함');
  } catch (e) { fail++; console.log('  ❌ 자기설명 throw:', e.message); }

  // ── 12) 환영 인사(2026-06-23 4과목 확장): GREET_FRIENDS 켜진 전 과목에서 세션 첫 진입 1회 ──
  try {
    G().caught = new Set([25, 1]);
    ok(/반겨요/.test(ctx.welcomeGreeting()), `환영(${key}): 수집 친구 환영 문구`);
    G().caught = new Set();
    ok(/첫 친구/.test(ctx.welcomeGreeting()), `환영(${key}): 0마리면 초대 문구`);
    G().greeted = false; ctx.goMap();
    ok(G().greeted === true, '환영: 첫 goMap에서 greeted 세팅(세션 1회)');
    ctx.goMap(); // 두 번째 진입은 반복 안 함(플래그 유지)
    ok(G().greeted === true, '환영: 재진입은 greeted 유지(반복 환영 없음)');
  } catch (e) { fail++; console.log('  ❌ 환영 인사 throw:', e.message); }

  // ── 12-c) 세션 요약(SESS-SUMMARY, 2026-06-23): 누적≥3 임계 1회 노출 · 빈 항목 줄 생략 · 환영과 상호배타 ──
  try {
    // 임계: 직전 노출 이후 푼 문제 3개 이상 쌓여야 노출
    G().session = null; ctx.sessionState().solved = 2;
    ok(ctx.maybeSessionSummary() === '', '세션요약: 누적 2개(<3)면 노출 안 함');
    ctx.sessionState().solved = 3;
    const sm1 = ctx.maybeSessionSummary();
    ok(/푼 문제/.test(sm1), '세션요약: 누적 3개면 요약 노출');
    ok(ctx.sessionState().shownAt === 3, '세션요약: 노출 후 shownAt 갱신');
    ok(ctx.maybeSessionSummary() === '', '세션요약: 직후 재호출은 비노출(과노출 방지)');
    ctx.sessionState().solved = 6;
    ok(/푼 문제/.test(ctx.maybeSessionSummary()), '세션요약: +3 더 쌓이면 다시 노출');

    // 빈 항목(0) 줄 생략 — 복습·약점·친구 0이면 그 줄 없음
    G().session = { solved: 5, reviewed: 0, weakImproved: 0, caught: 0, shownAt: 0 };
    const bare = ctx.sessionSummary();
    ok(/푼 문제/.test(bare) && !/복습/.test(bare) && !/약점/.test(bare) && !/친구/.test(bare), '세션요약: 0 항목은 줄 생략');
    G().session = { solved: 5, reviewed: 2, weakImproved: 1, caught: 3, shownAt: 0 };
    const full = ctx.sessionSummary();
    ok(/복습/.test(full) && /약점/.test(full) && /친구/.test(full), '세션요약: 값 있으면 해당 줄 표시');

    // 환영(첫 진입)과 상호배타: greeted=false면 goMap이 요약 대신 환영 → shownAt 미갱신
    G().session = { solved: 10, reviewed: 0, weakImproved: 0, caught: 0, shownAt: 0 };
    G().greeted = false; ctx.goMap();
    ok(ctx.sessionState().shownAt === 0, '세션요약: 첫 진입(환영)에선 요약 미노출');
    // 이후 복귀(greeted=true)엔 누적≥3이라 요약 노출 → shownAt 갱신
    ctx.goMap();
    ok(ctx.sessionState().shownAt === 10, '세션요약: 전투 복귀 시 누적≥3이면 노출');
  } catch (e) { fail++; console.log('  ❌ 세션 요약 throw:', e.message); }

  // ── 12-d) 복습 정착도 시각화(REVIEW-VIZ, 2026-06-23): 박스→성장 단계 매핑 · 맵 배너 한 줄 요약 ──
  try {
    // 박스 → 단계: 0~1 새싹 / 2~3 자라는 중 / 4+ 정착
    ok(ctx.reviewBoxStage(0).key === 'sprout' && ctx.reviewBoxStage(1).key === 'sprout', '정착도: 박스 0~1 = 새싹');
    ok(ctx.reviewBoxStage(2).key === 'growing' && ctx.reviewBoxStage(3).key === 'growing', '정착도: 박스 2~3 = 자라는 중');
    ok(ctx.reviewBoxStage(4).key === 'rooted' && ctx.reviewBoxStage(9).key === 'rooted', '정착도: 박스 4+ = 정착');
    ok(ctx.reviewBoxStage(undefined).key === 'sprout', '정착도: 박스 없음/음수는 새싹으로 클램프');
    // 요약: 기록 없으면 빈 문자열
    G().review = {};
    ok(ctx.reviewGrowthSummary() === '', '정착도: 복습 기록 없으면 빈 요약');
    // 단계별 집계 + 0인 단계 줄 생략
    G().review = { a: { box: 0 }, b: { box: 2 }, c: { box: 4 }, d: { box: 4 } };
    const sum = ctx.reviewGrowthSummary();
    ok(/새싹/.test(sum) && /자라는 중/.test(sum) && /정착/.test(sum), '정착도: 세 단계 모두 집계');
    ok(/정착 <b>2<\/b>/.test(sum), '정착도: 같은 단계 유형 수 합산(정착 2)');
    G().review = { a: { box: 4 } };
    const only = ctx.reviewGrowthSummary();
    ok(/정착/.test(only) && !/새싹/.test(only) && !/자라는 중/.test(only), '정착도: 0인 단계는 줄 생략');
  } catch (e) { fail++; console.log('  ❌ 복습 정착도 throw:', e.message); }

  // ── 12-e) 변형 재시도 극복(RETRY-VARIANT, 2026-06-23): 같은 유형 변형 재시도 성공 시에만 무낙인 격려 ──
  try {
    G().enemy = { raid: false }; G().currentQ = { cat: 'etc' };
    G().retryUsed = false;
    ok(ctx.overcomeMessage() === '', 'RETRY-VARIANT: 첫 시도 정답엔 극복 메시지 없음(보상 없음)');
    G().retryUsed = true;
    ok(/극복/.test(ctx.overcomeMessage()), 'RETRY-VARIANT: 변형 재시도 성공 시 극복 격려 발화');
    G().enemy = { raid: true };
    ok(ctx.overcomeMessage() === '', 'RETRY-VARIANT: 레이드(단계 학습)는 변형 재시도 극복 제외');
  } catch (e) { fail++; console.log('  ❌ 변형 재시도 극복 throw:', e.message); }

  // ── 12-f) 그리움 신호(LONGING, 2026-06-23): 2일+ 결석 후 복귀 그리움 인사 + 첫 정답 회복(되돌릴 수 있음) ──
  try {
    G().caught = new Set([25, 1]);
    // 2일 이상(마지막 플레이 3일 전) → 그리움
    G().daily = { date: ctx.ymdShift(-3), streak: 5, best: 5 }; ctx.checkDaily();
    ok(G().longing && G().longing.days >= 3, 'LONGING: 2일+ 결석이면 그리움 플래그(days≥3)');
    ok(/보고 싶었어|기다/.test(ctx.welcomeGreeting()), 'LONGING: 그리움 환영 인사');
    // 어제 출석 → 그리움 아님(일반 환영)
    G().daily = { date: ctx.ymdShift(-1), streak: 5, best: 5 }; ctx.checkDaily();
    ok(!G().longing, 'LONGING: 어제 출석은 그리움 아님');
    ok(/반겨요/.test(ctx.welcomeGreeting()), 'LONGING: 갭 없으면 기존 환영 유지');
    // 하루 결석(스트릭 용서) → 그리움 아님
    G().daily = { date: ctx.ymdShift(-2), streak: 5, best: 5 }; ctx.checkDaily();
    ok(!G().longing, 'LONGING: 하루 결석(스트릭 용서)은 그리움 아님');
    // 첫 플레이(이전 기록 없음) → 그리움 아님
    G().daily = null; ctx.checkDaily();
    ok(!G().longing, 'LONGING: 첫 플레이는 그리움 아님');
    // 회복 토스트: 첫 정답 1회만
    G().longing = { days: 3, recovered: false }; G().caught = new Set([1, 2]);
    ok(/신났어/.test(ctx.longingRecoveryToast()), 'LONGING: 복귀 후 첫 정답에 회복 토스트');
    ok(G().longing.recovered === true, 'LONGING: 회복 후 recovered=true');
    ok(ctx.longingRecoveryToast() === '', 'LONGING: 회복은 1회만(재호출 비발화)');
    G().longing = null;
    ok(ctx.longingRecoveryToast() === '', 'LONGING: 그리움 아니면 회복 토스트 없음');
    // social 파리티: 자체 채점 경로(landHit)도 푼 문제 누적 + 첫 정답 회복을 발화해야 함(engine resolveAnswer와 동등)
    if (key === 'social') {
      G().session = null; G().longing = { days: 3, recovered: false };
      G().enemy = { hp: 1, name: '테스트', raid: false }; G().currentQ = { cat: 'map', _eased: false };
      G()._wasWeak = false; G().mega = false; G().combo = 0;
      const before = ctx.sessionState().solved;
      ctx.landHit(false);
      ok(ctx.sessionState().solved === before + 1, 'LONGING/SESS(social): landHit이 푼 문제 누적(파리티)');
      ok(G().longing.recovered === true, 'LONGING(social): landHit 첫 정답에 회복(파리티)');
    }
  } catch (e) { fail++; console.log('  ❌ 그리움 신호 throw:', e.message); }

  // ── 12-b) 동기 절벽 대응(2026-06-23): 스트릭 용서 · 내일 예고 · 수집 이정표 ──
  try {
    // 스트릭 1일 용서: 어제(+1) / 하루 결석(유지·forgiven) / 2일+ 결석(리셋)
    G().daily = { date: ctx.ymdShift(-1), streak: 7, best: 7 }; ctx.checkDaily();
    ok(G().daily.streak === 8 && !G().daily.forgiven, '스트릭: 어제 출석 → +1');
    G().daily = { date: ctx.ymdShift(-2), streak: 7, best: 7 }; ctx.checkDaily();
    ok(G().daily.streak === 7 && G().daily.forgiven === true, '스트릭: 하루 결석은 용서(유지)');
    G().daily = { date: ctx.ymdShift(-3), streak: 7, best: 7 }; ctx.checkDaily();
    ok(G().daily.streak === 1, '스트릭: 2일 이상 결석은 리셋');

    // 내일 예고: 항상 문구 반환 + 도감 가득이면 반짝이 헌트로 유인
    G().caught = new Set([1]);
    ok(typeof ctx.tomorrowTeaser() === 'string' && ctx.tomorrowTeaser().length > 0, '내일 예고: 문구 반환');
    G().caught = new Set(Array.from({ length: ctx.dexTotal() }, (_, i) => 90000 + i));
    ok(/반짝이 도감/.test(ctx.tomorrowTeaser()), '내일 예고: 도감 가득 → 반짝이 헌트 유인');

    // 수집 이정표: 교차 순간 1회 보상(+돌), 이정표 아닌 수는 발화 안 함
    G().caught = new Set(Array.from({ length: 10 }, (_, i) => 80000 + i)); G().dust = 0; G().enemy = { shiny: false };
    ok(/도감 10마리/.test(ctx.catchMilestone(true)) && G().dust === 5, '이정표: 도감 10마리 1회 보상(+돌)');
    G().caught = new Set(Array.from({ length: 11 }, (_, i) => 80000 + i)); G().dust = 0;
    ok(ctx.catchMilestone(true) === '', '이정표: 이정표 아닌 수는 발화 안 함');
    G().shinySet = new Set(Array.from({ length: 5 }, (_, i) => 70000 + i)); G().caught = new Set([1]); G().dust = 0; G().enemy = { shiny: true };
    ok(/반짝이 5마리/.test(ctx.catchMilestone(false)) && G().dust === 5, '이정표: 반짝이 5마리 1회 보상(+돌)');
  } catch (e) { fail++; console.log('  ❌ 동기 절벽 throw:', e.message); }

  // ── 12-c) 보상-학습 재정렬(2026-06-23): 숙달 콤보(완화 문제 제외) · 분할 막다른 길 해소 ──
  try {
    G().briefed.add(A0); G().caught = new Set(); ctx.enterArea(A0);
    G().combo = 0; G().masteryCombo = 0;
    G().enemy.hp = 8; G().currentQ._eased = true;            // 적응 난이도로 완화된 쉬운 문제
    doAnswer(env, cfg, true);
    ok(G().combo >= 1 && (G().masteryCombo || 0) === 0, '숙달콤보: 완화 문제는 숙달 콤보 안 쌓임(메가/마스터볼 farming 차단)');
    G().enemy.hp = 8; G().currentQ._eased = false;           // 명목 난도 정복
    doAnswer(env, cfg, true);
    ok((G().masteryCombo || 0) === 1, '숙달콤보: 명목 난도 정답은 숙달 콤보 +1');

    // 분할 막다른 길: 한 단계 2회 막히면 답 공개 후 진행(영구 갇힘 방지) — trio만(social은 보기좁히기)
    if (key !== 'social') {
      G().enemy.hp = 8; G().phase = 'question';
      G().currentQ = { cat: 'x', answer: '99', principle: 'p', steps: [{ text: 's1', answer: '5' }, { text: 's2', answer: '8' }] };
      ctx.startSplit();
      ok(G().phase === 'split' && G().splitIdx === 0, '분할: 시작(0단계)');
      const SI = () => env.doc.getElementById('splitInput');
      SI().value = '0'; ctx.answerSplit();                    // 1회 오답 → 같은 단계 유지(힌트)
      ok(G().splitIdx === 0, '분할: 1회 오답은 같은 단계 유지');
      SI().value = '0'; ctx.answerSplit();                    // 2회 오답 → 답 공개·다음 단계
      ok(G().splitIdx === 1, '분할: 2회 막히면 답 공개 후 다음 단계로(막다른 길 해소)');
    }
  } catch (e) { fail++; console.log('  ❌ 보상-학습 재정렬 throw:', e.message); }

  // ── 12-d) 급소(약점 정복, 2026-06-23): 약점 유형 첫시도 정답 → 포획률↑(ballBonus)+돌 ──
  try {
    // isWeakCat: 만성(stats)·복습 due·표본/강함 구분
    G().stats = { wk: { c: 1, t: 5 } }; G().review = {};
    ok(ctx.isWeakCat('wk'), '급소: 만성 약점(정답률<0.6·표본≥3) → 약점');
    G().stats = { wk: { c: 5, t: 5 } };
    ok(!ctx.isWeakCat('wk'), '급소: 강한 유형 → 약점 아님');
    G().stats = { wk: { c: 0, t: 2 } };
    ok(!ctx.isWeakCat('wk'), '급소: 표본<3 → 보류(약점 아님)');
    G().stats = {}; G().review = { dc: { box: 1, due: ctx.todayNum() - 1 } };
    ok(ctx.isWeakCat('dc'), '급소: 복습 due+박스낮음 → 약점');
    ok(!ctx.isWeakCat('fresh'), '급소: 기록 없는 유형 → 약점 아님');

    // weakCatLabels: CATS 라벨로 약점 상위 노출(A 가시성)
    if (ctx.CATS && ctx.CATS[0]) {
      G().stats = {}; G().stats[ctx.CATS[0][0]] = { c: 0, t: 5 };
      ok(ctx.weakCatLabels(3).includes(ctx.CATS[0][1]), '급소: 약점 유형 라벨 상시 노출(weakCatLabels)');
    }

    // 보상: 약점(복습 due, 키=cat 균일) 첫시도 정답 → ballBonus↑ + 돌. 비약점·재시도 제외.
    G().briefed.add(A0); G().caught = new Set(); ctx.enterArea(A0);
    G().enemy.hp = 8; G().retryUsed = false; G().ballBonus = 0; G().dust = 0; G().daily = { done: false, count: 0, target: 12 };
    G().stats = {}; G().review = {}; G().review[G().currentQ.cat] = { box: 1, due: ctx.todayNum() - 1 };
    doAnswer(env, cfg, true);
    ok(G().ballBonus >= 0.12 && G().dust >= 1, '급소: 약점 첫시도 정답 → 포획률↑(ballBonus)+돌');

    G().enemy.hp = 8; G().ballBonus = 0; G().stats = {}; G().review = {};   // 약점 신호 없음
    doAnswer(env, cfg, true);
    ok(G().ballBonus === 0, '급소: 약점 아닌 유형 정답 → 급소 없음');

    if (key !== 'social') {   // social의 '첫시도'는 assisted로 구분(retryUsed 미사용)
      G().enemy.hp = 8; G().ballBonus = 0; G().retryUsed = true;
      G().review = {}; G().review[G().currentQ.cat] = { box: 1, due: ctx.todayNum() - 1 };
      doAnswer(env, cfg, true);
      ok(G().ballBonus === 0, '급소(trio): 재시도(retry) 정답은 급소 없음');
    }
  } catch (e) { fail++; console.log('  ❌ 급소 throw:', e.message); }

  // ── 12-e) 약점 공략(TE-C, 2026-06-23): 공통 chrome 단일화 + 약점 유형 강제 출제(agency) ──
  try {
    if (ctx.CATS && ctx.CATS[0]) {
      G().stats = {}; G().stats[ctx.CATS[0][0]] = { c: 0, t: 5 };
      ok(ctx.weakCatKeys(1)[0] === ctx.CATS[0][0], 'TE-C: weakCatKeys 약점 키 반환');
    }
    // 공통 chrome: 표준 힌트·도망 유지(리팩터 동일) + 약점 있으면 약점공략 버튼 + extra 선행
    ctx.renderBattleActions('');
    const bar = els.battleActions.innerHTML;
    ok(/힌트/.test(bar) && /도망/.test(bar), 'TE-C: 공통 chrome 힌트·도망 바 유지(리팩터 동일)');
    ok(/약점 공략/.test(bar), 'TE-C: 약점 있으면 약점공략 버튼 노출');
    G().stats = {}; ctx.renderBattleActions('');
    ok(!/약점 공략/.test(els.battleActions.innerHTML), 'TE-C: 약점 없으면 버튼 없음');
    ctx.renderBattleActions('<button>제출X</button>');
    ok(/제출X/.test(els.battleActions.innerHTML), 'TE-C: extra(제출 등) 선행 버튼 지원');
    // forceCat topic 접두 매칭(social 강제 일반화) — 합성 생성기로 결정적 검증
    ctx.AREAS.__tc = { name: 'tc', gen: () => ({ type: 'mc', cat: 'topicX-sub', text: 'q', answer: '1', choices: ['1', '2'] }), diffMax: 3 };
    G().area = '__tc'; G().enemy = {}; G().recent = []; G().forceCat = 'topicX';
    const fq = ctx.weightedQuestion(2);
    ok(fq && fq.cat === 'topicX-sub', 'TE-C: forceCat topic 접두 매칭(social 강제 일반화)');
    delete ctx.AREAS.__tc;
    // focusWeak: phase=question에서 약점 키로 강제 후 새 문제(미파손)
    G().briefed.add(A0); G().caught = new Set(); ctx.enterArea(A0);
    if (ctx.CATS && ctx.CATS[0]) G().stats[ctx.CATS[0][0]] = { c: 0, t: 5 };
    ctx.focusWeak();
    ok(G().phase === 'question' && !!G().currentQ, 'TE-C: focusWeak 후 문제 출제(미파손)');
  } catch (e) { fail++; console.log('  ❌ 약점 공략 throw:', e.message); }

  // ── 13) P1 단원 모델 디스패치(이중 모드): area.gen으로 출제 + 단원 내 난이도(diffMax) 클램프 ──
  // 합성 단원 지역을 주입해 새 경로만 검증(실제 4게임 AREAS엔 gen/diffMax 없어 기존 경로 그대로).
  try {
    ctx.AREAS.__unit = { name:'유닛테스트', gen: (d) => ({ type:'mc', cat:'utest', text:'u'+d, answer:'1', choices:['1','2'] }), diffMax: 3 };
    G().area = '__unit'; G().enemy = {}; G().forceCat = null; G().recent = [];
    const uq = ctx.weightedQuestion(2);
    ok(uq && uq.cat === 'utest', 'P1: 단원 지역은 area.gen으로 출제(디스패치)');
    G().recent = [1, 1, 1, 1, 1, 1];
    ok(ctx.effectiveTier(2) === 3, 'P1: 단원 내 잘하면 +1');
    ok(ctx.effectiveTier(3) === 3, 'P1: 단원 내 난이도 diffMax(3) 상한 클램프');
    G().recent = [0, 0, 0, 0, 0, 0];
    ok(ctx.effectiveTier(2) === 1, 'P1: 단원 내 어려워하면 -1');
    delete ctx.AREAS.__unit;
  } catch (e) { fail++; console.log('  ❌ P1 단원 디스패치 throw:', e.message); }

  // ── 14) P1 단원 모델 2단 맵: 학기 탭 + 그 학기 단원 카드, 학기 전환 ──
  // 합성 semester 지역 주입해 새 경로만 검증(실제 AREAS엔 semester 없어 기존 하드코딩 맵 그대로).
  try {
    ctx.AREAS.__u1 = { semester:'4-1', unit:'단원A', name:'단원A숲', pool:[{id:1,name:'a'}], gen:()=>({}), diffMax:5 };
    ctx.AREAS.__u2 = { semester:'4-2', unit:'단원B', name:'단원B굴', pool:[{id:2,name:'b'}], gen:()=>({}), diffMax:5 };
    G().curSemester = null; G().caught = new Set();
    ctx.renderUnitMap();
    const html = els.unitMap.innerHTML;
    ok(/sem-tab/.test(html) && /area-card/.test(html), 'P1맵: 학기 탭 + 단원 카드 렌더');
    ok(G().curSemester === '4-1', 'P1맵: 기본 학기 = 첫 학기(4-1)');
    ok(/단원A숲/.test(html) && !/단원B굴/.test(html), 'P1맵: 현재 학기(4-1) 단원만 표시');
    ctx.selectSemester('4-2');
    ok(/단원B굴/.test(els.unitMap.innerHTML) && !/단원A숲/.test(els.unitMap.innerHTML), 'P1맵: 학기 전환 → 4-2 단원 표시');
    delete ctx.AREAS.__u1; delete ctx.AREAS.__u2;
  } catch (e) { fail++; console.log('  ❌ P1 단원 맵 throw:', e.message); }

  // ── 15) P1 tierStats 단원별 재정의: 단원 지역은 '단원명 난이도'로 키잉(난이도가 단원마다 다른 의미) ──
  try {
    ctx.AREAS.__um = { unit:'곱셈과 나눗셈', pool:[], gen:()=>({}), diffMax:5 };
    G().tierStats = {}; G().retryUsed = false; G().area = '__um'; G().currentQ = { _tier: 3 };
    ctx.markTier(true);
    ok(G().tierStats['곱셈과 나눗셈 3'] && G().tierStats['곱셈과 나눗셈 3'].t === 1, 'P1: 단원 지역은 단원별 난이도로 tierStats 누적');
    // 단원 아닌 경우(area.unit 없음)는 기존처럼 숫자 키(대시보드 호환)
    G().tierStats = {}; G().area = '__none'; G().currentQ = { _tier: 2 };
    ctx.markTier(true);
    ok(G().tierStats['2'] && G().tierStats['2'].t === 1, 'P1: 단원 아니면 기존 난이도 숫자 키 유지');
    delete ctx.AREAS.__um;
  } catch (e) { fail++; console.log('  ❌ P1 tierStats 단원별 throw:', e.message); }

  // ── 16) P1 슬라이스4a: 단원 생성기 genMul(산술)·genAngle(각도) — 기존 genQuestion 래퍼 (math만) ──
  if (key === 'math') try {
    const arith = new Set(['multBasic', 'divBasic', 'multAdv', 'divAdv', 'inverse', 'word']);
    let mulOK = true, angOK = true;
    for (let d = 1; d <= 5; d++) for (let i = 0; i < 30; i++) {
      const qm = ctx.genMul(d); if (!qm || !arith.has(qm.cat)) mulOK = false;
      const qa = ctx.genAngle(d); if (!qa || qa.cat.indexOf('angle') !== 0) angOK = false; // 4B2: 각도 하위 cat(angleRead/Class/…)
    }
    ok(mulOK, 'P1-4a: genMul은 산술 단원(곱셈·나눗셈, 각도 아님)만 출제');
    ok(angOK, 'P1-4a: genAngle은 각도 단원만 출제');
  } catch (e) { fail++; console.log('  ❌ P1-4a 단원 생성기 throw:', e.message); }

  // ── 12) 유창성(자동화): 느린 정답은 박스 승급 보류, 비대상 유형은 느려도 승급 (math만) ──
  if (key === 'math') try {
    const T = ctx.todayNum();
    G().enemy = { raid: false };
    G().review = {}; G().lastElapsed = 0;
    ctx.updateReview('multBasic', true);                 // 빠른 정답 → 승급
    ok(G().review.multBasic.box === 1, '유창성: 빠른 기초연산 정답 → 박스 승급');
    G().review = { multBasic: { box: 2, due: T } }; G().lastElapsed = 99999;
    ctx.updateReview('multBasic', true);                 // 느린 정답 → 승급 보류(박스 유지)
    ok(G().review.multBasic.box === 2, '유창성: 느린 기초연산 정답 → 승급 보류');
    G().review = {}; G().lastElapsed = 99999;
    ctx.updateReview('inverse', true);                   // 비대상 유형 → 느려도 승급
    ok(G().review.inverse.box === 1, '유창성: 비대상(다단계) 유형은 느려도 승급');
    G().lastElapsed = 99999; G().enemy = { raid: true };
    ok(ctx.answerWasSlow() === false, '유창성: 레이드(단계 학습)는 비적용');
    G().enemy = { raid: false }; G().retryUsed = false; G().lastElapsed = 0; G().currentQ = { cat: 'multBasic' };
    ok(/빠르고 정확/.test(ctx.fluencyCue()), '유창성: 빠른 기초연산엔 ⚡ 긍정 피드백');
  } catch (e) { fail++; console.log('  ❌ 유창성 throw:', e.message); }

  return { pass, fail };
}

const arg = process.argv[2];
const keys = arg ? [arg] : Object.keys(SUBJECTS);
for (const k of keys) if (!SUBJECTS[k]) { console.error(`알 수 없는 과목: ${k} (math|english|korean|social)`); process.exit(2); }

let tp = 0, tf = 0;
for (const k of keys) {
  console.log(`\n=== ${k} ===`);
  const r = runSubject(k);
  tp += r.pass; tf += r.fail;
}
console.log(`\n${tf ? '❌' : '✅'} headless: PASS ${tp} · FAIL ${tf}${keys.length > 1 ? ` (${keys.length}과목)` : ''}`);
process.exit(tf ? 1 : 0);
