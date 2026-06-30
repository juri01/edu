// engine.js — 캐치 게임 공유 엔진 (4게임 공통, 단일 소스). 2026-06-16 멀티파일 전환 완료.
// 4게임(*-catch.html)이 <script src="engine.js">로 이 한 벌을 함께 로드한다 — 엔진 수정은 여기 한 곳만.
// 데이터/생성기/과목 훅/상태는 각 data-<과목>.js. 로드 순서: engine.js → data-*.js.
// 과목 무관 엔진계층 값/저장은 여기 단일 소스. data는 저장 키 프리픽스 STORE만 제공한다.

// ── 엔진계층 상수 (4게임 공통 — 단일 소스) ──
const SPRITE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';
const SHINY_SPRITE = SPRITE.replace('/pokemon/', '/pokemon/shiny/');
const BACK_SPRITE = SPRITE + 'back/'; // 배틀에서 '내 포켓몬'의 뒷모습 (없는 세대는 앞모습 좌우반전 폴백)
const DAILY_TARGET = 12;    // 하루 미션 정답 목표
// 본편식 도망 — 볼 등급별 '빗나갈 때 도망갈' 확률(일반 야생만 적용). 좋은 볼=잘 싸움 → 덜 도망.
const FLEE_ON_MISS = { '몬스터볼': 0.55, '슈퍼볼': 0.45, '하이퍼볼': 0.30, '마스터볼': 0 };
// 간격 반복(Leitner) — 유형(cat)별 복습 박스. 값=박스별 '다음 복습까지 일수'. 틀리거나 약한 유형이
// 여러 날에 걸쳐 다시 출제되도록 스케줄(여러 날 분산 학습). 첫 시도 정답이면 박스↑(간격↑), 아니면 박스0.
const REVIEW_INTERVALS = [1, 2, 4, 8, 16];
// 적응 난이도 — 최근 N문제(첫 시도 정답률)로 명목 티어를 ±1 미세 조정(ZPD). 일반 야생만, 테라/레이드는 명목 유지.
const RECENT_WINDOW = 6;
// 유창성(자동화) — 기초-연산 유형(data FLUENCY_CATS)은 이 시간(ms) 안에 맞혀야 '자동화'로 보고 복습 박스 승급.
// 느린 정답은 승급 보류(자동화될 때까지 더 자주 복습). 무압박: 타이머·페널티·하트 차감 없음, 긍정 ⚡ 피드백만.
const FLUENCY_MS = 8000;

// 공식 메가/원시 폼 (PokeAPI). 베이스 전국번호 → [{s:스프라이트id, n:한글명}].
// 메가는 '상태 변신'이라 도감 칸(전국번호)을 안 늘리고, 베이스 종을 잡으면 확대 보기에서 변신 폼으로만 본다.
// 게임 풀에 실제 등장하는 베이스 종만 수록(4게임 교차 확인).
const MEGA = {
    3:[{s:10033,n:'메가 이상해꽃'}], 6:[{s:10034,n:'메가 리자몽 X'},{s:10035,n:'메가 리자몽 Y'}],
    9:[{s:10036,n:'메가 거북왕'}], 65:[{s:10037,n:'메가 후딘'}], 115:[{s:10039,n:'메가 캥카'}],
    130:[{s:10041,n:'메가 갸라도스'}], 142:[{s:10042,n:'메가 프테라'}],
    150:[{s:10043,n:'메가 뮤츠 X'},{s:10044,n:'메가 뮤츠 Y'}],
    208:[{s:10072,n:'메가 강철톤'}], 248:[{s:10049,n:'메가 마기라스'}],
    282:[{s:10051,n:'메가 가디안'}], 303:[{s:10052,n:'메가 입치트'}], 306:[{s:10053,n:'메가 보스로라'}],
    308:[{s:10054,n:'메가 요가램'}], 310:[{s:10055,n:'메가 썬더볼트'}], 323:[{s:10087,n:'메가 폭타'}],
    359:[{s:10057,n:'메가 앱솔'}], 380:[{s:10062,n:'메가 라티아스'}], 381:[{s:10063,n:'메가 라티오스'}],
    384:[{s:10079,n:'메가 레쿠쟈'}], 445:[{s:10058,n:'메가 한카리아스'}], 448:[{s:10059,n:'메가 루카리오'}],
};

// ── 파트너 포켓몬 (외형만) ──
// 아이가 도감(확대 보기)에서 잡은 포켓몬을 골라 '함께 모험'. 배틀의 내 스프라이트·트레이너 카드·브리핑/원리 노트에 반영.
// 게임 밸런스(전투 수치·난이도·포획)는 무변 — 순수 외형. 저장은 과목별 키(STORE+'partner'), 기본 25(피카츄).
function partnerId() {
    const v = parseInt(localStorage.getItem(STORE + 'partner'), 10);
    return (v > 0) ? v : 25;
}
// 전국번호 → 한글명: 풀(잡은 종)·레이드 보스·진화 결과명 순으로 조회, 없으면 폴백(25는 피카츄).
function nameOf(id) {
    if (id === 25) return '피카츄';
    if (typeof AREAS !== 'undefined') for (const area of Object.values(AREAS)) for (const p of area.pool) if (p.id === id) return p.name;
    if (typeof RAIDS !== 'undefined') for (const b of Object.values(RAIDS)) if (b.id === id) return b.name;
    if (typeof EVOLVE !== 'undefined') for (const k in EVOLVE) if (EVOLVE[k].to === id) return EVOLVE[k].name;
    return '파트너';
}
// 배틀 내 스프라이트를 파트너 뒷모습으로. 뒷모습이 없으면(404) 앞모습 + 좌우반전 폴백.
function applyPartnerSprite() {
    const el = $('playerSprite'); if (!el) return;
    const id = partnerId();
    el.classList.remove('mirror');
    el.onerror = function () { el.onerror = null; el.src = SPRITE + id + '.png'; el.classList.add('mirror'); };
    el.src = BACK_SPRITE + id + '.png';
    el.alt = '내 ' + nameOf(id);
}
// 파트너 교체 — 저장 후 현재 화면 외형 갱신(배틀 스프라이트·확대 보기 버튼 상태) + 격려 토스트.
function setPartner(id) {
    try { localStorage.setItem(STORE + 'partner', String(id)); } catch (e) {}
    applyPartnerSprite();
    if (typeof _zoomCtx !== 'undefined' && _zoomCtx) renderZoom(-1); // 확대 보기에 '현재 파트너' 배지 반영
    toast(`🤝 이제 <b>${nameOf(id)}</b>와 함께 모험!`);
}

// 진행 저장 — 키 프리픽스(STORE)만 과목별 data가 정의한다(예: 'pokemath-').
function save() {
    try {
        localStorage.setItem(STORE + 'dex', JSON.stringify([...game.caught]));
        localStorage.setItem(STORE + 'briefed', JSON.stringify([...game.briefed]));
        localStorage.setItem(STORE + 'tera', JSON.stringify([...game.teraSet]));
        localStorage.setItem(STORE + 'vmax', JSON.stringify([...game.vmaxCleared]));
        localStorage.setItem(STORE + 'stats', JSON.stringify(game.stats));
        localStorage.setItem(STORE + 'shiny', JSON.stringify([...game.shinySet]));
        localStorage.setItem(STORE + 'normal', JSON.stringify([...game.normalSet]));
        localStorage.setItem(STORE + 'evolved', JSON.stringify([...game.evolvedSet]));
        localStorage.setItem(STORE + 'dust', String(game.dust));
        localStorage.setItem(STORE + 'daily', JSON.stringify(game.daily));
        localStorage.setItem(STORE + 'review', JSON.stringify(reviewState())); // 간격 반복 스케줄(reviewState가 지연 로드 → 클로버 방지)
        localStorage.setItem(STORE + 'tierStats', JSON.stringify(tierStatsState())); // 난이도별 정답률(지연 로드)
        localStorage.setItem(STORE + 'recent', JSON.stringify(recentState())); // 적응 난이도 윈도(세션 간 유지)
        localStorage.setItem(STORE + 'wordrev', JSON.stringify(wordReviewState())); // 단어 단위 간격 반복(지연 로드 → 클로버 방지)
    } catch (e) {}
}

function activateMega() {
    game.mega = true;
    $('playerSprite').classList.add('mega');
    playSound('mega');
    toast('&#x2728; 피카츄가 <b>메가 진화</b>했다! &#x2728;<br><span style="font-size:0.85rem; font-weight:500;">다음 공격부터 데미지 2!</span>');
}

function beep(freqs, dur, type) {
    if (!audioCtx) return;
    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type || 'square';
        osc.connect(gain); gain.connect(audioCtx.destination);
        gain.gain.value = 0.07;
        const step = dur / freqs.length;
        freqs.forEach((f, i) => osc.frequency.setValueAtTime(f, audioCtx.currentTime + i * step));
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + dur);
    } catch (e) {}
}

function breakOut(shakes) {
    game.phase = 'catchReady';
    playSound('wrong');
    $('thrownBall').className = 'thrown-ball';
    const sprite = $('enemySprite');
    sprite.classList.remove('captured'); sprite.classList.add('appear');
    setTimeout(() => sprite.className = 'enemy-sprite idle' + (game.enemy.tera ? ' tera' : '') + (game.enemy.raid ? ' vmax' : ''), 500);
    if (game.enemy.tera) $('teraJewel').style.display = 'block';
    // 본편식 도망 — 귀한 개체(이로치·테라·레이드)는 안 도망(더 어렵게만), 일반 야생만 볼 등급별 확률로 판정.
    const rare = game.enemy.shiny || game.enemy.tera || game.enemy.raid;
    const fleeP = rare ? 0 : (FLEE_ON_MISS[game.ball && game.ball.name] || 0);
    if (fleeP && Math.random() < fleeP) { wildFled(shakes); return; }
    game.ballBonus = (game.ballBonus || 0) + 0.04; // 작은 pity (도망이 주역이라 약하게 — 결국 100% 보장은 아님)
    const near = shakes >= 2 ? `흔들흔들 ${shakes}번! 거의 잡을 뻔했는데` : '아쉽다';
    setDialog(`앗! ${near}… <span class="em">${game.enemy.name}</span>${ga(game.enemy.name)} 빠져나왔다!`);
    const ball = pickBall(); game.ball = ball;
    setTimeout(() => {
        $('battleActions').innerHTML = `
            <button class="pixel-btn red" onclick="throwBall()" style="font-size:1.05rem;">${ballIcon(ball.name)}${ball.name} 다시 던지기!</button>
            <button class="pixel-btn" onclick="flee()">도망가기</button>`;
    }, 700);
}

// 일반 야생이 도망 — 못 잡고 맵으로(아직 미수집이라 나중에 다시 만남). 귀한 개체는 여기 안 옴.
function wildFled(shakes) {
    game.phase = 'done';
    playSound('wrong');
    $('thrownBall').className = 'thrown-ball';
    const sprite = $('enemySprite');
    sprite.classList.remove('captured', 'appear', 'idle'); sprite.classList.add('fled');
    $('teraJewel').style.display = 'none';
    setDialog(`앗! <span class="em">${game.enemy.name}</span>${ga(game.enemy.name)} <b>도망쳐 버렸다</b>… 다음에 또 만나자!`);
    $('battleActions').innerHTML = '';
    setTimeout(goMap, 1700);
}

function catchSuccess() {
    game.phase = 'done';
    migrateDex();
    playSound('catch');
    setDialog(`찰칵! <span class="em">${game.enemy.name}</span>을(를) 잡았다!`);

    // 별 이펙트
    const stage = $('battleStage');
    const ball = $('thrownBall');
    for (let i = 0; i < 4; i++) {
        const star = document.createElement('div');
        star.className = 'catch-star';
        star.textContent = '✨';
        star.style.left = (ball.offsetLeft - 10 + i * 18) + 'px';
        star.style.bottom = (parseInt(getComputedStyle(ball).bottom) + 20) + 'px';
        star.style.animationDelay = (i * 0.12) + 's';
        stage.appendChild(star);
        setTimeout(() => star.remove(), 1400);
    }

    const isNew = !game.caught.has(game.enemy.id);
    game.caught.add(game.enemy.id);
    sessionState().caught++; // 세션 요약: 이번 세션 함께한 친구 누적(런타임)
    if (game.enemy.tera) game.teraSet.add(game.enemy.id);
    if (game.enemy.shiny) game.shinySet.add(game.enemy.id);
    else game.normalSet.add(game.enemy.id); // 일반 색 개체도 따로 추적(둘 다 보유 판별용)

    let extra = '';
    if (game.enemy.raid) {
        const firstStone = game.vmaxCleared.size === 0;
        game.vmaxCleared.add(game.area);
        extra = firstStone
            ? '<br>&#x1F48E; <b>메가스톤 획득!</b> 이제 3연속 정답이면 메가 진화!'
            : '<br>&#x26A1; VMAX 레이드 클리어!';
    }
    if (game.enemy.tera) extra += '<br>&#x2726; 테라스탈 개체! 도감에 빛나는 기록이 남았어!';
    if (game.enemy.shiny) extra += '<br>&#x2728; <b>이로치 획득!</b> 색이 다른 귀한 개체를 도감에 기록했어!';
    extra += catchMilestone(isNew); // 수집 이정표(도감·이로치) 1회 축하
    save();

    setTimeout(() => {
        toast(`${game.enemy.raid ? 'VMAX ' : ''}${game.enemy.name}을(를) 잡았다! &#x1F389;<br>
            <img class="pixel-sprite" src="${(game.enemy.shiny ? SHINY_SPRITE : SPRITE)}${game.enemy.id}.png" style="width:90px;height:90px;">
            <br><span style="font-size:0.85rem; font-weight:500;">${isNew ? '도감에 등록됐어!' : '이미 도감에 있는 친구야!'}
            (도감 ${game.caught.size}/${dexTotal()})</span>${extra}`);
        setTimeout(goMap, game.enemy.raid ? 3000 : 2300);
    }, 900);
}

