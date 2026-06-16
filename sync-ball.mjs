#!/usr/bin/env node
// sync-ball.mjs — 몬스터볼 등급별 포획 확률(전투 단위 A안) 엔진 기능을 4게임에 동일 반영.
// 변경/신규 6개 엔진 함수를 캐논 텍스트로 정의하고, 각 *-catch.html의 인라인 엔진에 upsert.
// 데이터 레이어는 안 건드린다(엔진이 아는 game.hearts/combo만 읽음). 멱등(여러 번 돌려도 동일).
import { readFileSync, writeFileSync } from 'node:fs';

const TARGETS = ['pokemon-math-catch.html', 'social-4-1-catch.html', 'english-4-catch.html', 'korean-4-catch.html'];

// ── 캐논 엔진 함수 (4게임 byte-동일로 들어감) ──
const FNS = {
pickBall:
`function pickBall() {
    const h = game.hearts, bonus = game.ballBonus || 0;
    let ball;
    if (game.struggled || h <= 1) ball = { name: '몬스터볼', rate: 0.60 };
    else if (h === 2)             ball = { name: '슈퍼볼', rate: 0.80 };
    else                          ball = (game.combo >= 5) ? { name: '마스터볼', rate: 1.00 } : { name: '하이퍼볼', rate: 0.95 };
    if (ball.name !== '마스터볼' && game.enemy && (game.enemy.shiny || game.enemy.tera || game.enemy.raid))
        ball.rate = Math.max(0.4, ball.rate - 0.2); // 희귀 개체는 더 어렵게 — 좋은 볼이 빛남
    ball.rate = Math.min(1, ball.rate + bonus);     // 빗나갈수록 살짝↑ (좌절 방지 pity)
    return ball;
}`,
breakOut:
`function breakOut(shakes) {
    game.phase = 'catchReady';
    playSound('wrong');
    $('thrownBall').className = 'thrown-ball';
    const sprite = $('enemySprite');
    sprite.classList.remove('captured'); sprite.classList.add('appear');
    setTimeout(() => sprite.className = 'enemy-sprite idle' + (game.enemy.tera ? ' tera' : '') + (game.enemy.raid ? ' vmax' : ''), 500);
    if (game.enemy.tera) $('teraJewel').style.display = 'block';
    game.ballBonus = (game.ballBonus || 0) + 0.08; // 다음 시도는 살짝 더 잘 잡힘
    const near = shakes >= 2 ? \`흔들흔들 \${shakes}번! 거의 잡을 뻔했는데\` : '아쉽다';
    setDialog(\`앗! \${near}… <span class="em">\${game.enemy.name}</span>\${ga(game.enemy.name)} 빠져나왔다!\`);
    const ball = pickBall(); game.ball = ball;
    setTimeout(() => {
        $('battleActions').innerHTML = \`
            <button class="pixel-btn red" onclick="throwBall()" style="font-size:1.05rem;">&#x26BE; \${ball.name} 다시 던지기!</button>
            <button class="pixel-btn" onclick="flee()">도망가기</button>\`;
    }, 700);
}`,
readyCatch:
`function readyCatch() {
    game.phase = 'catchReady';
    const ball = pickBall(); game.ball = ball;
    $('questionArea').innerHTML = '';
    $('hintLine').className = 'hint-line';
    setDialog(\`잘 싸웠어! <span class="em">\${game.enemy.name}</span>\${ga(game.enemy.name)} 지쳤다 — <b>\${ball.name}</b>(으)로 잡아 보자!\`);
    $('battleActions').innerHTML = \`
        <button class="pixel-btn red" onclick="throwBall()" style="font-size:1.05rem;">&#x26BE; \${ball.name} 던지기!</button>\`;
}`,
throwBall:
`function throwBall() {
    if (game.phase !== 'catchReady') return;
    game.phase = 'throwing';
    const ball = game.ball || { name: '몬스터볼', rate: 0.6 };
    $('battleActions').innerHTML = '';
    setDialog(\`\${ball.name}을(를) 던졌다!\`);
    playSound('throw');
    const caught = Math.random() < ball.rate;
    const shakeTarget = caught ? 3 : 1 + Math.floor(Math.random() * 2); // 잡으면 3번, 빗나가면 1~2번

    const ballEl = $('thrownBall');
    ballEl.className = 'thrown-ball flying';
    setTimeout(() => {
        const sprite = $('enemySprite');
        sprite.classList.remove('idle'); sprite.classList.add('captured');
        $('teraJewel').style.display = 'none';
        ballEl.className = 'thrown-ball landed';
    }, 680);

    let shakes = 0;
    const shakeInterval = setInterval(() => {
        shakes++;
        const el = $('thrownBall');
        el.classList.remove('shaking'); void el.offsetWidth; el.classList.add('shaking');
        playSound('shake');
        setDialog('흔들흔들' + '...'.repeat(shakes));
        if (shakes >= shakeTarget) {
            clearInterval(shakeInterval);
            if (caught) setTimeout(catchSuccess, 800);
            else setTimeout(() => breakOut(shakes), 600);
        }
    }, 900);
}`,
retryBattle:
`function retryBattle() {
    if (game.phase !== 'rest') return;
    game.hearts = 3;
    game.missStreak = 0;
    game.struggled = true; // 재도전 = 이번 포켓몬은 몬스터볼
    game.phase = 'resolving';
    updateBattleUI();
    playSound('encounter');
    const dmg = game.enemy.maxHp - game.enemy.hp;
    setDialog(dmg > 0
        ? \`좋아, 다시 가보자! 지금까지 깎은 HP \${dmg}은 <b>그대로</b>야. 조금만 더!\`
        : \`좋아, 하트가 가득 찼다! 다시 가보자!\`);
    setTimeout(nextQuestion, 1100);
}`,
goMap:
`function goMap() {
    game.struggled = false; game.ballBonus = 0; // 전투 사이 볼 등급 리셋 (다음 포켓몬은 몬스터볼부터)
    endMega(); // 메가 진화는 배틀이 끝나면 해제 (콤보는 유지)
    updateMapUI();
    showScreen('mapScreen');
}`,
};

