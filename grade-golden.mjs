#!/usr/bin/env node
// grade-golden.mjs — 서술형(국어 쓰기 [4국03]) AI 채점 골든셋 회귀 (catch-game-design.md §6).
//
// 왜: /grade(server.mjs, claude-haiku)의 채점이 일관적·정확한지, GRADE_MODEL을 바꿨을 때
//     채점 품질이 회귀하지 않는지 확인할 기준이 없었다. 명확한 합격/미흡 예시 답안에
//     기대 판정(expect)을 박아, 실제 /grade 응답의 pass와 대조한다.
//
// 성격: 라이브 LLM이라 비결정적·키 필요 → npm run check(항상-그린 게이트)에 넣지 않는다.
//       서버 미실행/키 없음이면 SKIP(무해). 모델 교체·프롬프트 수정 후 수동으로 돌리는 안전망.
//
// 실행: node server.mjs  (다른 터미널, ANTHROPIC_API_KEY 필요)  →  node grade-golden.mjs
//       PORT 환경변수는 server.mjs와 동일하게 둔다(기본 4733).
// 종료코드: 불일치(회귀) 있으면 1, 전부 일치/SKIP이면 0.

const PORT = Number(process.env.PORT) || 4733;
const HOST = process.env.GRADE_HOST || '127.0.0.1';
const URL = `http://${HOST}:${PORT}/grade`;

// 실제 genWrite(data-korean.js) 문항 모양에 맞춘 골든셋. 각 문항마다 명백한 합격/미흡 쌍.
// expect는 '유능한 채점자라면 거의 항상' 내릴 판정 — 애매한 경계 사례는 일부러 넣지 않는다.
const Q_HONOR = { cat:'write', text:'‘할머니가 밥을 먹는다.’를 높임말 문장으로 바꿔 써 보자.',
  must:['께서','진지'], needEnding:true, minLen:9, model:'할머니께서 진지를 드신다.', points:'‘께서’+‘진지’+‘드신다’' };
const Q_CAUSE = { cat:'write', text:'‘비가 내렸다.’ 뒤에 ‘그래서’로 자연스럽게 이어지는 문장을 써 보자.',
  must:['그래서'], needEnding:true, minLen:10, model:'비가 내렸다. 그래서 나는 우산을 썼다.', points:'‘그래서’+앞 일의 결과' };
const Q_SVO = { cat:'write', text:'주어·목적어·서술어를 모두 갖춘 문장을 써 보자. (누가+무엇을+어찌하다)',
  needObject:true, needEnding:true, minLen:7, model:'동생이 우유를 마신다.', points:'주어+목적어(을/를)+서술어' };
const Q_REASON = { cat:'write', text:'‘나는 책 읽기를 좋아한다.’ 그 까닭을 ‘왜냐하면 ~ 때문이다.’ 모양으로 써 보자.',
  must:['왜냐하면','때문'], needEnding:true, minLen:13, model:'왜냐하면 재미있는 이야기를 많이 알 수 있기 때문이다.', points:'‘왜냐하면’+‘때문이다’' };

const CASES = [
  { name:'높임말 — 조건 모두 충족',        q:Q_HONOR,  answer:'할머니께서 진지를 드신다.',                  expect:true  },
  { name:'높임말 — 높임 안 됨(께서·진지 X)', q:Q_HONOR,  answer:'할머니가 밥을 먹는다.',                       expect:false },
  { name:'인과 — 그래서로 결과 연결',       q:Q_CAUSE,  answer:'비가 내렸다. 그래서 나는 우산을 썼다.',        expect:true  },
  { name:'인과 — 그래서 없고 무관한 문장',   q:Q_CAUSE,  answer:'하늘이 아주 맑았다.',                         expect:false },
  { name:'주술목 — 목적어 갖춘 완전문장',    q:Q_SVO,    answer:'동생이 우유를 마신다.',                       expect:true  },
  { name:'주술목 — 목적어(을/를) 없음',      q:Q_SVO,    answer:'동생이 잔다.',                               expect:false },
  { name:'까닭 — 왜냐하면~때문이다',        q:Q_REASON, answer:'왜냐하면 재미있는 이야기를 많이 알 수 있기 때문이다.', expect:true  },
  { name:'까닭 — 형식·길이 모두 미흡',       q:Q_REASON, answer:'그냥 좋다.',                                 expect:false },
];

async function grade(c) {
  const r = await fetch(URL, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ answer: c.answer, question: c.q }),
  });
  if (!r.ok) throw new Error('http-' + r.status);
  return r.json();
}

const icon = b => b ? '✅' : '❌';
let probe;
try { probe = await grade(CASES[0]); }
catch (e) {
  const msg = (e && e.cause && e.cause.code) || e.message;
  console.log(`⏭️  SKIP — /grade 응답 없음 (${msg}). 'node server.mjs'(키 포함)를 먼저 띄우세요.`);
  process.exit(0);
}
if (probe && probe.fallback) {
  console.log('⏭️  SKIP — /grade 가 폴백(fallback) 응답. ANTHROPIC_API_KEY 없이는 AI 채점이 꺼져 골든셋 측정 불가.');
  process.exit(0);
}

console.log(`🧪 서술형 채점 골든셋 — ${CASES.length}건 (${URL})\n`);
let pass = 0, miss = 0;
for (const c of CASES) {
  let got;
  try { got = await grade(c); } catch (e) { miss++; console.log(`❌ ${c.name}: 요청 실패 ${e.message}`); continue; }
  const ok = (!!got.pass) === c.expect;
  if (ok) pass++; else miss++;
  console.log(`${icon(ok)} ${c.name}\n     기대 pass=${c.expect} · 실제 pass=${!!got.pass}${ok ? '' : '  ← 불일치'}`);
  console.log(`     피드백: ${String(got.feedback || '').slice(0, 80)}`);
}
console.log('\n' + '─'.repeat(56));
console.log(`일치 ${pass} / ${CASES.length}  ·  불일치 ${miss}  (정확도 ${Math.round(pass / CASES.length * 100)}%)`);
process.exit(miss > 0 ? 1 : 0);