function checkDaily() {
    const t = todayKey();
    if (!game.daily || game.daily.date !== t) {
        const prev = game.daily;
        // 스트릭 1일 용서: 어제 했으면 +1, '하루만' 결석했으면 스트릭 유지(증가 안 함), 2일 이상 결석이면 1로 리셋.
        // (아이가 아프거나 주말 한 번 빠져도 오래 쌓은 출석이 한 번에 사라지지 않게 — 이탈 방지)
        const playedYesterday = prev && prev.date === ymdShift(-1);
        const missedOneDay = prev && prev.date === ymdShift(-2);
        let streak, forgiven = false;
        if (playedYesterday) streak = prev.streak + 1;
        else if (missedOneDay) { streak = prev.streak || 1; forgiven = true; }
        else streak = 1;
        const best = Math.max(streak, (prev && prev.best) || 0);
        // 그리움 신호(LONGING, 2026-06-23): 2일 이상 비웠으면(어제·하루 결석 아님 = missed ≥2일) 친구가 '기다렸다'.
        // 되돌릴 수 있음(영구 손실 0) — welcomeGreeting이 그리움 인사로, 세션 첫 정답에 회복 토스트. 런타임만(영속 안 함).
        // 첫 플레이(prev 없음)·어제 출석·하루 결석(스트릭 용서)은 그리움 아님.
        if (prev && !playedYesterday && !missedOneDay) {
            const p = String(prev.date).split('-').map(Number);
            const days = todayNum() - dayNum(new Date(p[0], p[1] - 1, p[2])); // 마지막 플레이 이후 지난 날 수
            game.longing = { days, recovered: false };
        } else { game.longing = null; }
        // 복습 미션: 하루 시작 시 '오늘 복습 예정(due)' 유형 수를 목표로 스냅샷 (당일엔 줄기만 함).
        // 오늘의 단어(WORD-TEST, B): WORDS를 가진 과목(영어)만 오늘 볼 단어를 스냅샷(복습 due 우선 + 신규 5). 없는 과목은 빈 배열(자동 비활성).
        const _dayWords = (typeof WORDS !== 'undefined') ? todayWordSet(WORDS, 5) : [];
        game.daily = { date: t, streak, best, target: DAILY_TARGET, count: 0, done: false,
                       reviewGoal: reviewDueCount(), reviewDone: 0, reviewMissionDone: false, forgiven,
                       dayWords: _dayWords, wordTested: [], wordMissionDone: _dayWords.length === 0 };
        save();
    }
    // 자기복구(2026-06-30): '오늘 미션 done'인데 도장이 빠진 상태를 메운다.
    // 도장은 원래 count가 target을 넘는 '그 순간'(gainProgress)에만 찍혀서, 백업 복원·호스트네임(origin) 변경으로
    // daily.done=true가 이미 들어온 채 페이지가 열리면 그 순간이 다시 오지 않아 영영 안 찍힌다. recordStamp는
    // 과목·날짜 dedup이라 이미 있으면 무해(중복 적립 0). done==target도달 ⟺ 도장 조건이라 done일 때만 메우면 정확.
    if (game.daily && game.daily.date === t && game.daily.done) recordStamp();
}

// 내일 다시 올 이유 — 변동 보상(이로치·테라·희귀)을 구체적으로 예고해 기대감(anticipation)을 만든다.
// 결정적(todayNum 회전)이라 테스트 가능. 도감이 다 차면 '반짝이 헌트'로 유인(엔드게임 연결).
const TEASER_LINES = [
    '내일은 ✨이로치(반짝이) 친구를 만날지도 몰라!',
    '내일 사냥터에 ✦테라스탈 개체가 나타날 수 있어!',
    '내일도 오면 새로운 도전이 기다리고 있어!'
];
function tomorrowTeaser() {
    const total = dexTotal(), caught = game.caught ? game.caught.size : 0;
    if (total > 0 && caught >= total) return '내일은 ✨반짝이 도감을 채울 절호의 기회! 색다른 친구를 노려 봐!';
    return TEASER_LINES[todayNum() % TEASER_LINES.length];
}

// 엔드게임 수집 이정표 — 도감/이로치가 일정 수에 처음 닿는 순간 1회 축하(+돌).
// Set 크기는 '새 포획'에만 늘어 교차 순간이 유일 → 영속 '발화 여부' 키 없이도 1회만 뜬다.
const DEX_MILESTONES = [10, 25, 50, 100, 150];
const SHINY_MILESTONES = [5, 15, 30, 50];
function catchMilestone(isNew) {
    let msg = '';
    if (isNew && DEX_MILESTONES.includes(game.caught.size)) {
        game.dust = (game.dust || 0) + 5;
        msg += `<br>🏅 <b>도감 ${game.caught.size}마리</b> 달성! 진화의 돌 +5 🔮`;
    }
    if (game.enemy && game.enemy.shiny && SHINY_MILESTONES.includes(game.shinySet.size)) {
        game.dust = (game.dust || 0) + 5;
        msg += `<br>✨ <b>반짝이 ${game.shinySet.size}마리</b> 수집! 진화의 돌 +5 🔮`;
    }
    return msg;
}

function confirmBriefing() {
    $('briefingOverlay').classList.remove('show');
    game.briefed.add(game.pendingArea);
    save();
    if (raidAvailable(game.pendingArea)) startRaid(game.pendingArea);
    else if (typeof readBossAvailable === 'function' && readBossAvailable(game.pendingArea)) startReadBoss(game.pendingArea);
    else startEncounter(game.pendingArea);
}

function dexTotal() {
    return Object.values(AREAS).reduce((n, a) => n + a.pool.length, 0) + Object.keys(RAIDS).length;
}

function doEvolve(id) {
    const e = EVOLVE[id];
    if (!evolvable(id) || game.dust < e.cost) return;
    game.dust -= e.cost;
    game.evolvedSet.add(id);
    playSound('mega');
    save();
    toast(`⭐ <b>진화 성공!</b> → <b>${e.name}</b><br><img class="pixel-sprite" src="${SPRITE}${e.to}.png" style="width:80px;height:80px;">`);
    renderDex();
}

function endMega() {
    game.mega = false;
    $('playerSprite').classList.remove('mega');
}

function ensureAudio() {
    if (!audioCtx) {
        try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    }
}

function enterArea(key) {
    if ((key === 'legend' || (AREAS[key] && AREAS[key].legend)) && !legendUnlocked(key)) { playSound('wrong'); return; }
    if (!game.briefed.has(key)) { showBriefing(key); return; }
    if (raidAvailable(key)) { startRaid(key); return; }
    if (typeof readBossAvailable === 'function' && readBossAvailable(key)) { startReadBoss(key); return; } // 독해 보스(korean 전용 — 미정의 게임은 no-op)
    startEncounter(key);
}

function evolvable(id) { return !!(EVOLVE[id] && game.caught.has(id) && !game.evolvedSet.has(id)); }

function flee() {
    if (game.phase === 'throwing') return;
    game.phase = 'done';
    setDialog('무사히 도망쳤다!');
    setTimeout(goMap, 700);
}

// ── 실물 보상 도장 (4게임 공유 키 · 과목별 칸) ──
// 단순 출석이 아니라 '오늘의 미션(정답 DAILY_TARGET개) 완료'한 날만 그 과목 도장 1개 — 과목별·날짜 dedup(과목당 하루 1개).
// 전역 키 edu:stamps 안에 과목 칸(subs)을 둔다: 한 과목을 풀면 그 과목만 +1 → 4과목을 다 하면 하루 4개(다과목 학습 유도).
// 보상도 과목별(edu:rewards[과목]). 부모는 dashboard.html에서 과목별로 편집·지급. /backup이 전역 키도 자동 포함.
const STAMP_KEY = 'edu:stamps';       // {subs:{math:[YMD,...],...}, days:[...legacy...]} — 과목별 누적
const REWARD_KEY = 'edu:rewards';     // {math:{list:[{at,label}],given:[at,...]}, ...} — 과목별 부모 편집/지급
const SUBJECTS = ['math', 'social', 'english', 'korean'];
const SUBJECT_LABELS = { math: '수학', social: '사회', english: '영어', korean: '국어' };
// 기본 보상(부모가 대시보드에서 아직 안 정했을 때). 라벨도 함께 둬서 아이 도장판에 상품명이 비지 않게 — 대시보드 기본값과 동일 유지.
const REWARD_DEFAULT_LIST = [
    { at: 10, label: '작은 선물 (간식·스티커 등)' },
    { at: 25, label: '중간 선물' },
    { at: 50, label: '큰 선물' },
];
const REWARD_DEFAULTS = REWARD_DEFAULT_LIST.map(x => x.at); // 마일스톤 수만 [10,25,50] (rewardMilestones 호환)
function curSubject() { return (typeof SUBJECT !== 'undefined') ? SUBJECT : 'math'; }

// 도장 저장 읽기 + 1회 마이그레이션: 구 {days:[...]}(전역 통합)는 4과목 각각에 복제 시드(아이가 이미 받은 도장 보존).
// 과목별 보상이라 합산이 아니라 과목 독립 — 시드 중복으로 보상이 과하게 빨라지지 않는다.
function stampStore() {
    let s = null;
    try { s = JSON.parse(localStorage.getItem(STAMP_KEY)); } catch (e) {}
    if (!s || typeof s !== 'object') s = {};
    if (!s.subs || typeof s.subs !== 'object') {
        const legacy = Array.isArray(s.days) ? s.days.slice() : [];
        s.subs = {};
        for (const k of SUBJECTS) s.subs[k] = legacy.slice();
        try { localStorage.setItem(STAMP_KEY, JSON.stringify(s)); } catch (e) {}
    }
    return s;
}
function stampDays(subject) {
    const s = stampStore(), k = subject || curSubject();
    return Array.isArray(s.subs[k]) ? s.subs[k] : [];
}
function stampCount(subject) { return stampDays(subject).length; }
// 저장된 도장 날짜키("2026-6-30", 비패딩)를 짧게 표시 → "6/30". 형식이 깨지면 원문 그대로.
function fmtStampDate(ymd) { const p = String(ymd).split('-'); return p.length >= 3 ? (+p[1]) + '/' + (+p[2]) : String(ymd); }
// 오늘의 미션 완료 시 1회 호출 — 그 과목에 오늘 날짜가 없으면 도장 1개 적립. 같은 과목 오늘 두 번째면 false.
function recordStamp(subject) {
    const t = todayKey(), k = subject || curSubject();
    const s = stampStore();
    if (!Array.isArray(s.subs[k])) s.subs[k] = [];
    if (s.subs[k].includes(t)) return false;
    s.subs[k].push(t);
    try { localStorage.setItem(STAMP_KEY, JSON.stringify(s)); } catch (e) {}
    return true;
}
// 과목별 보상 칸 읽기. 과목 칸이 있으면 그것을, 없고 구 평면 {list,given}이면 폴백(부모가 과목별 편집 전까지), 아니면 null.
function rewardSlot(subject) {
    const k = subject || curSubject();
    let r = null;
    try { r = JSON.parse(localStorage.getItem(REWARD_KEY)); } catch (e) {}
    if (r && typeof r === 'object') {
        if (r[k] && Array.isArray(r[k].list)) return { list: r[k].list, given: Array.isArray(r[k].given) ? r[k].given : [] };
        if (Array.isArray(r.list)) return { list: r.list, given: Array.isArray(r.given) ? r.given : [] }; // 구 평면 스키마
    }
    return null;
}
// 부모가 정한 마일스톤(도장 수) 오름차순. 없으면 기본값.
function rewardMilestones(subject) {
    const slot = rewardSlot(subject);
    if (slot && slot.list.length) return slot.list.map(x => +x.at).filter(n => n > 0).sort((a, b) => a - b);
    return REWARD_DEFAULTS.slice();
}
function rewardGiven(subject) {
    const slot = rewardSlot(subject);
    return (slot && Array.isArray(slot.given)) ? slot.given.map(Number) : [];
}
// 아이용 로드맵 한 줄: 받을 차례 / 다음 보상까지 도장 N개 / 전부 달성. (현재 과목 기준)
function rewardRoadmapLine(subject) {
    const count = stampCount(subject);
    const ats = rewardMilestones(subject);
    if (!ats.length) return '';
    const given = rewardGiven(subject);
    if (ats.some(a => count >= a && !given.includes(a))) return `🎁 <b>실물 보상 받을 차례!</b> 부모님께 보여줘 (도장 ${count}개 달성)`;
    const next = ats.find(a => a > count);
    if (next != null) return `🎁 실물 보상까지 도장 <b>${next - count}</b>개! (모은 도장 ${count}개)`;
    return `🎁 실물 보상 전부 달성! 대단해 🏆 (도장 ${count}개)`;
}
// 도장판/대시보드 공용: 마일스톤+라벨+지급여부를 오름차순으로. 부모 미설정 시 기본 마일스톤(라벨 포함).
function rewardEntries(subject) {
    const slot = rewardSlot(subject);
    let list = (slot && slot.list && slot.list.length) ? slot.list : REWARD_DEFAULT_LIST.map(x => ({ ...x }));
    const given = (slot && Array.isArray(slot.given)) ? slot.given.map(Number) : [];
    return list.map(x => ({ at: +x.at, label: x.label || '', given: given.includes(+x.at) }))
               .filter(x => x.at > 0).sort((a, b) => a.at - b.at);
}
// 아이용 도장판 — '진짜 도장판' 느낌이 핵심: 동그란 칸에 빨간 인장(★)이 꾹 찍힌다(오늘 받은 건 찍히는 연출).
// 빈 칸=점선 동그라미, 보상 칸=🎁 표시. 읽기 전용(편집·지급은 부모 대시보드). CSS는 innerHTML 내 <style>로(외부 의존 0).
function renderStampBoard() {
    const el = $('stampBoard'); if (!el) return;
    const esc = s => String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const count = stampCount();
    const entries = rewardEntries();
    const next = entries.find(e => e.at > count) || null;
    // 카드는 '이번 목표 칸'까지만 채워 동기를 모음(다음 보상=한 장 완성). 보상 다 모았으면 마지막 마일스톤까지.
    const cap = Math.max(next ? next.at : (entries.length ? entries[entries.length - 1].at : count), count, 1);
    const goalAts = new Set(entries.map(e => e.at)); // 어느 칸이 보상 지점인지
    const days = stampDays();                         // 적립 순(=칸 순) 날짜키 — 칸 i = days[i]
    let slots = '';
    for (let i = 0; i < cap; i++) {
        const n = i + 1, stamped = i < count, isGoal = goalAts.has(n);
        const fresh = stamped && i === count - 1;      // 가장 최근 도장 → '쾅' 찍히는 연출
        const rot = ((i * 37) % 11) - 5;               // 결정적 -5~+5도(손도장처럼 살짝 삐뚤)
        const raw = stamped ? days[i] : null;          // 이 칸을 찍은 날
        const slot = stamped
            ? `<div class="stamp-slot stamped${fresh ? ' stamp-fresh' : ''}" style="--rot:${rot}deg;"${raw ? ` title="${esc(raw)}"` : ''}><span class="stamp-seal">★</span>${isGoal ? '<span class="stamp-goal">🎁</span>' : ''}</div>`
            : `<div class="stamp-slot empty">${isGoal ? '<span class="slot-goal">🎁</span>' : `<span class="slot-num">${n}</span>`}</div>`;
        // 칸 아래에 찍은 날짜(빈 칸은 줄맞춤용 빈 캡션) — 언제 모았는지 한눈에.
        slots += `<div class="stamp-cell">${slot}<span class="stamp-date">${raw ? fmtStampDate(raw) : '&nbsp;'}</span></div>`;
    }
    const subjLabel = SUBJECT_LABELS[curSubject()] || '';
    const head = `<div style="font-size:1.4rem; font-weight:900; text-align:center; margin:4px 0;">${subjLabel} 미션 도장 <span style="color:#e3350d;">${count}</span>개 모았어!</div>`
        + `<div style="text-align:center; font-size:.82rem; color:#888; margin-bottom:2px;">🎯 ${subjLabel} 오늘의 미션(정답 ${DAILY_TARGET}개)을 다 풀면 도장 1개!</div>`;
    const goal = next
        ? `<div style="text-align:center; font-weight:800; margin:6px 0;">🎁 이 도장판을 다 채우면 <b>${next.at - count}</b>개 뒤 보상!${next.label ? ' — ' + esc(next.label) : ''}</div>`
        : (entries.length ? `<div style="text-align:center; font-weight:800; margin:6px 0;">🏆 보상을 모두 모았어! 대단해!</div>` : '');
    const card = `<div class="stamp-card">${slots}</div>`;
    const rows = entries.map(e => {
        const reached = count >= e.at;
        const icon = e.given ? '✅' : (reached ? '🎁' : '🔒');
        const tail = e.given ? '받음' : (reached ? '받을 차례! 부모님께 보여줘' : `도장 ${e.at - count}개 더`);
        return `<div style="padding:4px 2px; border-bottom:1px solid #eee;">${icon} <b>${e.at}개</b>${e.label ? ' — ' + esc(e.label) : ''} <span style="color:#888; font-size:.85rem;">· ${tail}</span></div>`;
    }).join('');
    const css = `<style>
      .stamp-card{display:flex;flex-wrap:wrap;gap:9px;justify-content:center;padding:14px;margin:10px auto;max-width:420px;
        background:repeating-linear-gradient(45deg,#fffdf5,#fffdf5 14px,#fdf7e6 14px,#fdf7e6 28px);
        border:2px dashed #e0c9a0;border-radius:14px;}
      .stamp-cell{display:flex;flex-direction:column;align-items:center;gap:2px;}
      .stamp-date{font-size:.62rem;font-weight:800;line-height:1;height:.72rem;color:#b08a4a;}
      .stamp-slot{width:52px;height:52px;border-radius:50%;display:flex;align-items:center;justify-content:center;position:relative;}
      .stamp-slot.empty{border:2px dashed #d8d2c4;}
      .stamp-slot.empty .slot-num{color:#cdc6b6;font-weight:700;font-size:.95rem;}
      .stamp-slot.empty .slot-goal{font-size:1.5rem;opacity:.5;}
      .stamp-seal{display:flex;align-items:center;justify-content:center;width:48px;height:48px;border-radius:50%;
        border:3px solid #e3350d;color:#e3350d;font-size:1.6rem;font-weight:900;line-height:1;
        transform:rotate(var(--rot));opacity:.92;box-shadow:inset 0 0 0 2px rgba(227,53,13,.28);
        background:radial-gradient(circle,rgba(227,53,13,.12),transparent 72%);text-shadow:0 0 1px rgba(227,53,13,.5);}
      .stamp-goal{position:absolute;top:-9px;right:-7px;font-size:1rem;}
      @keyframes stampPop{0%{transform:scale(2.6) rotate(var(--rot));opacity:0;}55%{transform:scale(.82) rotate(var(--rot));opacity:1;}100%{transform:scale(1) rotate(var(--rot));opacity:.92;}}
      .stamp-fresh .stamp-seal{animation:stampPop .5s cubic-bezier(.3,1.4,.5,1) both;}
    </style>`;
    el.innerHTML = css + head + goal + card + (rows ? `<div style="margin-top:8px;">${rows}</div>`
        : `<div style="text-align:center; color:#888; margin-top:8px;">아직 정한 보상이 없어요. 부모님께 보상을 정해 달라고 해 보자!</div>`);
}

