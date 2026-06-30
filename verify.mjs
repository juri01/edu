#!/usr/bin/env node
// verify.mjs — 캐치 게임 4종 회귀 안전망 (catch-game-design.md §6 레시피 코드화)
//
// 심각도 정책:
//   FAIL  = 불변 규칙 위반 (커밋 막아야 함): 문법 오류 / 포켓몬 id 4게임 겹침 /
//           localStorage 프리픽스 충돌 / 4×3 게임 링크 누락 / 스모크 콘텐츠 오류
//   WARN  = 사람 검토 필요 (의도적일 수 있음): 엔진 함수 본문 드리프트 / 엔진 함수 누락
//   SKIP  = 자동 검사 불가 (구조가 달라 파싱 못 함) — 실패로 치지 않음
//
// 사용: node verify.mjs            (전체)
//       node verify.mjs --quiet    (요약만)
// 종료코드: FAIL 있으면 1, 아니면 0.

import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const ROOT = dirname(fileURLToPath(import.meta.url));
const QUIET = process.argv.includes('--quiet');
const BLESS = process.argv.includes('--bless'); // 사실 검수(§5-2) 완료 후 현재 콘텐츠를 '검수됨'으로 박제

// ── 게임 정의 ──────────────────────────────────────────────
// 기준 게임(canonical)은 math — 엔진 드리프트를 이것 대비로 본다.
const GAMES = [
  { key: 'math',    file: 'pokemon-math-catch.html', prefix: 'pokemath-',  full: true  },
  { key: 'english', file: 'english-4-catch.html',    prefix: 'pokeeng-',   full: true  },
  { key: 'korean',  file: 'korean-4-catch.html',     prefix: 'pokekor-',   full: true  },
  { key: 'social',  file: 'social-4-1-catch.html',   prefix: 'social41-',  full: true  }, // 2026-06-16 공유 engine 인라인(파리티 편입). startSplit만 의도적 오버라이드(보기좁히기).
];

// 과목 콘텐츠 주입 훅 — math와 본문이 다른 게 정상(서술형·독해·파닉스 분기 등).
// 2026-06-16 기준 의도적 분기로 확인됨. 이 목록 밖의 함수가 갈라지면 진짜 드리프트 신호.
const KNOWN_DIVERGENT = new Set([
  // save()·학습 루프(answerMC·answerInput·resolveAnswer·renderSplitStep·answerSplit)는 engine.js로 끌어올려
  // 4게임 공통 → 더는 분기 아님(2026-06-17). 과목 차이는 data 상수(REVIEW_BTN·SPLIT_NUMERIC)로만 주입.
  // nextQuestion: 과목별 문제 렌더러(서술형·독해·파닉스 등)라 본문이 다른 게 정상. startRaid: 과목별 레이드 시나리오.
  'nextQuestion','startRaid',
  // startSplit: math/eng/kor은 steps 기반(동일, engine). social은 개념 5지선다라 '보기 좁히기'로 의도적 번안 오버라이드.
  'startSplit',
]);

// §1-1 공유 엔진 함수 (math/eng/kor 동일해야 함). social은 일부 별칭(goTrainer 등)이라 정보성.
const ENGINE_FUNCS = [
  'showScreen','goTitle','goMap','goDex','goTrainer','enterArea','startEncounter','startRaid',
  'nextQuestion','weightedQuestion','showHintLine','answerMC','answerInput','resolveAnswer',
  'retryBattle','startSplit','renderSplitStep','showSplitHint','answerSplit','showPrincipleCard',
  'readyCatch','throwBall','catchSuccess','flee','hasMegaStone','activateMega','endMega',
  'pickBall','breakOut','wildFled',
  'raidAvailable','legendUnlocked','gainProgress','evolvable','doEvolve','checkDaily','renderTrainer','trainerRank',
  'renderDex','dexTotal','save','todayKey','ymdShift',
  // 간격 반복(Leitner, 2026-06-17) — engine.js 단일 소스.
  'dayNum','todayNum','reviewState','updateReview','reviewPriority','reviewDueCount','markReviewProgress',
  // 적응 난이도(2026-06-18) — engine.js 단일 소스. recentState=세션 간 유지(지연 로드).
  'pushRecent','effectiveTier','recentState',
  // 자기설명 프롬프트 파일럿(2026-06-18) — 과목 플래그 SELF_EXPLAIN로 켬.
  'selfExplainCue',
  // 환영 인사 파일럿(2026-06-18, 2026-06-23 4과목 확장) — 과목 플래그 GREET_FRIENDS로 켬(세션 첫 맵 진입 환영).
  'welcomeGreeting',
  // 그리움 신호(LONGING, 2026-06-23) — 2일+ 결석 후 복귀 시 welcomeGreeting 그리움 인사 + 첫 정답 회복 토스트(되돌릴 수 있음).
  'longingRecoveryToast',
  // 세션 요약 리포트(SESS-SUMMARY, 2026-06-23) — 맵 복귀 시 누적≥3이면 1회 "오늘 한 만큼". 런타임 카운터·무압박.
  'sessionState','sessionSummary','maybeSessionSummary',
  // 복습 정착도 시각화(REVIEW-VIZ, 2026-06-23) — Leitner 박스→성장 단계. 맵 배너 한 줄(대시보드는 독립 매핑).
  'reviewBoxStage','reviewGrowthSummary',
  // 단어 단위 간격 반복(WORD-SRS, 2026-06-25) — 유형 Leitner를 개별 단어로 확장. WORDS 가진 과목(영어)만 소비(범용 엔진).
  'wordReviewState','updateWordReview','todayWordSet','markWordTested','wordReviewStageLabel','wordGrowthSummary','pickReviewWord','maybeAutoWordCheck',
  // 변형 재시도 극복(RETRY-VARIANT, 2026-06-23) — 같은 유형 변형 재시도 성공 시 무낙인 격려(trio). social은 '차근차근'으로 패리티.
  'overcomeMessage',
  // 동기 절벽 대응(2026-06-23) — 스트릭 용서·내일 예고·수집 이정표. engine.js 단일 소스(4게임 자동).
  'tomorrowTeaser','catchMilestone',
  // 보상-학습 재정렬(2026-06-23) — 분할 완료 공용 헬퍼(막다른 길 해소). 숙달콤보는 resolveAnswer 내.
  'splitComplete',
  // 급소(약점 정복, 2026-06-23) — 약점 유형 첫시도 정답 시 포획률↑+돌. engine 단일 소스(+social 어댑터).
  'isWeakCat','catLabel','weakCatsRanked','weakCatLabels',
  // 약점 공략(TE-C, 2026-06-23) — 약점 유형 강제 출제(agency) + 공통 액션바 chrome 단일화.
  'weakCatKeys','focusWeak','renderBattleActions',
  // 단원별 지역 재편(P1, 2026-06-22) — semester 있는 게임만 동적 2단 맵. engine.js 단일 소스.
  'renderUnitMap','selectSemester',
  // 유창성(자동화, 2026-06-18) — 과목 FLUENCY_CATS로 대상 지정.
  'isFluencyCat','answerWasSlow','fluencyCue',
  // 난이도(tier) 보정 리포트(2026-06-18) — tier별 첫시도 정답률 누적, engine.js 단일 소스.
  'tierStatsState','markTier',
  // 테라 타입 라벨 단원화(P2, 2026-06-22) — 과목 teraLabel 훅 우선, 없으면 TERA_TYPES 폴백. engine.js 단일 소스.
  'teraTypeName',
  // 실물 보상 도장(2026-06-23, 과목별 전환) — 그 과목 미션 완료한 날만 그 과목 도장 1개(과목별·날짜 dedup). 부모는 대시보드에서 과목별 보상 편집/지급.
  'stampStore','stampDays','stampCount','recordStamp','rewardSlot','rewardMilestones','rewardGiven','rewardRoadmapLine',
  // 아이용 도장판(2026-06-23) — 모은 도장+다음 보상까지 시각화. 4게임 맵의 🎟️ 도장판 버튼(goStamps).
  'rewardEntries','renderStampBoard','goStamps',
  // 파트너 포켓몬(2026-06-23, 외형만) — 도감 확대 보기에서 잡은 포켓몬을 골라 함께 모험. 배틀 스프라이트·트레이너·브리핑 반영.
  'partnerId','nameOf','applyPartnerSprite','setPartner',
  // 배지 루트(2026-06-23 영어 파일럿) — 스킬 과목 맵을 '여정 루트+숙달 배지'로. 과목 플래그 BADGE_ROUTE로 켬(engine 단일 소스).
  'areaBadgeState','renderBadgeRoute',
];

// ── 결과 수집 ──────────────────────────────────────────────
const results = []; // {sev:'FAIL'|'WARN'|'SKIP'|'OK', check, msg}
const add = (sev, check, msg) => results.push({ sev, check, msg });

// ── 로딩 ──────────────────────────────────────────────────
for (const g of GAMES) {
  try { g.html = readFileSync(join(ROOT, g.file), 'utf8'); }
  catch { add('FAIL', 'load', `${g.file} 읽기 실패`); g.html = ''; }
  g.script = extractScripts(g.html);
}

