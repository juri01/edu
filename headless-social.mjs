#!/usr/bin/env node
// headless-social.mjs — social 멀티파일(engine.js+data-social.js)의 실제 전투 플레이 회귀.
// 즉시 타이머 + 최소 DOM 셸로 인카운터→정답→포획, 오답→보기좁히기, 레이드, 전설 흐름을 구동해
// throw·미정의 참조·통합(teraTier 등) 회귀를 잡는다.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const engine = readFileSync('engine.js', 'utf8');
const data = readFileSync('data-social.js', 'utf8');

// ── 최소 DOM 셸 (innerHTML/className/textContent/style 보관) ──
const mkEl = () => ({ innerHTML:'', textContent:'', className:'', value:'', style:{}, src:'',
  classList:{ _s:new Set(), add(c){this._s.add(c);}, remove(c){this._s.delete(c);}, toggle(c,f){f?this._s.add(c):this._s.delete(c);}, contains(c){return this._s.has(c);} },
  offsetLeft:0, offsetTop:0, offsetWidth:0, appendChild(){}, remove(){}, removeChild(){} });
const els = {};
const doc = {
  getElementById:(id)=> els[id] || (els[id]=mkEl()),
  querySelector:()=>mkEl(),
  querySelectorAll:()=>[], // q-choice 직접 순회는 결과에 영향 없음(클래스만)
  createElement:()=>mkEl(),
  body:mkEl(), documentElement:mkEl(), addEventListener:()=>{},
};
let depth=0;
const sb = {
  Math, JSON, Date, Number, String, Array, Object, Set, Map, parseInt, parseFloat, isNaN, RegExp,
  document: doc, window:{}, navigator:{},
  console: { log:()=>{}, warn:()=>{}, error:()=>{} },
  // 즉시 타이머(깊이 가드로 폭주 방지) — 전투 체인을 동기로 흐르게
  setTimeout:(fn)=>{ if(typeof fn==='function' && depth<400){ depth++; try{fn();}finally{depth--;} } return 0; },
  clearTimeout:()=>{}, setInterval:()=>0, clearInterval:()=>{},
  localStorage:{ _m:{}, getItem(k){return this._m[k]??null;}, setItem(k,v){this._m[k]=String(v);}, removeItem(k){delete this._m[k];} },
  AudioContext:function(){return{createOscillator:()=>({type:'',frequency:{setValueAtTime(){}},connect(){},start(){},stop(){}}),createGain:()=>({gain:{value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}},connect(){}}),destination:{},currentTime:0};},
  requestAnimationFrame:()=>0, getComputedStyle:()=>({bottom:'0px'}),
};
sb.webkitAudioContext = sb.AudioContext;
sb.globalThis = sb; sb.self = sb;
const ctx = vm.createContext(sb);
// const(game/AREAS/PRINCIPLES)은 전역객체 프로퍼티가 아니므로 노출 라인 추가(함수선언은 자동 전역)
vm.runInContext(engine + '\n' + data + '\n;globalThis.game=game;globalThis.AREAS=AREAS;globalThis.PRINCIPLES=PRINCIPLES;', ctx, { filename:'social-bundle' });

const G = () => ctx.game;
let pass=0, fail=0;
const ok = (c,m)=>{ c?pass++:fail++; console.log((c?'  ✅ ':'  ❌ ')+m); };

// 정답 인덱스로 answer 호출
const answerCorrect = () => { const q=G().currentQ; const i=q.opts.indexOf(q.answer); ctx.answer({classList:{add(){}}}, i); };
const answerWrong   = () => { const q=G().currentQ; const i=q.opts.findIndex(o=>o!==q.answer); ctx.answer({classList:{add(){}}}, i); };

// ── 1) 일반 인카운터: 정답 연타 → 포획 ──
try {
  G().briefed.add('grass');
  const before = G().caught.size;
  ctx.enterArea('grass'); // → startEncounter → nextQuestion (즉시타이머)
  ok(G().phase==='question' && G().currentQ, '인카운터 시작·문제 출제 (phase=question)');
  let guard=0;
  while(G().phase==='question' && guard++<30) answerCorrect(); // hp 깎이며 readyCatch까지
  ok(G().phase==='catchReady', '정답 연타 → 포획 준비 (catchReady)');
  ctx.throwBall(); // → 흔들기(setInterval은 무시되지만 catchSuccess는 setTimeout 체인 아님)
  // throwBall은 setInterval로 흔들기 → 우리 shim에서 setInterval은 0이라 catchSuccess 미발화.
  // 대신 catchSuccess를 직접 호출해 포획 로직 검증.
  ctx.catchSuccess();
  ok(G().caught.size>before, '포획 성공 → 도감 등록 (caught 증가)');
  ok(G().phase==='done', '포획 후 phase=done');
} catch(e){ fail++; console.log('  ❌ 일반 인카운터 throw:', e.message); }