function gainProgress() {
    if (game.daily && !game.daily.done) {
        game.dust = (game.dust || 0) + 1; // 진화의 돌는 하루 미션 분량까지만 (몰아치기 방지 → 진화는 여러 날에 걸쳐)
        game.daily.count++;
        if (game.daily.count >= game.daily.target) {
            game.daily.done = true;
            game.dust += 10;
            const gotStamp = recordStamp(); // 실물 보상 도장 1개(하루 통합·과목 무관 dedup)
            toast(`🎯 <b>오늘의 미션 완료!</b><br><span style="font-size:0.85rem;">진화의 돌 +10 🔮${gotStamp ? ' · 미션 도장 1개 🎟️' : ''} · 오늘은 이로치(반짝이) 확률 UP!<br>🔮 ${tomorrowTeaser()}</span>`);
        }
    }
    save();
}

function goDex() {
    renderDex();
    showScreen('dexScreen');
}

function goMap() {
    game.struggled = false; game.ballBonus = 0; // 전투 사이 볼 등급 리셋 (다음 포켓몬은 몬스터볼부터)
    endMega(); // 메가 진화는 배틀이 끝나면 해제 (콤보는 유지)
    updateMapUI();
    showScreen('mapScreen');
    if (!game.greeted) { game.greeted = true; const g = welcomeGreeting(); if (g) toast(g, 4500); } // 세션 첫 진입 1회 환영(4과목) — 이미지·2줄이라 넉넉히 4.5s
    else { const sm = maybeSessionSummary(); if (sm) toast(sm, 4500); } // 전투 복귀 시 가끔(누적≥3) 세션 요약 — 첫 진입(환영)과 상호배타·무압박
    maybeAutoWordCheck(); // 오늘의 단어 소프트 자동(영어 전용) — 세션 첫 맵 진입에 점검 자동 노출(건너뛰기 가능). 다른 과목 자동 무동작
}

function goTitle() { showScreen('titleScreen'); }

function goTrainer() { renderTrainer(); showScreen('trainerScreen'); }

function goStamps() { renderStampBoard(); showScreen('stampScreen'); }

function hasMegaStone() { return game.vmaxCleared.size > 0; }

function ballSprite(name) { // 공식 아이템 스프라이트 (PokeAPI, 포켓몬과 같은 소스)
    const f = name === '마스터볼' ? 'master-ball' : name === '하이퍼볼' ? 'ultra-ball' : name === '슈퍼볼' ? 'great-ball' : 'poke-ball';
    return SPRITE.replace('/pokemon/', '/items/') + f + '.png';
}
function ballIcon(name) { // 버튼용 — 등급별 실제 몬스터볼 스프라이트 (야구공 이모지 대체)
    return `<img src="${ballSprite(name)}" style="width:20px;height:20px;vertical-align:middle;image-rendering:pixelated;margin-right:4px;">`;
}

function pickBall() {
    const h = game.hearts, bonus = game.ballBonus || 0;
    let ball;
    if (game.struggled || h <= 1) ball = { name: '몬스터볼', rate: 0.60 };
    else if (h === 2)             ball = { name: '슈퍼볼', rate: 0.80 };
    else                          ball = ((game.masteryCombo || 0) >= 5) ? { name: '마스터볼', rate: 1.00 } : { name: '하이퍼볼', rate: 0.95 };
    if (ball.name !== '마스터볼' && game.enemy && (game.enemy.shiny || game.enemy.tera || game.enemy.raid))
        ball.rate = Math.max(0.4, ball.rate - 0.2); // 희귀 개체는 더 어렵게 — 좋은 볼이 빛남
    ball.rate = Math.min(1, ball.rate + bonus);     // 빗나갈수록 살짝↑ (좌절 방지 pity)
    return ball;
}

function playSound(kind) {
    if (kind === 'correct') beep([523, 659, 784], 0.32);
    else if (kind === 'wrong') beep([220, 180], 0.3);
    else if (kind === 'hit') beep([140, 100], 0.18, 'sawtooth');
    else if (kind === 'encounter') beep([392, 523, 659, 784], 0.45);
    else if (kind === 'throw') beep([600, 900], 0.2);
    else if (kind === 'shake') beep([300], 0.12);
    else if (kind === 'catch') beep([523, 659, 784, 1047, 1319], 0.7);
    else if (kind === 'mega') beep([392, 523, 659, 784, 1047], 0.6);
    else if (kind === 'tera') beep([880, 1100, 1320, 1100, 880], 0.5, 'triangle');
    else if (kind === 'boss') beep([90, 70, 90, 60], 0.7, 'sawtooth');
}

function raidAvailable(key) {
    // RAIDS[key]가 있어야 레이드 가능 — 없으면(레이드 미배정 단원) 일반 인카운터로. 완성 단원 진입 시 startRaid 크래시 방지.
    return !!(typeof RAIDS !== 'undefined' && RAIDS[key]) && AREAS[key].pool.every(p => game.caught.has(p.id)) && !game.vmaxCleared.has(key);
}

// 전설 영역 해금 — 그 전설의 (학기) 단원 VMAX를 모두 클리어해야 열린다. 단원 모델은 학기별, tier 모델(semester 없음)은 전 지역.
function legendUnlocked(legendKey) {
    legendKey = legendKey || 'legend';
    const la = AREAS[legendKey], sem = la && la.semester;
    return Object.keys(AREAS).filter(k => k !== legendKey && !AREAS[k].legend && (!sem || AREAS[k].semester === sem)).every(k => game.vmaxCleared.has(k));
}

function readyCatch() {
    game.phase = 'catchReady';
    const ball = pickBall(); game.ball = ball;
    $('questionArea').innerHTML = '';
    $('hintLine').className = 'hint-line';
    setDialog(`잘 싸웠어! <span class="em">${game.enemy.name}</span>${ga(game.enemy.name)} 지쳤다 — <b>${ball.name}</b>(으)로 잡아 보자!`);
    $('battleActions').innerHTML = `
        <button class="pixel-btn red" onclick="throwBall()" style="font-size:1.05rem;">${ballIcon(ball.name)}${ball.name} 던지기!</button>`;
}

// 기존 저장본엔 normal 키가 없다 → 이로치 아닌 잡은 종을 '일반 보유'로 1회 백필.
function migrateDex() {
    if (localStorage.getItem(STORE + 'normal') !== null) return;
    for (const id of game.caught) if (!game.shinySet.has(id)) game.normalSet.add(id);
    save();
}

function renderDex() {
    migrateDex();
    const grid = $('dexGrid');
    grid.innerHTML = '';
    for (const area of Object.values(AREAS)) {
        for (const p of area.pool) {
            const caught = game.caught.has(p.id);
            const tera = game.teraSet.has(p.id);
            const shiny = game.shinySet.has(p.id);
            const ev = EVOLVE[p.id];
            const evolved = game.evolvedSet.has(p.id);
            const showId = (evolved && ev) ? ev.to : p.id;
            const showName = (evolved && ev) ? ev.name : p.name;
            const imgSrc = ((caught && shiny) ? SHINY_SPRITE : SPRITE) + (caught ? showId : p.id) + '.png';
            const dual = caught && shiny && game.normalSet.has(p.id); // 일반·이로치 둘 다 보유
            let badges = '';
            if (caught && shiny) badges += '<span class="shiny-mark">✨</span> ';
            if (dual) badges += '<span class="dual-mark">2색</span> ';
            if (caught && tera) badges += '<span class="tera-mark">✦</span> ';
            let evoHtml = '';
            if (evolvable(p.id)) {
                const can = game.dust >= ev.cost;
                evoHtml = `<button class="dex-evo-btn${can ? '' : ' off'}" ${can ? `onclick="doEvolve(${p.id})"` : 'disabled'}>⭐ 진화 (돌 ${ev.cost}개)</button>`;
            } else if (evolved && ev) {
                evoHtml = '<div class="dex-evo-done">⭐ 진화 완료</div>';
            }
            const cell = document.createElement('div');
            cell.className = 'dex-cell ' + (caught ? 'caught' : 'uncaught');
            cell.innerHTML = `<img src="${imgSrc}" alt="">
                <div class="dex-name">${caught ? badges + showName : '???'}</div>${evoHtml}`;
            if (caught) { const im = cell.querySelector('img'); im.style.cursor = 'zoom-in'; im.onclick = () => showDexZoom(showId, showName, { normal: game.normalSet.has(p.id), shiny, tera }); }
            grid.appendChild(cell);
        }
    }
    // VMAX 레이드 보스
    for (const [key, boss] of Object.entries(RAIDS)) {
        const caught = game.caught.has(boss.id);
        const cell = document.createElement('div');
        cell.className = 'dex-cell vmax-cell ' + (caught ? 'caught' : 'uncaught');
        cell.innerHTML = `<img src="${SPRITE}${boss.id}.png" alt="">
            <div class="dex-name">${caught ? boss.name : '???'}</div>
            <div class="dex-tag">VMAX</div>`;
        if (caught) { const im = cell.querySelector('img'); im.style.cursor = 'zoom-in'; im.onclick = () => showDexZoom(boss.id, boss.name, { normal: true }); }
        grid.appendChild(cell);
    }
    $('dexProgress').innerHTML = `${game.caught.size} / ${dexTotal()} · ✨이로치 ${game.shinySet.size} · ⭐진화 ${game.evolvedSet.size}/${Object.keys(EVOLVE).length}`;
}

// 도감 셀의 스프라이트를 탭하면 큰 이미지로 — 오버레이는 최초 1회 body에 주입(셸 무수정).
// 이로치(소유한 변종)는 나란히, 메가(상태 변신)는 변신 토글 — 폼 성격이 달라 표현도 다르다.
let _zoomCtx = null;
function showDexZoom(showId, name, opts) {
    _zoomCtx = { showId, name, opts: opts || {} };
    let ov = document.getElementById('dexZoom');
    if (!ov) {
        ov = document.createElement('div');
        ov.id = 'dexZoom'; ov.className = 'dex-zoom';
        ov.onclick = () => ov.classList.remove('show');
        document.body.appendChild(ov);
    }
    renderZoom(-1);
    ov.classList.add('show');
    if (_zoomCtx.opts.shiny) playSound('tera'); // 이로치 등장음 재사용(반짝 효과음)
}

