#!/usr/bin/env node
// server.mjs — 캐치 게임 로컬 우선 서버 (의존성 없음, 집 PC 전용)
//
// 역할:
//   1) 정적 서빙 — 폴더의 *.html / *.js / *.css / 이미지를 http://localhost 로 제공
//      → 멀티파일(engine.js + data-*.js) 게임이 깔끔히 로드되고, 동일 origin이라
//        dashboard 가 4게임 localStorage 를 직접 읽을 수 있다.
//   2) POST /grade — 서술형(논술) 실시간 AI 채점 (키를 서버가 쥠, env ANTHROPIC_API_KEY).
//      Messages API([4국03]+모범답안)로 {pass,feedback} 반환. 키 없거나 오류면 {fallback:true}
//      → 게임은 서버 없거나 폴백 신호면 객관조건(글자수·핵심어·종결·목적어)으로 무중단.
//   3) /backup — 진행 데이터(localStorage) 자동 백업. POST: 받은 덤프를 backups/backup-YYYY-MM-DD.json
//      으로 집 PC 디스크에 일자별 저장(캐시 삭제와 무관). GET: 최신 백업 반환(원클릭 복원용).
//      대시보드가 열릴 때 자동 POST. 데이터는 이 PC에만 머묾.
//
// 보안: 127.0.0.1 만 바인드(외부 노출 없음), 경로 탈출 차단, 키·아이 글은 이 PC에 머묾.
// 실행: node server.mjs (= npm start, 127.0.0.1:4733)  ·  LAN+8080: npm run serve (HOST=0.0.0.0 PORT=8080)
//      포트는 env PORT(기본 4733). 다른 기기 접속·자동 백업·AI 채점은 npm run serve 또는 HOST=0.0.0.0 지정.

import { createServer } from 'node:http';
import { readFile, writeFile, mkdir, readdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4733; // 흔치 않은 포트 (충돌 시 자동 +1 재시도)
// 기본은 localhost만(외부 노출 없음). 아이가 다른 기기에서 맥미니 LAN IP로 접속하면
// HOST=0.0.0.0 node server.mjs 로 LAN 노출(주의: 같은 네트워크의 다른 기기가 /grade·키 사용 가능).
const HOST = process.env.HOST || '127.0.0.1';

// 서술형 AI 채점 설정 — 키는 이 PC에만(env). 의존성 0 유지를 위해 SDK 대신 내장 fetch 사용.
const API_KEY = process.env.ANTHROPIC_API_KEY;            // 없으면 /grade 는 폴백 응답 → 게임이 객관조건 채점
const GRADE_MODEL = process.env.GRADE_MODEL || 'claude-haiku-4-5'; // 초4 짧은 문장·실시간이라 Haiku 4.5. 더 풍부한 피드백 원하면 GRADE_MODEL=claude-opus-4-8
const GRADE_TIMEOUT_MS = 9000;
// 부모 대시보드 보호 — 설정 시 /dashboard.html 에 Basic 인증(아이 접근·보상 조작 차단). 미설정 시 공개(기존 동작).
// 예: DASH_PASSWORD=우리집비번 node server.mjs  (LAN 노출 HOST=0.0.0.0 일 때 특히 권장)
const DASH_PASSWORD = process.env.DASH_PASSWORD;
// Basic 인증 검사 — username 무시, password만 비교(부모가 외우기 쉬운 한 단어면 충분, 위협=어린 자녀).
function dashAuthed(req) {
  const m = String(req.headers['authorization'] || '').match(/^Basic\s+(.+)$/i);
  if (!m) return false;
  let decoded = '';
  try { decoded = Buffer.from(m[1], 'base64').toString('utf8'); } catch { return false; }
  return decoded.slice(decoded.indexOf(':') + 1) === DASH_PASSWORD;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.webp': 'image/webp',
  '.ico': 'image/x-icon', '.woff2': 'font/woff2',
};

const GAMES = [
  ['pokemon-math-catch.html', '수학'],
  ['social-4-1-catch.html', '사회'],
  ['english-4-catch.html', '영어'],
  ['korean-4-catch.html', '국어'],
];

const send = (res, code, body, type = 'text/plain; charset=utf-8') => {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
};

function indexPage() {
  const links = GAMES.map(([f, n]) => `<li><a href="/${f}">${n} — ${f}</a></li>`).join('');
  return `<!doctype html><meta charset="utf-8"><title>캐치 게임 (로컬)</title>
<style>body{font:16px/1.6 system-ui;max-width:560px;margin:48px auto;padding:0 16px}
h1{font-size:20px}a{color:#2563eb}li{margin:.3em 0}small{color:#777}</style>
<h1>🎮 캐치 게임 — 로컬 서버</h1><ul>${links}</ul>
<p><small>로컬 우선 아키텍처. 서술형 AI 채점: <code>POST /grade</code> (${API_KEY ? '활성 · ' + GRADE_MODEL : '키 없음 → 객관조건 폴백'}).
부모 대시보드: <a href="/dashboard.html">/dashboard.html</a> (${DASH_PASSWORD ? '🔒 비밀번호 보호' : '공개 — DASH_PASSWORD 설정 시 잠금'}).</small></p>`;
}

async function readGradeBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); }
  catch { return null; }
}