// ── 문자열/주석 인지 중괄호 매칭으로 function NAME(...){...} 스팬 찾기 (extract.mjs와 동일 원리) ──
function fnSpan(c, name) {
  const m = new RegExp(`function\\s+${name}\\s*\\(`).exec(c);
  if (!m) return null;
  let i = c.indexOf('{', m.index), depth = 0;
  if (i < 0) return null;
  for (; i < c.length; i++) {
    const ch = c[i];
    if (ch === '/' && c[i + 1] === '/') { i = c.indexOf('\n', i); if (i < 0) i = c.length; continue; }
    if (ch === '/' && c[i + 1] === '*') { i = c.indexOf('*/', i + 2); i = i < 0 ? c.length : i + 1; continue; }
    if (ch === "'" || ch === '"' || ch === '`') { // 문자열/템플릿 스킵 (단순: 다음 같은 따옴표까지, \ 이스케이프)
      const q = ch; i++;
      for (; i < c.length; i++) { if (c[i] === '\\') { i++; continue; } if (c[i] === q) break; }
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') { depth--; if (depth === 0) return [m.index, i + 1]; }
  }
  return null;
}

const ORDER = ['pickBall', 'breakOut', 'readyCatch', 'throwBall', 'retryBattle', 'goMap'];
let totalReplaced = 0, totalInserted = 0;
for (const file of [...TARGETS, 'engine.js']) {
  let code = readFileSync(file, 'utf8');
  let rep = 0, ins = 0;
  for (const name of ORDER) {
    const span = fnSpan(code, name);
    if (span) { code = code.slice(0, span[0]) + FNS[name] + code.slice(span[1]); rep++; }
    else { // 없으면 readyCatch 정의 앞에 삽입 (함수 hoist라 순서 무관)
      const anchor = /function\s+readyCatch\s*\(/.exec(code);
      if (!anchor) { console.error(`✗ ${file}: readyCatch 앵커 없음`); process.exit(1); }
      code = code.slice(0, anchor.index) + FNS[name] + '\n\n' + code.slice(anchor.index); ins++;
    }
  }
  writeFileSync(file, code);
  console.log(`${file}: 교체 ${rep} · 삽입 ${ins}`);
  totalReplaced += rep; totalInserted += ins;
}
console.log(`\n완료 — 총 교체 ${totalReplaced} · 삽입 ${totalInserted} (파일 ${TARGETS.length + 1}개)`);