// megaIdx>=0이면 메가 변신 뷰, -1이면 기본(변종 나란히) 뷰. 인라인 버튼이 megaIdx로 재호출.
function renderZoom(megaIdx) {
    const ov = document.getElementById('dexZoom'); if (!ov || !_zoomCtx) return;
    const { showId, name, opts } = _zoomCtx;
    const megas = MEGA[showId];
    const spark = '<span class="dex-spark s1">✨</span><span class="dex-spark s2">✨</span><span class="dex-spark s3">✨</span>';
    const block = (src, lab, sparkle) =>
        `<div class="dex-zoom-one"><div class="dex-zoom-imgwrap">${sparkle ? spark : ''}<img src="${src}" alt=""></div>${lab ? `<div class="dex-zoom-lab">${lab}</div>` : ''}</div>`;

    if (megas && megaIdx >= 0 && megas[megaIdx]) { // 메가 변신 뷰 (하나가 변신 — 나란히 아님)
        const m = megas[megaIdx];
        const others = megas.map((g, i) => i === megaIdx ? ''
            : `<button class="dex-zoom-btn mega" onclick="event.stopPropagation();playSound('mega');renderZoom(${i})">⚡ ${g.n}</button>`).join('');
        ov.innerHTML = `<div class="dex-zoom-card has-mega">
            <div class="dex-zoom-one"><div class="dex-zoom-imgwrap mega-aura"><img src="${SPRITE}${m.s}.png" alt=""></div></div>
            <div class="dex-zoom-name">⚡ ${m.n}</div>
            <div class="dex-zoom-acts">${others}<button class="dex-zoom-btn" onclick="event.stopPropagation();renderZoom(-1)">↩ 원래대로</button></div>
        </div>`;
        return;
    }

    let body; // 기본 뷰: 소유한 변종(일반·이로치) 나란히
    if (opts.normal && opts.shiny) body = `<div class="dex-zoom-pair">${block(SPRITE + showId + '.png', '일반', false)}${block(SHINY_SPRITE + showId + '.png', '✨ 이로치', true)}</div>`;
    else if (opts.shiny)           body = block(SHINY_SPRITE + showId + '.png', '', true);
    else                           body = block(SPRITE + showId + '.png', '', false);
    const nameBadge = (opts.shiny ? '<span class="shiny-mark">✨</span> ' : '') + (opts.tera ? '<span class="tera-mark">✦</span> ' : '');
    const megaBtns = megas
        ? `<div class="dex-zoom-acts">${megas.map((g, i) => `<button class="dex-zoom-btn mega" onclick="event.stopPropagation();playSound('mega');renderZoom(${i})">⚡ ${megas.length > 1 ? g.n : '메가진화'}</button>`).join('')}</div>`
        : '';
    // 파트너 교체(외형) — 확대한 이 포켓몬과 함께 모험. 이미 파트너면 배지로 표시.
    const partnerHtml = (partnerId() === showId)
        ? `<div class="dex-zoom-acts"><span class="dex-zoom-partner-cur">⭐ 지금 내 파트너</span></div>`
        : `<div class="dex-zoom-acts"><button class="dex-zoom-btn partner" onclick="event.stopPropagation();setPartner(${showId})">🤝 이 포켓몬과 함께하기</button></div>`;
    ov.innerHTML = `<div class="dex-zoom-card${opts.shiny ? ' has-shiny' : ''}">
        ${body}
        <div class="dex-zoom-name">${nameBadge}${name}</div>
        ${megaBtns}
        ${partnerHtml}
        <div class="dex-zoom-hint">${megas ? '⚡ 메가진화 버튼 · 바깥을 누르면 닫혀요' : '아무 곳이나 누르면 닫혀요'}</div>
    </div>`;
}

function renderTrainer() {
    const _pid = partnerId(), _pimg = $('trainerPartnerImg');
    if (_pimg) { _pimg.src = SPRITE + _pid + '.png'; _pimg.alt = '파트너 ' + nameOf(_pid); }
    $('trainerCardRank').textContent = game.caught.size + ' / ' + dexTotal();
    $('trainerCardTitle').textContent = trainerRank() + (hasMegaStone() ? ' 💎' : '');
    $('trainerCardSub').textContent =
        `도감 ${game.caught.size}마리 · 테라 ✦ ${game.teraSet.size} · VMAX ⚡ ${game.vmaxCleared.size}`;

    const list = $('statList');
    list.innerHTML = '';
    let weakest = null;
    for (const [key, label, where] of CATS) {
        const st = game.stats[key];
        const row = document.createElement('div');
        row.className = 'stat-row';
        if (!st || st.t === 0) {
            row.innerHTML = `<div class="stat-name">${label}</div>
                <div class="stat-bar-outer"><div class="stat-bar-inner" style="width:0%"></div></div>
                <div class="stat-val">기록 없음</div>`;
        } else {
            const pct = Math.round(st.c / st.t * 100);
            // 표본 3회 미만이면 정답률(예: 1/1=100%)이 과장돼 보이므로 회색 + '표본 적음'
            // (약점 추천을 3회 이상에서만 하는 기준과 동일하게 맞춤)
            const low = st.t < 3;
            const color = low ? '#cfcfcf' : (pct >= 80 ? 'var(--hp-green)' : pct >= 50 ? 'var(--hp-yellow)' : 'var(--hp-red)');
            const valHtml = low ? `<span style="color:#9a9a9a;">표본 적음</span>` : `${pct}% (${st.c}/${st.t})`;
            row.innerHTML = `<div class="stat-name">${label}</div>
                <div class="stat-bar-outer"><div class="stat-bar-inner" style="width:${pct}%; background:${color};"></div></div>
                <div class="stat-val">${valHtml}</div>`;
            // 3회 이상 시도한 유형 중 정답률이 가장 낮은 곳 추천
            if (st.t >= 3 && (!weakest || pct < weakest.pct)) weakest = { label, where, pct };
        }
        list.appendChild(row);
    }
    const _dueT = reviewDueCount();
    const _rev = _dueT ? ` &#x1F501; 오늘 복습할 유형이 <b>${_dueT}개</b> 있어 — 어느 사냥터를 가도 그게 먼저 나와!` : '';
    $('trainerAdvice').innerHTML = (weakest && weakest.pct < 80
        ? `&#x1F4A1; <b>${weakest.label}</b> 능력치가 ${weakest.pct}%야. <b>${weakest.where}</b>에서 연습하면 강해질 거야!`
        : `&#x1F31F; 모든 능력치가 튼튼해! 새로운 사냥터와 VMAX 레이드에 도전해 보자!`) + _rev;
}

function retryBattle() {
    if (game.phase !== 'rest') return;
    game.hearts = 3;
    game.missStreak = 0;
    game.struggled = true; // 재도전 = 이번 포켓몬은 몬스터볼
    game.phase = 'resolving';
    updateBattleUI();
    playSound('encounter');
    const dmg = game.enemy.maxHp - game.enemy.hp;
    setDialog(dmg > 0
        ? `좋아, 다시 가보자! 지금까지 깎은 HP ${dmg}은 <b>그대로</b>야. 조금만 더!`
        : `좋아, 하트가 가득 찼다! 다시 가보자!`);
    setTimeout(nextQuestion, 1100);
}

function setDialog(html) { $('battleDialog').innerHTML = html; }

function showBriefing(key) {
    game.pendingArea = key;
    const _pid = partnerId(), _pn = nameOf(_pid);
    const _pimg = $('briefPartnerImg'); if (_pimg) { _pimg.src = SPRITE + _pid + '.png'; _pimg.alt = _pn; }
    const _ptitle = $('briefTitle'); if (_ptitle) _ptitle.textContent = _pn + '의 작전 브리핑!';
    $('briefArea').textContent = '─ ' + AREAS[key].name + ' 공략법 ─';
    $('briefPoints').innerHTML = BRIEFINGS[key];
    $('briefingOverlay').classList.add('show');
}

function showHintLine() {
    const h = $('hintLine');
    h.textContent = '💡 ' + game.currentQ.hint;
    h.classList.add('show');
}

function showPrincipleCard(actionsHtml, bodyHtml, titleOverride) {
    $('hintLine').className = 'hint-line';
    const body = bodyHtml || (game.currentQ && game.currentQ.principle) || '';
    const _pid = partnerId(), _pn = nameOf(_pid);
    const title = titleOverride || (_pn + '의 원리 노트');
    const sol = (game.currentQ && game.currentQ.solution)
        ? `<div class="p-solution">&#x1F4DD; <b>풀이</b><br>${game.currentQ.solution}</div>` : '';
    $('questionArea').innerHTML = `
        <div class="principle-card">
            <img src="${SPRITE}${_pid}.png" alt="${_pn}">
            <div>
                <div class="p-title">&#x1F4A1; ${title}</div>
                <div class="p-body">${body}</div>
                ${sol}
            </div>
        </div>`;
    $('battleActions').innerHTML = actionsHtml;
}

function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    $(id).classList.add('active');
    if (id === 'battleScreen') applyPartnerSprite(); // 야생·레이드 공통 진입점 — 내 스프라이트를 파트너로
}

function showSplitHint() {
    const h = $('hintLine'); h.textContent = '💡 ' + (game.splitSteps[game.splitIdx].hint || ''); h.classList.add('show');
}

// 테라 타입 라벨: 단원 모델에선 난이도(diff)의 의미가 단원마다 달라(큰 수 3=자릿값 ≠ 곱셈 3=몫·나머지),
// 과목 data가 teraLabel(diff, areaKey)를 정의하면 그걸 쓰고, 없으면 기존 TERA_TYPES[숫자]로 폴백(무변).
function teraTypeName(tier, areaKey) {
    if (typeof teraLabel === 'function') { const l = teraLabel(tier, areaKey); if (l) return l; }
    return (typeof TERA_TYPES !== 'undefined' && TERA_TYPES[tier]) || ('난이도 ' + tier);
}

function startEncounter(key) {
    game.area = key;
    const area = AREAS[key];

    // 안 잡은 포켓몬 우선 등장 (80%)
    const uncaught = area.pool.filter(p => !game.caught.has(p.id));
    const mon = (uncaught.length && Math.random() < 0.8) ? pick(uncaught) : pick(area.pool);

    // 12% 확률로 테라스탈한 개체 등장 — 결정화된 채로 등장하며, 테라 타입(다른 유형) 하나로 고정 출제
    const isTera = Math.random() < 0.12;
    const teraTier = isTera ? pick(TERA_CANDIDATES[key]) : null;
    const shinyRate = (game.daily && game.daily.done) ? (1 / 14) : (1 / 28);
    const isShiny = !isTera && Math.random() < shinyRate; // 테라/이로치는 동시 출현 안 함
    const hp = area.hits + (isTera ? 1 : 0); // 등급 텍스처: 테라(결정화된 특별 개체)는 HP +1 → 한 문제 더 풀어야 잡힘
    game.enemy = {
        id: mon.id, name: mon.name,
        lv: ri(area.lv[0], area.lv[1]) + (isTera ? 5 : 0),
        maxHp: hp, hp: hp,
        tera: isTera, teraTier, shiny: isShiny
    };
    game.hearts = 3;
    game.missStreak = 0;
    game.phase = 'question';

    const stage = $('battleStage');
    stage.className = 'battle-stage ' + area.bg;
    const sprite = $('enemySprite');
    sprite.src = (isShiny ? SHINY_SPRITE : SPRITE) + mon.id + '.png';
    const teraCls = (isTera ? ' tera' : '') + (isShiny ? ' shiny' : '');
    sprite.className = 'enemy-sprite appear' + teraCls;
    setTimeout(() => sprite.className = 'enemy-sprite idle' + teraCls, 600);

    $('enemyName').textContent = (isShiny ? '✨ ' : '') + (isTera ? '✦ ' : '') + mon.name;
    $('enemyLv').textContent = 'Lv.' + game.enemy.lv;
    $('thrownBall').className = 'thrown-ball';
    updateBattleUI();
    showScreen('battleScreen');

    $('teraJewel').style.display = isTera ? 'block' : 'none';
    if (isTera) {
        setDialog(`<span class="em">테라스탈한 ${mon.name}</span>${ga(mon.name)} 나타났다! 몸이 결정화되어 <b>${teraTypeName(teraTier, key)} 타입</b>이 됐어! 이번 배틀의 문제는 모두 이 유형이야!`);
        playSound('tera');
    } else if (isShiny) {
        setDialog(`✨ 어? 색이 다른 <span class="em">${mon.name}</span>(Lv.${game.enemy.lv})${ga(mon.name)} 나타났다! <b>이로치</b>(색이 다른 포켓몬)야 — 아주 귀해!`);
        playSound('tera');
    } else {
        setDialog(`앗! 야생 <span class="em">${mon.name}</span>(Lv.${game.enemy.lv})${ga(mon.name)} 나타났다!`);
        playSound('encounter');
    }
    setTimeout(nextQuestion, isTera ? 1400 : 900);
}

function startSplit() {
    game.phase = 'split';
    game.splitSteps = game.currentQ.steps;
    game.splitIdx = 0;
    renderSplitStep();
}

function throwBall() {
    if (game.phase !== 'catchReady') return;
    game.phase = 'throwing';
    const ball = game.ball || { name: '몬스터볼', rate: 0.6 };
    $('battleActions').innerHTML = '';
    setDialog(`${ball.name}을(를) 던졌다!`);
    playSound('throw');
    const caught = Math.random() < ball.rate;
    const shakeTarget = caught ? 3 : 1 + Math.floor(Math.random() * 2); // 잡으면 3번, 빗나가면 1~2번

    const ballEl = $('thrownBall');
    ballEl.className = 'thrown-ball flying';
    ballEl.style.background = `url('${ballSprite(ball.name)}') center/contain no-repeat`; // 등급별 실제 볼 그림
    ballEl.style.border = 'none';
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
}

function toast(html, ms) {
    const t = $('gameToast');
    t.innerHTML = html;
    t.classList.add('show');
    clearTimeout(toast._t); // 공유 요소라 이전 토스트 타이머를 취소 — 겹칠 때 새 토스트가 조기에 잘리는 것 방지
    toast._t = setTimeout(() => t.classList.remove('show'), ms || 2200);
}

function todayKey() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

function trainerRank() {
    let name = RANKS[0][1];
    for (const [n, r] of RANKS) if (game.caught.size >= n) name = r;
    return name;
}

function updateBattleUI() {
    const e = game.enemy;
    const pct = (e.hp / e.maxHp) * 100;
    const bar = $('enemyHpBar');
    bar.style.width = pct + '%';
    bar.style.background = pct > 50 ? 'var(--hp-green)' : pct > 25 ? 'var(--hp-yellow)' : 'var(--hp-red)';
    $('playerHearts').innerHTML = '❤️'.repeat(game.hearts) + '🤍'.repeat(3 - game.hearts);
    $('playerRankSm').textContent = game.mega ? 'MEGA!' : (game.combo > 0 ? 'COMBO ' + game.combo : 'CATCH!');
}