// 서술형(국어 쓰기 [4국03]) AI 채점 — Messages API 직접 호출(raw fetch, 의존성 0).
// 입력: { answer, question:{ text, model(모범답안), points, must:[], needObject, needEnding, minLen, cat } }
// 반환: { pass:boolean, feedback:string } (구조화 출력으로 보장). 실패 시 throw → 호출부가 폴백.
const stripTags = s => String(s || '').replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/gi, ' ').trim();

async function gradeWrite(body) {
  const answer = String(body && body.answer || '').trim();
  if (!answer) throw new Error('empty-answer');
  const q = (body && body.question) || {};
  const cond = [
    q.must && q.must.length ? `핵심 낱말: ${q.must.join(', ')}` : null,
    q.needEnding ? '문장을 ~다/~요로 끝맺기' : null,
    q.needObject ? '목적어(을/를) 넣기' : null,
    q.minLen ? `최소 ${q.minLen}자` : null,
  ].filter(Boolean).join(' · ') || '(특별한 형식 조건 없음)';

  const system =
    '너는 초등학교 4학년 국어 "쓰기" 담당 선생님이다. 2022 개정 성취기준 [4국03](자신의 생각을 문장으로 표현하기)에 따라 ' +
    '아이가 쓴 한두 문장 답을 채점한다. 정확히 모범답안과 같을 필요는 없고, 같은 취지로 조건을 갖추고 의미가 통하면 통과(pass=true)다. ' +
    '형식 조건(핵심 낱말·끝맺기·목적어·글자수)뿐 아니라 의미가 자연스러운지도 본다. ' +
    '태도: 초4 눈높이로 따뜻하고 구체적으로, 절대 기죽이지 않는다. 통과면 무엇을 잘했는지, 미흡하면 한 가지만 더하면 좋은지 부드럽게 짚는다. ' +
    'feedback은 한국어 1~2문장으로 아이에게 직접 말하듯 쓴다.';
  const user =
    `[문제] ${stripTags(q.text)}\n` +
    `[조건] ${cond}\n` +
    (q.model ? `[모범답안 예시] ${stripTags(q.model)}\n` : '') +
    (q.points ? `[채점 포인트] ${stripTags(q.points)}\n` : '') +
    `\n[아이가 쓴 답]\n${answer}`;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), GRADE_TIMEOUT_MS);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: GRADE_MODEL,
        max_tokens: 400,
        system,
        messages: [{ role: 'user', content: user }],
        // 구조화 출력 — 응답을 {pass, feedback} JSON으로 강제
        output_config: {
          format: {
            type: 'json_schema',
            schema: {
              type: 'object',
              properties: {
                pass: { type: 'boolean' },
                feedback: { type: 'string' },
              },
              required: ['pass', 'feedback'],
              additionalProperties: false,
            },
          },
        },
      }),
      signal: ctrl.signal,
    });
    if (!r.ok) throw new Error('api-' + r.status);
    const data = await r.json();
    if (data.stop_reason === 'refusal') throw new Error('refusal');
    const text = (data.content || []).find(b => b.type === 'text');
    if (!text || !text.text) throw new Error('no-text');
    const parsed = JSON.parse(text.text); // 구조화 출력이라 유효 JSON 보장
    return { pass: !!parsed.pass, feedback: String(parsed.feedback || '') };
  } finally {
    clearTimeout(timer);
  }
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost'); // pathname 만 사용

    // 부모 대시보드 잠금 — DASH_PASSWORD 설정 시 /dashboard.html 만 Basic 인증(게임·/grade·/backup 무영향).
    if (DASH_PASSWORD && url.pathname === '/dashboard.html' && !dashAuthed(req)) {
      res.writeHead(401, { 'WWW-Authenticate': 'Basic realm="부모 대시보드", charset="UTF-8"',
        'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end('부모용 화면입니다 — 비밀번호가 필요해요.');
    }

    // ── 서술형 채점 엔드포인트 ([4국03] AI 채점, 키는 서버 보관) ──
    if (url.pathname === '/grade') {
      if (req.method !== 'POST') return send(res, 405, 'POST only');
      const body = await readGradeBody(req);
      if (!body) return send(res, 400, 'invalid JSON');
      // 키 없으면 폴백 신호 → 게임이 객관조건(글자수·핵심어·종결·목적어)으로 무중단 채점
      if (!API_KEY) return send(res, 200, JSON.stringify({ fallback: true, reason: 'no-key' }), MIME['.json']);
      try {
        const result = await gradeWrite(body);
        return send(res, 200, JSON.stringify({ ...result, by: 'ai', model: GRADE_MODEL }), MIME['.json']);
      } catch (e) {
        // 타임아웃·API 오류·거부 등 → 폴백(게임 무중단). 아이 글·키는 외부로 안 나감(이 호출 외).
        return send(res, 200, JSON.stringify({ fallback: true, reason: String(e && e.message || e) }), MIME['.json']);
      }
    }

    // ── 진행 데이터 백업/복원 (집 PC 디스크에 일자별 스냅샷) ──
    if (url.pathname === '/backup') {
      const dir = join(ROOT, 'backups');
      if (req.method === 'POST') {
        const body = await readGradeBody(req); // 제네릭 JSON 바디 리더(이름만 grade)
        if (!body || typeof body.data !== 'object' || !body.data || !Object.keys(body.data).length)
          return send(res, 400, JSON.stringify({ ok: false, reason: 'empty' }), MIME['.json']);
        const d = new Date();
        const ymd = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const file = `backup-${ymd}.json`; // 일자별 — 같은 날은 덮어쓰되 과거 일자는 보존
        const payload = { app: 'edu-catch-games', version: 1, savedAt: d.toISOString(), exportedAt: body.exportedAt || null, data: body.data };
        try {
          await mkdir(dir, { recursive: true });
          await writeFile(join(dir, file), JSON.stringify(payload));
          return send(res, 200, JSON.stringify({ ok: true, file, keys: Object.keys(body.data).length }), MIME['.json']);
        } catch (e) { return send(res, 500, JSON.stringify({ ok: false, error: String(e && e.message || e) }), MIME['.json']); }
      }
      if (req.method === 'GET') {
        try {
          const files = (await readdir(dir)).filter(f => /^backup-\d{4}-\d{2}-\d{2}\.json$/.test(f)).sort();
          if (!files.length) return send(res, 404, JSON.stringify({ ok: false, reason: 'no-backup' }), MIME['.json']);
          return send(res, 200, await readFile(join(dir, files[files.length - 1]), 'utf8'), MIME['.json']);
        } catch { return send(res, 404, JSON.stringify({ ok: false, reason: 'no-backup' }), MIME['.json']); }
      }
      return send(res, 405, 'POST or GET');
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, 'GET only');

    // ── 정적 서빙 ──
    let rel = decodeURIComponent(url.pathname);
    if (rel === '/') return send(res, 200, indexPage(), MIME['.html']);
    const path = normalize(join(ROOT, rel));
    if (!path.startsWith(ROOT)) return send(res, 403, 'forbidden'); // 경로 탈출 차단

    let info;
    try { info = await stat(path); } catch { return send(res, 404, 'not found'); }
    if (info.isDirectory()) return send(res, 403, 'no directory listing');

    const type = MIME[extname(path).toLowerCase()] || 'application/octet-stream';
    const data = await readFile(path);
    // no-store: 로컬 서버라 캐시 이득이 없고, engine.js↔data-*.js 버전 불일치(부분 새로고침 시
    // 새 engine + 옛 data) 가 save()·동작을 깨뜨리는 걸 막는다. 항상 현재 파일을 함께 로드.
    res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'no-store' });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (e) {
    send(res, 500, 'server error: ' + e.message);
  }
});

function listen(port, attemptsLeft) {
  server.once('error', (e) => {
    if (e.code === 'EADDRINUSE' && attemptsLeft > 0) {
      console.warn(`포트 ${port} 사용 중 — ${port + 1} 시도`);
      listen(port + 1, attemptsLeft - 1);
    } else {
      console.error('서버 시작 실패:', e.message);
      process.exit(1);
    }
  });
  server.listen(port, HOST, () => {
    console.log(`▶ 캐치 게임 로컬 서버: http://${HOST}:${port}/`);
    for (const [f, n] of GAMES) console.log(`   ${n}: http://${HOST}:${port}/${f}`);
    console.log(`   부모 대시보드: http://${HOST}:${port}/dashboard.html ${DASH_PASSWORD ? '(🔒 비밀번호 보호 켜짐)' : '(공개 — DASH_PASSWORD 설정 시 잠금)'}`);
  });
}
listen(PORT, 10);