// ── 유틸 ──────────────────────────────────────────────────
// 멀티파일 대응: <script src="…">는 그 파일을 읽어 붙이고, 인라인 <script>는 본문을 쓴다.
// 전환 후 4게임은 engine.js + data-<과목>.js 를 src로 로드 → g.script = 엔진+데이터 합본.
function extractScripts(html) {
  let out = '', re = /<script\b([^>]*)>([\s\S]*?)<\/script>/gi, m;
  while ((m = re.exec(html))) {
    const src = /\bsrc\s*=\s*["']([^"']+)["']/.exec(m[1]);
    if (src) { try { out += readFileSync(join(ROOT, src[1]), 'utf8') + '\n'; } catch { add('FAIL', 'load', `외부 스크립트 ${src[1]} 읽기 실패`); } }
    else out += m[2] + '\n';
  }
  return out;
}

// 문자열/주석/템플릿을 건너뛰며 중괄호 균형을 맞춰 함수 본문 추출.
// 템플릿 ${...} 안의 중괄호는 카운트하지 않는다(불투명 처리).
function extractFunctionBody(code, name) {
  const sig = new RegExp(`function\\s+${name}\\s*\\(`);
  const sm = sig.exec(code);
  if (!sm) return null;
  let i = code.indexOf('{', sm.index);
  if (i < 0) return null;
  const start = i, n = code.length;
  let depth = 0;
  while (i < n) {
    const c = code[i];
    if (c === '/' && code[i + 1] === '/') { i = code.indexOf('\n', i); if (i < 0) i = n; continue; }
    if (c === '/' && code[i + 1] === '*') { i = code.indexOf('*/', i + 2); i = i < 0 ? n : i + 2; continue; }
    if (c === "'" || c === '"') { i = skipString(code, i, c); continue; }
    if (c === '`') { i = skipTemplate(code, i); continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return code.slice(start, i + 1); }
    i++;
  }
  return null; // 균형 안 맞음
}
function skipString(code, i, q) {
  i++; while (i < code.length) { const c = code[i]; if (c === '\\') { i += 2; continue; } if (c === q) return i + 1; if (c === '\n') return i; i++; } return i;
}
function skipTemplate(code, i) {
  i++; // opening backtick
  while (i < code.length) {
    const c = code[i];
    if (c === '\\') { i += 2; continue; }
    if (c === '`') return i + 1;
    if (c === '$' && code[i + 1] === '{') { i = skipTemplateExpr(code, i + 2); continue; }
    i++;
  }
  return i;
}
function skipTemplateExpr(code, i) { // i는 ${ 다음. 균형 } 까지(중첩 템플릿 포함).
  let depth = 1;
  while (i < code.length) {
    const c = code[i];
    if (c === "'" || c === '"') { i = skipString(code, i, c); continue; }
    if (c === '`') { i = skipTemplate(code, i); continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return i + 1; }
    i++;
  }
  return i;
}
const norm = s => s.replace(/\s+/g, ' ').trim();

// 객체 리터럴 추출 (const NAME = { ... }) — 포켓몬 EVOLVE 등.
function extractObjectLiteral(code, name) {
  const re = new RegExp(`\\b(?:const|let|var)\\s+${name}\\s*=\\s*`);
  const m = re.exec(code);
  if (!m) return null;
  let i = code.indexOf('{', m.index);
  if (i < 0) return null;
  const start = i, n = code.length; let depth = 0;
  while (i < n) {
    const c = code[i];
    if (c === '/' && code[i + 1] === '/') { i = code.indexOf('\n', i); if (i < 0) i = n; continue; }
    if (c === '/' && code[i + 1] === '*') { i = code.indexOf('*/', i + 2); i = i < 0 ? n : i + 2; continue; }
    if (c === "'" || c === '"') { i = skipString(code, i, c); continue; }
    if (c === '`') { i = skipTemplate(code, i); continue; }
    if (c === '{') depth++;
    else if (c === '}') { depth--; if (depth === 0) return code.slice(start, i + 1); }
    i++;
  }
  return null;
}

// ═══════════════════════════════════════════════════════════
// 검사 1: 문법 (FAIL)
// ═══════════════════════════════════════════════════════════
for (const g of GAMES) {
  if (!g.script) { add('SKIP', 'syntax', `${g.key}: 스크립트 없음`); continue; }
  try { new vm.Script(g.script, { filename: g.file }); add('OK', 'syntax', `${g.key}: 문법 OK`); }
  catch (e) { add('FAIL', 'syntax', `${g.key}: ${e.message}`); }
}

// ═══════════════════════════════════════════════════════════
// 검사 2: 포켓몬 비중복
//   FAIL = 야생 풀(id:N) 끼리 게임 간 겹침 — 엄밀한 불변 규칙.
//   WARN = 야생∪진화(EVOLVE.to) 기준 같은 종이 두 게임에서 얻어짐 — 설계 판단.
// ═══════════════════════════════════════════════════════════
function pokemonSets(g) {
  const pool = new Set([...g.script.matchAll(/\bid\s*:\s*(\d+)/g)].map(m => +m[1]));
  const ev = extractObjectLiteral(g.script, 'EVOLVE');
  const evo = new Set(ev ? [...ev.matchAll(/\bto\s*:\s*(\d+)/g)].map(m => +m[1]) : []);
  return { pool, evo, obtain: new Set([...pool, ...evo]) };
}
{
  const sets = GAMES.filter(g => g.script).map(g => ({ key: g.key, ...pokemonSets(g) }));
  for (const s of sets) {
    if (s.pool.size === 0) add('SKIP', 'pokemon', `${s.key}: id 추출 0개 (패턴 변경?)`);
    else if (!QUIET) add('OK', 'pokemon', `${s.key}: 야생 ${s.pool.size}종 (+진화 ${s.evo.size})`);
  }
  let hard = false;
  for (let a = 0; a < sets.length; a++)
    for (let b = a + 1; b < sets.length; b++) {
      const wild = [...sets[a].pool].filter(x => sets[b].pool.has(x));
      if (wild.length) { hard = true; add('FAIL', 'pokemon', `야생 풀 겹침 ${sets[a].key} ∩ ${sets[b].key}: ${wild.sort((x,y)=>x-y).join(', ')}`); }
      // 야생∪진화 교집합에서, 야생끼리 겹친 건(=FAIL) 빼고 남는 = 진화 경로로만 겹친 소프트 케이스
      const softOnly = [...sets[a].obtain].filter(x => sets[b].obtain.has(x) && !(sets[a].pool.has(x) && sets[b].pool.has(x)));
      if (softOnly.length) add('WARN', 'pokemon', `같은 종이 두 게임에서 얻어짐 ${sets[a].key}↔${sets[b].key}: ${softOnly.map(id => `${id}[${sets[a].evo.has(id)?'진화':'야생'}/${sets[b].evo.has(id)?'진화':'야생'}]`).join(' ')}`);
    }
  if (!hard && sets.every(s => s.pool.size)) add('OK', 'pokemon', '야생 풀 4게임 비중복 ✅');
}