function updateMapUI() {
    checkDaily();
    const d = game.daily || {};
    const _rg = d.reviewGoal || 0, _rd = d.reviewDone || 0;
    const _total = dexTotal(), _caught = game.caught.size;
    $('dailyBanner').innerHTML = `🔥 <b>${d.streak || 1}일</b> 연속 출석 · 최고 ${d.best || 1}일 · 🔮 진화의 돌 <b>${game.dust || 0}</b><br>`
        + (d.forgiven ? `🛡️ 하루 쉬었지만 출석은 그대로 이어졌어!<br>` : '')
        + (d.done ? `🎯 오늘의 미션 완료! 🔮 ${tomorrowTeaser()}`
                  : `🎯 오늘의 미션: 정답 <b>${d.count || 0}/${d.target || DAILY_TARGET}</b> 맞히기`)
        + (_rg ? ((d.reviewMissionDone || _rd >= _rg)
                  ? `<br>🔁 오늘의 복습 완료! 👏`
                  : `<br>🔁 오늘의 복습 <b>${_rd}/${_rg}</b> — 아무 사냥터나 가면 약점부터 나와!`) : '')
        // 실물 보상 로드맵: 모은 도장과 '다음 보상까지' 한 줄(받을 차례면 부모님께 보여주라고 안내)
        + (() => { const r = rewardRoadmapLine(); return r ? `<br>${r}` : ''; })()
        // 복습 정착도(REVIEW-VIZ): 유형별 Leitner 박스를 성장 단계로 한 줄 요약(낮은 박스=새싹·높은 박스=정착)
        + (() => { const g = reviewGrowthSummary(); return g ? `<br>🌳 복습 정착도: ${g}` : ''; })()
        // 오늘의 단어(WORD-TEST, B): WORDS 있는 과목만. 미완료면 '단어장에서 점검하자' 유도, 완료면 칭찬. (영어 전용 — 다른 과목은 dayWords 빈 배열)
        + (() => { const dw = (d.dayWords || []).length; if (!dw) return '';
                   return d.wordMissionDone ? `<br>📒 오늘의 단어 점검 완료! 👏`
                       : `<br>📒 오늘의 단어 <b>${(d.wordTested || []).length}/${dw}</b> — 📒단어장에서 점검해 보자!`; })()
        // 엔드게임: 도감을 거의 다 모으면 '반짝이 도감'을 새 목표로 제시(콘텐츠 절벽 완화)
        + (_total > 0 && _caught >= _total * 0.8
            ? `<br>✨ 반짝이 도감 <b>${game.shinySet.size}/${_total}</b> — 다 모으면 진정한 마스터!`
            : '')
        // 급소 찬스(A 상시 노출): 현재 약점 유형을 보여줘 "약점을 맞히면 급소(포획률↑)"를 인지시킴
        + (() => { const w = weakCatLabels(3); return w.length ? `<br>💥 급소 찬스: <b>${w.join('·')}</b> — 맞히면 포획률 ↑!` : ''; })();
    $('trainerRank').textContent = trainerRank() + (hasMegaStone() ? ' 💎' : '');
    $('trainerCatches').textContent = game.caught.size + '마리';
    // 배지 루트(BADGE_ROUTE, 영어 파일럿): 단원이 아닌 스킬 과목은 '여정 루트 + 숙달 배지' 동적 맵. semester 검사보다 먼저(영어는 semester 없음).
    if (typeof BADGE_ROUTE !== 'undefined' && BADGE_ROUTE) { renderBadgeRoute(); return; }
    // 단원 모델(P1, 이중 모드): 지역에 semester가 있으면 동적 2단 맵(학기→단원). 없으면 아래 기존 하드코딩 미리보기.
    if (Object.values(AREAS).some(a => a.semester)) { renderUnitMap(); return; }
    // 지역 미리보기 스프라이트 (잡은 건 컬러, 못 잡은 건 실루엣)
    for (const [key, area] of Object.entries(AREAS)) {
        const el = $('preview' + key.charAt(0).toUpperCase() + key.slice(1));
        if (!el) continue;
        el.innerHTML = area.pool.slice(0, 3).map(p =>
            `<img class="pixel-sprite" src="${SPRITE}${p.id}.png" style="${game.caught.has(p.id) ? '' : 'filter:brightness(0) opacity(0.4);'}" alt="">`
        ).join('');
        // VMAX 레이드 배지
        const badge = $('vmaxBadge_' + key);
        if (badge) {
            if (raidAvailable(key)) {
                badge.textContent = '⚡VMAX 레이드!';
                badge.style.display = 'inline-block';
            } else if (game.vmaxCleared.has(key)) {
                badge.textContent = 'VMAX ✓';
                badge.style.display = 'inline-block';
                badge.style.animation = 'none';
            } else {
                badge.style.display = 'none';
            }
        }
    }
    const _needAreas = Object.keys(AREAS).filter(k => k !== 'legend');
    const _clearedN = _needAreas.filter(k => game.vmaxCleared.has(k)).length;
    const _lc = $('legendCard');
    _lc.classList.toggle('locked', _clearedN < _needAreas.length);
    _lc.setAttribute('data-lockmsg', `${_needAreas.length}개 지역 VMAX 레이드를 모두 깨면 열려요! (${_clearedN}/${_needAreas.length})`);
}

// 단원 모델(P1) 2단 맵: 학기(semester) 탭 → 그 학기 단원 카드. #unitMap 컨테이너에 동적 렌더.
// (전설 카드의 학기별 처리는 슬라이스3에서 추가.) 새 모델 게임만 호출됨.
function renderUnitMap() {
    const sems = [...new Set(Object.values(AREAS).map(a => a.semester).filter(Boolean))].sort();
    if (!game.curSemester || sems.indexOf(game.curSemester) < 0) game.curSemester = sems[0];
    const cont = $('unitMap'); if (!cont) return;
    const tabs = sems.map(s => `<button class="sem-tab${s === game.curSemester ? ' active' : ''}" onclick="selectSemester('${s}')">${s}</button>`).join('');
    // 과거처럼 '한 줄에 한 개씩' 풍부한 카드(area-card 재사용): 아이콘 · 이름+진행도 · 포켓몬 미리보기 · 레이드/전설 배지.
    const ICON = { 'bg-grass': '🌿', 'bg-cave': '⛰️', 'bg-dragon': '🐉', 'bg-dojo': '🥋', 'bg-legend': '✨' };
    const areaCls = bg => 'area-' + String(bg || 'bg-grass').replace('bg-', '');
    const preview = a => a.pool.slice(0, 3).map(p =>
        `<img class="pixel-sprite" src="${SPRITE}${p.id}.png" style="${game.caught.has(p.id) ? '' : 'filter:brightness(0) opacity(0.4);'}" alt="">`).join('');
    const cards = Object.entries(AREAS).filter(([k, a]) => a.semester === game.curSemester).map(([k, a]) => {
        let cls = `area-card ${areaCls(a.bg)}`, attrs = '', desc, badge = '';
        if (a.legend) { // 학기별 전설 카드 (그 학기 단원 VMAX를 다 깨면 해금)
            const open = legendUnlocked(k);
            const need = Object.keys(AREAS).filter(x => AREAS[x].semester === a.semester && !AREAS[x].legend);
            const done = need.filter(x => game.vmaxCleared.has(x)).length;
            desc = `${a.semester} 종합 · 전설 포켓몬!`;
            if (!open) { cls += ' locked'; attrs = ` data-lockmsg="${a.semester} 단원 VMAX ${done}/${need.length} 깨면 열림"`; }
        } else {
            const got = a.pool.filter(p => game.caught.has(p.id)).length;
            desc = `${got}/${a.pool.length}마리 수집`;
            badge = raidAvailable(k) ? ' <span class="vmax-badge">⚡VMAX 레이드!</span>'
                : game.vmaxCleared.has(k) ? ' <span class="vmax-badge">VMAX ✓</span>' : '';
        }
        return `<div class="${cls}"${attrs} onclick="enterArea('${k}')">`
            + `<div class="area-icon">${ICON[a.bg] || '📘'}</div>`
            + `<div><div class="area-name">${a.name || a.unit}${badge}</div><div class="area-desc">${desc}</div></div>`
            + `<div class="area-preview">${preview(a)}</div></div>`;
    }).join('');
    cont.innerHTML = `<div class="sem-tabs">${tabs}</div>${cards}`;
}
function selectSemester(s) { game.curSemester = s; renderUnitMap(); }

// 배지 루트(BADGE_ROUTE, 영어 파일럿 2026-06-23) — 단원으로 나누기 힘든 스킬 과목을 '연결된 여정 루트 + 영역별 숙달 배지'로.
// 소프트 진행: 모든 노드 입장 가능(약점 우선 SRS 그대로), 화살표=추천 순서·배지=숙달 목표만. 하드 잠금 아님.
// 영역↔tier(1:1)라 숙달 신호 = tierStats[tier] 첫시도 정답률(정착=정답률≥0.8·표본≥8). 전설은 종합 보스라 VMAX 클리어를 배지로.
function areaBadgeState(key) {
    const a = (typeof AREAS !== 'undefined') && AREAS[key]; if (!a) return 'none';
    if (a.legend || key === 'legend') return (legendUnlocked(key) && game.vmaxCleared.has(key)) ? 'badge' : (legendUnlocked(key) ? 'learning' : 'locked');
    const s = tierStatsState()[String(a.tier)] || { c: 0, t: 0 };
    if (s.t >= 8 && s.c / s.t >= 0.8) return 'badge';
    return s.t > 0 ? 'learning' : 'none';
}
function renderBadgeRoute() {
    const cont = $('unitMap'); if (!cont) return;
    const ICON = { 'bg-grass': '🌿', 'bg-cave': '⛰️', 'bg-dragon': '🐉', 'bg-dojo': '🥋', 'bg-legend': '✨' };
    const MARK = { badge: '🥇', learning: '🌱', none: '⚪', locked: '🔒' };
    const areaCls = bg => 'area-' + String(bg || 'bg-grass').replace('bg-', '');
    const preview = a => a.pool.slice(0, 3).map(p =>
        `<img class="pixel-sprite" src="${SPRITE}${p.id}.png" style="${game.caught.has(p.id) ? '' : 'filter:brightness(0) opacity(0.4);'}" alt="">`).join('');
    const ordered = Object.entries(AREAS).sort((x, y) => (x[1].tier || 0) - (y[1].tier || 0));
    const nextEntry = ordered.find(([k]) => areaBadgeState(k) !== 'badge');
    const nextKey = nextEntry ? nextEntry[0] : null;
    let badges = 0;
    const nodes = ordered.map(([k, a], i) => {
        const st = areaBadgeState(k); if (st === 'badge') badges++;
        const s = tierStatsState()[String(a.tier)] || { c: 0, t: 0 };
        const pct = s.t ? Math.round(s.c / s.t * 100) : 0;
        const isNext = k === nextKey;
        let desc;
        if (st === 'locked') {
            const need = Object.keys(AREAS).filter(x => x !== k && !AREAS[x].legend && x !== 'legend');
            const done = need.filter(x => game.vmaxCleared.has(x)).length;
            desc = `🔒 ${need.length}개 영역 정복하면 열려 (${done}/${need.length})`;
        } else if (st === 'badge') desc = `🥇 정착!${s.t ? ` (정답률 ${pct}%)` : ''}`;
        else if (st === 'learning') desc = `🌱 배우는 중${s.t ? ` (정답률 ${pct}%)` : ''}`;
        else desc = '아직 시작 안 했어';
        const link = i < ordered.length - 1 ? '<div class="route-link">┃</div>' : '';
        return `<div class="area-card ${areaCls(a.bg)} route-node${isNext ? ' route-next' : ''}" onclick="enterArea('${k}')">`
            + `<div class="route-mark">${MARK[st]}</div>`
            + `<div class="area-icon">${ICON[a.bg] || '📘'}</div>`
            + `<div><div class="area-name">${a.name}${isNext ? ' <span class="route-goal">👉 다음 목표</span>' : ''}</div><div class="area-desc">${desc}</div></div>`
            + `<div class="area-preview">${preview(a)}</div></div>${link}`;
    }).join('');
    const header = `<div class="route-head">🏅 배지 <b>${badges}/${ordered.length}</b>`
        + (nextKey ? ` · 다음 목표 → <b>${AREAS[nextKey].name}</b>` : ' · 전부 정착! 🏆') + '</div>';
    const css = '<style>'
        + '.route-head{text-align:center;font-weight:800;margin:6px 0 10px;font-size:.95rem;}'
        + '.route-mark{flex-shrink:0;width:1.5em;text-align:center;font-size:1.3rem;line-height:1;}'
        + '.route-goal{font-size:.72rem;color:#1565c0;font-weight:800;}'
        + '.route-next{outline:3px solid #1565c0;outline-offset:2px;}'
        + '.route-link{text-align:center;color:#9bb;line-height:.6;font-size:1.1rem;margin:1px 0;}'
        + '</style>';
    cont.innerHTML = css + header + nodes;
}

// 후보 3개를 뽑아 복습 우선순위(reviewPriority: 복습 due 지배 + 약한 유형 가산)가 가장 높은 문제를 낸다.
// 가끔(20%)은 순수 랜덤으로 다양성을 남긴다. 4게임 공통(social도 이 함수를 호출).
function weightedQuestion(tier) {
    game.qShownAt = Date.now(); // 유창성 측정 시작점(출제 시각) — 응답까지 경과로 자동화 판정
    // 단원 모델(P1, 이중 모드): 현재 지역에 자기 생성기(area.gen)가 있으면 그걸로 단원 문제를 내고,
    // 없으면 기존 과목 공통 genQuestion(난이도 tier). 새 모델로 이주한 게임만 area.gen을 가지므로 나머지는 무변.
    const _area = (typeof AREAS !== 'undefined') && AREAS[game.area];
    const genQ = (_area && _area.gen) ? _area.gen : genQuestion;
    // 적응 난이도: 일반 야생만 최근 성적으로 ±1 조정. 테라(유형 고정)·레이드(단계 학습)는 명목 티어 유지.
    const t = (game.enemy && (game.enemy.tera || game.enemy.raid)) ? tier : effectiveTier(tier);
    const eased = t < tier; // 적응 난이도로 명목보다 쉬워진 문제 — 숙달 콤보(메가/마스터볼)에서 제외해 보상을 '실제 난도 정복'에 묶음
    // 변형 재시도: forceCat이 있으면 같은 유형(새 숫자/보기)을 우선 출제하고 1회 소비. 못 찾으면 일반 가중으로 폴백(폴백도 reviewPriority가 그 유형을 선호).
    const force = game.forceCat; game.forceCat = null;
    if (force) { for (let i = 0; i < 24; i++) { const q = genQ(t); if (q.cat === force || (q.cat && q.cat.split('-')[0] === force)) { q._tier = t; q._eased = eased; return q; } } } // 정확(trio) 또는 topic 접두(social) 매칭
    const cand = [genQ(t), genQ(t), genQ(t)];
    if (Math.random() < 0.2) { cand[0]._tier = t; cand[0]._eased = eased; return cand[0]; }
    let best = cand[0], bs = reviewPriority(best.cat);
    for (let i = 1; i < cand.length; i++) {
        const s = reviewPriority(cand[i].cat);
        if (s > bs) { best = cand[i]; bs = s; }
    }
    best._tier = t; // 난이도 보정 리포트용 — 이 문제가 실제 출제된 (effective) tier
    best._eased = eased;
    return best;
}

