#!/usr/bin/env node
// smoke.mjs — 멀티파일 게임(engine.js + data-<key>.js)의 런타임 로드 스모크.
// DOM/Web API를 재귀 Proxy로 셸 처리해 DOM 없이 로드+init까지 실행, throw 여부 확인.
// 사용: node smoke.mjs <key>   (예: node smoke.mjs english → engine.js + data-english.js)
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const key = process.argv[2];
if (!key) { console.error('사용: node smoke.mjs <key>'); process.exit(1); }
const engine = readFileSync('engine.js', 'utf8');
const data = readFileSync(`data-${key}.js`, 'utf8');

const el = new Proxy(function(){}, {
  get: (t, p) => ['style','classList'].includes(p) ? el
    : p === 'length' ? 0 : p === 'value' ? '' : p === 'textContent' ? ''
    : p === 'offsetLeft' || p === 'offsetTop' ? 0 : el,
  apply: () => el, set: () => true, construct: () => el,
});
const doc = { getElementById:()=>el, querySelector:()=>el, querySelectorAll:()=>[], createElement:()=>el, body:el, addEventListener:()=>{}, documentElement:el };
const sb = {
  Math, JSON, Date, Number, String, Array, Object, parseInt, parseFloat, isNaN, RegExp, Set, Map,
  document: doc, window: {}, navigator: {}, console: { log(){}, warn(){}, error(){} },
  setTimeout: () => 0, clearTimeout: () => {}, setInterval: () => 0, clearInterval: () => {},
  localStorage: { getItem: () => null, setItem(){}, removeItem(){} },
  AudioContext: function(){ return el; }, webkitAudioContext: function(){ return el; }, Audio: function(){ return el; },
  requestAnimationFrame: () => 0, getComputedStyle: () => el,
  speechSynthesis: { speak(){}, cancel(){}, getVoices: () => [] }, SpeechSynthesisUtterance: function(){ return el; },
  alert: () => {}, prompt: () => '', confirm: () => true,
};
sb.globalThis = sb; sb.self = sb;
const ctx = vm.createContext(sb);
try {
  new vm.Script(engine + '\n' + data, { filename: `${key}-bundle` }).runInContext(ctx, { timeout: 8000 });
  console.log(`✅ ${key}: 로드+init throw 없음`);
} catch (e) {
  console.log(`❌ ${key}: ${e.message}`); process.exit(1);
}
// 크로스파일 결선: engine 함수가 data 전역 참조하며 호출되나
let bad = 0;
for (const fn of ['updateMapUI','goTitle','goMap','showScreen','renderDex','dexTotal','checkDaily']) {
  try { ctx[fn]?.(); } catch (e) { console.log(`  ❌ ${fn}(): ${e.message}`); bad++; }
}
console.log(bad ? `  (결선 ${bad}건 실패)` : '  결선 OK (engine→data 전역 참조 정상)');
process.exit(bad ? 1 : 0);
