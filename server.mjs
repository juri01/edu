#!/usr/bin/env node
// server.mjs — 캐치 게임 로컬 우선 서버 (의존성 없음, 집 PC 전용)
//
// 역할:
//   1) 정적 서빙 — 폴더의 *.html / *.js / *.css / 이미지를 http://localhost 로 제공
//      → 멀티파일(engine.js + data-*.js) 게임이 깔끔히 로드되고, 동일 origin이라
//        dashboard 가 4게임 localStorage 를 직접 읽을 수 있다.
//   2) POST /grade — 서술형(논술) 실시간 AI 채점 (키를 서버가 쥠). 지금은 스텁(501)
//      → 게임은 서버 없거나 /grade 미구현이면 객관조건 폴백으로 무중단.
//
// 보안: 127.0.0.1 만 바인드(외부 노출 없음), 경로 탈출 차단, 키·아이 글은 이 PC에 머묾.
// 실행: node server.mjs   (포트: env PORT 또는 8787)

import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, normalize, extname } from 'node:path';

const ROOT = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 4733; // 흔치 않은 포트 (충돌 시 자동 +1 재시도)
const HOST = '127.0.0.1';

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
<p><small>로컬 우선 아키텍처. 서술형 AI 채점은 <code>POST /grade</code>(준비 중).
대시보드는 곧 <code>/dashboard.html</code>.</small></p>`;
}

async function readGradeBody(req) {
  const chunks = [];
  for await (const c of req) chunks.push(c);
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); }
  catch { return null; }
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost'); // pathname 만 사용

    // ── 서술형 채점 엔드포인트 (스텁) ──
    if (url.pathname === '/grade') {
      if (req.method !== 'POST') return send(res, 405, 'POST only');
      const body = await readGradeBody(req);
      if (!body) return send(res, 400, 'invalid JSON');
      // TODO: Claude API(claude-sonnet-4-6/haiku-4-5)로 [4국03] 성취기준+모범답안 기반 채점.
      //       키는 env ANTHROPIC_API_KEY. 지금은 미구현 → 게임이 객관조건 폴백 사용.
      return send(res, 501, JSON.stringify({ error: 'grade-not-implemented', fallback: true }),
        MIME['.json']);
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
    res.writeHead(200, { 'Content-Type': type });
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
  });
}
listen(PORT, 10);