// 난이도(tier) 보정 리포트 — tier 라벨이 실측 난이도와 맞는지 추적(부모 대시보드가 역전 감지).
// game.stats는 cat(유형)별이라 tier 단위 신호가 없었다. weightedQuestion이 각인한 _tier로 첫시도 정답률을 tier별 누적.
function tierStatsState() {
    if (!game.tierStats) { try { game.tierStats = JSON.parse(localStorage.getItem(STORE + 'tierStats')) || {}; } catch (e) { game.tierStats = {}; } }
    return game.tierStats;
}
function markTier(correct) {
    const tr = game.currentQ && game.currentQ._tier;
    if (!tr || game.retryUsed) return; // 일반 야생(weightedQuestion 출제)·첫 시도만 — 레이드(_tier 없음)·재시도 제외
    // 단원 모델(P1): 난이도(diff)가 단원마다 의미가 달라(각도 3 ≠ 곱셈 3) '단원명 난이도'로 키잉.
    // 단원 아닌 게임(area.unit 없음)은 기존처럼 난이도만 → tierStats 숫자 키 유지(대시보드 호환).
    const _area = (typeof AREAS !== 'undefined') && AREAS[game.area];
    const key = (_area && _area.unit) ? (_area.unit + ' ' + tr) : String(tr);
    const ts = tierStatsState();
    const s = ts[key] || (ts[key] = { c: 0, t: 0 });
    s.t++; if (correct) s.c++;
}

// ── 학습 루프 (math·english·korean 공통 — 2026-06-17 엔진 통합) ──
// 답안 채점·유형 통계·오답 흐름(재시도→원리/풀이 카드→분할 스캐폴딩). nextQuestion은 과목별 문제 렌더러라 data가 정의한다.
// social은 보기-좁히기 흐름이라 자체 answer/resolve/answerSplit로 오버라이드 — 이 함수들은 social에선 호출되지 않는다.
// 과목별 차이는 data 상수로 주입: REVIEW_BTN(복습 버튼 라벨)·SPLIT_NUMERIC(분할 입력 숫자 키패드 여부).
function answerMC(el, idx) {
    if (game.phase !== 'question') return;
    const val = game.currentQ.choices[idx];
    game.lastAnswer = val;
    const correct = val === game.currentQ.answer;
    // 정답 보기 공개는 맞혔거나 재시도까지 쓴 뒤에만 (첫 오답엔 스스로 고칠 기회)
    if (correct || game.retryUsed) {
        document.querySelectorAll('.q-option').forEach(o => {
            if (game.currentQ.choices[o.dataset.i] === game.currentQ.answer) o.classList.add('correct');
        });
    }
    if (!correct) el.classList.add('wrong');
    game.lastElapsed = Date.now() - (game.qShownAt || Date.now()); // 유창성: 출제→응답 경과(ms)
    resolveAnswer(correct);
}

function answerInput() {
    if (game.phase !== 'question') return;
    const input = $('qInput');
    const val = (input.value || '').replace(/[\s,]/g, '');
    if (!val) { setDialog('답을 입력해 줘!'); return; }
    game.lastAnswer = val;
    game.lastElapsed = Date.now() - (game.qShownAt || Date.now()); // 유창성: 출제→응답 경과(ms)
    resolveAnswer(val.toLowerCase() === String(game.currentQ.answer).toLowerCase());
}

function resolveAnswer(correct) {
    game.phase = 'resolving';
    // 유형별 학습 통계 누적 (트레이너 카드)
    const statCat = (game.currentQ && game.currentQ.cat) || 'etc';
    const wasWeak = isWeakCat(statCat); // 급소 판정 — 이 답을 stats에 반영하기 '전' 기준(약점 극복 순간 발화)
    const st = game.stats[statCat] || (game.stats[statCat] = { c: 0, t: 0 });
    st.t++; if (correct) st.c++;
    if (correct) sessionState().solved++; // 세션 요약: 푼 문제 누적(런타임)
    if (correct) { const lr = longingRecoveryToast(); if (lr) toast(lr, 3500); } // 그리움 회복: 비웠다 돌아와 첫 정답에 1회
    updateReview(game.currentQ && game.currentQ.cat, correct && !game.retryUsed); // 간격 반복: 첫 시도 정답=승급, 그 외=박스0
    // 단어 단위 간격 반복(WORD-SRS): 단어 문제(currentQ.word)는 그 단어의 정착도도 갱신 + 오늘의 단어 진척. .word 없는 과목/유형은 무시.
    if (game.currentQ && game.currentQ.word) {
        updateWordReview(game.currentQ.word, correct && !game.retryUsed);
        markWordTested(game.currentQ.word);
    }
    markTier(correct); // 난이도(tier)별 첫시도 정답률 누적 — 라벨 보정 리포트용
    if (correct) {
        playSound('correct');
        const sprite = $('enemySprite');
        sprite.classList.remove('idle');
        sprite.classList.add('hit');
        setTimeout(() => { sprite.classList.remove('hit'); sprite.classList.add('idle'); }, 550);

        game.combo++;
        // 숙달 콤보: 적응 난이도로 '완화된(eased)' 문제는 메가/마스터볼로 안 이어지게 — 보상이 운·쉬운 farming이
        // 아니라 '명목 난도 이상을 연속 정복'에 묶이도록(콤보 표시는 그대로, 보상 게이트만 숙달 기준).
        if (game.currentQ && !game.currentQ._eased && !game.enemy.raid && !game.enemy.readBoss) game.masteryCombo = (game.masteryCombo || 0) + 1;
        game.missStreak = 0;
        gainProgress();

        // 급소: 자주 틀리던(약한) 유형을 첫 시도에 맞히면 포획률↑+돌(캡 존중)+연출. 데미지 아님 → 전투 길이·연습량 보존.
        let critMsg = '';
        if (wasWeak && !game.retryUsed && !game.enemy.raid) {
            sessionState().weakImproved++;                                       // 세션 요약: 약점 돌파 누적(급소 조건과 동일)
            game.ballBonus = (game.ballBonus || 0) + 0.12;                       // pickBall이 포획률에 더함
            if (game.daily && !game.daily.done) game.dust = (game.dust || 0) + 1; // §8 daily 캡 존중
            critMsg = `<br>💥 <b>급소!</b> 약했던 '${catLabel(statCat)}'를 맞혔어 — 포획률 ↑!`;
        }
        const overcameMsg = overcomeMessage(); // 변형 재시도 극복(RETRY-VARIANT) — 첫 오답 후 같은 유형 변형을 맞혔을 때만

        // 데미지: 메가 진화 중엔 2 (레이드는 단계 학습이라 항상 1)
        const wasMega = game.mega;
        const dmg = (game.mega && !game.enemy.raid && !game.enemy.readBoss) ? 2 : 1; // 독해 보스는 단계당 정확히 1(메가 더블데미지로 독해 단계 건너뛰기 방지)
        game.enemy.hp = Math.max(0, game.enemy.hp - dmg);

        // 메가 진화 발동 체크 (메가스톤 보유 + 숙달 콤보 3 — 완화된 쉬운 문제 연타로는 안 열림)
        let megaMsg = '';
        if (!game.mega && (game.masteryCombo || 0) >= 3 && hasMegaStone() && game.enemy.hp > 0 && !game.enemy.readBoss) {
            activateMega();
        } else if ((game.masteryCombo || 0) === 3 && !hasMegaStone()) {
            megaMsg = ' <span style="font-size:0.85rem; color:#888;">(메가스톤이 있다면 메가 진화했을 텐데... VMAX 레이드를 클리어하자!)</span>';
        }

        updateBattleUI();

        if (game.enemy.hp <= 0) {
            setDialog(`효과는 굉장했다! <span class="em">${game.enemy.name}</span>${ga(game.enemy.name)} 비틀거린다... 지금이 기회야!${critMsg}${overcameMsg}`);
            readyCatch();
        } else {
            const hitMsg = wasMega && dmg === 2
                ? `<b>메가 펀치!</b> 데미지 2! (남은 HP ${game.enemy.hp})`
                : `명중! ${game.enemy.name}의 HP가 줄었다! (남은 HP ${game.enemy.hp})`;
            const seCue = (!game.retryUsed && Math.random() < 0.2) ? selfExplainCue() : '';
            setDialog(hitMsg + megaMsg + critMsg + overcameMsg + fluencyCue() + seCue);
            setTimeout(nextQuestion, seCue ? 2200 : 1300); // 자기설명 유도 시 읽을 여유
        }
    } else {
        playSound('wrong');
        const firstMiss = !game.retryUsed;
        let megaNote = '';

        if (firstMiss) {
            // 첫 오답에만 반격 연출 + 하트 차감 (재시도 후 또 틀려도 추가 차감 없음)
            const enemy = $('enemySprite');
            enemy.classList.remove('idle');
            enemy.classList.add('attacking');
            const player = $('playerSprite');
            setTimeout(() => { player.classList.add('hit'); playSound('hit'); }, 280);
            setTimeout(() => {
                enemy.classList.remove('attacking'); enemy.classList.add('idle');
                player.classList.remove('hit');
            }, 700);

            game.hearts--;
            game.combo = 0;
            game.masteryCombo = 0;
            game.missStreak = (game.missStreak || 0) + 1;
            if (game.mega) endMega(); // 메가는 조용히 해제 — '풀렸다...' 상실 메시지는 제거(오답=상실 낙인 방지, 엔진 전반의 무낙인 기조와 일치)
            updateBattleUI();
            megaNote = '';
        }

        if (game.hearts <= 0) {
            game.phase = 'rest';
            setDialog(`정답은 <b>${fmtAns(game.currentQ.answer)}</b>. 후유, 좀 힘들었지? 그런데 ${game.enemy.name}${ga(game.enemy.name)} <b>도망가지 않고 너를 기다리고 있어</b>!`);
            setTimeout(() => {
                showPrincipleCard(`
                    <button class="pixel-btn red" onclick="retryBattle()">&#x1F4AA; 기운 차리고 다시 도전!</button>
                    <button class="pixel-btn blue" onclick="openSchool()">${REVIEW_BTN}</button>
                    <button class="pixel-btn" onclick="goMap()">맵으로 돌아가기</button>`,
                    null,
                    '괜찮아! 틀린 만큼 강해지는 거야');
            }, 1300);
        } else if (firstMiss) {
            // A'. 같은 유형 '변형' 1회 재시도: 정답은 아직 비밀! 새 숫자/보기로 원리를 다시 인출(힌트 동반).
            // 같은 문제를 그대로 다시 보여주면(특히 MC는 오답 보기가 표시돼) 소거법으로 풀려 인출이 약해짐 → 변형으로 교체.
            game.retryUsed = true;
            game.forceCat = game.currentQ && game.currentQ.cat; // weightedQuestion이 같은 유형 변형을 우선 출제
            const heartsLeft = game.hearts;
            const cheer = pick(['괜찮아, 비슷한 문제로 다시!', '아깝다! 비슷한 걸로 한 번 더!', '거의 다 왔어, 비슷한 문제 도전!']);
            setDialog(`${cheer}${megaNote} (하트 ${heartsLeft}개 남음)`);
            setTimeout(() => {
                nextQuestion();        // forceCat 변형 선택 + 과목별 렌더 (이 안에서 retryUsed=false 됨)
                game.retryUsed = true; // 변형은 1회만 — 또 틀리면 2차 오답(정답·원리 공개)로
                setDialog(`${cheer} (하트 ${heartsLeft}개 남음)`);
                showHintLine();        // 변형의 힌트 — 첫 재시도 스캐폴딩 유지
            }, 1300);
        } else {
            // C. 두 번째 오답: 정답 공개 + 원리/풀이 카드 (함정 오답이면 콕 집어 설명)
            const trap = game.currentQ.traps && game.currentQ.traps[String(game.lastAnswer)];
            const cheer = pick(['괜찮아, 틀리면서 배우는 거야!', '실수는 두뇌가 자라는 소리래!', '좋은 도전이었어!']);
            const dlg = trap
                ? `${cheer} (하트 ${game.hearts}개 남음)`
                : `${cheer} 정답은 <b>${fmtAns(game.currentQ.answer)}</b>. (하트 ${game.hearts}개 남음)`;
            setDialog(dlg);
            // B. 분할 공격: 쪼갤 수 있는 문제면 차근차근 모드 제공
            const splitBtn = (game.currentQ.steps && !game.enemy.raid)
                ? `<button class="pixel-btn gold" onclick="startSplit()">&#x1F50D; 분할 공격!</button>` : '';
            setTimeout(() => {
                showPrincipleCard(
                    `${splitBtn}<button class="pixel-btn blue" onclick="nextQuestion()">알겠어, 다시 공격!</button>`,
                    trap || game.currentQ.principle,
                    trap ? '함정에 걸렸어! 이건 잘 틀리는 부분이야' : null
                );
            }, 1300);
        }
    }
}

function renderSplitStep() {
    game.splitTries = 0; // 새 단계는 시도 횟수 초기화(2회 막히면 답 공개·진행)
    const step = game.splitSteps[game.splitIdx];
    const n = game.splitSteps.length;
    setDialog(`&#x1F50D; <b>분할 공격</b> — 한 단계씩 차근차근! (${game.splitIdx + 1}/${n})`);
    $('hintLine').className = 'hint-line'; $('hintLine').textContent = '';
    $('questionArea').innerHTML = `<div class="q-card">${step.text}</div>
        <div class="q-input-row">
            <input type="text" class="q-input" id="splitInput" inputmode="${SPLIT_NUMERIC ? 'numeric' : ''}" placeholder="${step.placeholder || '답을 쓰세요'}" onkeydown="if(event.key==='Enter')answerSplit()">
            <button class="pixel-btn red" onclick="answerSplit()">확인!</button>
        </div>`;
    $('battleActions').innerHTML = `<button class="pixel-btn gold" onclick="showSplitHint()">힌트</button>`;
    setTimeout(() => { const i = $('splitInput'); if (i) i.focus(); }, 100);
}

function answerSplit() {
    if (game.phase !== 'split') return;
    const step = game.splitSteps[game.splitIdx];
    const val = ($('splitInput').value || '').replace(/[\s,]/g, '');
    if (!val) { setDialog('답을 입력해 줘!'); return; }
    if (val.toLowerCase() === String(step.answer).toLowerCase()) {
        playSound('correct');
        game.splitIdx++;
        if (game.splitIdx >= game.splitSteps.length) splitComplete(false);
        else renderSplitStep();
    } else {
        playSound('wrong');
        game.splitTries = (game.splitTries || 0) + 1;
        if (game.splitTries >= 2) {
            // 막다른 길 방지: 한 단계에서 두 번 막히면 그 단계 답을 보여주고 다음 단계로 넘긴다.
            // (가장 많이 스캐폴딩된 경로가 유일하게 '영구히 갇히던' 곳이었음 — 좌절 방지)
            setDialog(`이 단계의 답은 <b>${fmtAns(step.answer)}</b>! 천천히 보고 다음으로 가 보자.`);
            game.splitIdx++;
            setTimeout(() => {
                if (game.splitIdx >= game.splitSteps.length) splitComplete(true);
                else renderSplitStep();
            }, 1300);
        } else {
            setDialog('거의 다 왔어! 힌트를 보고 다시 해볼까?');
            showSplitHint();
        }
    }
}

