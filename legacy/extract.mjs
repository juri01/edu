#!/usr/bin/env node
// extract.mjs — 캐치 게임 단일 HTML → 멀티파일(engine.js + data-<과목>.js + 셸) 추출 (추가 전용)
//
// 원리(무손실 분할): 게임 <script>에서 '공유 엔진 함수'들의 소스 스팬을 떼어 engine.js로,
//   그 스팬을 제거한 나머지를 data-<과목>.js로. 둘의 합집합 = 원본 스크립트.
//   함수는 hoist되므로 셸 로드 순서 engine.js → data-*.js(끝에 init) 안전.
// 원본 HTML은 건드리지 않는다(검증될 때까지 아이 게임 무손상).
//
// 사용: node extract.mjs <게임.html> <과목키>   (예: node extract.mjs pokemon-math-catch.html math)
//   → engine.js(없으면 생성/있으면 비교), data-<과목키>.js, <과목키>.html 셸 생성.

import { readFileSync, writeFileSync, existsSync } from 'node:fs';

// 공유 엔진 함수 = math/eng/kor 3게임에서 byte-동일한 함수 선언 전체(40개).
// (분석: 전체 function 선언 중 세 게임 본문이 정규화 후 일치하는 것. genQuestion·save 등
//  과목 훅과 genAlphabet·genReading 등 과목 고유는 제외 → 각 data-*.js 잔류.)
const SHARED = [
  'activateMega','beep','catchSuccess','checkDaily','confirmBriefing','dexTotal','doEvolve',
  'endMega','ensureAudio','enterArea','evolvable','flee','gainProgress','goDex','goMap','goTitle',
  'goTrainer','hasMegaStone','playSound','raidAvailable','readyCatch','renderDex','renderTrainer',
  'retryBattle','setDialog','showBriefing','showHintLine','showPrincipleCard','showScreen',
  'showSplitHint','startEncounter','startSplit','throwBall','toast','todayKey','trainerRank',
  'updateBattleUI','updateMapUI','weightedQuestion','ymdShift',
  'pickBall','breakOut', // 2026-06-16 몬스터볼 등급별 포획(전투 단위)
];

const [, , GAME, KEY] = process.argv;
if (!GAME || !KEY) { console.error('사용: node extract.mjs <게임.html> <과목키>'); process.exit(1); }

const html = readFileSync(GAME, 'utf8');

// 인라인 <script>(src 없는 것) 추출
const sm = /<script>\s*([\s\S]*?)<\/script>/.exec(html);
if (!sm) { console.error('인라인 <script> 못 찾음'); process.exit(1); }
const code = sm[1];

// ── 문자열/주석/템플릿 건너뛰는 중괄호 매칭(verify.mjs와 동일) ──
function skipString(c, i, q){ i++; for(;i<c.length;i++){ if(c[i]==='\\'){i++;continue;} if(c[i]===q)return i+1; if(c[i]==='\n')return i; } return i; }
function skipTemplate(c, i){ i++; for(;i<c.length;i++){ if(c[i]==='\\'){i++;continue;} if(c[i]==='`')return i+1; if(c[i]==='$'&&c[i+1]==='{')i=skipTemplateExpr(c,i+2)-1; } return i; }
function skipTemplateExpr(c, i){ let d=1; for(;i<c.length;i++){ const ch=c[i]; if(ch==="'"||ch==='"'){i=skipString(c,i,ch)-1;continue;} if(ch==='`'){i=skipTemplate(c,i)-1;continue;} if(ch==='{')d++; else if(ch==='}'){d--;if(d===0)return i+1;} } return i; }
// function NAME(...) {...} 전체 스팬 [start,end)
function fnSpan(c, name){
  const m = new RegExp(`function\\s+${name}\\s*\\(`).exec(c);
  if (!m) return null;
  let i = c.indexOf('{', m.index); if (i < 0) return null;
  let depth = 0;
  for (; i < c.length; i++){
    const ch = c[i];
    if (ch === '/' && c[i+1] === '/'){ i = c.indexOf('\n', i); if(i<0)i=c.length; continue; }
    if (ch === '/' && c[i+1] === '*'){ i = c.indexOf('*/', i+2); i = i<0?c.length:i+1; continue; }
    if (ch === "'" || ch === '"'){ i = skipString(c, i, ch) - 1; continue; }
    if (ch === '`'){ i = skipTemplate(c, i) - 1; continue; }
    if (ch === '{') depth++;
    else if (ch === '}'){ depth--; if (depth === 0) return [m.index, i+1]; }
  }
  return null;
}

// 공유 함수 스팬 수집
const spans = [];
const got = [], skipped = [];
for (const name of SHARED){
  const sp = fnSpan(code, name);
  if (sp){ spans.push({ name, sp }); got.push(name); }
  else skipped.push(name);
}
spans.sort((a, b) => a.sp[0] - b.sp[0]); // 위치순 (data 제거용)

// engine.js = 공유 함수 소스 연결. 이름순 정규 순서 → 게임 간 재사용 시
// 같은 함수 집합이면 항상 동일 engine.js 가 나와 비교가 견고(함수는 hoist라 순서 무관).
const engineBody = [...spans].sort((a, b) => a.name.localeCompare(b.name))
  .map(s => code.slice(s.sp[0], s.sp[1])).join('\n\n');
const engineFile =
`// engine.js — 캐치 게임 공유 엔진 (extract.mjs 생성, 손수정 금지)
// math/english/korean 4게임이 byte-동일하게 공유하는 함수 ${got.length}개.
// 데이터/생성기/과목 훅/상태는 각 data-<과목>.js 에 있다. 로드 순서: engine.js → data-*.js.

${engineBody}
`;

// data-<과목>.js = 원본에서 공유 함수 스팬 제거 (뒤에서부터)
let rest = code;
for (let i = spans.length - 1; i >= 0; i--){ const [a, b] = spans[i].sp; rest = rest.slice(0, a) + rest.slice(b); }
const dataFile =
`// data-${KEY}.js — ${KEY} 과목 데이터·생성기·과목 훅·게임 상태 (extract.mjs 생성)
// 공유 엔진은 engine.js. 이 파일은 engine.js 뒤에 로드된다(끝의 init이 엔진 함수 호출).

${rest.trim()}
`;

// 셸 = 원본 HTML의 인라인 <script>...</script> → 외부 2개로 교체
const shell = html.replace(sm[0], `<script src="engine.js"></script>\n<script src="data-${KEY}.js"></script>`);

// engine.js: 이미 있으면 동일성만 확인(다른 과목 추출 시 재사용 검증), 없으면 생성
if (existsSync('engine.js')){
  const cur = readFileSync('engine.js', 'utf8');
  if (cur !== engineFile){
    writeFileSync(`engine.${KEY}.candidate.js`, engineFile);
    console.warn(`⚠️  engine.js 와 ${KEY} 추출본이 다름 → engine.${KEY}.candidate.js 로 저장(수동 비교 필요)`);
  } else console.log('engine.js 기존본과 동일 ✅ (재사용 가능)');
} else {
  writeFileSync('engine.js', engineFile);
  console.log(`engine.js 생성 (공유 함수 ${got.length}개)`);
}
writeFileSync(`data-${KEY}.js`, dataFile);
writeFileSync(`${KEY}.html`, shell);

console.log(`data-${KEY}.js, ${KEY}.html 생성`);
console.log(`추출 ${got.length}개: ${got.join(', ')}`);
if (skipped.length) console.log(`스킵 ${skipped.length}개(함수선언 아님→data 잔류): ${skipped.join(', ')}`);