// ── 2) 오답 → 보기 좁히기(분할) → 분할 정답 ──
try {
  G().briefed.add('cave'); G().retryUsed=false;
  ctx.enterArea('cave');
  answerWrong(); // → resolve → (hearts>0, retry 미사용) startSplit
  ok(G().phase==='split' && Array.isArray(G().splitOpts) && G().splitOpts.length===3, '오답 → 보기 좁히기 3지선다 (phase=split)');
  const si=G().splitOpts.indexOf(G().currentQ.answer);
  ctx.answerSplit({classList:{add(){}}}, si); // 분할 정답 → landHit(assisted)
  ok(['question','catchReady'].includes(G().phase), '분할 정답 처리 (보조 적중)');
} catch(e){ fail++; console.log('  ❌ 분할 공격 throw:', e.message); }

// ── 3) VMAX 레이드 ──
try {
  // gov 풀 전부 잡았다고 가정 → raidAvailable
  for(const p of ctx.AREAS.dragon.pool) G().caught.add(p.id);
  G().vmaxCleared.delete('dragon'); G().briefed.add('dragon');
  ok(ctx.raidAvailable('dragon'), 'gov 레이드 가용 (풀 컴플리트)');
  ctx.startRaid('dragon');
  ok(G().enemy.raid===true && G().phase==='question', '레이드 시작 (4문제)');
  let guard=0;
  while(G().phase==='question' && guard++<20) answerCorrect();
  ok(G().phase==='catchReady', '레이드 4문제 클리어 → 포획 준비');
} catch(e){ fail++; console.log('  ❌ 레이드 throw:', e.message); }

// ── 4) 전설 해금/입장 ──
try {
  // 8마리 미만이면 잠김
  const lockBlocked = (()=>{ const c=[...G().caught]; G().caught=new Set([1,2,3]); G().phase='idle'; ctx.enterArea('legend'); const blocked=G().phase==='idle'; G().caught=new Set(c); return blocked; })();
  ok(lockBlocked, '전설: 8마리 미만이면 입장 차단 (LEGEND_UNLOCK)');
  while(G().caught.size<8) G().caught.add(500+G().caught.size); // 8마리 채우기(가짜 id)
  G().briefed.add('legend');
  ctx.enterArea('legend'); // → startEncounter('legend') → nextQuestion
  ok(G().phase==='question' && G().area==='legend', '전설: 8마리 이상이면 입장·출제');
  ok(!!G().currentQ.cat && !!ctx.PRINCIPLES[G().currentQ.cat], '전설 문제도 cat·원리카드 매핑');
} catch(e){ fail++; console.log('  ❌ 전설 throw:', e.message); }

// ── 5) 원리카드 필드(힌트/원리/풀이) 충전 ──
try {
  G().briefed.add('grass'); G().caught=new Set(); ctx.enterArea('grass');
  const q=G().currentQ;
  ok(q.hint && q.principle && q.solution, 'currentQ에 hint·principle·solution 충전 (원리카드)');
  ctx.showHintLine(); // engine: currentQ.hint 읽음
  ok(els.hintLine && /💡/.test(els.hintLine.textContent), 'showHintLine: 힌트 표시 (undefined 아님)');
} catch(e){ fail++; console.log('  ❌ 원리카드 throw:', e.message); }

// ── 6) 몬스터볼 등급 (전투 단위 A안) ──
try {
  G().struggled=false; G().ballBonus=0; G().combo=0;
  G().enemy={id:1,name:'테스트',tera:false,shiny:false,raid:false};
  G().hearts=3; ok(ctx.pickBall().name==='하이퍼볼','하트3·콤보<5 → 하이퍼볼');
  G().combo=6; ok(ctx.pickBall().name==='마스터볼','하트3·콤보≥5 → 마스터볼');
  G().combo=0; G().hearts=2; ok(ctx.pickBall().name==='슈퍼볼','하트2 → 슈퍼볼');
  G().hearts=1; ok(ctx.pickBall().name==='몬스터볼','하트1 → 몬스터볼');
  G().hearts=3; G().struggled=true; ok(ctx.pickBall().name==='몬스터볼','재시도(struggled) → 몬스터볼');
  G().struggled=false; G().enemy.shiny=true; ok(ctx.pickBall().rate<=0.75+1e-9,'이로치는 포획률 −20%p');
  // 빗나감 → 재투척 가능 + pity 증가
  G().enemy={id:1,name:'테스트',tera:false,shiny:false,raid:false}; G().ballBonus=0; G().hearts=3; G().phase='throwing';
  ctx.breakOut(2);
  ok(G().phase==='catchReady','빗나감 후 다시 던질 수 있음(catchReady)');
  ok(G().ballBonus>=0.08-1e-9,'빗나감마다 pity +8%p');
} catch(e){ fail++; console.log('  ❌ 볼 등급 throw:', e.message); }

console.log(`\n${fail?'❌':'✅'} headless-social: PASS ${pass} · FAIL ${fail}`);
process.exit(fail?1:0);