// 분할 완료 처리(정상 풀이/답 공개 공용) → 적에게 한 방 (학습 보조라 콤보/메가는 없음)
function splitComplete(revealed) {
    const sprite = $('enemySprite'); sprite.classList.remove('idle'); sprite.classList.add('hit');
    setTimeout(() => { sprite.classList.remove('hit'); sprite.classList.add('idle'); }, 550);
    game.enemy.hp = Math.max(0, game.enemy.hp - 1);
    gainProgress();
    game.phase = 'resolving';
    let healMsg = '';
    if (game.hearts < 3) { game.hearts++; healMsg = ' 끝까지 푼 보상으로 <b>하트 1개 회복</b>! ❤️'; }
    updateBattleUI();
    setDialog((revealed ? '함께 끝까지 풀었어! 다음엔 스스로 도전해 보자!' : '&#x2728; 차근차근 풀어서 명중! 단계로 나누니 쉽지?') + healMsg);
    setTimeout(() => {
        if (game.enemy.hp <= 0) { setDialog(`${game.enemy.name}${ga(game.enemy.name)} 비틀거린다... 지금이 기회야!`); readyCatch(); }
        else nextQuestion();
    }, 1300);
}

function ymdShift(n) { const d = new Date(); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

// ── 간격 반복(Leitner) — 유형별 복습 스케줄 (4게임 공통, 2026-06-17) ──
// 정렬·비교가 필요해 날짜를 '일 번호'(epoch day) 정수로 다룬다. todayKey는 비패딩 문자열이라 대소 비교 불가.
function dayNum(d) { return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 86400000); }
function todayNum() { return dayNum(new Date()); }

// game.review 최초 접근 시 localStorage에서 지연 복원. save()도 이걸 거쳐 기록 → 로드 전 save가 덮어쓰지 않음.
function reviewState() {
    if (!game.review) { try { game.review = JSON.parse(localStorage.getItem(STORE + 'review')) || {}; } catch (e) { game.review = {}; } }
    return game.review;
}

// 스케줄 갱신 — clean(첫 시도 정답)이면 박스 승급(간격↑), 아니면 박스0(곧 다시 복습). cat 없으면(레이드 단계 등) 무시.
function updateReview(cat, clean) {
    if (!cat) return;
    pushRecent(clean); // 적응 난이도용 최근 성적 윈도(레이드 단계는 cat 없어 제외)
    const R = reviewState();
    const existing = R[cat];
    const wasDue = !!(existing && existing.due <= todayNum()); // 오늘 복습 예정이던 유형인가 (신규 첫 등장은 복습 아님)
    const r = existing || (R[cat] = { box: 0, due: todayNum() });
    // 유창성: 기초-연산 유형은 '빠르고 정확'해야 승급. 느린 정답은 승급 보류(박스 유지 → 자동화될 때까지 더 자주).
    if (!clean) r.box = 0;
    else if (isFluencyCat(cat) && answerWasSlow()) { /* 느린 정답 — 박스 유지 */ }
    else r.box = Math.min(r.box + 1, REVIEW_INTERVALS.length - 1);
    r.due = todayNum() + REVIEW_INTERVALS[r.box];
    r.seen = todayNum();
    if (wasDue) { markReviewProgress(); if (clean) sessionState().reviewed++; } // 오늘 due였던 유형을 풀면 복습 미션 진척 + 세션 요약 복습 카운트(첫시도 정답만)
    save(); // 스케줄·미션 진척을 매 답안마다 영속(오답 경로엔 별도 save가 없으므로)
}

// 복습 미션 — 하루 시작 시 due였던 유형(reviewGoal)을 모두 다시 풀면 1회 보상.
function markReviewProgress() {
    const d = game.daily;
    if (!d || !d.reviewGoal || d.reviewMissionDone) return;
    d.reviewDone = (d.reviewDone || 0) + 1;
    if (d.reviewDone >= d.reviewGoal) {
        d.reviewMissionDone = true;
        game.dust = (game.dust || 0) + 5;
        toast('🔁 <b>오늘의 복습 완료!</b><br><span style="font-size:0.85rem;">진화의 돌 +5 🔮 · 약점을 다시 봤어, 최고야!</span>');
    }
}

// 출제 우선순위 — 복습 due면 크게 가산(밀린 일수만큼↑), 그 위에 약한 유형(정답률 낮음) 가산.
function reviewPriority(cat) {
    if (!cat) return 0;
    const r = reviewState()[cat];
    const st = game.stats[cat];
    const acc = (st && st.t >= 3) ? st.c / st.t : 1;   // 1=강함/정보없음, 0=약함
    let p = 1 - acc;
    if (r && r.due <= todayNum()) p += 2 + Math.min(todayNum() - r.due, 14) * 0.1;
    return p;
}

// 오늘 복습 due인 유형 수 (맵 배너용).
function reviewDueCount() {
    const t = todayNum();
    return Object.values(reviewState()).filter(r => r && r.due <= t).length;
}

// ════ 복습 정착도 시각화(REVIEW-VIZ, 2026-06-23) — Leitner 박스를 '성장 단계'로 보여 자기조절학습 강화 ════
// 박스(0~4) → 성장 단계. 낮을수록 아직 약함(자주 복습), 높을수록 정착. dashboard.html이 같은 매핑을 독립 보유(부모 화면).
const REVIEW_STAGES = [
    { max: 1,  key: 'sprout',  label: '🌱 새싹',      color: 'var(--hp-red)' },    // box 0~1: 아직 약함(자주 복습)
    { max: 3,  key: 'growing', label: '🌿 자라는 중', color: 'var(--hp-yellow)' }, // box 2~3: 익히는 중
    { max: 99, key: 'rooted',  label: '🌳 정착',      color: 'var(--hp-green)' },  // box 4: 튼튼히 정착
];
function reviewBoxStage(box) {
    const b = Math.max(0, box || 0);
    return REVIEW_STAGES.find(s => b <= s.max) || REVIEW_STAGES[REVIEW_STAGES.length - 1];
}
// 맵 배너 한 줄 요약 — 단계별 유형 수(0인 단계는 생략). 복습 기록 없으면 빈 문자열.
function reviewGrowthSummary() {
    const R = reviewState();
    const cnt = { sprout: 0, growing: 0, rooted: 0 };
    let any = false;
    for (const k in R) { const r = R[k]; if (!r) continue; any = true; cnt[reviewBoxStage(r.box).key]++; }
    if (!any) return '';
    return REVIEW_STAGES.filter(s => cnt[s.key]).map(s => `${s.label} <b>${cnt[s.key]}</b>`).join(' · ');
}

// ════ 단어 단위 간격 반복(WORD-SRS, 2026-06-25) — 유형(cat) Leitner를 '개별 단어'로 확장 ════
// 영어 단어를 한 번 보고 마는 게 아니라 단어별 정착도를 추적: 틀린 단어 box0(자주), 맞으면 박스↑(간격↑[1,2,4,8,16]일).
// 범용 엔진 계층(키 STORE+'wordrev', {en:{box,due,seen}})이지만 현재 소비처는 WORDS를 가진 english뿐 — 다른 과목은
// .word 없는 문제·WORDS 없음으로 자동 비활성. 박스→성장 단계(REVIEW_STAGES)·일 번호(todayNum) 기준은 유형 SRS와 공유.
function wordReviewState() {
    if (!game.wordrev) { try { game.wordrev = JSON.parse(localStorage.getItem(STORE + 'wordrev')) || {}; } catch (e) { game.wordrev = {}; } }
    return game.wordrev;
}
// 단어 스케줄 갱신 — clean(첫 시도 정답 / 점검 '알았어')이면 박스 승급(간격↑), 아니면 박스0(곧 다시). en 없으면 무시.
function updateWordReview(en, clean) {
    if (!en) return;
    const R = wordReviewState();
    const r = R[en] || (R[en] = { box: 0, due: todayNum() });
    if (!clean) r.box = 0;
    else r.box = Math.min(r.box + 1, REVIEW_INTERVALS.length - 1);
    r.due = todayNum() + REVIEW_INTERVALS[r.box];
    r.seen = todayNum();
    save();
}
// 오늘의 단어 — 복습 due(예정) 단어를 모두 담고 + 신규(미학습) 단어 newCount개('복습 위주'). 결정적: 신규는 WORDS 순서대로
// 앞에서 newCount개(랜덤 아님 → 매일 같은 집합 재현·verify 가능). due가 많은 날은 신규를 줄여 부담을 자동 조절.
function todayWordSet(words, newCount) {
    if (!Array.isArray(words) || !words.length) return [];
    const R = wordReviewState(), t = todayNum(), n = (newCount == null) ? 5 : newCount;
    const due = [], fresh = [];
    for (const w of words) {
        const r = R[w.en];
        if (!r) fresh.push(w.en);
        else if (r.due <= t) due.push(w.en);
    }
    return [...due, ...fresh.slice(0, n)];
}
// 오늘의 단어 점검 진척 — 오늘의 단어 집합에 든 단어를 (점검 or 전투에서) 처음 다루면 1회 기록. 다 채우면 보상 1회.
function markWordTested(en) {
    const d = game.daily;
    if (!d || !Array.isArray(d.dayWords) || !d.dayWords.length || d.wordMissionDone) return;
    if (!d.dayWords.includes(en)) return;
    if (!Array.isArray(d.wordTested)) d.wordTested = [];
    if (d.wordTested.includes(en)) { save(); return; }
    d.wordTested.push(en);
    if (d.wordTested.length >= d.dayWords.length) {
        d.wordMissionDone = true;
        game.dust = (game.dust || 0) + 5;
        toast('📒 <b>오늘의 단어 완료!</b><br><span style="font-size:0.85rem;">진화의 돌 +5 🔮 · 오늘 볼 단어를 다 봤어, 최고야!</span>');
    }
    save();
}
// 단어 한 개의 정착 단계 배지(단어장·점검 화면용) — 기록 없으면 '새 단어'. reviewBoxStage(유형 SRS) 매핑 재사용.
function wordReviewStageLabel(en) {
    const r = wordReviewState()[en];
    if (!r) return '<span style="color:#999;">🆕 새 단어</span>';
    const st = reviewBoxStage(r.box);
    return `<span style="color:${st.color}; font-weight:700;">${st.label}</span>`;
}
// 단어 정착 현황 한 줄(맵 배너·단어장) — 단계별 단어 수(0 단계 생략). 기록 없으면 빈 문자열.
function wordGrowthSummary(words) {
    const R = wordReviewState();
    const cnt = { sprout: 0, growing: 0, rooted: 0 };
    let any = false;
    for (const w of (Array.isArray(words) ? words : [])) { const r = R[w.en]; if (!r) continue; any = true; cnt[reviewBoxStage(r.box).key]++; }
    if (!any) return '';
    return REVIEW_STAGES.filter(s => cnt[s.key]).map(s => `${s.label} <b>${cnt[s.key]}</b>`).join(' · ');
}
// 전투 단어 출제 편향 — due/미학습/약한(box≤1) 단어를 우선 출제해 '안 외워진 단어가 더 자주' 나오게. 70%만 적용(나머지는
// 다양성 위해 완전 무작위). words 비면 null → 호출부가 기존 pick으로 폴백.
function pickReviewWord(words) {
    if (!Array.isArray(words) || !words.length) return null;
    if (typeof game === 'undefined') return null; // 콘텐츠 스모크(게임 상태 없이 genQuestion 단독 실행) 안전 — 호출부가 pick으로 폴백
    const rnd = a => a[Math.floor(Math.random() * a.length)];
    if (Math.random() < 0.3) return rnd(words);
    const R = wordReviewState(), t = todayNum();
    const weak = words.filter(w => { const r = R[w.en]; return !r || r.due <= t || r.box <= 1; });
    return rnd(weak.length ? weak : words);
}
// 오늘의 단어 소프트 자동(WORD-TEST, 2026-06-25) — 하루 첫 맵 진입에 점검을 자동으로 띄움(건너뛰기 가능, 무압박 기조).
// '선택해서 공부'(버튼 옵트인)는 꾸준함이 아이 의지에 달려 약함 → 진입 시 기본 노출. 단 강제 아님: 오버레이의 '나중에 할래'로
// 빠져나갈 수 있어 이탈 방지(스트릭 용서·그리움 신호와 같은 결). 세션당 1회(`game.wordChecked` 런타임 플래그), 오늘 이미 완료했거나
// 오늘의 단어가 없으면 건너뜀. 영어 전용(openWordTest 가드 — 다른 과목은 자동 무동작).
function maybeAutoWordCheck() {
    if (game.wordChecked) return;
    game.wordChecked = true;
    const d = game.daily;
    if (!d || !Array.isArray(d.dayWords) || !d.dayWords.length || d.wordMissionDone) return;
    if (typeof openWordTest !== 'function') return;
    // 환영 토스트가 먼저 보이도록 살짝 지연 + 그 사이 전투로 들어갔으면(맵 이탈) 열지 않음.
    setTimeout(() => { if ($('mapScreen') && $('mapScreen').classList.contains('active')) openWordTest(true); }, 900);
}