// ═══════════════════════════════════════════════════════════
// 검사 3: localStorage 프리픽스 분리 (FAIL — 충돌 시 데이터 혼선)
// ═══════════════════════════════════════════════════════════
{
  const usage = {};
  for (const g of GAMES) {
    if (!g.script) continue;
    const pfx = new Set();
    // 직접 리터럴: localStorage.setItem('pokemath-…'
    for (const m of g.script.matchAll(/localStorage\.(?:get|set|remove)Item\(\s*['"]([a-zA-Z0-9_-]+?)-/g)) pfx.add(m[1] + '-');
    // STORE 간접: save/load가 engine.js 공통(localStorage.setItem(STORE + '…'))이라 프리픽스는 data의 const STORE에서 온다.
    for (const m of g.script.matchAll(/\bconst\s+STORE\s*=\s*['"]([a-zA-Z0-9_]+-)['"]/g)) pfx.add(m[1]);
    g.usedPrefixes = [...pfx];
    for (const p of pfx) (usage[p] ||= []).push(g.key);
  }
  for (const g of GAMES) {
    if (!g.script) continue;
    const exp = g.prefix;
    const others = g.usedPrefixes.filter(p => p !== exp);
    if (!g.usedPrefixes.includes(exp)) add('WARN', 'storage', `${g.key}: 기대 프리픽스 ${exp} 미사용 (실제: ${g.usedPrefixes.join(',')||'없음'})`);
    if (others.length) add('WARN', 'storage', `${g.key}: 예상 외 프리픽스 ${others.join(',')}`);
  }
  let collision = false;
  for (const [p, ks] of Object.entries(usage)) if (ks.length > 1) { collision = true; add('FAIL', 'storage', `프리픽스 ${p} 를 ${ks.join(',')} 가 공유 (충돌)`); }
  if (!collision) add('OK', 'storage', 'localStorage 프리픽스 게임별 분리 ✅');
}

// ═══════════════════════════════════════════════════════════
// 검사 4: 엔진 함수 패리티 / 드리프트 (WARN — 검토 필요)
//   기준 math 대비 english·korean 본문 일치 여부(공백 정규화).
//   social은 compact 변형이라 누락/별칭은 정보성(OK), 실패 아님.
// ═══════════════════════════════════════════════════════════
{
  const base = GAMES.find(g => g.key === 'math');
  const bodies = {};
  for (const g of GAMES) {
    bodies[g.key] = {};
    for (const fn of ENGINE_FUNCS) {
      const b = g.script ? extractFunctionBody(g.script, fn) : null;
      bodies[g.key][fn] = b ? norm(b) : null;
    }
  }
  let drift = 0, missing = 0, allowed = 0;
  for (const fn of ENGINE_FUNCS) {
    const bf = bodies.math[fn];
    if (!bf) { add('WARN', 'parity', `math: 엔진 함수 ${fn} 없음 (목록/구현 확인)`); missing++; continue; }
    for (const g of GAMES) {
      if (g.key === 'math') continue;
      const cf = bodies[g.key][fn];
      if (cf === null) {
        // 과목 주입 훅(KNOWN_DIVERGENT)은 별칭(answer/resolve)·생략(입력형 없는 과목) 가능 → 누락 정보성
        if (g.full && KNOWN_DIVERGENT.has(fn)) { allowed++; }
        else if (g.full) { add('WARN', 'parity', `${g.key}: 엔진 함수 ${fn} 누락 (math엔 있음)`); missing++; }
      } else if (cf !== bf && g.full) {
        if (KNOWN_DIVERGENT.has(fn)) { allowed++; continue; } // 과목 주입 훅 — 정상
        add('WARN', 'parity', `${g.key}.${fn} 본문이 math와 다름 (의도적 분기인지 확인)`); drift++;
      }
    }
  }
  const note = allowed ? ` (과목 훅 ${allowed}건 정상분기 제외)` : '';
  if (!drift && !missing) add('OK', 'parity', `엔진 함수 ${ENGINE_FUNCS.length}개 4게임 동기화 ✅${note}`);
}

// ═══════════════════════════════════════════════════════════
// 검사 5: 게임 간 이동 링크 4×3 (FAIL — 누락 시 네비 깨짐)
// ═══════════════════════════════════════════════════════════
{
  let ok = true;
  for (const g of GAMES) {
    if (!g.html) continue;
    const missing = GAMES.filter(o => o.key !== g.key && !g.html.includes(o.file)).map(o => o.file);
    if (missing.length) { ok = false; add('FAIL', 'links', `${g.key}: 타 게임 링크 누락 → ${missing.join(', ')}`); }
  }
  if (ok) add('OK', 'links', '게임 간 4×3 링크 완비 ✅');
}

// ═══════════════════════════════════════════════════════════
// 검사 6: 콘텐츠 스모크 (best-effort) — genQuestion N회 실행 검증
//   콘텐츠 영역(스크립트 시작 ~ '게임 상태' 마커)만 DOM 셸과 함께 eval.
//   파싱/실행 불가 → SKIP, 콘텐츠 규칙 위반 → FAIL.
// ═══════════════════════════════════════════════════════════
for (const g of GAMES) {
  if (!g.script) { add('SKIP', 'smoke', `${g.key}: 스크립트 없음`); continue; }
  // social은 공유 엔진 인라인이라 헤더 주석의 '게임 상태'가 먼저 걸림 → game 선언 직전을 경계로.
  const cut = g.script.search(g.key === 'social' ? /(?:const|let|var)\s+game\s*=/ : /════ 게임 상태/);
  const slice = cut > 0 ? g.script.slice(0, cut) : null;
  if (!slice) { add('SKIP', 'smoke', `${g.key}: 콘텐츠 경계 마커 못 찾음`); continue; }
  // DOM/타이머 셸 (콘텐츠 로드 중 우발적 DOM 접근 방어)
  const elShim = new Proxy({}, { get: () => () => elShim, set: () => true });
  const sandbox = {
    Math, JSON, Date, parseInt, parseFloat, isNaN, Number, String, Array, Object, RegExp,
    document: { getElementById: () => elShim, querySelector: () => elShim, querySelectorAll: () => [], createElement: () => elShim, body: elShim },
    window: {}, console: { log(){}, warn(){}, error(){} },
    setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0,
    localStorage: { getItem: () => null, setItem(){}, removeItem(){} },
    __ERR__: null, __BAD__: [], __LEAK__: [], __LONG__: [], __MAG__: [], __AREAKEYS__: [],
    // 'steps 마지막=정답'은 계산 스캐폴드(math/english) 규칙. 국어 문장조립/사회는 분할 메커니즘이 달라 제외.
    __ENFORCE_STEPS__: g.key === 'math' || g.key === 'english',
  };
  const harness = `
    ;(function(){
      function bad(m){ if(__BAD__.length<8) __BAD__.push(m); }
      function leak(m){ if(__LEAK__.length<6 && __LEAK__.indexOf(m)<0) __LEAK__.push(m); }
      function noTag(s){ return String(s).replace(/<[^>]+>/g,''); }
      var __CATSEEN__={}; // 4A1: 생성된 cat 수집 → CATS 등록 누락 검사
      // 차원9(A6): 스펠(쓰기) 힌트가 정답 철자 전체를 노출(예 spellOut 'd-o-g'→'dog')하면 쓰기 인출이 무력화 — 영문자만 남겨 포함 검사.
      function _spellLeak(hint, ans){ if(!hint||ans==null) return false; var a=String(ans).toLowerCase().replace(/[^a-z0-9]/g,''); if(a.length<2) return false; return String(hint).toLowerCase().replace(/[^a-z0-9]/g,'').indexOf(a)>=0; }
      // ── 정답 정확성 오라클(독립 재계산) ──
      // 생성기/은행이 만든 답을 '믿지 않고' 텍스트의 산술을 직접 재계산해 대조한다.
      // 오탐 0 지향: 완전한 'NUM op NUM = NUM'(또는 '= ?')만 검사, ÷ 비정수(나머지식)는 스킵.
      function _num(s){ return Number(String(s).replace(/,/g,'')); }
      function _ev(a,op,b){ return op==='×'?a*b : op==='÷'?((b!==0&&a%b===0)?a/b:null) : op==='+'?a+b : (a-b); }
      function chkEq(blob, who){            // 텍스트 속 모든 완전식을 재계산해 대조
        var re=/(\\d[\\d,]*)\\s*([×÷+−-])\\s*(\\d[\\d,]*)\\s*=\\s*(\\d[\\d,]*)/g, m;
        while((m=re.exec(blob))){ var v=_ev(_num(m[1]),m[2],_num(m[3])); if(v===null) continue;
          if(v!==_num(m[4])) bad(who+' 수식오류: '+m[1]+m[2]+m[3]+'='+m[4]+' (실제 '+v+')'); }
      }
      function chkAns(text, answer, who){   // 'NUM op NUM = ?' 문제는 answer 필드를 독립 재계산해 대조
        if(answer==null) return; var a2=_num(answer); if(isNaN(a2)) return;
        var m=/(\\d[\\d,]*)\\s*([×÷+−-])\\s*(\\d[\\d,]*)\\s*=\\s*\\?/.exec(text); if(!m) return;
        var v=_ev(_num(m[1]),m[2],_num(m[3])); if(v===null) return;
        if(v!==a2) bad(who+' 정답오라클: "'+m[1]+m[2]+m[3]+'=?" 답='+answer+' (실제 '+v+')');
      }
      // ── 가독성(§9 ⑦): 한 문장 ≤60자 ── 블록태그(br·/p·/li)는 문장 경계로, 인라인 태그는 제거 후 마침표/물음표로 분리.
      function _segs(raw){ return String(raw).replace(/<br\\s*\\/?>|<\\/(p|li|div|h\\d)>/gi,'\\n').replace(/<[^>]+>/g,'').split(/[\\n.!?]/).map(function(s){return s.trim();}).filter(Boolean); }
      function chkLong(raw, who){ var ss=_segs(raw); for(var i=0;i<ss.length;i++){ if(ss[i].length>60 && __LONG__.length<8) __LONG__.push(who+': '+ss[i].length+'자 "'+ss[i].slice(0,26)+'…"'); } }
      // ── 숫자형 자릿수-소거(§9 ⑥): 보기가 모두 숫자인데 정답과 '배율'이 크게(≈10배=0 빠뜨림/더붙임) 차이나면 소거됨.
      // 자릿수 차이가 아니라 배율로 본다(900 vs 1200처럼 1000 경계를 걸친 정상 오답은 1.3배라 통과).
      function _isNum(s){ return /^\\d+$/.test(String(s).replace(/,/g,'')); }
      function chkMag(answer, choices, who){
        if(answer==null || !Array.isArray(choices) || choices.length<2) return;
        if(!_isNum(answer) || !choices.every(_isNum)) return;
        var a=_num(answer); if(a<=0) return;
        for(var i=0;i<choices.length;i++){ var c=_num(choices[i]); if(c<=0) continue;
          var ratio = a>c ? a/c : c/a;
          if(ratio>=8 && __MAG__.length<8){ __MAG__.push(who+': 보기 '+choices[i]+'가 정답('+answer+')의 약 '+(Math.round(ratio*10)/10)+'배 — 소거 가능'); break; } }
      }
      // ── 한 문항 종합 검증(genQuestion·단원 area.gen 공통) — 구조 + 정답 오라클 + 가독성 + 자릿수소거 ──
      function checkQ(q, who){
        if (q && q.cat) __CATSEEN__[String(q.cat)]=1;
        if (!q.text || typeof q.text!=='string') bad(who+': text 없음');
        if (Array.isArray(q.choices)){
          if (q.choices.length<2) bad(who+' MC 보기<2: '+JSON.stringify(q.choices));
          var seen={}; for (var k=0;k<q.choices.length;k++){ var cv=String(q.choices[k]); if(seen[cv]) bad(who+' MC 보기중복: '+cv); seen[cv]=1; }
          if (q.answer!=null && q.choices.map(String).indexOf(String(q.answer))<0) bad(who+' MC 정답 보기에 없음: ans='+q.answer+' choices='+JSON.stringify(q.choices));
        } else if (q.answer!=null && q.type!=='write'){
          if (/[\\s,]/.test(String(q.answer))) bad(who+' 입력형 정답에 공백/쉼표: "'+q.answer+'"');
        }
        if (__ENFORCE_STEPS__ && Array.isArray(q.steps) && q.steps.length){
          var last=q.steps[q.steps.length-1];
          if (last && last.answer!=null && q.answer!=null && String(last.answer)!==String(q.answer))
            bad(who+' 분할 마지막단계 answer('+last.answer+')≠문제 answer('+q.answer+')');
        }
        chkAns(noTag(q.text||''), q.answer, who);
        chkEq(noTag([q.text,q.hint,q.solution,q.principle].filter(Boolean).join(' || ')), who);
        if (Array.isArray(q.steps)) for (var si=0; si<q.steps.length; si++){ var st=q.steps[si];
          chkAns(noTag(st.text||''), st.answer, who+' step'+si);
          chkEq(noTag([st.text,st.hint,st.solution].filter(Boolean).join(' || ')), who+' step'+si); }
        if (q.traps) for (var tk in q.traps) chkEq(noTag(String(q.traps[tk])), who+' trap');
        chkLong(q.text||'', who);
        if (Array.isArray(q.steps)) for (var sj=0; sj<q.steps.length; sj++) chkLong(q.steps[sj].text||'', who+' step'+sj);
        chkMag(q.answer, q.choices, who);
        // 차원9: 예각/직각/둔각 분류 힌트가 대소 결과(90°보다 작아/커)를 노출하면 정답 확정 → 비교 행위만 유도해야 함
        if (q.type==='mc' && q.cat==='angleClass' && /^(예각|직각|둔각)$/.test(String(q.answer)) && /(작아|커|크지도)/.test(String(q.hint||'')))
          leak(who+' 각분류 힌트가 대소 결과 노출(정답 확정): "'+String(q.hint).slice(0,30)+'…"');
        // 차원9(A6): 스펠 문항·단계의 힌트가 정답 철자 전체를 노출하면 쓰기 연습 무력화 (cat='spell' 범위 — 영어만 해당)
        if (q.cat==='spell'){
          if (_spellLeak(q.hint, q.answer)) leak(who+' 스펠 힌트가 정답 철자 전체 노출');
          if (Array.isArray(q.steps)) for (var hi=0; hi<q.steps.length; hi++) if (_spellLeak(q.steps[hi].hint, q.steps[hi].answer)) leak(who+' 스펠 step'+hi+' 힌트가 정답 철자 전체 노출');
        }
        // 차원9·3(B1): 철자-소리 불일치 단어(one→/w/·eye→/aɪ/·umbrella 등)의 힌트/원리/단계가 '첫 글자=첫 소리'로 단정하면 틀린 파닉스 오개념.
        //   PHON_SAFE(첫글자=첫소리 화이트리스트) 단어만 "'X' 소리" 단정 허용 — 그 밖 단어는 소리 단정 금지(글자 안내로). vocab/spell/listen만 word 필드 보유, genPhonics는 word 없어 제외.
        if (q.word && typeof PHON_SAFE!=='undefined' && !PHON_SAFE.has(q.word)){
          var __fl=String(q.word)[0];
          var __snd=[q.hint,q.principle].concat(Array.isArray(q.steps)?q.steps.map(function(s){return s&&s.hint;}):[]).filter(Boolean).join(' || ');
          if (new RegExp("'"+__fl+"'\\s*소리").test(__snd)) leak(who+" 비안전 단어('"+q.word+"') 힌트가 '"+__fl+"' 소리로 단정 — 틀린 파닉스(§9③·⑨)");
          // 차원9(4B5): 철자-소리 불일치 단어의 스펠/받아쓰기 principle이 '소리 순서대로/소리 내며 한 글자씩 쓰기'를 단정하면 오개념(one→/wʌn/) → sight word(통째 외우기)로 분기해야 함.
          if ((q.cat==='spell'||q.cat==='listen') && /소리.{0,4}순서대로|소리 내면서 한 글자|소리 내 읽으면서/.test(noTag(String(q.principle||''))))
            leak(who+" 비안전 단어('"+q.word+"') "+q.cat+" principle이 '소리대로 쓰기' 단정 — sight word 분기 필요(4B5)");
        }
        // 차원9(A3): 알파벳 듣고 고르기(tts) 문항 힌트가 정답 글자를 노출하면 듣기 평가 무력화 — 소리 단서만.
        if (q.cat==='alpha' && q.tts && q.answer!=null && q.hint && noTag(String(q.hint)).indexOf(String(q.answer))>=0)
          leak(who+" 알파벳 듣기 힌트가 정답 글자('"+q.answer+"') 노출 — 듣기 무력화(§9⑨)");
        // 차원6(A2): 파닉스 정답이 c/k면 보기에 같은 /k/ 소리 글자(c↔k 쌍둥이)가 함께 나오면 안 됨 — 소리로 추론한 아이가 오답을 동음으로 골라 충돌.
        if (q.cat==='phonics' && Array.isArray(q.choices)){
          var __tw={c:'k',k:'c'}[String(q.answer)];
          if (__tw && q.choices.map(String).indexOf(__tw)>=0) leak(who+" 파닉스 정답('"+q.answer+"') 보기에 동일 /k/ 소리 글자('"+__tw+"') 동시출현 — 소리 충돌(§9⑥)");
        }
        // 차원6(C5): 높임말(honor) 문항 보기는 정답과 같은 품사여야 함(명사 높임말끼리/동사 높임말끼리) — 섞이면 품사만으로 소거.
        if (q.cat==='honor' && Array.isArray(q.choices)){
          var _HN={'진지':1,'연세':1,'성함':1,'댁':1,'말씀':1,'생신':1}, _HV={'드시다':1,'주무시다':1,'계시다':1,'편찮으시다':1};
          var _cn=0, _cv=0; for (var hc=0; hc<q.choices.length; hc++){ if (_HN[String(q.choices[hc])]) _cn++; if (_HV[String(q.choices[hc])]) _cv++; }
          if (_cn>0 && _cv>0) leak(who+' 높임말 보기에 명사·동사 높임말 혼재 — 품사로 소거 가능(§9⑥)');
        }
        // 차원9(B3): 의성어/의태어 분류 문항의 '힌트'가 '소리/모양를 흉내'로 정답 카테고리를 단정하면 흉내말 판단 없이 풀림 → 힌트는 모달리티 추론만 유도(문제 본문 스캐폴드·principle·solution엔 허용 → 힌트만 검사).
        if (q.cat==='word' && (q.answer==='의성어'||q.answer==='의태어') && q.hint){
          var __mdet=(q.answer==='의성어'?'소리':'모양')+'를 흉내';
          if (noTag(String(q.hint)).indexOf(__mdet)>=0) leak(who+" 의성/의태 힌트가 '"+__mdet+"'로 정답 카테고리 단정 노출(§9⑨)");
        }
        // 차원6(B2): 노래 듣기 문항(cat='song')의 힌트가 정답 낱말을 노출하면(한국어 가사 번역에 정답어 포함 등) 듣기 없이 풀림 → 힌트엔 정답어 금지(solution엔 허용).
        if (q.cat==='song' && q.answer!=null && q.hint && noTag(String(q.hint)).indexOf(String(q.answer))>=0)
          leak(who+" song 힌트가 정답 낱말('"+q.answer+"') 노출 — 듣기 무력화(§9⑥)");
        // 차원6(4A5): 'X의 반대 방위' 문항은 X 자신이 보기에 있으면 안 됨 — 무의미 자기 distractor로 소거 단축.
        if (Array.isArray(q.choices)){
          var __rev=noTag(String(q.text||'')+' '+String(q.q||'')).match(/([가-힣]+)의\\s*반대\\s*방위/);
          if (__rev && q.choices.map(function(c){return noTag(String(c));}).indexOf(__rev[1])>=0)
            leak(who+" '"+__rev[1]+"의 반대 방위' 보기에 '"+__rev[1]+"' 자신 포함 — 자기 distractor 소거(§9⑥)");
        }
        // 차원9·6(4M2): MC 힌트가 '첫글자+글자수'를 인코딩하면 보기 소거로 정답 특정 → 입력형(spell)에만 허용, MC는 의미/그림/파닉스 단서로. (FAIL)
        if (q.type==='mc' && q.hint && /시작하[^]{0,8}\\d+\\s*글자/.test(noTag(String(q.hint))))
          bad(who+" MC 힌트가 '첫글자+글자수' 노출 — 소거 정답특정(§9⑨): "+noTag(String(q.hint)).slice(0,28));
        // 차원9(4M2): 힌트가 정답을 그대로 노출하면 §9⑨ 위반 — 텍스트 정답만(숫자=계산단서·write=서술 제외).
        //   MC는 보기 나열 힌트가 정상이므로 '정답만 호명(다른 보기는 미언급)'일 때만 누출로 판정(의성어/의태어 동시언급은 정상).
        if (q.hint && q.answer!=null && q.type!=='write' && String(q.answer).length>=2 && !/^[\\d.,/\\s+×÷-]+$/.test(String(q.answer))){
          var __h=noTag(String(q.hint)), __ans=noTag(String(q.answer));
          if (__h.indexOf(__ans)>=0){
            var __single=true;
            if (Array.isArray(q.choices)) for (var oc=0; oc<q.choices.length; oc++){ var __o=noTag(String(q.choices[oc])); if(__o!==__ans && __o.length>=2 && __h.indexOf(__o)>=0){ __single=false; break; } }
            if (__single) bad(who+" 힌트가 정답('"+q.answer+"') 노출"+(Array.isArray(q.choices)?"(다른 보기 미언급)":"")+" — §9⑨");
          }
        }
        // 차원9(4B7): multAdv 분할 단계 힌트가 그 단계 정답값을 그대로 노출하면 스캐폴딩 무력(거의 정답) → 방법만, 값은 solution에.
        if (q.cat==='multAdv' && Array.isArray(q.steps)) for (var sg=0; sg<q.steps.length; sg++){ var stp=q.steps[sg];
          if (stp && stp.hint && stp.answer!=null && /^\\d+$/.test(String(stp.answer)) && String(stp.answer).length>=2){
            var __sh=noTag(String(stp.hint)).replace(/,/g,'');
            // '= 정답'(등호 뒤 결과)만 누출 — 인수로 등장(a×1=a 등 퇴화)은 제외.
            if (new RegExp("=\\s*"+String(stp.answer)+"([^\\d]|$)").test(__sh)) leak(who+" 분할 step"+sg+" 힌트가 단계 정답("+stp.answer+")을 '= 값'으로 노출 — 스캐폴딩 무력(§9⑨·4B7)");
          }
        }
        // 차원6(4B7): 예각/직각/둔각 분류는 '그림'으로 판단 — 본문 도수(°)나 눈금 SVG면 정의 암기로 환원.
        if (q.cat==='angleClass'){
          if (/\\d+\\s*°/.test(noTag(String(q.text||'')))) leak(who+' 각분류 본문에 도수(°) 노출 — 정의 암기로 환원(§9⑥·4B7)');
          if (/<text/.test(String(q.svg||''))) leak(who+' 각분류 SVG에 눈금(<text>) — 읽어서 분류(§9⑥·4B7)');
        }
        // 차원9(C4): '광역시인 도시는?'(map-위치) 힌트가 광역시 6곳을 호명하면 정답 노출 — 템플릿별 힌트(item.hint)로 우회해야 함(cat 공용 힌트 빗나감 방지).
        if (q.cat==='map-위치' && /광역시[^]*?인 도시/.test(noTag(String(q.text||'')+String(q.q||''))) && /부산|대구|인천|광주|대전|울산/.test(noTag(String(q.hint||''))))
          leak(who+" map-위치 '광역시인 도시' 힌트가 광역시 이름 호명 — 정답 노출(§9⑨)");
        // 차원9(A1): '광역시인 도시?' 보기는 어미 없는 맨 도시명(D2)이라 '이름 끝이 광역시' 식 어미 안내는 막다른 길.
        if (q.cat==='map-위치' && /광역시[^]*?인 도시/.test(noTag(String(q.text||'')+String(q.q||''))) && /이름 끝이/.test(noTag(String(q.hint||''))))
          leak(who+" '광역시인 도시' 힌트가 어미('이름 끝이') 안내인데 보기엔 '광역시' 어미 없음 — 막다른 길(§9⑨)");
        // 차원6(B4): '특별시인 도시?' 보기도 맨 도시명이어야 함 — 어미('특별시/광역시/도')가 있으면 어미로 소거(광역시 문항 D2와 대칭).
        if (q.cat==='map-위치' && /특별시[^]*?인 도시|특별시는 어디/.test(noTag(String(q.text||'')+String(q.q||''))) && Array.isArray(q.choices))
          for (var spk=0; spk<q.choices.length; spk++) if (/(특별시|광역시|특별자치|도$)/.test(String(q.choices[spk]))) { leak(who+" 특별시 문항 보기에 어미 노출('"+q.choices[spk]+"') — 어미로 소거(§9⑥)"); break; }
        // 차원6(A5): '각도기 없이 어림' 문항은 눈금·도수 없는 그림(bareAngleSVG)이어야 함 — angleSVG(눈금 라벨 <text>)면 읽어서 풀려 어림 무력화.
        if (q.cat==='angleEstimate' && /각도기 없이[^]*어림/.test(noTag(String(q.text||''))) && /<text/.test(String(q.svg||'')))
          leak(who+' 각도 어림 문항이 눈금 있는 각도기(angleSVG) 사용 — 읽어서 풂(§9⑥)');
        // 차원6(C6): 두 각 크기 비교는 '그림'으로 판단 — 본문·보기에 도수(°)나 숫자를 노출하면 큰수 고르기로 환원.
        if (q.cat==='angleCompare' && /더 큰 각/.test(noTag(String(q.text||'')))){
          if (/\d+\s*°/.test(noTag(String(q.text||'')))) leak(who+' 각 비교 본문에 도수(°) 노출 — 큰수 고르기로 환원(§9⑥)');
          if (Array.isArray(q.choices)) for (var ac=0; ac<q.choices.length; ac++) if (/\d/.test(String(q.choices[ac]))) { leak(who+' 각 비교 보기에 숫자 노출 — 그림 판단 무력화(§9⑥)'); break; }
        }
        // 차원9(A10): multBasic 최상위 힌트가 부분곱을 '값까지' 계산해 주면(완결 곱셈식) 0 붙이기만 남아 사실상 정답 → 힌트는 무엇을 계산할지만, 값은 principle·solution에.
        if (q.cat==='multBasic' && /\d\s*×\s*\d[\d,]*\s*=\s*\d/.test(String(q.hint||'')))
          leak(who+' multBasic 힌트가 부분곱 완결식 노출(거의 정답): "'+String(q.hint).slice(0,30)+'…"');
        // 차원6(A4): 같은 그림(이모지) 단어가 한 보기 세트에 함께 나오면 그림 단서로 구별 불가 (영어 vocab — WORDS 역매핑)
        if (q.cat==='vocab' && Array.isArray(q.choices) && typeof WORDS!=='undefined'){
          var __emo={}, __dup=null;
          for (var ci=0; ci<q.choices.length; ci++){ var cw=WORDS.find(function(x){ return x.en===q.choices[ci] || x.ko===q.choices[ci]; });
            if (cw && cw.e){ if (__emo[cw.e]) __dup=cw.e; else __emo[cw.e]=1; } }
          if (__dup) leak(who+' vocab 보기에 같은 그림('+__dup+') 단어 2개 — 그림으로 구별 불가');
        }
        // 차원6(D6): 개념 분류 MC는 3지선다 이상 — 2지선다는 50% 찍기로 변별이 약함(오개념 보기 1개 이상 필요)
        if (['lineRead','quadPerp','fracIdea'].indexOf(q.cat) >= 0 && Array.isArray(q.choices) && q.choices.length < 3)
          leak(who+' '+q.cat+' 2지선다(<3) — 50% 찍기 가능, 오개념 보기 추가 필요');
      }
      // 4M1: josa() 조사 헬퍼 단위테스트 (받침 유무로 을/를·은/는·이/가 자동 선택)
      if (typeof josa === 'function') {
        var __jt=[['모양','을/를','을'],['소리','을/를','를'],['곰','은/는','은'],['나비','은/는','는'],['학생','이/가','이'],['바나나','이/가','가']];
        for (var ji=0; ji<__jt.length; ji++){ var jr=josa(__jt[ji][0],__jt[ji][1]); if(jr!==__jt[ji][2]) bad('josa 단위테스트 실패: josa("'+__jt[ji][0]+'","'+__jt[ji][1]+'")="'+jr+'" (기대 "'+__jt[ji][2]+'")'); }
      }
      if (typeof genQuestion === 'function') {
        for (var n=0;n<2000;n++){
          // roll은 genQuestion이 0~1 분수로 비교(<0.4 등)하므로 분수로 넘긴다.
          // (정수면 0과 ≥1뿐이라 각 tier의 중간 확률분기가 한 번도 실행 안 됨 — 커버리지 구멍)
          var tier=1+(n%5), roll=(n%37)/37, q;
          try { q = genQuestion(tier, roll); } catch(e){ bad('genQuestion(t'+tier+',r'+roll+') throw: '+e.message); continue; }
          if (!q || typeof q!=='object'){ bad('t'+tier+' r'+roll+': 반환 없음'); continue; }
          checkQ(q, 't'+tier+' r'+roll);
        }
        // 국어 독해 지문(genReading)·서술형(genWrite)은 genQuestion 경로 밖이라 따로 가독성 검사
        if (typeof genReading === 'function') for (var rn=0; rn<300; rn++){ var rq; try{ rq=genReading(); }catch(e){ continue; } if(rq&&rq.text) chkLong(rq.text,'genReading'); }
        if (typeof genWrite === 'function') for (var wt=3; wt<=5; wt++) for (var wn=0; wn<80; wn++){ var wq; try{ wq=genWrite(wt); }catch(e){ continue; } if(wq&&wq.text) chkLong(wq.text,'genWrite t'+wt); }
        // 4A3: 높임 변환 서술형의 객관조건 폴백은 서술어 높임(드신다/드세요…)도 요구해야 함 — '먹는다'가 통과하면 오개념 누수.
        if (typeof genWrite === 'function'){
          var __mustOk=function(must,val){ if(!must) return true; for(var i=0;i<must.length;i++){ var k=must[i]; var ok=Array.isArray(k)?k.some(function(a){return val.indexOf(a)>=0;}):val.indexOf(k)>=0; if(!ok) return false; } return true; };
          for (var hn=0; hn<60; hn++){ var hq2; try{ hq2=genWrite(3); }catch(e){ continue; }
            if (hq2 && /높임말 문장으로 바꿔/.test(noTag(String(hq2.text||'')))){
              if (!__mustOk(hq2.must, String(hq2.model||''))) bad('genWrite 높임변환: 모범답안이 must 폴백 통과 못 함');
              if (__mustOk(hq2.must, '할머니께서 진지를 먹는다')) bad("genWrite 높임변환: 서술어 높임 없는 '먹는다'가 폴백 통과 — 서술어 높임 must 누락(4A3)"); } }
        }
        // 차원6(B5): 속담 '상황 적용'(APPLY) 상황문이 정답 속담의 표면 소재어를 그대로 담으면 뜻 이해 없이 키워드로 소거됨. '우물 안 개구리'(좁은 식견 비유)는 상황 의미와 무관한 '우물·개구리'가 상황문에 들어가면 안 됨('말 퍼짐'처럼 속담 주제어가 자연히 겹치는 경우는 정상이라 소재어가 분명한 항목만 검사).
        if (typeof APPLY !== 'undefined') for (var ai=0; ai<APPLY.length; ai++){ var ae=APPLY[ai];
          if (ae && ae.a==='우물 안 개구리' && /우물|개구리/.test(noTag(String(ae.q||''))))
            leak("APPLY 상황문이 정답 속담 표면 소재어(우물/개구리) 노출 — 키워드 소거(§9⑥)"); }
        // 차원6(A4): 이어주는 말(CONNECT) 보기에 '그러나'·'하지만'(둘 다 역접 동의어)이 함께 나오면 동치 소거로 후보 축소.
        if (typeof CONNECT !== 'undefined') for (var cci=0; cci<CONNECT.length; cci++){ var ccd=CONNECT[cci].d||[];
          if (ccd.indexOf('그러나')>=0 && ccd.indexOf('하지만')>=0) leak("CONNECT 보기에 그러나·하지만(역접 동의어) 동시출현 — 동치 소거(§9⑥)"); }
        // 차원6(B2): 글의짜임 문항의 '중간'이 정답이 되려면 중심문장이 가운데(c≠0,끝)인 gist 지문이 있어야 함 — 없으면 '중간'이 영구 비정답.
        if (typeof READING !== 'undefined' && !READING.some(function(r){ return r && r.gist && Array.isArray(r.p) && r.c>0 && r.c<r.p.length-1; }))
          leak('READING gist 지문에 중심문장이 중간인 것 없음 — 글의짜임 "중간" 영구 비정답(§9⑥)');
        // 차원6(B1): 인물 마음(STORY feel) 오답이 전부 정답과 반대 valence면 지문 안 읽고 소거 → 같은 valence 오답 1개 이상 필요(감정 어휘 휴리스틱; 주제/까닭형은 valence 'x'라 제외).
        if (typeof STORY !== 'undefined'){ var __POS=/기쁘|신나|즐겁|뿌듯|자랑|만족|편안|느긋|배부|행복|상쾌|고맙|고마|감동|들뜨/, __NEG=/후회|막막|무섭|불안|속상|서운|화가|억울|두렵|안타|놀라|지루|심심|따분|답답|귀찮|분하|슬프|걱정|짜증/;
          var __val=function(s){ return __POS.test(String(s))?'p':__NEG.test(String(s))?'n':'x'; };
          for (var sti=0; sti<STORY.length; sti++){ var __f=STORY[sti].feel; if(!__f||!Array.isArray(__f.d)) continue;
            var __av=__val(__f.a); if(__av==='x') continue;
            var __same=__f.d.some(function(dd){ return __val(dd)===__av; });
            var __allOpp=__f.d.every(function(dd){ return __val(dd)!=='x' && __val(dd)!==__av; });
            if(!__same && __allOpp) leak('STORY feel "'+String(__f.q).slice(0,16)+'" 오답이 전부 반대 valence — 안 읽고 소거(§9⑥)'); } }
        // 차원9(B4): 사각형 단원 수직/평행 생성기는 genQuestion 경로 밖(단원 area.gen)이라 따로 표본 실행 — 수직(answer=수직) 해설에 평행 개념('두 직선 사이의 거리')이 섞이면 오개념(거리=0).
        if (typeof genQuad === 'function') for (var qd=0; qd<200; qd++){ var qpq; try{ qpq=genQuad(3); }catch(e){ continue; }
          if (qpq && qpq.cat==='quadPerp' && qpq.answer==='수직' && /두 직선 사이의 거리/.test(noTag(String(qpq.principle||''))))
            { leak('genQuad 수직 해설에 평행 개념(두 직선 사이의 거리) 혼입 — 오개념(§9⑨)'); break; } }
        // 차원4(D5-정정): 점의 이동([4수03-05], 2022 신설)이 실제 출제돼야 커버 — genMove에 movePoint 분기 작동 확인.
        if (typeof genMove === 'function'){ var hasPoint=false;
          for (var mp=0; mp<400 && !hasPoint; mp++){ var mq; try{ mq=genMove(1+(mp%5)); }catch(e){ continue; } if (mq && mq.cat==='movePoint') hasPoint=true; }
          if (!hasPoint) bad('genMove: 점의 이동(movePoint) 문항 미출제 — [4수03-05] 미커버'); }
        // 차원4(C2-A): genPoly(다각형) 최상위가 4학년 밖 내각합(정오각형 540°·정육각형 720°)을 단정하면 안 됨 — 대각선 등 단원 내용으로.
        if (typeof genPoly === 'function') for (var pg=0; pg<200; pg++){ var ppq; try{ ppq=genPoly(5); }catch(e){ continue; }
          if (ppq && /(540|720)\s*°/.test(noTag(String(ppq.text||'')+' '+String(ppq.principle||''))))
            { leak('genPoly 최상위가 정오각형/정육각형 내각합(540°/720°) 단정 — 4학년 범위 밖(차원4)'); break; }
          // 차원9(A8): 대각선 해설의 산출식(n(n-3)÷2)이 정답과 일치하는지 검산.
          if (ppq) chkEq(noTag([ppq.text,ppq.solution,ppq.principle].filter(Boolean).join(' || ')), 'genPoly(5) 대각선'); }
        // 차원4(B6): '세 변이 모두 같은 삼각형은?'(정삼각형) 보기에 이등변삼각형이 있으면 안 됨 — 정삼각형⊂이등변이라 오답도 옳음. genTri는 단원 area.gen이라 따로 표본.
        if (typeof genTri === 'function') for (var tg=0; tg<200; tg++){ var tq; try{ tq=genTri(1); }catch(e){ continue; }
          if (tq && tq.cat==='triSide' && tq.answer==='정삼각형' && Array.isArray(tq.choices) && tq.choices.indexOf('이등변삼각형')>=0)
            { leak('genTri 정삼각형 문항 보기에 이등변삼각형 — 포함관계라 오답도 옳음(차원4)'); break; } }
        // 차원4(C1): 알파벳 쓰기(input)·순서 문항이 실제 출제돼야 [4영02-02]·순서 커버 주장이 코드와 일치(신설 분기 미작동 회귀 방지).
        if (typeof genAlphabet === 'function'){ var hasWrite=false, hasOrder=false;
          for (var ab=0; ab<400; ab++){ var aq; try{ aq=genAlphabet(); }catch(e){ continue; } if (!aq) continue;
            if (aq.cat==='alpha' && aq.type==='input') hasWrite=true;
            if (aq.cat==='alpha' && /순서|바로 다음|바로 앞/.test(noTag(String(aq.text||'')))) hasOrder=true; }
          if (!hasWrite) bad('genAlphabet: 알파벳 쓰기(input) 문항 미출제 — [4영02-02] 미커버');
          if (!hasOrder) bad('genAlphabet: 알파벳 순서 문항 미출제 — 순서 미커버'); }
        // 차원6(A5): 색깔 묻는 대화(TALK)의 오답이 색이 아니면 그림(🔴)만 보고 유일한 색-답으로 소거됨 → 오답도 색이어야 함(영어 한정).
        if (typeof TALKS !== 'undefined'){ var __COL=/(red|blue|green|yellow|black|white|pink|orange|purple|brown)/i;
          for (var tk=0; tk<TALKS.length; tk++){ var T=TALKS[tk];
            if (/색깔|What color/i.test(String(T.q||'')) && Array.isArray(T.w))
              for (var wk=0; wk<T.w.length; wk++) if (!__COL.test(String(T.w[wk]))) leak('색깔 TALK 오답이 색이 아님("'+T.w[wk]+'") — 그림만 보고 소거 가능'); } }
      } else if (typeof drawQuestion === 'function') {
        // social: 개념 5지선다(drawQuestion(area) → {q,choices,expl,cat}). choices[0]=정답(출제 시 셔플).
        var areas=['map','his','gov','legend'];
        for (var n=0;n<2000;n++){
          var a=areas[n%4], q;
          try { q = drawQuestion(a); } catch(e){ bad('drawQuestion('+a+') throw: '+e.message); continue; }
          if (!q || typeof q!=='object'){ bad(a+': 반환 없음'); continue; }
          if (!q.q || typeof q.q!=='string') bad(a+': q(문제) 없음');
          if (!Array.isArray(q.choices) || q.choices.length<2) bad(a+': 보기<2');
          else { var seen={}; for (var k=0;k<q.choices.length;k++){ var v=String(q.choices[k]); if(seen[v]) bad(a+' 보기중복: '+v); seen[v]=1; } }
          if (!q.expl) bad(a+': expl(해설) 없음');
          if (!q.cat) bad(a+': cat 없음');
          else if (typeof PRINCIPLES!=='undefined' && !PRINCIPLES[q.cat]) bad(a+': cat '+q.cat+' 원리카드 매핑 없음');
          if (q.q && q.choices && noTag(q.q).indexOf(String(q.choices[0]))>=0) leak(a+' 정답 노출: "'+q.choices[0]+'" ∈ 문제 "'+noTag(q.q).slice(0,28)+'"');
          chkEq(noTag([q.q,q.expl].filter(Boolean).join(' || ')), a); // 사회 지문/해설 속 완전식 검산(연도·수치)
          chkLong(q.q||'', a); chkMag(q.answer, q.choices, a);
          // 차원6(D2): 광역시 '소속 도시' 문항은 보기가 맨 도시 이름이어야 함 — '~광역시'/'~도' 어미가 있으면 어미만으로 소거됨
          if (/광역시인 도시|광역시가 아닌 도시/.test(noTag(q.q||'')) && Array.isArray(q.choices))
            for (var qi=0; qi<q.choices.length; qi++) if (/(광역시|특별시|특별자치|도$)/.test(String(q.choices[qi]))) leak(a+' 광역시 소속 문항 보기에 어미 노출("'+q.choices[qi]+'") — 어미로 소거 가능');
        }
        // 차원6(C3): 4-2 단원(rural/econ/society)도 '개념 5지선다' 불변식(파일 헤더) 준수 — 4지선다면 추측정답률↑·보기좁히기 스캐폴드 약화.
        if (typeof RURAL !== 'undefined'){ var _p42=[RURAL, ECON, SOCIETY];
          for (var pp=0; pp<_p42.length; pp++) for (var r42=0; r42<_p42[pp].length; r42++){ var it42; try{ it42=_p42[pp][r42].prod(); }catch(e){ continue; }
            if (it42 && Array.isArray(it42.choices) && it42.choices.length!==5) bad('4-2 '+(it42.cat||'?')+' 보기 '+it42.choices.length+'개 — 개념 5지선다 불변식 위반'); } }
        // 차원4(B5): 기상청은 중앙 행정기관이라 '우리 지역 공공기관'([4사]) 풀(govRoles)에 없어야 함 — 방문해 도움받는 지역 기관 틀과 어긋남.
        if (typeof KOR!=='undefined' && Array.isArray(KOR.govRoles) && KOR.govRoles.some(function(o){ return o && o.k==='기상청'; }))
          leak('govRoles(지역 공공기관 풀)에 기상청 포함 — 중앙기관이라 지역 기관 아님(차원4)');
        // 차원4(4B1): ECON 은행이 [4사07-02] '교류·상호의존'을 커버해야 함 — econ-교류 문항 누락 시 성취기준 공백.
        if (typeof ECON !== 'undefined' && Array.isArray(ECON) && !ECON.some(function(e){ return e && e.prod && e.prod().cat==='econ-교류'; }))
          bad('ECON에 econ-교류(교류·상호의존) 문항 없음 — [4사07-02] 커버 누락(4B1)');
        // 차원3(B6): 도시 방위 비교(cityDir)는 단일 축(남북/동서)이 분명한 쌍만 — 부산↔인천은 남/동 성분이 비슷한 대각선이라 정답 모호(보기에 남·동 공존). 데이터 직접 검사.
        if (typeof KOR!=='undefined' && Array.isArray(KOR.cityDir))
          for (var cd=0; cd<KOR.cityDir.length; cd++){ var pr=KOR.cityDir[cd];
            if (pr && ((pr[0]==='부산'&&pr[1]==='인천')||(pr[0]==='인천'&&pr[1]==='부산')))
              leak('cityDir 부산↔인천 방위쌍 — 남/동 대각선이라 정답 모호(§9③·⑧)'); }
        // 차원9(A3): 부정형 문항의 공용 PRINCIPLES 힌트가 정답 보기의 핵심 행위어를 그대로 호명하면 정답 확정 → 힌트는 따져볼 '관점'만 줘야 함
        if (typeof PRINCIPLES !== 'undefined'){
          var __LK=['망가뜨리','내일 날씨','내일의 날씨','불평만'];
          for (var pk in PRINCIPLES){ var ph=String((PRINCIPLES[pk]||{}).hint||'');
            for (var li=0; li<__LK.length; li++) if (ph.indexOf(__LK[li])>=0){ leak('PRINCIPLES['+pk+'] 힌트가 정답 키워드 "'+__LK[li]+'" 노출(정답 확정)'); break; } }
        }
      } else { __ERR__ = 'genQuestion/drawQuestion 없음'; return; }
      // 단원 모델(P2): 지역별 생성기(area.gen)도 동일 검증 → 새 단원이 자동으로 정답 오라클·구조 커버.
      if (typeof AREAS !== 'undefined') for (var ak in AREAS){
        var ar = AREAS[ak]; if (!ar || typeof ar.gen !== 'function') continue;
        var dmax = ar.diffMax || 5;
        for (var d=1; d<=dmax; d++) for (var gi=0; gi<80; gi++){
          var gq; try{ gq = ar.gen(d); }catch(e){ bad('gen['+ak+'](d'+d+') throw: '+e.message); continue; }
          if (!gq || typeof gq!=='object'){ bad('gen['+ak+'] d'+d+': 반환 없음'); continue; }
          checkQ(gq, ak+' d'+d);
        }
      }
      if (typeof AREAS !== 'undefined') __AREAKEYS__ = Object.keys(AREAS);
      // 4A1: 생성된 모든 cat이 CATS(트레이너 카드 카탈로그)에 등록됐는지 — 누락 시 약점 라벨이 raw 키로 노출·학습리포트 누락.
      if (typeof CATS !== 'undefined' && Array.isArray(CATS)){
        var __reg={}; for (var ci2=0; ci2<CATS.length; ci2++) if (CATS[ci2]) __reg[CATS[ci2][0]]=1;
        // 직접 등록(math: cat=키) 또는 topic 접두('-' 앞, social: topicOf로 매핑)가 CATS에 있으면 커버됨.
        for (var sc in __CATSEEN__) if (!__reg[sc] && !__reg[String(sc).split('-')[0]]) bad("cat '"+sc+"'가 CATS 미등록 — 약점 라벨 raw 노출·학습리포트 누락(4A1)");
        // 4B2: 각도 단원은 6개 하위기능을 세분 cat으로 진단해야 함 — 단일 'angle'로 뭉치면 SRS·약점 정밀도 상실(타 단원 일관성).
        if (__reg['angleRead']){
          var __angSub=['angleRead','angleClass','angleEstimate','angleCompare','angleSum','angleTriSum'];
          for (var asi=0; asi<__angSub.length; asi++) if (!__CATSEEN__[__angSub[asi]]) bad("각도 하위 cat '"+__angSub[asi]+"' 미출제 — 세분화 회귀(4B2)");
          if (__CATSEEN__['angle']) bad("각도 단일 'angle' cat 잔존 — 세분화 누락(4B2)");
        }
      }
    })();
  `;
  try {
    const ctx = vm.createContext(sandbox);
    new vm.Script(slice + harness, { filename: g.file + '#content' }).runInContext(ctx, { timeout: 5000 });
    if (sandbox.__ERR__) add('SKIP', 'smoke', `${g.key}: ${sandbox.__ERR__}`);
    else {
      if (sandbox.__BAD__.length) for (const b of sandbox.__BAD__) add('FAIL', 'smoke', `${g.key}: ${b}`);
      else add('OK', 'smoke', `${g.key}: 출제 생성기 2000회 무결 ✅`);
      for (const l of (sandbox.__LEAK__ || [])) add('WARN', 'smoke', `${g.key}: ${l} (정답이 문제에 노출 — 검토)`);
      for (const l of (sandbox.__LONG__ || [])) add('WARN', 'smoke', `${g.key}: 가독성 ${l} (60자 초과 — §9⑦)`);
      for (const l of (sandbox.__MAG__ || [])) add('WARN', 'smoke', `${g.key}: 자릿수소거 ${l} (§9⑥)`);
      // HTML 정합: 맵의 정적 enterArea('키')가 실제 지역인지 + 단원 모델이면 #unitMap 동적 컨테이너 존재
      // (이주 시 옛 지역 카드가 HTML에 남으면 옛 지역명 표시 + 클릭 시 없는 키로 크래시 — 스모크/헤드리스 사각지대)
      const akeys = sandbox.__AREAKEYS__ || [];
      if (akeys.length && g.html) {
        const refs = [...g.html.matchAll(/enterArea\(\s*['"]([^'"]+)['"]/g)].map(m => m[1]);
        const orphan = [...new Set(refs)].filter(k => !akeys.includes(k));
        if (orphan.length) add('FAIL', 'smoke', `${g.key}: HTML 정적 enterArea가 없는 지역을 가리킴 → ${orphan.join(', ')} (옛 지역 카드 잔존?)`);
        const isUnit = akeys.some(k => /^[ms]4\d-/.test(k)); // 단원 키(m41-*/s42-* 등)
        if (isUnit && !/id\s*=\s*["']unitMap["']/.test(g.html)) add('FAIL', 'smoke', `${g.key}: 단원 모델인데 HTML에 #unitMap 컨테이너 없음(2단 맵 안 그려짐)`);
      }
    }
  } catch (e) {
    add('SKIP', 'smoke', `${g.key}: 콘텐츠 eval 불가 — ${e.message.split('\n')[0]}`);
  }
}

// ═══════════════════════════════════════════════════════════
// 검사 7: 사실 검수 신선도 (WARN — 콘텐츠가 검수 이후 변경됨)
//   §5-2 사실 검수는 일회성·비재현이라 "고친 뒤 재검수했는지" 추적이 안 됐다.
//   과목별 '콘텐츠 영역'(문제 생성기·은행, 게임상태 마커 이전) 해시를 factcheck.json에
//   검수일과 함께 박제 → 해시가 바뀌면 재검수 필요 신호. WARN(커밋 차단 안 함, 사람 판단).
//   검수 완료 후: node verify.mjs --bless 로 현재 상태를 '검수됨'으로 갱신.
// ═══════════════════════════════════════════════════════════
{
  const FACTCHECK_FILE = join(ROOT, 'factcheck.json');
  // 콘텐츠 영역 = data-<key>.js 시작 ~ '게임 상태' 마커(social은 game 선언) 직전. 엔진은 제외(엔진 변경은 검수 무관).
  const contentSliceOf = (key, src) => {
    const cut = src.search(key === 'social' ? /(?:const|let|var)\s+game\s*=/ : /════ 게임 상태/);
    return cut > 0 ? src.slice(0, cut) : src;
  };
  const cur = {};
  for (const g of GAMES) {
    let src; try { src = readFileSync(join(ROOT, `data-${g.key}.js`), 'utf8'); }
    catch { add('SKIP', 'factcheck', `${g.key}: data-${g.key}.js 없음`); continue; }
    cur[g.key] = createHash('sha256').update(contentSliceOf(g.key, src)).digest('hex').slice(0, 16);
  }
  let manifest = {};
  try { manifest = JSON.parse(readFileSync(FACTCHECK_FILE, 'utf8')); } catch {}

  if (BLESS) {
    const today = new Date().toISOString().slice(0, 10);
    const out = { _doc: '사실 검수(§5-2) 박제. 콘텐츠 해시가 바뀌면 verify가 재검수 WARN. 검수 후 `node verify.mjs --bless`로 갱신.', subjects: {} };
    for (const g of GAMES) if (cur[g.key]) {
      const prev = manifest.subjects?.[g.key] || {};
      out.subjects[g.key] = { sha: cur[g.key], verifiedAt: today, by: prev.by || '사람검수', note: prev.note || '' };
    }
    writeFileSync(FACTCHECK_FILE, JSON.stringify(out, null, 2) + '\n');
    console.log(`✅ factcheck.json 갱신 (${today}) — ${Object.keys(out.subjects).length}개 과목 콘텐츠를 검수됨으로 박제`);
    process.exit(0);
  }

  for (const g of GAMES) {
    if (!cur[g.key]) continue;
    const rec = manifest.subjects?.[g.key];
    if (!rec) add('WARN', 'factcheck', `${g.key}: 검수 기록 없음 — §5-2 사실 검수 후 'node verify.mjs --bless'`);
    else if (rec.sha !== cur[g.key]) add('WARN', 'factcheck', `${g.key}: 콘텐츠가 검수(${rec.verifiedAt}) 이후 변경됨 — 재검수 후 'node verify.mjs --bless'`);
    else if (!QUIET) add('OK', 'factcheck', `${g.key}: 사실 검수 최신 (${rec.verifiedAt})`);
  }
}

// ═══════════════════════════════════════════════════════════
// 검사 8: 조사 일치 불변식 (FAIL — 4M1) — 명사 보간 뒤 맨 단일 조사 금지(josa() 채널 강제)
//   ${멤버접근·인덱스·한글리터럴 식} 바로 뒤에 맨 조사(를/을/는/은/이/가)가 붙으면 받침에 따라
//   비문 가능(모양를·곰는·도서관는…). 숫자 bare-id(${b}은)는 '명사-ish' 아니라 비대상 → 오탐 0.
//   이중형 을(를)·josa(...) 채널은 비대상(맨 조사 아님). 위반 시 FAIL → josa()로 고쳐야 함.
// ═══════════════════════════════════════════════════════════
{
  const PARTICLE = /\$\{([^{}]*)\}(를|을|는|은|이|가)(?![가-힣(])/g;
  // 명사-ish = 멤버접근(.) · 인덱스([) · 한글 문자열 리터럴(따옴표+한글) 포함 (숫자/수식 bare-id 제외)
  const nounish = e => !/\(/.test(e) && (/[.[]/.test(e) || /['"‘’][가-힣]/.test(e));
  for (const g of GAMES) {
    let src; try { src = readFileSync(join(ROOT, `data-${g.key}.js`), 'utf8'); } catch { continue; }
    const hits = []; let m;
    while ((m = PARTICLE.exec(src)) !== null) {
      if (!nounish(m[1])) continue;
      hits.push(`L${src.slice(0, m.index).split('\n').length} \${${m[1].trim()}}${m[2]}`);
    }
    if (hits.length) add('FAIL', 'josa', `${g.key}: 명사+맨조사 ${hits.length}건 — josa()로 (${hits.slice(0, 6).join(' · ')}${hits.length > 6 ? ' …' : ''})`);
    else if (!QUIET) add('OK', 'josa', `${g.key}: 명사 보간 조사 일치 ✅`);
  }
}

// ── 출력 ──────────────────────────────────────────────────
const order = { FAIL: 0, WARN: 1, SKIP: 2, OK: 3 };
const icon = { FAIL: '❌', WARN: '⚠️ ', SKIP: '⏭️ ', OK: '✅' };
const counts = { FAIL: 0, WARN: 0, SKIP: 0, OK: 0 };
for (const r of results) counts[r.sev]++;

const show = r => !(QUIET && r.sev === 'OK');
for (const r of [...results].sort((a, b) => order[a.sev] - order[b.sev] || a.check.localeCompare(b.check))) {
  if (show(r)) console.log(`${icon[r.sev]} [${r.check}] ${r.msg}`);
}
console.log('─'.repeat(56));
console.log(`FAIL ${counts.FAIL}  ·  WARN ${counts.WARN}  ·  SKIP ${counts.SKIP}  ·  OK ${counts.OK}`);
process.exit(counts.FAIL > 0 ? 1 : 0);