// ════ 급소(약점 정복) — 자주 틀리던 유형을 첫 시도에 맞히면 포획률↑+돌(데미지 아님, 페이싱/연습량 보존) ════
// 약점 = 만성(정답률<0.6·표본≥3) 또는 복습 due(박스 낮음). reviewPriority와 같은 약점 신호.
// statKey=정답률 통계 키(trio=cat · social=topic), reviewKey=복습 키(=cat). 판정은 이 답을 stats에 반영하기 '전'에 호출.
function isWeakCat(statKey, reviewKey) {
    const st = game.stats[statKey];
    if (st && st.t >= 3 && (st.c / st.t) < 0.6) return true;
    const r = reviewState()[reviewKey != null ? reviewKey : statKey];
    if (r && r.box <= 1 && r.due <= todayNum()) return true;
    return false;
}
// cat/topic 키 → 사람이 읽는 라벨(과목 data의 CATS 재사용)
function catLabel(key) { const c = (typeof CATS !== 'undefined') && CATS.find(x => x[0] === key); return (c && c[1]) || key; }
// 변형 재시도 극복(RETRY-VARIANT, 2026-06-23) — 첫 오답 후 같은 유형 변형(forceCat→retryUsed)을 맞혔을 때만 발화하는
// 무낙인 격려. 보상 없음(연습량 보존 — 보상-학습 재정렬 기조). social의 '차근차근 잘 풀었어!'(보기 좁히기 성공)와 패리티.
// 레이드(단계 학습)는 변형 재시도 개념 밖이라 제외.
function overcomeMessage() {
    if (!game.retryUsed || (game.enemy && game.enemy.raid)) return '';
    const cat = (game.currentQ && game.currentQ.cat) || 'etc';
    return `<br>💪 <b>${catLabel(cat)}</b>를 다시 풀어 극복했어!`;
}
// 현재 약점(만성) 유형 — 정답률 낮은 순. CATS 라벨 재사용(trio=cat·social=topic 키).
function weakCatsRanked() {
    if (typeof CATS === 'undefined') return [];
    const out = [];
    for (const [key, label] of CATS) { const st = game.stats[key]; if (st && st.t >= 3 && (st.c / st.t) < 0.6) out.push({ key, label, acc: st.c / st.t }); }
    out.sort((a, b) => a.acc - b.acc);
    return out;
}
function weakCatLabels(n) { return weakCatsRanked().slice(0, n || 3).map(x => x.label); } // 맵 배너 '급소 찬스' 상시 노출(A)
function weakCatKeys(n) { return weakCatsRanked().slice(0, n || 3).map(x => x.key); }      // 약점 공략(C)이 강제할 키

// 약점 공략(TE-C, agency) — 약점 유형을 골라 다음 출제를 그 유형으로 강제(forceCat 재사용). 무제한.
function focusWeak() {
    if (game.phase !== 'question') return;
    const keys = weakCatKeys(1);
    if (!keys.length) return;
    game.forceCat = keys[0];   // weightedQuestion이 소비(trio=정확·social=topic 접두 매칭)
    nextQuestion();            // 현재(미응답) 문제를 약점 유형으로 교체
}

// 전투 액션 바(공통 chrome) — 4과목 nextQuestion이 복붙하던 힌트·도망 단일화 + 약점공략 버튼(전투 중 단일 소스).
// extra=과목별 선행 버튼(korean write의 '제출' 등). 약점 있으면 '약점 공략' 노출.
function renderBattleActions(extra) {
    const focus = weakCatKeys(1).length ? '<button class="pixel-btn" onclick="focusWeak()">💥 약점 공략</button>' : '';
    $('battleActions').innerHTML = (extra || '')
        + '<button class="pixel-btn gold" onclick="showHintLine()">힌트</button>'
        + '<button class="pixel-btn" onclick="flee()">도망가기</button>'
        + focus;
}

// ── 적응 난이도 — 최근 성적(첫 시도 정답)으로 명목 티어를 ±1 (4게임 공통, 2026-06-18) ──
// 최근 RECENT_WINDOW문제 윈도(game.recent). 표본이 차면 잘함→+1·어려워함→-1, area 티어 범위로 클램프.
// 세션 간 영속(2026-06-18): 어제 버거워했으면 오늘도 낮은 tier에서 시작 → '열 때마다 다시 어려움'을 제거.
// (수학 회피 대응: 적응 완화가 6문제 전에 그만두던 아이에게 한 번도 작동 못 하던 문제 해결.)
function recentState() {
    if (!game.recent) { try { game.recent = JSON.parse(localStorage.getItem(STORE + 'recent')) || []; } catch (e) { game.recent = []; } }
    return game.recent;
}
function pushRecent(clean) {
    const r = recentState();
    r.push(clean ? 1 : 0);
    if (r.length > RECENT_WINDOW) r.shift();
}

// 자기설명 프롬프트(파일럿, 2026-06-18) — 정답 직후 가끔 "왜?"를 스스로 설명하도록 유도하는 한 줄.
// 강제·보상·페이즈 변화 없음(전투 루프 무중단). 과목 데이터 플래그 SELF_EXPLAIN로 켠다(현재 math 파일럿).
// 효과가 좋으면 강제 2지선다(원리 고르기)로 확장. typeof 가드라 플래그 없는 과목은 자동 비활성.
function selfExplainCue() {
    if (!(typeof SELF_EXPLAIN !== 'undefined' && SELF_EXPLAIN)) return '';
    if (!(game.currentQ && game.currentQ.principle)) return '';
    return '<br><span style="font-size:.85rem;color:#5b8a3a;">💡 왜 이게 답일까? 머릿속으로 한 번 설명해 봐!</span>';
}

// 환영 인사(파일럿, 2026-06-18) — 수학을 '여는 순간'을 모아 온 친구들의 환영으로 덮어 회피를 누그러뜨린다.
// goMap이 세션 첫 진입(game.greeted) 1회만 토스트로 띄움. 보상·페널티·페이즈 변화 없음(무압박).
// 과목 데이터 플래그 GREET_FRIENDS를 typeof 가드로 읽어 현재 math만 활성(없는 과목 자동 비활성).
function welcomeGreeting() {
    if (!(typeof GREET_FRIENDS !== 'undefined' && GREET_FRIENDS)) return '';
    const ids = game.caught ? [...game.caught] : [];
    if (!ids.length) return '👋 어서 와! 오늘 첫 친구를 만나러 가 볼까?';
    const nameMap = {};
    for (const area of Object.values(AREAS)) for (const p of (area.pool || [])) nameMap[p.id] = p.name;
    const pick3 = ids.slice().sort(() => Math.random() - 0.5).slice(0, 3);
    const sprites = pick3.map(id => `<img class="pixel-sprite" src="${SPRITE}${id}.png" style="width:46px;height:46px;" alt="">`).join('');
    const star = nameMap[pick3[0]];
    const who = star ? `<b>${star}</b>와 친구 ${ids.length}마리가` : `친구 ${ids.length}마리가`;
    // 그리움 신호(LONGING): 2일 이상 비웠으면 '기다렸다' 인사로 — 처벌 아닌 따뜻한 당김(되돌릴 수 있음).
    if (game.longing) {
        const dayPart = game.longing.days ? `${game.longing.days}일 동안 ` : '';
        return `🥺 보고 싶었어!<br>${sprites}<br>${who} ${dayPart}너를 기다렸어 — 오늘 한 판 풀어 주면 다시 신나할 거야! 😊`;
    }
    return `👋 어서 와!<br>${sprites}<br>${who} 반겨요! 오늘도 같이 풀어 보자! 😊`;
}
// 그리움 회복(LONGING): 비웠다 돌아와 이번 세션 첫 정답을 풀면 1회 발화하는 회복 토스트(영구 손실 0, 즉시 회복).
function longingRecoveryToast() {
    if (!game.longing || game.longing.recovered) return '';
    game.longing.recovered = true;
    const n = game.caught ? game.caught.size : 0;
    return `🎉 친구들이 다시 신났어!${n ? ` (${n}마리)` : ''} 와 줘서 고마워 😊`;
}

// ════ 세션 요약(SESS-SUMMARY, 2026-06-23) — 이번 세션에 한 만큼을 맵 복귀 시 가끔 비춰 주는 무압박 리포트 ════
// 런타임 카운터(영속 안 함 — game.greeted처럼 save 대상 아님). 보상·페널티·페이즈 변화 없음(환영 인사와 동일 패턴).
function sessionState() {
    if (!game.session) game.session = { solved: 0, reviewed: 0, weakImproved: 0, caught: 0, shownAt: 0 };
    return game.session;
}
// 빈 항목(0)은 줄 생략 — 0마리/0복습이면 그 줄을 안 보여 과장하지 않음.
function sessionSummary() {
    const s = sessionState();
    const parts = [`🎯 푼 문제 <b>${s.solved}</b>개`];
    if (s.reviewed) parts.push(`🔁 복습 <b>${s.reviewed}</b>번`);
    if (s.weakImproved) parts.push(`💪 약점 돌파 <b>${s.weakImproved}</b>번`);
    if (s.caught) parts.push(`🤝 함께한 친구 <b>${s.caught}</b>마리`);
    return `📋 <b>오늘 한 만큼!</b><br>${parts.join(' · ')}<br><span style="font-size:0.85rem;">잘하고 있어 — 잠깐 쉬어도 좋아! 😊</span>`;
}
// 맵 복귀 시 호출. 직전 노출 이후 푼 문제가 3개 이상 쌓였을 때만 1회 노출(과노출 방지). 미달이면 빈 문자열.
function maybeSessionSummary() {
    const s = sessionState();
    if (s.solved - s.shownAt < 3) return '';
    s.shownAt = s.solved;
    return sessionSummary();
}

// 유창성(자동화) — 기초-연산 유형만(과목 data FLUENCY_CATS). 플래그 없는 과목은 자동 비대상.
function isFluencyCat(cat) {
    return typeof FLUENCY_CATS !== 'undefined' && Array.isArray(FLUENCY_CATS) && FLUENCY_CATS.indexOf(cat) >= 0;
}
// 느린 정답인가 — 레이드(단계 학습)는 비적용, qShownAt 없으면 빠른 것으로 간주.
function answerWasSlow() {
    if (game.enemy && game.enemy.raid) return false;
    return (game.lastElapsed || 0) > FLUENCY_MS;
}
// 빠르고 정확한 기초-연산 정답에 주는 긍정 한 줄(무압박 보상).
function fluencyCue() {
    if (game.retryUsed || !(game.currentQ && isFluencyCat(game.currentQ.cat)) || answerWasSlow()) return '';
    return ' <span style="font-size:.85rem;color:#c77;">⚡ 빠르고 정확!</span>';
}

function effectiveTier(tier) {
    const r = recentState();
    if (r.length < RECENT_WINDOW) return tier; // 표본 부족 → 명목 티어
    const acc = r.reduce((a, b) => a + b, 0) / r.length;
    // 단원 모델(P1): 현재 지역에 diffMax가 있으면 그 단원 내부 난이도 상한으로 클램프(단원 내 적응 난이도),
    // 없으면 기존처럼 전 지역 최대 tier로 클램프. → 새 모델 게임만 단원 내 조정, 나머지 무변.
    const _area = (typeof AREAS !== 'undefined') && AREAS[game.area];
    const maxT = (_area && _area.diffMax) ? _area.diffMax : Math.max(...Object.values(AREAS).map(a => a.tier));
    if (acc >= 0.85) return Math.min(tier + 1, maxT); // 잘함 → 한 단계 도전
    if (acc <= 0.4) return Math.max(tier - 1, 1);      // 어려워함 → 한 단계 완화
    return tier;
}

// ── 소프트 키보드 플로팅 입력바 (아이패드 가로 등) ──
// 답 입력(서술형/숫자/분할풀이)에 포커스되면 .battle-panel만 키보드 바로 위로 띄운다(position:fixed).
// 게임 화면(포켓몬 그림)은 손대지 않는다 — 접거나 압축하지 않음. 실제 입력칸·확인 버튼이 그대로 떠올라 제출 로직 무변경.
// iOS Safari는 키보드가 레이아웃 뷰포트를 안 줄이고 visualViewport만 줄이므로, 그 높이차로 키보드 높이를 구해 바를 그 위에 고정.
(function () {
    if (typeof document === 'undefined' || typeof document.addEventListener !== 'function') return;
    const vv = (typeof window !== 'undefined' && window.visualViewport) || null;
    let blurTimer = null;
    const BAR_PROPS = ['position', 'left', 'width', 'bottom', 'top', 'zIndex', 'maxHeight', 'overflowY'];
    // 배틀 패널 안의 입력 요소인지 (전투 중 답 입력만 대상 — 다른 화면엔 입력칸이 없음)
    function isAnswerField(el) {
        return el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA') && el.closest && el.closest('.battle-panel');
    }
    function panelEl() { return document.querySelector('#battleScreen .battle-panel'); }
    // 키보드 높이 ≈ 레이아웃 뷰포트 − 보이는 영역(visualViewport). 0이면(데스크톱 등) 띄우지 않음.
    function kbHeight() { return vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0; }
    // 핵심: 키보드가 열린 동안 body를 화면 맨 위에 고정한다. iOS Safari는 가려진 입력칸을 보이려고 문서 전체를
    // 위로 스크롤하는데(=화면이 밀려 올라감), body를 position:fixed로 잠그면 그 스크롤이 불가능해져 게임 화면이 제자리에 머문다.
    function lockBody() {
        const b = document.body.style;
        if (b.position === 'fixed') return; // 이미 잠금
        b.position = 'fixed'; b.top = '0'; b.left = '0'; b.right = '0'; b.width = '100%';
        document.documentElement.style.overflow = 'hidden';
    }
    function unlockBody() {
        const b = document.body.style;
        b.position = ''; b.top = ''; b.left = ''; b.right = ''; b.width = '';
        document.documentElement.style.overflow = '';
    }
    function placeBar() {
        const p = panelEl(); if (!p) return;
        const kb = kbHeight();
        if (kb <= 0) { clearBar(); return; } // 키보드 없음 → 게임 그대로(플로팅 안 함)
        lockBody();                          // 배경(게임 화면)이 위로 안 밀리게 잠금
        const screen = document.getElementById('battleScreen');
        const r = screen.getBoundingClientRect(); // 게임 프레임과 가로 정렬(좌·폭만 사용)
        p.style.position = 'fixed';
        p.style.left = r.left + 'px';
        p.style.width = r.width + 'px';
        p.style.bottom = kb + 'px';          // 키보드 바로 위
        p.style.top = 'auto';
        p.style.zIndex = '50';
        p.style.maxHeight = Math.round((vv ? vv.height : window.innerHeight) * 0.62) + 'px';
        p.style.overflowY = 'auto';          // 서술형 등 길면 바 안에서만 스크롤
        document.body.classList.add('kb-open');
    }
    function clearBar() {
        const p = panelEl();
        if (p) for (const k of BAR_PROPS) p.style[k] = '';
        unlockBody();
        document.body.classList.remove('kb-open');
    }
    function openFor() {
        if (blurTimer) { clearTimeout(blurTimer); blurTimer = null; }
        placeBar();
        setTimeout(placeBar, 60);   // 키보드 애니메이션 후 높이 확정 시 재배치
        setTimeout(placeBar, 320);
    }
    document.addEventListener('focusin', e => { if (isAnswerField(e.target)) openFor(); });
    document.addEventListener('focusout', e => {
        if (!isAnswerField(e.target)) return;
        // 입력칸 사이 이동 시 깜빡임 방지 — 잠깐 뒤 새 포커스가 없으면 바를 내린다.
        blurTimer = setTimeout(() => { if (!isAnswerField(document.activeElement)) clearBar(); }, 120);
    });
    if (vv) {
        const onVV = () => { if (document.body.classList.contains('kb-open')) placeBar(); };
        vv.addEventListener('resize', onVV);
        vv.addEventListener('scroll', onVV);
    }
})();
