// data-math.js — math 과목 데이터·생성기·과목 훅·게임 상태 (extract.mjs 생성)
// 공유 엔진은 engine.js. 이 파일은 engine.js 뒤에 로드된다(끝의 init이 엔진 함수 호출).

const STORE = 'pokemath-';  // 저장 키 프리픽스 (engine.js의 save/load가 사용). SPRITE 등 엔진계층 상수는 engine.js.
const SUBJECT = 'math';     // 과목 키 (engine.js의 과목별 도장/보상이 사용). 전역 edu:stamps/edu:rewards 안에서 이 과목 칸을 가리킨다.

// ════ 포켓몬 데이터 ════
// 단원 모델(P1 슬라이스4b, 2026-06-22): 지역 = 4학년 단원. semester(학기) → 단원, 난이도는 단원 내 적응(diffMax).
// 현재 4-1의 2단원만 가동(곱셈나눗셈·각도). 나머지 단원·전설·레이드는 P2/4c. 포켓몬은 기존 풀의 부분집합(도감 보존).
// gen은 아래에 정의된 genMul/genAngle(함수선언이라 hoist됨). tier=단원 진입 시 기본 난이도(effectiveTier가 1~diffMax로 조정).
const AREAS = {
    'm41-num': {
        semester: '4-1', unit: '큰 수', name: '큰 수의 탑', bg: 'bg-cave',
        hits: 2, lv: [5, 16], tier: 2, diffMax: 5, gen: genLarge,
        pool: [
            { id: 1, name: '이상해씨' }, { id: 4, name: '파이리' }, { id: 7, name: '꼬부기' }, { id: 52, name: '나옹' },
            { id: 59, name: '윈디' }, { id: 95, name: '롱스톤' }, { id: 130, name: '갸라도스' }, { id: 142, name: '프테라' },
            { id: 147, name: '미뇽' }, { id: 148, name: '신뇽' }, { id: 189, name: '솜솜코' }, { id: 190, name: '에이팜' } ]
    },
    'm41-mul': {
        semester: '4-1', unit: '곱셈과 나눗셈', name: '곱셈·나눗셈 골짜기', bg: 'bg-grass',
        hits: 2, lv: [3, 18], tier: 2, diffMax: 5, gen: genMul,
        pool: [
            { id: 10, name: '캐터피' }, { id: 16, name: '구구' }, { id: 19, name: '꼬렛' }, { id: 13, name: '뿔충이' },
            { id: 39, name: '푸린' }, { id: 133, name: '이브이' }, { id: 46, name: '파라스' }, { id: 48, name: '콘팡' },
            { id: 60, name: '발챙이' }, { id: 98, name: '크랩' }, { id: 129, name: '잉어킹' }, { id: 118, name: '콘치' } ]
    },
    'm41-ang': {
        semester: '4-1', unit: '각도', name: '각도 도장', bg: 'bg-dojo',
        hits: 2, lv: [15, 22], tier: 3, diffMax: 5, gen: genAngle,
        pool: [
            { id: 54, name: '고라파덕' }, { id: 63, name: '캐이시' }, { id: 64, name: '윤겔라' }, { id: 122, name: '마임맨' },
            { id: 359, name: '압솔' }, { id: 448, name: '루카리오' }, { id: 196, name: '에브이' }, { id: 97, name: '슬리퍼' },
            { id: 124, name: '루주라' }, { id: 121, name: '아쿠스타' }, { id: 197, name: '블래키' }, { id: 107, name: '홍수몬' } ]
    },
    'm41-move': {
        semester: '4-1', unit: '평면도형의 이동', name: '도형 이동 미로', bg: 'bg-dragon',
        hits: 2, lv: [10, 20], tier: 2, diffMax: 5, gen: genMove,
        pool: [
            { id: 137, name: '폴리곤' }, { id: 120, name: '별가사리' }, { id: 100, name: '찌리리공' }, { id: 101, name: '붐볼' },
            { id: 81, name: '코일' }, { id: 132, name: '메타몽' }, { id: 90, name: '셀러' }, { id: 91, name: '파르셀' },
            { id: 191, name: '해너츠' }, { id: 192, name: '해루미' }, { id: 199, name: '야도킹' }, { id: 201, name: '안농' } ]
    },
    'm41-rule': {
        semester: '4-1', unit: '규칙 찾기', name: '규칙의 들판', bg: 'bg-grass',
        hits: 2, lv: [12, 22], tier: 2, diffMax: 5, gen: genRule,
        pool: [
            { id: 26, name: '라이츄' }, { id: 53, name: '페르시온' }, { id: 31, name: '니드퀸' }, { id: 34, name: '니드킹' },
            { id: 47, name: '파라섹트' }, { id: 49, name: '도나리' }, { id: 55, name: '골덕' }, { id: 62, name: '강챙이' },
            { id: 202, name: '마자용' }, { id: 205, name: '쏘콘' }, { id: 211, name: '침바루' }, { id: 212, name: '핫삼' } ]
    },
    'm41-bar': {
        semester: '4-1', unit: '막대그래프', name: '막대그래프 전망대', bg: 'bg-dojo',
        hits: 2, lv: [10, 20], tier: 2, diffMax: 5, gen: genBar,
        pool: [
            { id: 3, name: '이상해꽃' }, { id: 9, name: '거북왕' }, { id: 15, name: '독침붕' }, { id: 18, name: '피죤투' },
            { id: 23, name: '아보' }, { id: 24, name: '아보크' }, { id: 29, name: '니드런♀' }, { id: 30, name: '니드리나' },
            { id: 214, name: '헤라크로스' }, { id: 215, name: '포푸니' }, { id: 217, name: '링곰' }, { id: 223, name: '총어' } ]
    },
    'm42-frac': {
        semester: '4-2', unit: '분수의 덧셈과 뺄셈', name: '분수의 호수', bg: 'bg-grass',
        hits: 2, lv: [14, 24], tier: 2, diffMax: 5, gen: genFrac,
        pool: [
            { id: 32, name: '니드런♂' }, { id: 33, name: '니드리노' }, { id: 45, name: '라플레시아' }, { id: 51, name: '닥트리오' },
            { id: 61, name: '슈륙챙이' }, { id: 72, name: '왕눈해' }, { id: 73, name: '독파리' }, { id: 79, name: '야돈' },
            { id: 224, name: '대포무노' }, { id: 226, name: '만타인' }, { id: 228, name: '델빌' }, { id: 229, name: '헬가' } ]
    },
    'm42-tri': {
        semester: '4-2', unit: '삼각형', name: '삼각형 신전', bg: 'bg-dojo',
        hits: 2, lv: [15, 25], tier: 2, diffMax: 5, gen: genTri,
        pool: [
            { id: 80, name: '야도란' }, { id: 82, name: '레어코일' }, { id: 86, name: '쥬쥬' }, { id: 87, name: '쥬레곤' },
            { id: 88, name: '질퍽이' }, { id: 89, name: '질뻐기' }, { id: 92, name: '고오스' }, { id: 93, name: '고우스트' },
            { id: 230, name: '킹드라' }, { id: 232, name: '코리갑' }, { id: 233, name: '폴리곤2' }, { id: 239, name: '에레키드' } ]
    },
    'm42-dec': {
        semester: '4-2', unit: '소수의 덧셈과 뺄셈', name: '소수의 폭포', bg: 'bg-cave',
        hits: 2, lv: [15, 25], tier: 2, diffMax: 5, gen: genDec,
        pool: [
            { id: 94, name: '팬텀' }, { id: 99, name: '킹크랩' }, { id: 105, name: '텅구리' }, { id: 112, name: '코뿌리' },
            { id: 115, name: '캥카' }, { id: 116, name: '쏘드라' }, { id: 117, name: '시드라' }, { id: 119, name: '왕콘치' },
            { id: 240, name: '마그비' }, { id: 254, name: '나무킹' }, { id: 257, name: '번치코' }, { id: 260, name: '대짱이' } ]
    },
    'm42-quad': {
        semester: '4-2', unit: '사각형', name: '사각형 성채', bg: 'bg-dragon',
        hits: 2, lv: [16, 26], tier: 2, diffMax: 5, gen: genQuad,
        pool: [
            { id: 123, name: '스라크' }, { id: 125, name: '에레브' }, { id: 127, name: '쁘사이저' }, { id: 128, name: '켄타로스' },
            { id: 131, name: '라프라스' }, { id: 135, name: '쥬피썬더' }, { id: 136, name: '부스터' }, { id: 139, name: '암스타' },
            { id: 262, name: '그라에나' }, { id: 266, name: '실쿤' }, { id: 267, name: '뷰티플라이' }, { id: 268, name: '카스쿤' } ]
    },
    'm42-line': {
        semester: '4-2', unit: '꺾은선그래프', name: '꺾은선 언덕', bg: 'bg-grass',
        hits: 2, lv: [16, 26], tier: 2, diffMax: 5, gen: genLine,
        pool: [
            { id: 141, name: '투구푸스' }, { id: 157, name: '블레이범' }, { id: 160, name: '장크로다일' }, { id: 162, name: '다꼬리' },
            { id: 166, name: '레디안' }, { id: 167, name: '페이검' }, { id: 168, name: '아리아도스' }, { id: 169, name: '크로뱃' },
            { id: 269, name: '독케일' }, { id: 271, name: '로토스' }, { id: 272, name: '로파파' }, { id: 284, name: '비나방' } ]
    },
    'm42-poly': {
        semester: '4-2', unit: '다각형', name: '다각형 회랑', bg: 'bg-dojo',
        hits: 2, lv: [17, 27], tier: 2, diffMax: 5, gen: genPoly,
        pool: [
            { id: 170, name: '초라기' }, { id: 171, name: '랜턴' }, { id: 178, name: '네이티오' }, { id: 180, name: '보송송' },
            { id: 181, name: '전룡' }, { id: 185, name: '꼬지모' }, { id: 186, name: '왕구리' }, { id: 188, name: '두코' },
            { id: 288, name: '발바로' }, { id: 289, name: '게을킹' }, { id: 290, name: '토중몬' }, { id: 291, name: '아이스크' } ]
    },
    'm41-legend': {
        semester: '4-1', legend: true, unit: '4-1 전설', name: '4-1 전설의 제단', bg: 'bg-legend',
        hits: 3, lv: [40, 55], tier: 4, diffMax: 5, gen: d => genSemesterMix('4-1', d),
        pool: [
            { id: 377, name: '레지락' }, { id: 378, name: '레지아이스' }, { id: 379, name: '레지스틸' }, { id: 638, name: '코바르온' }, { id: 639, name: '테라키온' } ]
    },
    'm42-legend': {
        semester: '4-2', legend: true, unit: '4-2 전설', name: '4-2 전설의 제단', bg: 'bg-legend',
        hits: 3, lv: [50, 65], tier: 5, diffMax: 5, gen: d => genSemesterMix('4-2', d),
        pool: [
            { id: 640, name: '비리디온' }, { id: 641, name: '토네로스' }, { id: 642, name: '볼트로스' }, { id: 643, name: '레시라무' }, { id: 645, name: '랜드로스' } ]
    }
};

const RANKS = [
    [0, '새내기 트레이너'], [3, '견습 트레이너'], [6, '실력파 트레이너'],
    [10, '베테랑 트레이너'], [15, '체육관 리더'], [20, '챔피언'], [23, '포켓몬 마스터']
];

// ════ 유틸 ════
const $ = id => document.getElementById(id);
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1)); // a~b 정수
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
const fmt = n => n.toLocaleString('ko-KR');
// 분수 표시: 'a/b' 텍스트를 분자 위·분모 아래(가로선)로 쌓아 교과서식으로 보여줌(읽기 단서 = "b분의 a").
// 저장·채점·입력은 'a/b' 그대로(오라클 의존) — 화면 표시만 바꾼다. HTML innerHTML 컨텍스트 전용.
// 외부 CSS 없이 인라인 스타일로 자급(다른 게임·엔진 무영향). 슬래시가 없어져 멱등(재렌더 안전).
const fracHtml = s => String(s).replace(/(\d+)\s*\/\s*(\d+)/g, (_, a, b) =>
    `<span class="frac" title="${b}분의 ${a}" style="display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;line-height:1.05;margin:0 .14em;">`
    + `<span style="padding:0 .2em;">${a}</span>`
    + `<span style="padding:0 .2em;border-top:.12em solid currentColor;">${b}</span></span>`);
// 힌트는 엔진에서 textContent로 렌더(HTML 미적용) → 평문 "b분의 a"로 읽어 줌.
const fracRead = s => String(s).replace(/(\d+)\s*\/\s*(\d+)/g, (_, a, b) => `${b}분의 ${a}`);
const fmtAns = v => fracHtml(isNaN(Number(v)) ? v : fmt(Number(v))); // '예각' 같은 문자 정답 지원 + 'a/b'는 분수로
// 한글 받침 여부로 주격 조사(이/가) 자동 선택
const hasJong = name => { const c = name.charCodeAt(name.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; };
const ga = name => hasJong(name) ? '이' : '가';
// 받침 여부로 조사 자동 선택 — josa(w,'을/를'|'은/는'|'이/가') (받침 있으면 앞 형태)
const josa = (w, pair) => { const p = pair.split('/'); return hasJong(w) ? p[0] : p[1]; };

// ════ SVG 각도기 (각도의 도장) ════
function angleSVG(deg) {
    const cx = 110, cy = 100, r = 92;
    const rad = d => d * Math.PI / 180;
    const px = d => (cx + r * Math.cos(rad(d))).toFixed(1);
    const py = d => (cy - r * Math.sin(rad(d))).toFixed(1);
    let ticks = '', labels = '';
    for (let d = 0; d <= 180; d += 10) {
        const major = d % 30 === 0;
        const hit = d === deg; // 정답 변이 닿는 눈금은 파란색으로 강조
        const r1 = r - (major ? 11 : 7);
        const x1 = (cx + r1 * Math.cos(rad(d))).toFixed(1);
        const y1 = (cy - r1 * Math.sin(rad(d))).toFixed(1);
        ticks += `<line x1="${x1}" y1="${y1}" x2="${px(d)}" y2="${py(d)}" stroke="${hit ? '#1565c0' : '#8898a8'}" stroke-width="${hit ? 3 : 1.5}"/>`;
        // 라벨은 10°마다 — 변 위에 가려지지 않게 맨 나중에 흰 외곽선과 함께 그린다
        const rt = r - 18;
        const tx = (cx + rt * Math.cos(rad(d))).toFixed(1);
        const ty = (cy - rt * Math.sin(rad(d)) + 2.5).toFixed(1);
        labels += `<text x="${tx}" y="${ty}" font-size="${major ? 8 : 6}" font-weight="${major ? 800 : 600}" text-anchor="middle" fill="${hit ? '#1565c0' : major ? '#445566' : '#778899'}" paint-order="stroke" stroke="#ffffff" stroke-width="2">${d}</text>`;
    }
    const arcR = 24;
    const ax = (cx + arcR * Math.cos(rad(deg))).toFixed(1);
    const ay = (cy - arcR * Math.sin(rad(deg))).toFixed(1);
    return `<svg width="380" height="196" viewBox="0 0 220 113" style="max-width:100%; height:auto;">
        <path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy} Z" fill="#eef4fb" stroke="#aabbcc" stroke-width="2"/>
        ${ticks}
        <path d="M ${cx + arcR} ${cy} A ${arcR} ${arcR} 0 0 0 ${ax} ${ay}" fill="none" stroke="#ee6b2f" stroke-width="2.5"/>
        <line x1="${cx}" y1="${cy}" x2="${cx + r}" y2="${cy}" stroke="#303943" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="${cx}" y1="${cy}" x2="${px(deg)}" y2="${py(deg)}" stroke="#1565c0" stroke-width="3.5" stroke-linecap="round"/>
        ${labels}
        <circle cx="${px(deg)}" cy="${py(deg)}" r="3.5" fill="#1565c0" stroke="#fff" stroke-width="1.2"/>
        <circle cx="${cx}" cy="${cy}" r="4" fill="#303943"/>
    </svg>`;
}
// 눈금·도수 없는 '맨 각' 그림 — 두 각을 그림으로만 비교(크기 판단). 꼭짓점에서 두 변이 벌어진 정도만 보여 준다.
function bareAngleSVG(deg) {
    const len = 80, rad = deg * Math.PI / 180;
    const ex = (len * Math.cos(rad)).toFixed(1), ey = (-len * Math.sin(rad)).toFixed(1);
    const arcR = 24, ax = (arcR * Math.cos(rad)).toFixed(1), ay = (-arcR * Math.sin(rad)).toFixed(1);
    return `<svg width="150" height="92" viewBox="-90 -95 180 110" style="max-width:47%; height:auto;">
        <path d="M ${arcR} 0 A ${arcR} ${arcR} 0 0 0 ${ax} ${ay}" fill="none" stroke="#ee6b2f" stroke-width="2.5"/>
        <line x1="0" y1="0" x2="${len}" y2="0" stroke="#303943" stroke-width="4" stroke-linecap="round"/>
        <line x1="0" y1="0" x2="${ex}" y2="${ey}" stroke="#1565c0" stroke-width="4" stroke-linecap="round"/>
        <circle cx="0" cy="0" r="4.5" fill="#303943"/>
    </svg>`;
}

// ════ 문제 생성기 ════
// 반환: { text, answer(문자열), type:'mc'|'input', choices?, hint, placeholder? }
function genQuestion(tier, roll) {
    if (tier === 1) {
        const r1 = (roll !== undefined) ? roll : Math.random();
        if (r1 < 0.4) {
            // (세 자리) × (한 자리)
            const a = ri(110, 330), b = ri(2, 4);
            const ans = a * b;
            const wrongs = new Set();
            while (wrongs.size < 3) {
                const w = pick([ans + 10, ans - 10, ans + 100, ans - 100, ans + b, a * (b + 1)]);
                if (w !== ans && w > 0) wrongs.add(w);
            }
            return { type: 'mc', cat: 'multBasic', text: `${a} × ${b} = ?`, answer: String(ans),
                     choices: shuffle([ans, ...wrongs]).map(String),
                     hint: `일의 자리부터 차례로! ${a % 10} × ${b} = ${(a % 10) * b}부터 시작해 보자.`,
                     principle: `세 자리 수 × 한 자리 수는 <b>일 → 십 → 백</b> 자리 순서로 곱해. 받아올림이 생기면 윗자리에 작게 적어 두고 잊지 말고 더해 주자!` };
        } else if (r1 < 0.7) {
            // 간단한 나눗셈 (나누어떨어짐, 한 자리 나누는 수)
            const b = ri(2, 4), q = ri(110, 320);
            const a = b * q;
            const wrongs = new Set();
            while (wrongs.size < 3) {
                const w = pick([q + 10, q - 10, q + 1, q - 1, q + 100]);
                if (w !== q && w > 0) wrongs.add(w);
            }
            return { type: 'mc', cat: 'divBasic', text: `${a} ÷ ${b} = ?`, answer: String(q),
                     choices: shuffle([q, ...wrongs]).map(String),
                     hint: `백의 자리부터 나눠 보자. ${Math.floor(a / 100)} ÷ ${b}부터!`,
                     principle: `나눗셈은 곱셈과 반대로 <b>가장 높은 자리부터</b>! 백 → 십 → 일 순서로 한 자리씩 나누면 몫이 차례로 완성돼.` };
        } else {
            // (몇십) × (몇십) — 끝에 0이 두 개 붙는 곱셈
            const a = ri(2, 9) * 10, b = ri(2, 9) * 10;
            const ans = a * b;
            const wrongs = new Set();
            while (wrongs.size < 3) {
                // 오답은 정답과 같은 자릿수(백 단위)로 — '0 한 개 빠뜨림'류는 자릿수로 소거돼 제외(§9 ⑥)
                const w = pick([ans + 100, ans - 100, ans + 200, ans - 200, (a / 10 + 1) * (b / 10) * 100, (a / 10) * (b / 10 + 1) * 100, (a / 10 - 1) * (b / 10) * 100]);
                if (w !== ans && w > 0) wrongs.add(w);
            }
            return { type: 'mc', cat: 'multBasic', text: `${a} × ${b} = ?`, answer: String(ans),
                     choices: shuffle([ans, ...wrongs]).map(String),
                     hint: `먼저 ${a / 10} × ${b / 10}을 계산하고, 0이 하나씩 있으니 끝에 00을 붙여 봐!`,
                     principle: `(몇십) × (몇십)은 <b>앞 숫자끼리 곱하고 0을 두 개 붙이기</b>! ${a} × ${b} → ${a / 10} × ${b / 10} = ${(a / 10) * (b / 10)}, 여기에 00을 붙이면 ${ans}. 0이 하나씩 있으니까 두 개가 돼!` };
        }
    }
    if (tier === 2) {
        const r2 = (roll !== undefined) ? roll : Math.random();
        if (r2 < 0.4) {
            // (세 자리) × 몇십
            const a = ri(110, 350), b = ri(2, 5) * 10;
            const ans = a * b;
            return { type: 'input', cat: 'multBasic', text: `${a} × ${b} = ?`, answer: String(ans),
                     placeholder: '곱을 쓰세요',
                     steps: [
                         { text:`①단계 — 먼저 <b>${a} × ${b / 10}</b> 은?`, answer:String(a * (b / 10)), placeholder:'곱을 쓰세요',
                           hint:`${a} × ${b / 10}을 차근차근 계산해 봐.` },
                         { text:`②단계 — ${b}은 ${b / 10}×10! <b>${fmt(a * (b / 10))}에 0을 하나</b> 붙이면?`, answer:String(ans), placeholder:'곱을 쓰세요',
                           hint:`${fmt(a * (b / 10))} 뒤에 0을 하나 붙여 봐.` }
                     ],
                     solution: `① ${a} × ${b / 10} = ${fmt(a * (b / 10))}<br>② 끝에 0을 하나 붙이면 → ${a} × ${b} = <b>${fmt(ans)}</b>`,
                     hint: `${b} = ${b / 10} × 10이야. 먼저 ${a} × ${b / 10}을 구한 다음, 끝에 0을 하나 붙이자!`,
                     principle: `몇십을 곱할 땐 <b>(몇)을 곱한 뒤 0을 하나 붙이기</b>! ${b}은 ${b / 10} × 10이니까, ×${b / 10}을 먼저 하고 ×10은 0으로 처리하는 거야. 0을 빠뜨리면 답이 10배 작아져!`,
                     traps: { [String(a * (b / 10))]: `<b>0을 빠뜨렸어!</b> ${a} × ${b / 10} = ${fmt(a * (b / 10))}까지는 맞아. 그런데 ${b}은 ${b / 10}×<b>10</b>이라서 끝에 <b>0을 하나</b> 더 붙여야 해 → ${fmt(ans)}` } };
        } else if (r2 < 0.75) {
            // (두/세 자리) ÷ (두 자리), 나누어떨어짐 → 몫
            // 교과서 도입 순서대로 35%는 (두 자리) ÷ (두 자리)
            const small = Math.random() < 0.35;
            const b = ri(12, 25), q = small ? ri(3, Math.floor(99 / b)) : ri(12, 40);
            const a = b * q;
            return { type: 'input', cat: 'divBasic', text: `${a} ÷ ${b} = ?  (몫을 쓰세요)`, answer: String(q),
                     placeholder: '몫을 쓰세요',
                     solution: `${b} × ${q} = ${fmt(a)}로 딱 나누어떨어져! → ${a} ÷ ${b} = <b>${q}</b>`,
                     hint: `${b} × 10 = ${b * 10}, ${b} × 20 = ${b * 20}... 몇십부터 어림해 보자!`,
                     principle: `두 자리 수로 나눌 땐 <b>몫을 몇십으로 어림</b>하는 게 먼저야! 나누는 수 × 10, × 20, × 30...을 차례로 계산해서 나눠지는 수에 가까운 범위를 찾자.` };
        } else {
            // (두 자리) ÷ (한 자리), 나머지 있음 — 몫과 나머지 동시 쓰기 (동굴 심화)
            const b = ri(3, 7), q = ri(10, 25), rem = ri(1, b - 1);
            const a = b * q + rem;
            return { type: 'input', cat: 'divAdv', text: `${a} ÷ ${b} = □ ··· □ 에서 <b>몫</b>은?`, answer: String(q),
                     placeholder: '몫을 쓰세요',
                     steps: [
                         { text:`①단계 — <b>${b} × ${q}</b> 는? (어림해서 찾은 몫을 확인!)`, answer:String(b * q), placeholder:'곱을 쓰세요',
                           hint:`${b} × ${q}를 계산해 봐.` },
                         { text:`②단계 — <b>${a} − ${b * q}</b> 는? (이게 나머지야!)`, answer:String(rem), placeholder:'나머지',
                           hint:`${a} − ${b * q} = ?` },
                         { text:`③단계 — 나머지 ${rem}이 나누는 수 ${b}보다 작으니 OK! 그럼 몫은?`, answer:String(q), placeholder:'몫을 쓰세요',
                           hint:`나머지가 나누는 수보다 작으면 몫이 맞아.` }
                     ],
                     solution: `${b} × ${q} = ${b * q}, ${a} − ${b * q} = ${rem} (나머지 ${rem} < ${b} ✓)<br>→ ${a} ÷ ${b} = <b>${q}</b> ··· ${rem}`,
                     hint: `${b} × 10 = ${b * 10}, ${b} × 20 = ${b * 20}... ${a}에 가장 가까운 배수를 찾자!`,
                     principle: `나머지가 있는 나눗셈! <b>나누는 수 × 몫 + 나머지 = 나눠지는 수</b>야. 나머지는 반드시 나누는 수보다 <b>작아야</b> 해 — 아니면 몫을 한 번 더 키워!` };
        }
    }
    if (tier === 3) {
        const r = (roll !== undefined) ? roll : Math.random();
        if (r < 0.25) {
            // 곱의 어림 — 반올림해서 계산 전 결과 예측 (2022 개정 강조 역량)
            const a = ri(12, 49) * 10 + ri(1, 9), b = ri(3, 9) * 10 + ri(1, 9);
            const estA = Math.round(a / 10) * 10, estB = Math.round(b / 10) * 10;
            const estAns = estA * estB;
            const exact = a * b;
            const wrongs = new Set();
            while (wrongs.size < 3) {
                const w = pick([estAns + estB, estAns - estB, estAns + 100, estAns - 100, (estA + 10) * estB, estA * (estB + 10)]);
                if (w !== estAns && w > 0) wrongs.add(w);
            }
            return { type: 'mc', cat: 'multAdv',
                     text: `<b>어림</b>으로 계산해 보자! ${a} × ${b} 의 어림값은? (각각 십의 자리로 반올림 후 곱하기)`,
                     answer: String(estAns),
                     choices: shuffle([estAns, ...wrongs]).map(String),
                     hint: `${a}를 십의 자리로 반올림하면 ${estA}, ${b}를 반올림하면 ${estB}야. ${estA} × ${estB} = ?`,
                     principle: `어림의 핵심은 <b>각 수를 십의 자리로 반올림</b>! ${a} → ${estA}, ${b} → ${estB}이니까 ${estA} × ${estB} = ${fmt(estAns)}이 어림값이야. 정확한 값 ${fmt(exact)}과 비교하면 꽤 가깝지? 어림은 계산 실수를 잡아 주는 든든한 도구야!` };
        } else if (r < 0.5) {
            // (세 자리) × (두 자리) 완전체
            const a = ri(120, 340), b = ri(12, 48);
            const ans = a * b;
            const t = Math.floor(b / 10) * 10, o = b % 10;
            // 어림값: 계산 전 어림 → 계산 후 검토 습관 (2022 개정 강조)
            const estA = Math.round(a / 100) * 100 || 100, estB = Math.round(b / 10) * 10 || 10;
            // 분할 공격: 한 문제를 3단계로 쪼갠 스캐폴딩 (틀렸을 때 제공)
            const tDigit = Math.floor(b / 10);
            const steps = [
                { text:`①단계 — <b>${a} × ${o}</b> 는? (일의 자리부터)`, answer:String(a * o), placeholder:'곱을 쓰세요',
                  hint:`${a} × ${o}를 차근차근 계산해 봐.` },
                { text:`②단계 — <b>${a} × ${b}</b> 의 둘째 줄! ${a} × ${t} 는? (${b}의 십의 자리는 ${tDigit}, 곧 ${t})`, answer:String(a * t), placeholder:'곱을 쓰세요',
                  hint:`${a} × ${tDigit} = ${fmt(a * tDigit)}이야. 여기 끝에 <b>0을 하나</b> 붙이면 ${a} × ${t}를 구할 수 있어!` },
                { text:`③단계 — 두 부분곱을 더하자! <b>${fmt(a * o)} + ${fmt(a * t)}</b> 는?`, answer:String(ans), placeholder:'합을 쓰세요',
                  hint:`${fmt(a * o)} + ${fmt(a * t)} = ?` }
            ];
            return { type: 'input', cat: 'multAdv', text: `${a} × ${b} = ?`, answer: String(ans),
                     placeholder: '곱을 쓰세요', steps,
                     solution: `① ${a} × ${o} = ${fmt(a * o)}<br>② ${a} × ${t} = ${fmt(a * t)}<br>③ ${fmt(a * o)} + ${fmt(a * t)} = <b>${fmt(ans)}</b>`,
                     hint: `먼저 어림! 약 ${estA} × ${estB} = ${fmt(estA * estB)}쯤이야. 정확히는 쪼개서: ${a} × ${t} = ${fmt(a * t)}, ${a} × ${o} = ${fmt(a * o)}. 둘을 더하면?`,
                     principle: `① <b>어림 먼저</b>: 약 ${estA} × ${estB} = ${fmt(estA * estB)}쯤이라고 짐작해 두면 엉뚱한 답을 걸러낼 수 있어!<br>② <b>쪼개서 곱하기</b>: ${b} = ${t} + ${o}이니까 ×${t}와 ×${o}를 각각 구해 더해. 세로셈 둘째 줄은 <b>한 칸 왼쪽</b>!<br>③ 답이 나오면 <b>어림값과 비교</b>해 검토!`,
                     traps: { [String(a * o + a * tDigit)]: `<b>둘째 줄을 한 칸 왼쪽으로!</b> ${a}×${o}=${fmt(a * o)}는 맞는데, 둘째 줄을 ${fmt(a * tDigit)}(=${a}×${tDigit})로 더했구나. ${b}의 ${tDigit}은 <b>십의 자리</b>라서 사실 ${fmt(a * t)}(=${a}×${t})야! → ${fmt(ans)}` } };
        } else if (r < 0.65) {
            // 몫 구하기 (나머지 있음)
            const b = ri(12, 28), q = ri(13, 38), rem = ri(1, b - 1);
            const a = b * q + rem;
            const est = (q % 10 === 0) ? q - 10 : Math.floor(q / 10) * 10;
            return { type: 'input', cat: 'divAdv', text: `${a} ÷ ${b}의 <b>몫</b>은? (나머지가 있어요)`, answer: String(q),
                     placeholder: '몫을 쓰세요',
                     steps: [
                         { text:`①단계 — 어림부터! <b>${b} × ${est}</b> 은?`, answer:String(b * est), placeholder:'곱을 쓰세요',
                           hint:`${b} × ${est / 10} = ${b * (est / 10)}에 0을 붙이면 돼.` },
                         { text:`②단계 — ${a}에서 ${fmt(b * est)}을 빼면 얼마가 남지? <b>${a} − ${fmt(b * est)}</b> 은?`, answer:String(a - b * est), placeholder:'남은 수',
                           hint:`${a} − ${fmt(b * est)}를 차근차근!` },
                         { text:`③단계 — 남은 ${a - b * est}에는 ${b}이 <b>${q - est}번</b> 더 들어가고 ${rem}이 남아. 그럼 전체 몫은 ${est} + ${q - est} = ?`, answer:String(q), placeholder:'몫을 쓰세요',
                           hint:`${est} + ${q - est} = ?` }
                     ],
                     solution: `${b} × ${q} = ${fmt(b * q)} → ${a} − ${fmt(b * q)} = ${rem} (나머지 ${rem} < ${b}, OK!)<br>그래서 몫은 <b>${q}</b>`,
                     hint: `${b} × ${q - 3} = ${b * (q - 3)}, ${b} × ${q + 2} = ${b * (q + 2)}... 이 사이에서 찾아보자!`,
                     principle: `몫은 <b>어림 → 곱해서 확인</b> 순서로 찾아! 그리고 <b>나머지는 나누는 수보다 작아야</b> 해. 나머지가 더 크면 "한 번 더 나눌 수 있다"는 뜻이니까 몫을 키워야 해.` };
        } else if (r < 0.82) {
            // 나머지 구하기
            const b = ri(12, 28), q = ri(13, 38), rem = ri(1, b - 1);
            const a = b * q + rem;
            return { type: 'input', cat: 'divAdv', text: `${a} ÷ ${b} = ${q} ··· ?  <b>나머지</b>는?`, answer: String(rem),
                     placeholder: '나머지를 쓰세요',
                     steps: [
                         { text:`①단계 — 먼저 <b>${b} × ${q}</b> 는?`, answer:String(b * q), placeholder:'곱을 쓰세요',
                           hint:`${b} × ${q}를 차근차근 계산해 봐.` },
                         { text:`②단계 — 나누고 남은 것! <b>${a} − ${fmt(b * q)}</b> 은?`, answer:String(rem), placeholder:'나머지',
                           hint:`${a} − ${fmt(b * q)} = ?` }
                     ],
                     solution: `① ${b} × ${q} = ${fmt(b * q)}<br>② ${a} − ${fmt(b * q)} = <b>${rem}</b>`,
                     hint: `${b} × ${q} = ${b * q}. 그럼 ${a} - ${b * q} = ?`,
                     principle: `나머지 = 나눠지는 수 − (나누는 수 × 몫)! 나누고 <b>남은 것</b>이 나머지야. 나머지는 <b>항상 나누는 수보다 작아야</b> 한다는 것도 기억해!` };
        } else {
            // 역산 (검산 공식 거꾸로)
            const b = ri(12, 25), q = ri(14, 32), rem = ri(1, b - 1);
            const a = b * q + rem;
            return { type: 'input', cat: 'inverse',
                     text: `어떤 수를 ${b}로 나누면 몫이 ${q}, 나머지가 ${rem}이에요. 어떤 수는?`,
                     answer: String(a), placeholder: '어떤 수를 쓰세요',
                     steps: [
                         { text:`①단계 — 검산 공식! 나누는 수 × 몫 = <b>${b} × ${q}</b> 는?`, answer:String(b * q), placeholder:'곱을 쓰세요',
                           hint:`${b} × ${q}를 차근차근!` },
                         { text:`②단계 — 나머지를 더하자! <b>${fmt(b * q)} + ${rem}</b> 은?`, answer:String(a), placeholder:'어떤 수',
                           hint:`${fmt(b * q)} + ${rem} = ?` }
                     ],
                     solution: `① ${b} × ${q} = ${fmt(b * q)}<br>② ${fmt(b * q)} + ${rem} = <b>${fmt(a)}</b>`,
                     hint: `검산 공식! 나누는 수 × 몫 + 나머지 = ${b} × ${q} + ${rem}`,
                     principle: `검산 공식을 거꾸로 쓰면 원래 수를 찾을 수 있어! <b>어떤 수 = 나누는 수 × 몫 + 나머지</b>. 곱셈과 나눗셈은 서로 반대 관계라서 가능한 마법이야. 나머지 더하기를 잊지 마!` };
        }
    }
    if (tier === 5) {
        const r5 = (roll !== undefined) ? roll : Math.random();
        if (r5 < 0.17) {
            // 각도기에서 각도 읽기 (눈금과 일치하도록 10° 단위로만 출제)
            const ang = ri(1, 17) * 10;
            return { type: 'input', cat: 'angleRead', svg: angleSVG(ang),
                     text: `각도기 위 <b style="color:#1565c0;">파란 변</b>이 가리키는 각도는 몇 도(°)일까?`,
                     answer: String(ang), placeholder: '각도(°)',
                     solution: `밑금(0°)에서 출발해서 눈금을 따라가면 파란 변은 <b>${ang}°</b> 눈금에 닿아 있어!`,
                     hint: `파란 변이 닿은 눈금의 숫자를 읽으면 돼! 밑금(0°)에서 시작해 따라가 보자.`,
                     principle: `각도기 읽기 3단계: ① <b>중심을 꼭짓점에</b> ② <b>밑금을 한 변에</b> ③ <b>0°에서 시작한 쪽 눈금</b>을 따라 읽기! 안쪽/바깥쪽 눈금을 헷갈리지 않게 항상 0°부터 따라가자.` };
        } else if (r5 < 0.34) {
            // 예각/직각/둔각 분류
            const kind = ri(1, 3);
            const ang = kind === 1 ? ri(2, 8) * 10 : kind === 2 ? 90 : ri(10, 17) * 10;
            const answer = kind === 1 ? '예각' : kind === 2 ? '직각' : '둔각';
            return { type: 'mc', cat: 'angleClass', svg: bareAngleSVG(ang),
                     text: `그림 속 각은 <b>어떤 각</b>일까?`,
                     answer, choices: shuffle(['예각', '직각', '둔각']),
                     hint: `기준은 <b>90°</b>! 이 각이 90°보다 더 벌어졌는지, 덜 벌어졌는지, 딱 맞는지 살펴봐.`,
                     principle: `기준은 언제나 <b>직각(90°)</b>! 90°보다 작으면 <b>예각</b>, 딱 90°면 <b>직각</b>, 90°보다 크고 180°보다 작으면 <b>둔각</b>이야.` };
        } else if (r5 < 0.50) {
            // 각도 어림 ([4수03-24] 측정·어림) — 각도기 없이 대략 몇 도인지 가늠 (잰 값과 비교해 검토하는 습관)
            const targets = [30, 60, 90, 120, 150];
            const t = pick(targets);
            const ang = t + pick([-8, -6, -5, 5, 6, 8]); // 실제 각은 t에서 살짝 어긋남 → 가장 가까운 30° 배수가 유일하게 t (불명확 없음)
            const others = shuffle(targets.filter(v => v !== t)).slice(0, 3);
            return { type: 'mc', cat: 'angleEstimate', svg: bareAngleSVG(ang),
                     text: `각도기 없이 <b>어림</b>해 보자! 이 각은 약 몇 도에 가장 가까울까?`,
                     answer: `약 ${t}°`,
                     choices: shuffle([`약 ${t}°`, ...others.map(v => `약 ${v}°`)]),
                     hint: `직각(90°)이나 그 절반(45°)과 견주어 가늠해 봐. 더 벌어졌어, 덜 벌어졌어?`,
                     principle: `<b>어림</b>은 정확히 재기 전에 '대략 몇 도쯤'인지 가늠하는 거야! 직각(90°)·그 절반(45°)을 기준으로 견주면 쉬워. 잰 뒤엔 어림값과 비교해 검토하는 습관도 길러 줘.` };
        } else if (r5 < 0.66) {
            // 두 각도 크기 비교 — 도수를 숨기고 '그림'으로 어느 쪽이 더 벌어졌는지 판단(측정 감각, [4수03] 각 크기 비교)
            const a1 = ri(2, 16) * 10;                 // 20~160 (10° 단위로 깔끔한 그림)
            let a2; do { a2 = ri(2, 16) * 10; } while (Math.abs(a2 - a1) < 30); // 시각으로 구별되게 30° 이상 차이
            const flip = Math.random() < 0.5;
            const angA = flip ? a1 : a2, angB = flip ? a2 : a1;
            const bigger = angA > angB ? '가' : '나';
            return { type: 'mc', cat: 'angleCompare',
                     svg: `<div style="display:flex; gap:14px; justify-content:center; align-items:flex-end; flex-wrap:wrap;">
                         <div style="text-align:center;">${bareAngleSVG(angA)}<div style="font-weight:800; font-size:1.1em;">가</div></div>
                         <div style="text-align:center;">${bareAngleSVG(angB)}<div style="font-weight:800; font-size:1.1em;">나</div></div></div>`,
                     text: `각 <b>가</b>와 각 <b>나</b> 중 <b>더 큰 각</b>(두 변이 더 많이 벌어진 각)은 어느 쪽일까?`,
                     answer: bigger,
                     choices: shuffle(['가', '나']),
                     hint: `두 변이 벌어진 정도를 살펴봐. 변이 더 많이 벌어진 쪽이 더 큰 각이야! (변의 길이는 상관없어.)`,
                     principle: `각의 크기는 <b>두 변이 벌어진 정도</b>야 — 변의 길이와는 상관없어! 더 많이 벌어진 각이 더 커. 직각(90°, ㄱ자)보다 더 벌어지면 둔각, 덜 벌어지면 예각이지. 그림에서 더 활짝 벌어진 <b>${bigger}</b>가 더 큰 각이야.`,
                     solution: `더 많이 벌어진 <b>${bigger}</b>가 더 큰 각이야.` };
        } else if (r5 < 0.83) {
            // 각도의 합과 차
            const x = ri(25, 95), y = ri(15, 80);
            const isSum = Math.random() < 0.5;
            const big = Math.max(x, y), sm = Math.min(x, y);
            const ans = isSum ? x + y : big - sm;
            return { type: 'input', cat: 'angleSum',
                     text: isSum ? `${x}° + ${y}° = 몇 도일까?` : `${big}° - ${sm}° = 몇 도일까?`,
                     answer: String(ans), placeholder: '각도(°)',
                     solution: isSum ? `${x} + ${y} = <b>${ans}</b> → ${ans}°` : `${big} − ${sm} = <b>${ans}</b> → ${ans}°`,
                     hint: `각도도 보통 수처럼 계산해! ${isSum ? `${x} + ${y}` : `${big} - ${sm}`} = ?`,
                     principle: `각도의 합과 차는 <b>자연수 계산과 똑같이</b> 하고 단위(°)만 붙이면 돼! 자나 각도기 없이도 계산으로 새 각도를 알 수 있어.` };
        } else {
            // 삼각형 세 각의 합 = 180°
            const x = ri(25, 85), y = ri(25, Math.min(85, 150 - x));
            const ans = 180 - x - y;
            return { type: 'input', cat: 'angleTriSum',
                     text: `삼각형의 두 각이 <b>${x}°</b>와 <b>${y}°</b>일 때, 나머지 한 각은 몇 도일까?`,
                     answer: String(ans), placeholder: '각도(°)',
                     steps: [
                         { text:`①단계 — 두 각의 합! <b>${x} + ${y}</b> 는?`, answer:String(x + y), placeholder:'합',
                           hint:`${x} + ${y}를 계산해 봐.` },
                         { text:`②단계 — 세 각의 합은 180°! <b>180 − ${x + y}</b> 는?`, answer:String(ans), placeholder:'각도(°)',
                           hint:`180 − ${x + y} = ?` }
                     ],
                     solution: `① 두 각의 합: ${x} + ${y} = ${x + y}<br>② 180 − ${x + y} = <b>${ans}°</b>`,
                     hint: `삼각형 세 각의 합은 180°! 180 - (${x} + ${y}) = ?`,
                     principle: `<b>삼각형 세 각의 합은 언제나 180°</b>! 두 각을 더해 180°에서 빼면 돼. 크든 작든, 어떤 모양의 삼각형이든 똑같아!` };
        }
    }
    // tier 4: 문장제 (자동 생성)
    const r = (roll !== undefined) ? roll : Math.random();
    if (r < 0.25) {
        // 올림 문장제 (봉지/버스)
        const per = pick([12, 15, 18, 24, 25, 36, 45]);
        const q = ri(8, 28), rem = ri(1, per - 1);
        const total = per * q + rem;
        const item = pick([
            { obj:'사과', objU:'개',   josa:'를', into:'봉지에', per:'개씩 담으면',   cont:'봉지', contU:'개' },
            { obj:'학생', objU:'명',   josa:'을', into:'버스에', per:'명씩 타면',     cont:'버스', contU:'대' },
            { obj:'연필', objU:'자루', josa:'를', into:'상자에', per:'자루씩 담으면', cont:'상자', contU:'개' },
        ]);
        return { type: 'input', cat: 'word',
                 text: `${item.obj} ${fmt(total)}${item.objU}${item.josa} 한 ${item.into} ${per}${item.per}, ${item.cont}${josa(item.cont, '은/는')} 최소 몇 ${item.contU} 필요할까?`,
                 answer: String(q + 1), placeholder: '수를 쓰세요',
                 steps: [
                     { text:`①단계 — 먼저 나누자! <b>${fmt(total)} ÷ ${per}의 몫</b>은?`, answer:String(q), placeholder:'몫',
                       hint:`${per} × ${q} = ${fmt(per * q)}이야.` },
                     { text:`②단계 — <b>나머지</b>는? (몇이 남지?)`, answer:String(rem), placeholder:'나머지',
                       hint:`${fmt(total)} − ${fmt(per * q)} = ?` },
                     { text:`③단계 — 남은 ${rem}도 자리가 필요해! <b>${q} + 1</b> 은?`, answer:String(q + 1), placeholder:'수를 쓰세요',
                       hint:`몫에 1을 더하면 돼.` }
                 ],
                 solution: `① ${fmt(total)} ÷ ${per} = ${q} ··· ${rem}<br>② 남은 ${rem}도 자리가 필요하니까 ${q} + 1 = <b>${q + 1}</b>`,
                 hint: `${total} ÷ ${per} = ${q} ··· ${rem}. 남은 ${rem}도 자리가 필요해! 올림!`,
                 principle: `나머지가 있을 때는 상황을 봐야 해! "남는 것도 담아야 한다"면 <b>몫 + 1 (올림)</b>이 답이야. 나머지를 버리면 남은 친구들이 못 타잖아!`,
                 traps: { [String(q)]: `<b>나머지를 잊었어!</b> ${total} ÷ ${per} = ${q} ··· ${rem}이라서 몫은 ${q}이 맞아. 그런데 남은 ${rem}도 담아야 하니까 자리가 <b>하나 더</b> 필요해 → ${q + 1}` } };
    } else if (r < 0.5) {
        // 다단계 용돈 문제
        const pencil = pick([600, 700, 800, 900]);
        const note = pick([1500, 2000, 2500, 3000]);
        const cnt = ri(9, 16), rem = ri(1, pencil - 1);
        const money = note + pencil * cnt + rem;
        return { type: 'input', cat: 'word',
                 text: `용돈이 ${fmt(money)}원 있어요. ${fmt(note)}원짜리 공책 1권을 사고, 남은 돈으로 ${pencil}원짜리 연필을 최대 몇 자루 살 수 있을까?`,
                 answer: String(cnt), placeholder: '자루 수를 쓰세요',
                 steps: [
                     { text:`①단계 — 공책을 사고 남은 돈! <b>${fmt(money)} − ${fmt(note)}</b> 은?`, answer:String(money - note), placeholder:'남은 돈',
                       hint:`${fmt(money)} − ${fmt(note)}를 차근차근!` },
                     { text:`②단계 — 남은 돈으로 연필을! <b>${fmt(money - note)} ÷ ${pencil}의 몫</b>은?`, answer:String(cnt), placeholder:'자루 수',
                       hint:`${pencil} × ${cnt} = ${fmt(pencil * cnt)}이야.` }
                 ],
                 solution: `① 공책을 사고 남은 돈: ${fmt(money)} − ${fmt(note)} = ${fmt(money - note)}원<br>② ${fmt(money - note)} ÷ ${pencil} = ${cnt} ··· ${rem} → <b>${cnt}자루</b>`,
                 hint: `먼저 ${fmt(money)} - ${fmt(note)} = ${fmt(money - note)}원. 그다음 ÷ ${pencil}의 몫!`,
                 principle: `다단계 문장제는 <b>한 번에 한 단계씩</b>! ① 먼저 쓴 돈을 빼고 ② 남은 돈을 나눠. "최대 몇 개"는 <b>몫</b>이 답이야 — 나머지 돈으로는 하나를 더 살 수 없으니까.` };
    } else if (r < 0.75) {
        // 빈 좌석 문제
        const seat = pick([28, 35, 40, 45]);
        const buses = ri(4, 7), remPpl = ri(1, seat - 1);
        const students = seat * (buses - 1) + remPpl;
        const empty = seat * buses - students;
        return { type: 'input', cat: 'word',
                 text: `학생 ${students}명이 ${seat}인승 버스를 타요. 버스 ${buses}대를 빌렸다면 <b>빈 좌석</b>은 몇 개일까?`,
                 answer: String(empty), placeholder: '빈 좌석 수',
                 steps: [
                     { text:`①단계 — 전체 좌석부터! <b>${seat} × ${buses}</b> 는?`, answer:String(seat * buses), placeholder:'전체 좌석',
                       hint:`${seat} × ${buses}를 계산해 봐.` },
                     { text:`②단계 — 빈 좌석은 전체에서 학생을 뺀 것! <b>${fmt(seat * buses)} − ${students}</b> 는?`, answer:String(empty), placeholder:'빈 좌석',
                       hint:`${fmt(seat * buses)} − ${students} = ?` }
                 ],
                 solution: `① 전체 좌석: ${seat} × ${buses} = ${fmt(seat * buses)}석<br>② ${fmt(seat * buses)} − ${students} = <b>${empty}석</b>`,
                 hint: `전체 좌석 = ${seat} × ${buses} = ${seat * buses}. 여기서 학생 수를 빼자!`,
                 principle: `<b>전체 − 사용한 것 = 남은 것</b>! 곱셈으로 전체(좌석 수 × 대수)를 먼저 구하고, 거기서 학생 수를 빼면 빈 좌석이야. 곱셈과 뺄셈을 이어 쓰는 문제!` };
    } else {
        // 묶음 포장 문제 — 총 개수에서 묶음 수와 낱개 수를 한꺼번에 구하기
        const pack = pick([6, 8, 10, 12, 15]);
        const boxes = ri(8, 20), singles = ri(1, pack - 1);
        const total = pack * boxes + singles;
        return { type: 'input', cat: 'word',
                 text: `사탕 ${total}개를 한 봉지에 ${pack}개씩 담아요. 봉지는 <b>최대 몇 봉지</b>를 가득 채울 수 있을까? (남는 건 낱개로 둬요)`,
                 answer: String(boxes), placeholder: '봉지 수를 쓰세요',
                 steps: [
                     { text:`①단계 — ${total} ÷ ${pack}의 <b>몫</b>은? (가득 채워지는 봉지 수)`, answer:String(boxes), placeholder:'몫',
                       hint:`${pack} × ${boxes} = ${pack * boxes}이야.` },
                     { text:`②단계 — <b>나머지</b>는? (낱개로 남는 사탕 수)`, answer:String(singles), placeholder:'나머지',
                       hint:`${total} − ${fmt(pack * boxes)} = ?` },
                     { text:`③단계 — 가득 채워지는 봉지는 ${boxes}봉지! 그럼 낱개는 ${singles}개이고 최대 봉지 수는?`, answer:String(boxes), placeholder:'봉지 수',
                       hint:`몫이 바로 가득 채워지는 봉지 수야.` }
                 ],
                 solution: `① ${total} ÷ ${pack} = ${boxes} ··· ${singles}<br>② 가득 채워지는 봉지: <b>${boxes}봉지</b>, 남는 낱개: ${singles}개`,
                 hint: `${total} ÷ ${pack} = ${boxes} ··· ${singles}. "가득 채운" 봉지 수는 <b>몫</b>이야!`,
                 principle: `"최대 몇 봉지 <b>가득</b> 채울 수 있나"는 나눗셈의 <b>몫</b>이 답이야. 나머지는 봉지를 가득 채우지 못하니까 셈하지 않아! (올림 문제와 반대로, 여기선 나머지를 버려.)`,
                 traps: { [String(boxes + 1)]: `<b>올림 조심!</b> 남은 ${singles}개도 담으려면 +1이지만, 여기선 "가득 채운" 봉지만 세야 해. 남은 ${singles}개는 봉지를 가득 못 채우니까 빼야 해 → ${boxes}봉지` } };
    }
}

// ── 단원 모델(P1 슬라이스4) 생성기 — 기존 genQuestion 재사용(얇은 래퍼, 콘텐츠 위험 0) ──
// 단원 내 난이도(diff 1~5)로 호출. genMul=곱셈·나눗셈(어림·문장제 포함, 산술 tier 1~4 매핑),
// genAngle=각도(tier 5). 전환(4b) 때 단원 지역의 area.gen이 이걸 가리킨다.
// (각도의 diff별 세분화는 P2 콘텐츠에서 — 지금은 모델 검증용으로 tier5 내부 랜덤을 그대로 쓴다.)
function genMul(diff) { return genQuestion(Math.max(1, Math.min((diff | 0) || 1, 4))); }
// 각도 단원 난이도 곡선(D4): diff별로 쉬운→어려운 유형이 나오도록 genQuestion(5)의 roll 구간을 고른다.
// 유형 구간(위 tier5 분기와 일치): 읽기[0,.17) 분류[.17,.34) 어림[.34,.50) 비교[.50,.66) 합차[.66,.83) 내각합[.83,1)
function genAngle(diff) {
    const bands = { 1: [[0, .17], [.17, .34]], 2: [[.17, .34], [.34, .50]], 3: [[.34, .50], [.50, .66]], 4: [[.50, .66], [.66, .83]], 5: [[.66, .83], [.83, 1]] };
    const b = pick(bands[Math.max(1, Math.min(5, diff || 1))]);
    return genQuestion(5, b[0] + Math.random() * (b[1] - b[0]));
}
// 학기 전설(종합) — 그 학기 단원들의 생성기에서 무작위로 한 문제(종합 출제). genSemesterMix는 함수선언이라 hoist됨.
function genSemesterMix(sem, diff) {
    const ks = Object.keys(AREAS).filter(k => AREAS[k].semester === sem && !AREAS[k].legend && AREAS[k].gen);
    return AREAS[pick(ks)].gen(diff);
}

// ── 큰 수 단원(m41-num, 1단원) 생성기 — [4수01-01·02] 자릿값·기수법·다섯 자리 이상 계열·비교(읽기·뛰어세기·수만들기 포함). [4수01-03] 세 자리 덧뺄은 3학년 ──
// 단원 내 난이도 diff 1~5: ①만·억·조 개념 ②수 읽기/쓰기 ③자릿값 ④뛰어세기/크기비교 ⑤수 만들기(심화).
// 한글 수 읽기는 만 단위(0~99,999,999)까지. 만 묶음이 정확히 1(=만/일만 모호)인 표기는 생성에서 회피.
const KDIGIT = ['', '일', '이', '삼', '사', '오', '육', '칠', '팔', '구'];
const PLACE_NAME = { '1': '일의 자리', '10': '십의 자리', '100': '백의 자리', '1000': '천의 자리',
                     '10000': '만의 자리', '100000': '십만의 자리', '1000000': '백만의 자리', '10000000': '천만의 자리' };
function korGroup(n) { // 0~9999 한 묶음 → 한글 (천·백·십 자리의 1은 생략, 일의 자리 1은 '일')
    if (n === 0) return '';
    const th = Math.floor(n / 1000), h = Math.floor(n / 100) % 10, t = Math.floor(n / 10) % 10, o = n % 10;
    let s = '';
    if (th) s += (th === 1 ? '' : KDIGIT[th]) + '천';
    if (h)  s += (h === 1 ? '' : KDIGIT[h]) + '백';
    if (t)  s += (t === 1 ? '' : KDIGIT[t]) + '십';
    if (o)  s += KDIGIT[o];
    return s;
}
function korNum(n) { // 만 단위까지 한글 (만 묶음 + 나머지 네 자리)
    if (n === 0) return '영';
    const man = Math.floor(n / 10000), ones = n % 10000;
    let s = '';
    if (man) s += korGroup(man) + '만';
    if (ones) s += (man ? ' ' : '') + korGroup(ones);
    return s;
}
// 만 묶음 2~999(=만~백만대) + 나머지 0~9999 → 내부 0이 자연스레 섞인 5~7자리 수. man=1 모호표기 회피.
function bigNum() { return ri(2, 999) * 10000 + ri(0, 9999); }
// 한 자리 숫자(0 제외, 첫 자리는 1~9)를 바꿔 만든 '닮은 다른 수' — 한글 읽기 오답 보기용(korNum은 단사라 항상 다른 문자열).
function perturbNum(n) {
    const s = String(n).split('');
    const i = ri(0, s.length - 1);
    let nd; do { nd = String(ri(0, 9)); } while (nd === s[i] || (i === 0 && nd === '0'));
    s[i] = nd;
    return Number(s.join(''));
}
const _desc = arr => [...arr].sort((a, b) => b - a);
const _asc = arr => [...arr].sort((a, b) => a - b);
function smallestArrange(arr) { // 가장 작은 수 배열 (0은 맨 앞 금지)
    const a = _asc(arr);
    if (a[0] === 0) { const i = a.findIndex(x => x !== 0); [a[0], a[i]] = [a[i], a[0]]; }
    return a;
}

// ── 평면도형의 이동 단원(m41-move, 4단원) 생성기 — [4수03-04] 밀기·뒤집기·돌리기 · [4수03-05] 점의 이동(pointMoveQ). (01~03은 직선·각·수직평행) ──
// 도형을 '화살표 방향'으로 구체화: 돌리기/뒤집기를 8방위 화살표 변환으로 정확히 표현(수학적으로 엄밀).
// 방위각은 북(↑)=0°에서 시계 방향으로 잰다. 시계 돌리기=+θ, 반시계=−θ.
const DIRS = { 0: '↑', 45: '↗', 90: '→', 135: '↘', 180: '↓', 225: '↙', 270: '←', 315: '↖' };
const DIAG = [45, 135, 225, 315]; // 대각 화살표만 쓰면 90·180·270 돌리기·좌우/상하 뒤집기가 항상 방향을 바꿔 모호성 0
const norm360 = a => ((a % 360) + 360) % 360;
const rotCW = (a, t) => norm360(a + t);   // 시계 방향 돌리기
const rotCCW = (a, t) => norm360(a - t);  // 반시계 방향 돌리기
const flipLR = a => norm360(360 - a);     // 좌우(세로축) 뒤집기 — 수평 성분 반전
const flipUD = a => norm360(180 - a);     // 상하(가로축) 뒤집기 — 수직 성분 반전
const arrow = a => DIRS[norm360(a)];

// 점의 이동 [4수03-05] — 평면에서 점의 위치·방향을 다룬다(2022 신설). 격자 위에서 가로(오른쪽/왼쪽)·세로(위/아래) 칸으로 설명.
function pointMoveQ(d) {
    const r = Math.random();
    if (d <= 2) {
        if (r < 0.5) {
            // 방향 묘사 (MC) — 가로·세로를 합쳐 어느 쪽으로 갔는지
            const a = ri(1, 5), b = ri(1, 5), rt = pick(['오른쪽', '왼쪽']), ud = pick(['위', '아래']);
            const ans = `${rt} ${ud === '위' ? '위쪽' : '아래쪽'}`;
            return { type: 'mc', cat: 'movePoint',
                text: `점이 <b>${rt}으로 ${a}칸, ${ud}로 ${b}칸</b> 이동했어. 처음 자리에서 보면 점은 어느 쪽으로 움직였을까?`,
                answer: ans, choices: shuffle(['오른쪽 위쪽', '왼쪽 위쪽', '오른쪽 아래쪽', '왼쪽 아래쪽']),
                hint: `가로(오른쪽/왼쪽)와 세로(위/아래)를 따로 보고 합쳐 봐.`,
                principle: `점의 이동은 <b>가로 방향</b>(오른쪽·왼쪽)과 <b>세로 방향</b>(위·아래)을 함께 말해! ${rt}·${ud}쪽으로 갔으니 <b>${ans}</b>으로 움직인 거야.` };
        }
        // 되돌리기 (MC) — 반대 방향·같은 칸
        const a = ri(1, 5); let b; do { b = ri(1, 5); } while (b === a);
        return { type: 'mc', cat: 'movePoint',
            text: `점을 <b>오른쪽으로 ${a}칸, 위로 ${b}칸</b> 옮겼어. 처음 자리로 되돌리려면 어떻게 이동해야 할까?`,
            answer: `왼쪽 ${a}칸, 아래 ${b}칸`,
            choices: shuffle([`왼쪽 ${a}칸, 아래 ${b}칸`, `오른쪽 ${a}칸, 위 ${b}칸`, `왼쪽 ${b}칸, 아래 ${a}칸`, `오른쪽 ${b}칸, 아래 ${a}칸`]),
            hint: `갔던 방향의 <b>반대</b>로, 갔던 칸 수만큼 되돌아오면 돼.`,
            principle: `처음 자리로 돌아가려면 <b>반대 방향으로 같은 칸 수</b>! 오른쪽↔왼쪽, 위↔아래로 바꾸고 칸 수는 그대로 둬.` };
    }
    // d >= 3: 위치 합산 (input, 검산 가능)
    if (r < 0.5) {
        const a = ri(3, 8), c = ri(1, a - 1);  // 오른쪽 a칸 → 왼쪽 c칸 = 오른쪽 (a-c)칸
        return { type: 'input', cat: 'movePoint',
            text: `점이 <b>오른쪽으로 ${a}칸</b> 갔다가 다시 <b>왼쪽으로 ${c}칸</b> 왔어. 처음 자리에서 보면 오른쪽으로 모두 몇 칸 움직인 셈일까?`,
            answer: String(a - c), placeholder: '칸 수',
            solution: `오른쪽 ${a}칸에서 왼쪽으로 되돌아오니 ${a} − ${c} = <b>${a - c}</b>칸`,
            hint: `오른쪽으로 간 칸에서 왼쪽으로 온 칸을 빼면 돼.`,
            principle: `같은 방향선에서 <b>반대로 가면 빼기</b>! ${a} − ${c} = ${a - c}이라 처음 자리에서 오른쪽으로 ${a - c}칸 움직인 셈이야.` };
    }
    const a = ri(2, 6), b = ri(2, 6);
    return { type: 'input', cat: 'movePoint',
        text: `점이 <b>위로 ${a}칸</b> 갔다가 다시 <b>위로 ${b}칸</b> 더 갔어. 처음 자리에서 위로 모두 몇 칸 움직였을까?`,
        answer: String(a + b), placeholder: '칸 수',
        solution: `위로 이어서 갔으니 ${a} + ${b} = <b>${a + b}</b>칸`,
        hint: `같은 방향으로 이어 가면 칸 수를 더해.`,
        principle: `같은 방향으로 <b>이어서 가면 더하기</b>! ${a} + ${b} = ${a + b}이라 처음 자리에서 위로 ${a + b}칸 움직였어.` };
}
function genMove(diff) {
    const d = Math.max(1, Math.min((diff | 0) || 1, 5));
    if (Math.random() < 0.25) return pointMoveQ(d); // 점의 이동 [4수03-05]
    if (d === 1) {
        // 이동 종류 개념 (MC)
        const v = ri(1, 3);
        if (v === 1) return { type: 'mc', cat: 'moveType', text: `모양과 크기는 그대로, <b>자리만 옮기는</b> 이동은?`, answer: '밀기', choices: shuffle(['밀기', '뒤집기', '돌리기']),
            hint: `방향도 안 바뀌고 위치만 쭉 옮겨가는 이동이야.`, principle: `<b>밀기</b>는 도형을 방향·모양 그대로 둔 채 위치만 옮기는 이동! 거울이나 회전 없이 쭉 미는 거야.` };
        if (v === 2) return { type: 'mc', cat: 'moveType', text: `<b>거울에 비친 것처럼</b> 좌우(또는 상하)가 뒤바뀌는 이동은?`, answer: '뒤집기', choices: shuffle(['밀기', '뒤집기', '돌리기']),
            hint: `거울처럼 좌우나 상하가 뒤집히는 이동이야.`, principle: `<b>뒤집기</b>는 거울에 비친 것처럼 좌우나 상하가 뒤바뀌는 이동! 대칭축을 기준으로 넘긴다고 생각해.` };
        return { type: 'mc', cat: 'moveType', text: `한 점을 중심으로 <b>빙글 돌려</b> 방향을 바꾸는 이동은?`, answer: '돌리기', choices: shuffle(['밀기', '뒤집기', '돌리기']),
            hint: `시곗바늘처럼 중심을 잡고 도는 이동이야.`, principle: `<b>돌리기</b>는 한 점을 중심으로 도형을 돌려 방향을 바꾸는 이동! 시계 방향·반시계 방향, 90°·180°처럼 각도로 나타내.` };
    }
    if (d === 2) {
        // 불변/변화 성질 (MC) — 답이 하나가 되도록 이동별로 묻는 방향을 다르게
        if (Math.random() < 0.5) {
            return { type: 'mc', cat: 'moveProp', text: `도형을 <b>밀기</b> 했을 때 <b>변하는</b> 것은?`, answer: '위치', choices: shuffle(['위치', '모양과 크기', '놓인 방향']),
                hint: `밀기는 방향도 모양도 그대로! 딱 하나만 변해.`, principle: `<b>밀기</b>는 <b>위치만</b> 변해! 모양·크기·놓인 방향은 모두 그대로야. 그저 자리를 옮길 뿐이거든.` };
        }
        const move = pick(['뒤집기', '돌리기']);
        return { type: 'mc', cat: 'moveProp', text: `도형을 <b>${move}</b> 했을 때 <b>변하지 않는</b> 것은?`, answer: '모양과 크기', choices: shuffle(['모양과 크기', '놓인 방향', '위치']),
            hint: `이동을 해도 도형 자체가 커지거나 찌그러지진 않아.`, principle: `밀기·뒤집기·돌리기 어느 것이든 <b>모양과 크기는 절대 안 변해</b>! ${move}는 놓인 방향이나 위치를 바꿀 뿐, 도형 자체는 그대로야.` };
    }
    if (d === 3) {
        // 돌리기 결과 (대각 화살표)
        const start = pick(DIAG), cw = Math.random() < 0.5, t = pick([90, 180, 270]);
        const res = cw ? rotCW(start, t) : rotCCW(start, t);
        return { type: 'mc', cat: 'moveRot', text: `화살표 <b style="font-size:1.3em;">${arrow(start)}</b> 를 <b>${cw ? '시계' : '반시계'} 방향으로 ${t}°</b> 돌리면?`, answer: arrow(res), choices: shuffle(DIAG.map(arrow)),
            hint: `${cw ? '시계' : '반시계'} 방향으로 ${t / 90}번(90°씩) 돌려 봐.`, principle: `돌리기는 <b>중심을 잡고 그 각도만큼 회전</b>! 90°는 한 칸, 180°는 반 바퀴(반대 방향), 270°는 세 칸이야. ${cw ? '시계' : '반시계'} 방향을 헷갈리지 말자.` };
    }
    if (d === 4) {
        // 뒤집기 결과 (대각 화살표)
        const start = pick(DIAG), lr = Math.random() < 0.5;
        const res = lr ? flipLR(start) : flipUD(start);
        const flipDir = lr ? '좌우 뒤집기는 왼쪽↔오른쪽' : '상하 뒤집기는 위쪽↔아래쪽';
        return { type: 'mc', cat: 'moveFlip', text: `화살표 <b style="font-size:1.3em;">${arrow(start)}</b> 를 <b>${lr ? '좌우' : '상하'}로 뒤집으면</b>?`, answer: arrow(res), choices: shuffle(DIAG.map(arrow)),
            hint: `${flipDir}${josa(flipDir, '이/가')} 바뀌어.`, principle: `<b>${lr ? '좌우 뒤집기' : '상하 뒤집기'}</b>는 ${lr ? '<b>세로 거울</b>에 비춰 왼쪽과 오른쪽' : '<b>가로 거울</b>에 비춰 위쪽과 아래쪽'}을 맞바꿔! 거울 방향을 먼저 정하고 화살표 끝이 어디로 갈지 살펴봐.` };
    }
    // d === 5: 복합·동치 (심화)
    const v = ri(1, 3);
    if (v === 1) {
        // 회전 동치 — 같은 결과를 내는 반대 방향 회전
        const t = pick([90, 270]), ans = norm360(360 - t);
        return { type: 'mc', cat: 'moveCombo', text: `시계 방향으로 <b>${t}°</b> 돌린 것과 같으려면 <b>반시계 방향</b>으로 몇 도 돌려야 할까?`, answer: ans + '°', choices: shuffle(['90°', '180°', '270°']),
            hint: `시계 ${t}°와 반시계 ?°를 합치면 한 바퀴(360°)가 돼.`, principle: `한 점을 도는 회전은 <b>시계 ${t}° = 반시계 ${ans}°</b>! 두 회전을 합치면 360°(제자리)가 되거든. 같은 결과를 다른 방향으로도 만들 수 있어.` };
    }
    if (v === 2) {
        // 두 번 이동 (돌리기 → 뒤집기)
        const start = pick(DIAG), t = pick([90, 270]), lr = Math.random() < 0.5;
        const mid = rotCW(start, t), res = lr ? flipLR(mid) : flipUD(mid);
        return { type: 'mc', cat: 'moveCombo', text: `화살표 <b style="font-size:1.3em;">${arrow(start)}</b> 를 시계 방향 ${t}° 돌린 뒤 <b>${lr ? '좌우' : '상하'}로 뒤집으면</b>?`, answer: arrow(res), choices: shuffle(DIAG.map(arrow)),
            hint: `먼저 ${t}° 돌려 ${arrow(mid)}, 그다음 ${lr ? '좌우' : '상하'}로 뒤집어!`, principle: `여러 번 이동은 <b>한 단계씩 차례로</b>! 먼저 돌려서 ${arrow(mid)}가 되고, 다시 ${lr ? '좌우' : '상하'}로 뒤집으면 ${arrow(res)}. 순서를 지키는 게 핵심이야.` };
    }
    // 같은 이동 두 번 = 제자리 (개념)
    const m = pick(['좌우', '상하']);
    return { type: 'mc', cat: 'moveCombo', text: `도형을 <b>${m}로 두 번</b> 뒤집으면 처음과 비교해 어떻게 될까?`, answer: '처음과 똑같다', choices: shuffle(['처음과 똑같다', m === '좌우' ? '좌우가 바뀐다' : '상하가 바뀐다', '90° 돌아간다']),
        hint: `한 번 뒤집고 또 뒤집으면 원래대로 돌아와!`, principle: `같은 뒤집기를 <b>두 번</b> 하면 <b>처음과 똑같아져</b>! 거울에 비친 걸 다시 거울에 비추면 원래 모습이 되는 것과 같아.` };
}

// ── 다각형 단원(m42-poly, 4-2) 생성기 — [4수03-11~12] 다각형·정다각형·모양 만들기 ──
// 변 수↔이름·정다각형 정의·둘레·내각합/한 각·대각선. 둘레/각/대각선은 단일 연산식으로 검산.
const POLYNAME = { 3: '삼각형', 4: '사각형', 5: '오각형', 6: '육각형', 7: '칠각형', 8: '팔각형' };
function genPoly(diff) {
    const d = Math.max(1, Math.min((diff | 0) || 1, 5));
    if (d === 1) {
        // 변 수 → 다각형 이름 (MC)
        const n = ri(5, 8);
        const wrong = [n - 1, n + 1, n - 2, n + 2].filter(x => POLYNAME[x] && x !== n).slice(0, 2).map(x => POLYNAME[x]);
        return { type: 'mc', cat: 'polyName', text: `변이 <b>${n}개</b>인 다각형의 이름은?`, answer: POLYNAME[n], choices: shuffle([POLYNAME[n], ...wrong]),
            hint: `변(또는 꼭짓점)의 개수가 이름이 돼! ${n}개면?`, principle: `다각형은 <b>변의 개수</b>로 이름을 붙여! 변이 ${n}개면 <b>${POLYNAME[n]}</b>. 변의 수와 꼭짓점의 수는 항상 같아.` };
    }
    if (d === 2) {
        if (Math.random() < 0.5)
            return { type: 'mc', cat: 'polyDef', text: `변의 길이가 모두 같고 <b>각의 크기도 모두 같은</b> 다각형은?`, answer: '정다각형', choices: shuffle(['정다각형', '다각형', '사각형']),
                hint: `'정'이 붙으면 변도 각도 모두 똑같아!`, principle: `<b>정다각형</b>은 변의 길이가 모두 같고 각의 크기도 모두 같은 다각형! 정삼각형·정사각형·정오각형처럼 '정'을 붙여 불러.` };
        const n = ri(5, 8);
        return { type: 'input', cat: 'polyDef', text: `꼭짓점이 <b>${n}개</b>인 다각형의 변은 모두 몇 개일까?`, answer: String(n), placeholder: '변의 수',
            solution: `다각형은 꼭짓점 수와 변의 수가 같아 → <b>${n}</b>개`, hint: `다각형은 꼭짓점 수 = 변의 수!`,
            principle: `다각형에서 <b>변의 수와 꼭짓점의 수는 항상 같아</b>! 꼭짓점이 ${n}개면 변도 ${n}개라 ${POLYNAME[n]}이야.` };
    }
    if (d === 3) {
        // 정다각형 둘레
        const n = ri(3, 8), a = ri(3, 12);
        return { type: 'input', cat: 'polyPeri', text: `한 변이 <b>${a}cm</b>인 정${POLYNAME[n]}의 둘레는 몇 cm?`, answer: String(a * n), placeholder: 'cm',
            solution: `정${n}각형은 변이 ${n}개, 모두 ${a}cm → ${a} × ${n} = <b>${a * n}</b>cm`, hint: `한 변 ${a} × 변의 수 ${n}!`,
            principle: `정다각형은 <b>모든 변의 길이가 같아</b>! 둘레 = 한 변 × 변의 수 = ${a}×${n}. 변이 ${n}개니까 ${n}번 더한 것과 같아.` };
    }
    if (d === 4) {
        // 내각의 합 / 특수 한 각
        const v = ri(1, 3);
        if (v === 1) return { type: 'input', cat: 'polyAngle', text: `사각형의 <b>네 각의 크기의 합</b>은 몇 도일까?`, answer: '360', placeholder: '각도(°)',
            solution: `사각형은 삼각형 2개로 나뉘어 → 180 × 2 = <b>360</b>°`, hint: `삼각형(180°) 2개로 나눠 봐! 180 × 2 = ?`,
            principle: `사각형은 대각선으로 <b>삼각형 2개</b>로 나뉘어! 그래서 네 각의 합은 180°×2 = 360°야.` };
        if (v === 2) return { type: 'input', cat: 'polyAngle', text: `정사각형의 <b>한 각</b>의 크기는 몇 도?`, answer: '90', placeholder: '각도(°)',
            solution: `네 각이 모두 같고 합이 360° → 360 ÷ 4 = <b>90</b>°`, hint: `네 각이 다 같아! 360 ÷ 4 = ?`,
            principle: `정사각형은 네 각이 모두 같고 합이 360°! 360 ÷ 4 = 90°라 한 각은 직각이야.` };
        return { type: 'input', cat: 'polyAngle', text: `정삼각형의 <b>한 각</b>의 크기는 몇 도?`, answer: '60', placeholder: '각도(°)',
            solution: `세 각이 모두 같고 합이 180° → 180 ÷ 3 = <b>60</b>°`, hint: `세 각이 다 같아! 180 ÷ 3 = ?`,
            principle: `정삼각형은 세 각이 모두 같고 합이 180°! 180 ÷ 3 = 60°라 한 각은 늘 60°야.` };
    }
    // d === 5: 대각선 (다각형 단원 [4수03] 정식 내용). 정오각형·정육각형 내각합(540°/720°)은 4학년 범위 밖이라 비대상(C2-A 결정).
    const n = pick([4, 5, 6]), diag = n * (n - 3) / 2;
    return { type: 'input', cat: 'polyDef', text: `${POLYNAME[n]}에서 이웃하지 않은 두 꼭짓점을 잇는 선(<b>대각선</b>)은 모두 몇 개일까?`, answer: String(diag), placeholder: '대각선 수',
        solution: `한 꼭짓점에서 양옆 이웃을 뺀 ${n - 3}개씩 그을 수 있고 꼭짓점이 ${n}개인데, 한 대각선을 양 끝에서 두 번 세니까 ${n * (n - 3)} ÷ 2 = <b>${diag}</b>개`,
        hint: `한 꼭짓점에서는 양옆 이웃 2개만 빼고 ${n - 3}개씩 그을 수 있어. 꼭짓점마다 세어 보면 빠짐없이 찾을 수 있어!`,
        principle: `<b>대각선</b>은 이웃하지 않은 두 꼭짓점을 잇는 선! 한 꼭짓점에서 양옆 이웃을 뺀 <b>${n - 3}개</b>씩 그을 수 있어. ${POLYNAME[n]}(${n}각형)은 모두 <b>${diag}</b>개야. 변이 많아질수록 대각선도 빠르게 늘어나.` };
}

// ── 꺾은선그래프 단원(m42-line, 4-2) 생성기 — [4수04-02] 자료를 꺾은선그래프로 나타내고 해석 ──
// 시간에 따른 변화. 특징/변화량/가장 큰 변화 구간/최고·최저/예측. 변화량은 단일 연산식으로 검산.
const LINESETS = [
    { topic: '월별 낮 최고 기온', label: i => `${i + 1}월`, unit: '℃' },
    { topic: '요일별 도서관 방문자 수', label: i => ['월', '화', '수', '목', '금'][i] + '요일', unit: '명' },
    { topic: '날짜별 강낭콩 싹의 키', label: i => `${i + 1}일`, unit: 'cm' }
];
function lineSeries(n) {
    const set = pick(LINESETS), labels = [], vals = [];
    for (let i = 0; i < n; i++) { labels.push(set.label(i)); let v; do { v = ri(5, 30); } while (i > 0 && v === vals[i - 1]); vals.push(v); }
    return { set, labels, vals };
}
function lineTable(s) { return s.labels.map((l, i) => `${l} ${s.vals[i]}${s.set.unit}`).join(', '); }
function genLine(diff) {
    const d = Math.max(1, Math.min((diff | 0) || 1, 5));
    if (d === 1) {
        // 꺾은선그래프 특징 (MC)
        if (Math.random() < 0.5)
            return { type: 'mc', cat: 'lineRead', text: `시간에 따른 <b>변화</b>를 나타내기에 가장 좋은 그래프는?`, answer: '꺾은선그래프', choices: shuffle(['꺾은선그래프', '막대그래프', '그림그래프']),
                hint: `'변화'를 선으로 이어 보여 주는 그래프야.`, principle: `<b>꺾은선그래프</b>는 시간에 따라 <b>변화하는 모습</b>(오르내림)을 한눈에 보여 줘! 막대그래프는 항목별 많고 적음을 비교할 때 좋아.` };
        return { type: 'mc', cat: 'lineRead', text: `꺾은선이 <b>오른쪽 위로</b> 올라가면 값은 어떻게 변한 걸까?`, answer: '늘어난다', choices: shuffle(['늘어난다', '줄어든다', '변하지 않는다']),
            hint: `선이 위로 향하면?`, principle: `꺾은선이 <b>위로 올라가면 늘어나고, 아래로 내려가면 줄어들어</b>! 선이 가파를수록 변화가 큰 거야.` };
    }
    if (d === 2) {
        // 두 시점 사이 변화량 (input)
        const s = lineSeries(5), i = ri(0, 3), v0 = s.vals[i], v1 = s.vals[i + 1], hi = Math.max(v0, v1), lo = Math.min(v0, v1);
        return { type: 'input', cat: 'lineChange', text: `${s.set.topic}에서 ${s.labels[i]} <b>${v0}${s.set.unit}</b>, ${s.labels[i + 1]} <b>${v1}${s.set.unit}</b>예요. 두 때 사이에 몇 ${s.set.unit} 변했을까?`, answer: String(hi - lo), placeholder: `${s.set.unit}`,
            solution: `${hi} − ${lo} = <b>${hi - lo}</b>${s.set.unit} (${v1 > v0 ? '늘어남' : '줄어듦'})`, hint: `큰 값에서 작은 값을 빼! ${hi} − ${lo}`,
            principle: `변화량은 <b>두 값의 차</b>! 큰 값 ${hi}에서 작은 값 ${lo}를 빼면 ${hi - lo}${s.set.unit} 변했어. 선이 ${v1 > v0 ? '올라갔으니 늘어난' : '내려갔으니 줄어든'} 거야.` };
    }
    if (d === 3) {
        // 가장 많이 변한 구간 (MC) — 인접 변화량 최대(유일)
        let s, diffs, mi;
        do { s = lineSeries(5); diffs = []; for (let i = 0; i < 4; i++) diffs.push(Math.abs(s.vals[i + 1] - s.vals[i])); const mx = Math.max(...diffs); mi = diffs.indexOf(mx); } while (diffs.filter(x => x === Math.max(...diffs)).length > 1);
        const segs = []; for (let i = 0; i < 4; i++) segs.push(`${s.labels[i]}→${s.labels[i + 1]}`);
        return { type: 'mc', cat: 'lineTrend', text: `${s.set.topic}: ${lineTable(s)}. <b>변화가 가장 큰</b> 구간은?`, answer: segs[mi], choices: shuffle(segs),
            hint: `이웃한 두 값의 차가 가장 큰 곳! 선이 가장 가파른 구간이야.`, principle: `꺾은선에서 <b>선이 가장 가파른(기울어진) 구간</b>이 변화가 가장 큰 곳! 이웃한 두 값의 차를 각각 구해 비교해.` };
    }
    if (d === 4) {
        // 최고/최저 시점 (MC) — 유일한 최대/최소
        let s, idx; const most = Math.random() < 0.5;
        do { s = lineSeries(5); const target = most ? Math.max(...s.vals) : Math.min(...s.vals); idx = s.vals.indexOf(target); } while (s.vals.filter(v => v === (most ? Math.max(...s.vals) : Math.min(...s.vals))).length > 1);
        return { type: 'mc', cat: 'lineRead', text: `${s.set.topic}: ${lineTable(s)}. 값이 <b>가장 ${most ? '높은' : '낮은'}</b> 때는?`, answer: s.labels[idx], choices: shuffle(s.labels.slice()),
            hint: `${most ? '가장 큰' : '가장 작은'} 값을 찾아 그때의 가로축을 봐!`, principle: `꺾은선에서 <b>가장 ${most ? '높은(꼭대기)' : '낮은(골짜기)'} 점</b>을 찾아 가로축(때)을 읽으면 돼! 값이 가장 ${most ? '큰' : '작은'} 때야.` };
    }
    // d === 5: 규칙적 변화 예측 (input)
    const step = pick([2, 3, 4, 5]), s0 = ri(5, 15), set = pick(LINESETS);
    const t = [s0, s0 + step, s0 + 2 * step, s0 + 3 * step], next = s0 + 4 * step;
    return { type: 'input', cat: 'linePredict', text: `${set.topic}이(가) ${t.map(v => v + set.unit).join(', ')}로 <b>일정하게</b> 늘었어요. 이대로면 다음 값은?`, answer: String(next), placeholder: `${set.unit}`,
        solution: `${step}${set.unit}씩 늘어나는 규칙! ${t[3]} + ${step} = <b>${next}</b>${set.unit}`, hint: `매번 ${step}${set.unit}씩 늘어! ${t[3]} + ${step} = ?`,
        principle: `꺾은선이 <b>일정하게 늘면</b> 다음 값도 예측할 수 있어! ${step}씩 늘었으니 마지막 ${t[3]}에 ${step}을(를) 더해.` };
}

// ── 사각형 단원(m42-quad, 4-2) 생성기 — [4수03-10·03] 여러 사각형·수직과 평행 ──
// 정의(직사각형·정사각형·사다리꼴·평행사변형·마름모)·수직/평행·평행사변형 각·둘레. 각/둘레만 정수식(단일 연산).
function genQuad(diff) {
    const d = Math.max(1, Math.min((diff | 0) || 1, 5));
    if (d === 1) {
        // 직사각형·정사각형 정의 (MC)
        if (Math.random() < 0.5)
            return { type: 'mc', cat: 'quadDef', text: `네 각이 <b>모두 직각</b>인 사각형은?`, answer: '직사각형', choices: shuffle(['직사각형', '사다리꼴', '마름모']),
                hint: `네 모서리가 모두 반듯한 직각이야.`, principle: `<b>직사각형</b>은 네 각이 모두 직각! 마주 보는 두 변의 길이가 같아. 네 변까지 모두 같으면 정사각형이 돼.` };
        return { type: 'mc', cat: 'quadDef', text: `네 각이 모두 직각이고 <b>네 변의 길이도 모두 같은</b> 사각형은?`, answer: '정사각형', choices: shuffle(['정사각형', '직사각형', '평행사변형']),
            hint: `네 각도 직각, 네 변도 다 같은 가장 반듯한 사각형!`, principle: `<b>정사각형</b>은 네 각이 모두 직각 + 네 변의 길이도 모두 같아! 직사각형이면서 마름모이기도 해.` };
    }
    if (d === 2) {
        // 사다리꼴·평행사변형·마름모 정의 (MC)
        const items = [
            { t: `마주 보는 <b>한 쌍의 변만 평행한</b> 사각형은?`, a: '사다리꼴', p: `<b>사다리꼴</b>은 마주 보는 한 쌍의 변이 평행해! 평행한 변이 한 쌍만 있어도 사다리꼴이야.` },
            { t: `마주 보는 <b>두 쌍의 변이 모두 평행한</b> 사각형은?`, a: '평행사변형', p: `<b>평행사변형</b>은 마주 보는 두 쌍의 변이 모두 평행! 마주 보는 변의 길이와 마주 보는 각이 각각 같아.` },
            { t: `<b>네 변의 길이가 모두 같은</b> 사각형은? (각은 직각이 아니어도 돼)`, a: '마름모', p: `<b>마름모</b>는 네 변의 길이가 모두 같아! 마주 보는 두 쌍의 변이 평행해서 평행사변형이기도 해.` }
        ];
        const it = pick(items);
        return { type: 'mc', cat: 'quadDef', text: it.t, answer: it.a, choices: shuffle(['사다리꼴', '평행사변형', '마름모']),
            hint: `평행한 변이 몇 쌍인지, 변의 길이가 같은지 따져 봐.`, principle: it.p };
    }
    if (d === 3) {
        // 수직/평행 (MC)
        if (Math.random() < 0.5)
            return { type: 'mc', cat: 'quadPerp', text: `두 직선이 만나서 이루는 각이 <b>직각</b>일 때, 두 직선의 관계는?`, answer: '수직', choices: shuffle(['수직', '평행', '비스듬히 만난다']),
                hint: `직각으로 만나면? 만나는 점을 봐.`, principle: `두 직선이 만나 <b>직각</b>(90°)을 이루면 서로 <b>수직</b>이야! 만나는 점이 직각인지 살펴봐.` };
        return { type: 'mc', cat: 'quadPerp', text: `한 평면에서 <b>아무리 늘여도 서로 만나지 않는</b> 두 직선은?`, answer: '평행', choices: shuffle(['평행', '수직', '비스듬히 만난다']),
            hint: `절대 만나지 않는 두 직선을 뭐라고 할까?`, principle: `만나지 않는 두 직선은 <b>평행</b>(평행선)! 평행선 사이의 거리(수직으로 잰 길이)는 어디서 재도 항상 같아.` };
    }
    if (d === 4) {
        // 평행사변형의 각
        const a = pick([50, 55, 60, 65, 70, 75, 80, 110, 115, 120, 125]);
        if (Math.random() < 0.5)
            return { type: 'input', cat: 'quadAngle', text: `평행사변형에서 한 각이 <b>${a}°</b>예요. <b>마주 보는</b> 각은 몇 도?`, answer: String(a), placeholder: '각도(°)',
                solution: `평행사변형은 <b>마주 보는 각이 서로 같아</b> → <b>${a}</b>°`, hint: `평행사변형은 마주 보는 각끼리 같아!`,
                principle: `평행사변형은 <b>마주 보는 각이 서로 같아</b>! 그래서 한 각이 ${a}°면 마주 보는 각도 ${a}°야.` };
        return { type: 'input', cat: 'quadAngle', text: `평행사변형에서 한 각이 <b>${a}°</b>예요. <b>이웃한</b> 각은 몇 도?`, answer: String(180 - a), placeholder: '각도(°)',
            solution: `평행사변형의 이웃한 두 각의 합은 180° → 180 − ${a} = <b>${180 - a}</b>°`, hint: `이웃한 두 각의 합은 180°! 180 − ${a} = ?`,
            principle: `평행사변형에서 <b>이웃한 두 각의 합은 180°</b>! 그래서 한 각이 ${a}°면 이웃한 각은 180−${a}=${180 - a}°.` };
    }
    // d === 5: 둘레·포함 관계
    const v = ri(1, 3);
    if (v === 1) {
        const x = ri(3, 12); let y = ri(3, 12); while (y === x) y = ri(3, 12);
        return { type: 'input', cat: 'quadPeri', text: `평행사변형의 이웃한 두 변이 <b>${x}cm</b>, <b>${y}cm</b>예요. 둘레는 몇 cm?`, answer: String((x + y) * 2), placeholder: 'cm',
            solution: `마주 보는 변끼리 같으니 (${x}+${y})가 두 번! ${x} + ${y} = ${x + y}, ${x + y} × 2 = <b>${(x + y) * 2}</b>cm`, hint: `이웃한 두 변의 합을 2배! ${x} + ${y} = ${x + y}.`,
            principle: `평행사변형은 마주 보는 변의 길이가 같아! 둘레 = <b>(이웃한 두 변의 합) × 2</b>. ${x}+${y}=${x + y}, ×2.` };
    }
    if (v === 2) {
        const shape = pick(['정사각형', '마름모']), a = ri(4, 15);
        return { type: 'input', cat: 'quadPeri', text: `한 변이 <b>${a}cm</b>인 ${shape}의 둘레는 몇 cm?`, answer: String(4 * a), placeholder: 'cm',
            solution: `${shape}은 네 변의 길이가 모두 같아 → ${a} × 4 = <b>${4 * a}</b>cm`, hint: `네 변이 다 같아! ${a} × 4 = ?`,
            principle: `${shape}은 <b>네 변의 길이가 모두 같아</b>! 둘레는 한 변 × 4 = ${a}×4.` };
    }
    const stm = pick([
        { q: `정사각형은 직사각형이라고 할 수 있을까?`, a: '예', why: `정사각형은 네 각이 모두 직각이라 <b>직사각형의 조건</b>을 만족해. 그래서 직사각형이라고 할 수 있어!` },
        { q: `정사각형은 마름모라고 할 수 있을까?`, a: '예', why: `정사각형은 네 변의 길이가 모두 같아 <b>마름모의 조건</b>을 만족해. 그래서 마름모라고도 할 수 있어!` },
        { q: `직사각형은 항상 정사각형이라고 할 수 있을까?`, a: '아니요', why: `직사각형은 네 변이 같지 않을 수 있어! 네 변이 모두 같아야 정사각형이라 <b>항상 정사각형은 아니야</b>.` }
    ]);
    return { type: 'mc', cat: 'quadDef', text: stm.q, answer: stm.a, choices: ['예', '아니요'],
        hint: `각 도형의 '조건'을 떠올려 봐 — 각? 변의 길이?`, principle: stm.why };
}

// ── 소수의 덧셈과 뺄셈 단원(m42-dec, 4-2) 생성기 — [4수01-16] 소수 두 자리 범위 덧셈·뺄셈 ──
// 소수는 '.'가 정수 정규식을 끊어 오라클 비대상 → 계산은 백분의일(정수)로 해서 보증. 해설엔 '0.1/0.01 개수' 정수식을 노출해 검산.
function decStr(c) { // 백분의 일 단위 정수 → 소수 문자열 (불필요한 0 제거)
    const sign = c < 0 ? '-' : ''; c = Math.abs(c);
    const w = Math.floor(c / 100), f = c % 100;
    if (f === 0) return sign + w;
    return sign + w + '.' + String(f).padStart(2, '0').replace(/0$/, '');
}
function genDec(diff) {
    const d = Math.max(1, Math.min((diff | 0) || 1, 5));
    if (d === 1) {
        if (Math.random() < 0.5) {
            const k = ri(2, 9);
            return { type: 'input', cat: 'decIdea', text: `0.1이 ${k}개이면 얼마일까? (소수로 쓰세요)`, answer: decStr(k * 10), placeholder: '소수 (예: 0.7)',
                solution: `0.1이 ${k}개 → <b>${decStr(k * 10)}</b>`, hint: `0.1을 ${k}번 모으면 소수 첫째 자리가 ${k}이 돼.`,
                principle: `0.1이 ${k}개 모이면 <b>${decStr(k * 10)}</b>! 0.1씩 10개면 1이 돼. 소수 첫째 자리는 0.1의 개수야.` };
        }
        const k = pick([1, 10]);
        return { type: 'input', cat: 'decIdea', text: `분수 1/${k === 1 ? '10' : '100'}을(를) 소수로 쓰면?`, answer: k === 1 ? '0.1' : '0.01', placeholder: '소수',
            solution: `1/${k === 1 ? '10' : '100'} = <b>${k === 1 ? '0.1' : '0.01'}</b>`, hint: `${k === 1 ? '십' : '백'}분의 일을 소수로 나타내 봐.`,
            principle: `<b>1/10 = 0.1, 1/100 = 0.01</b>! 분모가 10이면 소수 첫째 자리, 100이면 소수 둘째 자리야.` };
    }
    if (d === 2) {
        // 소수 한 자리 덧셈 (합 ≤ 0.9)
        const a = ri(1, 7) * 10, b = ri(1, (90 - a) / 10) * 10, sum = a + b;
        return { type: 'input', cat: 'decAdd', text: `${decStr(a)} + ${decStr(b)} = ? (소수로 쓰세요)`, answer: decStr(sum), placeholder: '소수',
            solution: `0.1이 ${a / 10}개 + ${b / 10}개 → ${a / 10} + ${b / 10} = ${sum / 10}개 → <b>${decStr(sum)}</b>`, hint: `소수점을 맞춰 더해! 0.1의 개수로 ${a / 10} + ${b / 10}.`,
            principle: `소수의 덧셈은 <b>소수점끼리 맞춰</b> 같은 자리끼리 더해! 0.1이 ${a / 10}개와 ${b / 10}개면 합쳐서 ${sum / 10}개, 곧 ${decStr(sum)}.` };
    }
    if (d === 3) {
        // 소수 한 자리 뺄셈
        const a = ri(4, 9) * 10, b = ri(1, a / 10 - 1) * 10, diff2 = a - b;
        return { type: 'input', cat: 'decSub', text: `${decStr(a)} − ${decStr(b)} = ? (소수로 쓰세요)`, answer: decStr(diff2), placeholder: '소수',
            solution: `0.1이 ${a / 10}개 − ${b / 10}개 → ${a / 10} − ${b / 10} = ${diff2 / 10}개 → <b>${decStr(diff2)}</b>`, hint: `소수점을 맞춰 빼! 0.1의 개수로 ${a / 10} − ${b / 10}.`,
            principle: `소수의 뺄셈도 <b>소수점끼리 맞춰</b> 같은 자리끼리! 0.1이 ${a / 10}개에서 ${b / 10}개를 빼면 ${diff2 / 10}개, 곧 ${decStr(diff2)}.` };
    }
    if (d === 4) {
        // 소수 두 자리, 받아올림/내림
        if (Math.random() < 0.5) {
            const a = ri(15, 75), b = ri(15, 75), sum = a + b;
            return { type: 'input', cat: 'decAdd', text: `${decStr(a)} + ${decStr(b)} = ? (소수로 쓰세요)`, answer: decStr(sum), placeholder: '소수',
                solution: `0.01이 ${a}개 + ${b}개 → ${a} + ${b} = ${sum}개 → <b>${decStr(sum)}</b>`, hint: `소수점을 맞춰! 0.01의 개수로 ${a} + ${b}.`,
                principle: `자리를 맞춰 더하다 10개가 차면 <b>받아올림</b>! 0.01이 ${a}개와 ${b}개를 더하면 ${sum}개, 곧 ${decStr(sum)}.` };
        }
        // a·b는 소수점이 있는 값으로만(정수가 되면 decStr이 '1'처럼 떨어져 'X.YZ − 1'이 'YZ−1'로 오라클에 오인됨)
        let a, b; do { a = ri(60, 185); } while (a % 100 === 0);
        do { b = ri(15, a - 10); } while (b % 100 === 0);
        const diff2 = a - b;
        return { type: 'input', cat: 'decSub', text: `${decStr(a)} − ${decStr(b)} = ? (소수로 쓰세요)`, answer: decStr(diff2), placeholder: '소수',
            solution: `0.01이 ${a}개 − ${b}개 → ${a} − ${b} = ${diff2}개 → <b>${decStr(diff2)}</b>`, hint: `소수점을 맞춰! 0.01의 개수로 ${a} − ${b}.`,
            principle: `자리가 모자라면 윗자리에서 <b>받아내림</b>! 0.01이 ${a}개에서 ${b}개를 빼면 ${diff2}개, 곧 ${decStr(diff2)}.` };
    }
    // d === 5: 0.1·0.01 개수 (정수 답)
    if (Math.random() < 0.5) {
        const c = ri(11, 49) * 10;
        return { type: 'input', cat: 'decCount', text: `${decStr(c)}은(는) 0.1이 몇 개인 수일까?`, answer: String(c / 10), placeholder: '개수',
            solution: `${decStr(c)} = 0.1이 <b>${c / 10}</b>개`, hint: `소수 첫째 자리까지 0.1의 개수로 세어 봐.`,
            principle: `소수는 <b>0.1(또는 0.01)의 개수</b>로 볼 수 있어! ${decStr(c)}은(는) 0.1이 ${c / 10}개 모인 수야.` };
    }
    const c = ri(11, 99);
    return { type: 'input', cat: 'decCount', text: `${decStr(c)}은(는) 0.01이 몇 개인 수일까?`, answer: String(c), placeholder: '개수',
        solution: `${decStr(c)} = 0.01이 <b>${c}</b>개`, hint: `소수 둘째 자리까지 0.01의 개수로 세어 봐.`,
        principle: `${decStr(c)}은(는) <b>0.01이 ${c}개</b> 모인 수! 0.01이 100개면 1이 돼.` };
}

// ── 삼각형 단원(m42-tri, 4-2) 생성기 — [4수03-08~09·25] 변/각에 따른 분류·내각의 합 ──
// 변: 이등변·정삼각형 / 각: 예각·직각·둔각삼각형 / 내각합 180°. 각도는 정수로 생성(합 180 보장)해 해설 식이 검산되게.
function triByType(t) { // t:1 예각 2 직각 3 둔각 — 합 180, 각 정수
    if (t === 2) { const y = ri(25, 65); return [90, y, 90 - y]; }
    if (t === 3) { const o = ri(95, 130), x = ri(20, 160 - o); return [o, x, 180 - o - x]; }
    let x, y, z; do { x = ri(40, 80); y = ri(40, 80); z = 180 - x - y; } while (z < 40 || z >= 90);
    return [x, y, z];
}
function genTri(diff) {
    const d = Math.max(1, Math.min((diff | 0) || 1, 5));
    if (d === 1) {
        // 변에 따른 분류 (MC)
        if (Math.random() < 0.5)
            return { type: 'mc', cat: 'triSide', text: `세 변의 길이가 <b>모두 같은</b> 삼각형은?`, answer: '정삼각형', choices: shuffle(['정삼각형', '직각삼각형', '둔각삼각형']),
                hint: `세 변이 다 같으면 가장 반듯한 삼각형이야.`, principle: `<b>정삼각형</b>은 세 변의 길이가 모두 같아(그래서 세 각도 모두 60°)! 두 변이 같으면 이등변삼각형인데, 정삼각형은 세 변이 다 같으니 이등변삼각형이기도 해.` };
        return { type: 'mc', cat: 'triSide', text: `<b>두 변</b>의 길이가 같은 삼각형을 무엇이라고 할까?`, answer: '이등변삼각형', choices: shuffle(['이등변삼각형', '정삼각형', '둔각삼각형']),
            hint: `'이등변' = 길이가 같은 변이 둘!`, principle: `<b>이등변삼각형</b>은 두 변의 길이가 같아! 길이가 같은 두 변이 마주 보는 <b>두 밑각도 서로 같아</b>.` };
    }
    if (d === 2) {
        // 각에 따른 분류 (MC) — 세 각을 주고 분류
        const t = ri(1, 3), ang = triByType(t), label = ['예각삼각형', '직각삼각형', '둔각삼각형'][t - 1];
        return { type: 'mc', cat: 'triAngle', text: `세 각이 ${ang[0]}°, ${ang[1]}°, ${ang[2]}°인 삼각형은?`, answer: label, choices: shuffle(['예각삼각형', '직각삼각형', '둔각삼각형']),
            hint: `가장 큰 각을 90°와 비교! 작으면 예각, 같으면 직각, 크면 둔각!`, principle: `삼각형은 <b>가장 큰 각</b>으로 분류해! 가장 큰 각이 90°보다 작으면 <b>예각</b>, 딱 90°면 <b>직각</b>, 90°보다 크면 <b>둔각</b>삼각형이야.` };
    }
    if (d === 3) {
        // 내각의 합 — 나머지 한 각
        const ang = triByType(ri(1, 3)), x = ang[0], y = ang[1], rest = ang[2];
        return { type: 'input', cat: 'triSum', text: `삼각형의 두 각이 <b>${x}°</b>와 <b>${y}°</b>예요. 나머지 한 각은 몇 도?`, answer: String(rest), placeholder: '각도(°)',
            steps: [
                { text: `①단계 — 두 각의 합! ${x} + ${y} 는?`, answer: String(x + y), placeholder: '합', hint: `${x} + ${y} = ?` },
                { text: `②단계 — 세 각의 합은 180°! 180 − ${x + y} 는?`, answer: String(rest), placeholder: '각도(°)', hint: `180 − ${x + y} = ?` }
            ],
            solution: `두 각의 합 ${x} + ${y} = ${x + y}, 180 − ${x + y} = <b>${rest}</b>°`, hint: `삼각형 세 각의 합은 180°! 180 − (${x} + ${y})`,
            principle: `<b>삼각형 세 각의 합은 언제나 180°</b>! 두 각을 더해 180°에서 빼면 나머지 한 각이 나와.` };
    }
    if (d === 4) {
        // 이등변삼각형의 밑각/꼭지각
        if (Math.random() < 0.5) {
            const base = ri(35, 75), apex = 180 - 2 * base;
            return { type: 'input', cat: 'triIso', text: `이등변삼각형의 두 밑각이 각각 <b>${base}°</b>예요. 꼭지각은 몇 도?`, answer: String(apex), placeholder: '각도(°)',
                solution: `두 밑각의 합 ${base} + ${base} = ${2 * base}, 180 − ${2 * base} = <b>${apex}</b>°`, hint: `밑각 둘을 더하고 180에서 빼! ${base} + ${base} = ${2 * base}.`,
                principle: `이등변삼각형은 <b>두 밑각이 같아</b>! 세 각의 합 180°에서 두 밑각(${base}°+${base}°)을 빼면 꼭지각이야.` };
        }
        const apex = pick([20, 30, 40, 50, 70, 80, 100]), base = (180 - apex) / 2;
        return { type: 'input', cat: 'triIso', text: `이등변삼각형의 꼭지각이 <b>${apex}°</b>예요. 두 밑각은 같아요. 한 밑각은 몇 도?`, answer: String(base), placeholder: '각도(°)',
            solution: `180 − ${apex} = ${180 - apex}, 두 밑각이 같으니 ${180 - apex} ÷ 2 = <b>${base}</b>°`, hint: `180에서 꼭지각을 빼고 2로 나눠! 180 − ${apex} = ${180 - apex}.`,
            principle: `이등변삼각형의 <b>두 밑각은 같아</b>! 180°에서 꼭지각을 뺀 나머지를 둘로 똑같이 나누면 한 밑각이야.` };
    }
    // d === 5: 특수 삼각형 (정삼각형·직각삼각형)
    const v = ri(1, 3);
    if (v === 1) return { type: 'input', cat: 'triSide', text: `정삼각형의 한 각의 크기는 몇 도일까?`, answer: '60', placeholder: '각도(°)',
        solution: `세 각이 모두 같고 합이 180° → 180 ÷ 3 = <b>60</b>°`, hint: `세 각이 다 같아! 180 ÷ 3 = ?`,
        principle: `<b>정삼각형은 세 각이 모두 같아</b>! 180° ÷ 3 = 60°라서 어떤 정삼각형이든 한 각은 늘 60°야.` };
    if (v === 2) return { type: 'input', cat: 'triAngle', text: `직각삼각형에서 <b>직각이 아닌 두 각</b>의 크기의 합은 몇 도?`, answer: '90', placeholder: '각도(°)',
        solution: `세 각의 합 180°에서 직각 90°를 빼면 → 180 − 90 = <b>90</b>°`, hint: `세 각 합 180°에서 직각 90°를 빼면?`,
        principle: `직각삼각형은 한 각이 90°! 세 각의 합이 180°니까 <b>나머지 두 각의 합은 90°</b>(180−90)야.` };
    return { type: 'input', cat: 'triIso', text: `한 각이 직각인 <b>직각이등변삼각형</b>이에요. 직각이 아닌 두 밑각은 각각 몇 도?`, answer: '45', placeholder: '각도(°)',
        solution: `직각 90°를 뺀 90°를 두 밑각이 똑같이 나눠 → 90 ÷ 2 = <b>45</b>°`, hint: `직각 빼고 남은 90°를 둘로 나눠! 90 ÷ 2 = ?`,
        principle: `직각이등변삼각형은 직각(90°) + 같은 두 밑각! 남은 90°를 둘로 나눠 <b>각 45°</b>가 돼.` };
}

// ── 분수의 덧셈과 뺄셈 단원(m42-frac, 4-2) 생성기 — [4수01-15] 분모가 같은 분수의 덧셈·뺄셈 ──
// 분수는 'a/b' 텍스트. '/'가 정수 정규식을 끊어 chkEq/chkAns 오라클엔 안 걸리므로 분수 계산은 내가 보증(같은 분모라 분자만).
// 단, 해설의 '분자끼리' 정수식(예 2 + 4 = 6)은 일부러 노출해 오라클이 검산하게 둠. 약분은 4학년 범위 밖이라 하지 않음.
function genFrac(diff) {
    const d = Math.max(1, Math.min((diff | 0) || 1, 5));
    if (d === 1) {
        if (Math.random() < 0.5) {
            // 단위분수 개수 → 분수
            const den = ri(4, 9), k = ri(2, den - 1);
            return { type: 'input', cat: 'fracIdea', text: `1/${den}이 ${k}개이면 얼마일까? (분수로 쓰세요)`, answer: `${k}/${den}`, placeholder: '분수 (예: 3/5)',
                solution: `1/${den}이 ${k}개 → 분자가 ${k} → <b>${k}/${den}</b>`, hint: `1/${den}을 ${k}번 모으면 분자가 ${k}이 돼.`,
                principle: `단위분수 1/${den}이 ${k}개 모이면 <b>${k}/${den}</b>! 분모는 그대로, 분자가 모은 개수가 돼.` };
        }
        // 진분수/가분수 분류
        const den = ri(3, 9), n = pick([ri(1, den - 1), ri(den, den + 4)]);
        const ans = n < den ? '진분수' : '가분수';
        return { type: 'mc', cat: 'fracIdea', text: `${n}/${den}은 진분수일까, 가분수일까?`, answer: ans, choices: shuffle(['진분수', '가분수', '대분수']),
            hint: `분자 ${n}과(와) 분모 ${den}을 비교해 봐.`, principle: `분자가 분모보다 <b>작으면 진분수</b>, 분자가 분모와 <b>같거나 크면 가분수</b>! ${n}과(와) ${den}을 비교하면 돼.` };
    }
    if (d === 2) {
        // 같은 분모 덧셈 (합 < 1, 진분수)
        const den = ri(5, 10), a = ri(1, den - 2), b = ri(1, den - 1 - a), sum = a + b;
        return { type: 'input', cat: 'fracAdd', text: `${a}/${den} + ${b}/${den} = ? (분수로 쓰세요)`, answer: `${sum}/${den}`, placeholder: '분수',
            solution: `분자끼리 더해! ${a} + ${b} = ${sum}, 분모 ${den}은 그대로 → <b>${sum}/${den}</b>`, hint: `분모는 그대로! 분자 ${a}와(과) ${b}만 더해.`,
            principle: `분모가 같은 분수의 덧셈은 <b>분자끼리만 더하기</b>! 분모는 그대로 둬. 분자는 ${a}+${b}=${sum}.` };
    }
    if (d === 3) {
        // 같은 분모 뺄셈
        const den = ri(5, 10), big = ri(2, den - 1), small = ri(1, big - 1), diff2 = big - small;
        return { type: 'input', cat: 'fracSub', text: `${big}/${den} − ${small}/${den} = ? (분수로 쓰세요)`, answer: `${diff2}/${den}`, placeholder: '분수',
            solution: `분자끼리 빼! ${big} − ${small} = ${diff2}, 분모 ${den}은 그대로 → <b>${diff2}/${den}</b>`, hint: `분모는 그대로! 분자 ${big}에서 ${small}을(를) 빼.`,
            principle: `분모가 같은 분수의 뺄셈은 <b>분자끼리만 빼기</b>! 분모는 그대로. 분자는 ${big}−${small}=${diff2}.` };
    }
    if (d === 4) {
        // 합이 가분수
        const den = ri(4, 9); let a = ri(2, den - 1), b = ri(2, den - 1);
        while (a + b <= den) { a = ri(2, den - 1); b = ri(2, den - 1); }
        const sum = a + b;
        return { type: 'input', cat: 'fracAdd', text: `${a}/${den} + ${b}/${den} = ? <b>가분수</b>로 쓰세요.`, answer: `${sum}/${den}`, placeholder: '가분수',
            solution: `분자끼리 더해! ${a} + ${b} = ${sum} → <b>${sum}/${den}</b> (분자가 분모보다 크니 가분수!)`, hint: `분자 ${a}+${b}를 구하면 분모 ${den}보다 커져.`,
            principle: `분자끼리 더한 값이 분모보다 크면 <b>가분수</b>! ${a}+${b}=${sum}이라 ${sum}/${den}. 약분 없이 분자만 더하면 돼.` };
    }
    // d === 5: 빈칸(분자) 채우기
    const den = ri(5, 10);
    if (Math.random() < 0.5) {
        const tn = ri(3, den - 1), known = ri(1, tn - 1), blank = tn - known;
        return { type: 'input', cat: 'fracFill', text: `□/${den} + ${known}/${den} = ${tn}/${den} 에서 □에 알맞은 수는?`, answer: String(blank), placeholder: '분자(수)',
            solution: `분자끼리! □ + ${known} = ${tn}이니까 □ = ${tn} − ${known} = <b>${blank}</b>`, hint: `분자만 봐! ${tn} − ${known} = ?`,
            principle: `분모가 같으니 <b>분자끼리</b>의 식이야! □ + ${known} = ${tn}을 거꾸로 풀면 □ = ${tn}−${known}.` };
    }
    const big = ri(3, den - 1), sub = ri(1, big - 1), blank = big - sub;
    return { type: 'input', cat: 'fracFill', text: `${big}/${den} − □/${den} = ${sub}/${den} 에서 □에 알맞은 수는?`, answer: String(blank), placeholder: '분자(수)',
        solution: `분자끼리! ${big} − □ = ${sub}이니까 □ = ${big} − ${sub} = <b>${blank}</b>`, hint: `분자만 봐! ${big} − ${sub} = ?`,
        principle: `분모가 같으니 <b>분자끼리</b>의 식! ${big} − □ = ${sub}을 풀면 □ = ${big}−${sub}.` };
}

// ── 막대그래프 단원(m41-bar, 5단원) 생성기 — [4수04-01] 자료를 그림/막대그래프로 나타내고 해석(정리·눈금 포함). 2022 개정; 2015의 [4수05]와 다름 ──
// 자료를 텍스트 표(항목 값)로 제시. 값 읽기·최대/최소·차이·합계·눈금 크기·배수. 차이/배수/눈금만 = 식(단일 연산), 합계는 등호 없이.
const BARSETS = [
    { topic: '우리 반이 좋아하는 과일', items: ['사과', '딸기', '포도', '감', '귤', '배'], unit: '명' },
    { topic: '한 주 동안 읽은 책 수', items: ['지호', '수아', '민준', '예린', '도윤'], unit: '권' },
    { topic: '동물원에서 본 동물 수', items: ['사자', '곰', '여우', '사슴', '늑대'], unit: '마리' },
    { topic: '좋아하는 운동', items: ['축구', '농구', '수영', '야구', '달리기'], unit: '명' }
];
function barData(k) {
    const set = pick(BARSETS), items = shuffle(set.items.slice()).slice(0, k || 4);
    const vals = [], seen = {};
    while (vals.length < items.length) { const v = ri(3, 20); if (!seen[v]) { seen[v] = 1; vals.push(v); } }
    return { set, items, vals };
}
function genBar(diff) {
    const d = Math.max(1, Math.min((diff | 0) || 1, 5));
    if (d === 1) {
        // 가장 많은/적은 항목 찾기 (MC, 항목 이름)
        const { set, items, vals } = barData(4);
        const most = Math.random() < 0.5;
        const idx = most ? vals.indexOf(Math.max(...vals)) : vals.indexOf(Math.min(...vals));
        const table = items.map((it, i) => `${it} ${vals[i]}${set.unit}`).join(', ');
        return { type: 'mc', cat: 'barRead', text: `${set.topic}: ${table}. <b>가장 ${most ? '많은' : '적은'}</b> 것은?`, answer: items[idx], choices: shuffle(items.slice()),
            hint: `${most ? '가장 큰' : '가장 작은'} 수가 적힌 항목을 찾아!`, principle: `막대그래프는 <b>막대가 길수록 큰 값</b>! 가장 ${most ? '긴(큰)' : '짧은(작은)'} 항목을 한눈에 비교할 수 있어.` };
    }
    if (d === 2) {
        // 두 항목의 차이 (input)
        const { set, items, vals } = barData(4);
        const hi = Math.max(...vals), lo = Math.min(...vals);
        const table = items.map((it, i) => `${it} ${vals[i]}${set.unit}`).join(', ');
        return { type: 'input', cat: 'barRead', text: `${set.topic}: ${table}. 가장 많은 것과 가장 적은 것의 <b>차</b>는?`, answer: String(hi - lo), placeholder: `${set.unit} 수`,
            solution: `${hi} − ${lo} = <b>${hi - lo}</b>${set.unit}`, hint: `가장 큰 수 ${hi}에서 가장 작은 수 ${lo}를 빼!`,
            principle: `두 항목을 비교할 땐 <b>큰 값 − 작은 값</b>! 막대 길이의 차이가 곧 자료의 차이야.` };
    }
    if (d === 3) {
        // 합계 (input) — 등호식 없이(다항 합 chkEq 오검출 회피)
        const { set, items, vals } = barData(4);
        const total = vals.reduce((a, b) => a + b, 0);
        const table = items.map((it, i) => `${it} ${vals[i]}${set.unit}`).join(', ');
        return { type: 'input', cat: 'barSum', text: `${set.topic}: ${table}. <b>모두 합하면</b> 몇 ${set.unit}일까?`, answer: String(total), placeholder: `${set.unit} 수`,
            solution: `${vals.join(', ')}을(를) 모두 더하면 <b>${total}</b>${set.unit}`, hint: `네 항목의 수를 차례로 다 더해 봐.`,
            principle: `전체를 구할 땐 <b>모든 항목의 값을 더하기</b>! 막대그래프의 모든 막대를 합치면 전체 자료의 수가 돼.` };
    }
    if (d === 4) {
        // 눈금 한 칸의 크기 (input)
        const u = pick([2, 5, 10]), kk = ri(3, 8);
        return { type: 'input', cat: 'barScale', text: `막대그래프에서 눈금 <b>한 칸의 크기가 ${u}</b>예요. 어떤 막대가 <b>${kk}칸</b>이면 그 값은?`, answer: String(u * kk), placeholder: '값',
            solution: `${u} × ${kk} = <b>${u * kk}</b>`, hint: `한 칸 ${u} × 칸 수 ${kk}!`,
            principle: `눈금 한 칸이 1이 아닐 때가 많아! <b>한 칸의 크기 × 칸 수</b>로 값을 읽어. 눈금을 1로 착각하면 안 돼.` };
    }
    // d === 5: 배수 비교 (input)
    const { set, items } = barData(2), lo = ri(2, 6), q = ri(2, 5), hi = lo * q;
    return { type: 'input', cat: 'barRead', text: `${set.topic}: ${items[0]} ${hi}${set.unit}, ${items[1]} ${lo}${set.unit}. ${items[0]}${josa(items[0], '은/는')} ${items[1]}의 <b>몇 배</b>일까?`, answer: String(q), placeholder: '배',
        solution: `${hi} ÷ ${lo} = <b>${q}</b>배`, hint: `${hi} ÷ ${lo} = ?`,
        principle: `"몇 배"는 <b>나눗셈</b>! 큰 값을 작은 값으로 나누면 몇 배인지 나와. 막대 길이를 견주어 보는 거야.` };
}

// ── 규칙 찾기 단원(m41-rule, 6단원) 생성기 — [4수02-01~03] 변화 규칙(수·식)·계산식 배열 규칙·등호로 두 양의 관계. 2022 개정; 2015의 [4수04]와 다름 ──
// 수 배열(등차·등비·복합)·대응표·도형 규칙(성냥개비/바둑돌)·식 표현·n번째 일반화. 전부 수치라 verify 정답 오라클이 직접 검산.
// 주의: chkEq는 'NUM op NUM = NUM'을 잡으므로 해설에 '3 × 7 + 1 = 22' 같은 2연산식을 쓰면 안 됨('7+1=22' 오검출) → 한 식엔 한 연산만.
function genRule(diff) {
    const d = Math.max(1, Math.min((diff | 0) || 1, 5));
    if (d === 1) {
        // 단순 등차수열 — 다음 수 (input)
        const step = pick([2, 3, 4, 5]), s0 = ri(1, 12);
        const t = [s0, s0 + step, s0 + 2 * step, s0 + 3 * step], ans = s0 + 4 * step;
        return { type: 'input', cat: 'ruleSeq', text: `${t.join(', ')}, ? … 규칙을 찾아 다음 수는?`, answer: String(ans), placeholder: '다음 수',
            solution: `${step}씩 커지는 규칙! ${t[3]} + ${step} = ${ans}`, hint: `얼마씩 커지지? 바로 앞 수에 ${step}을(를) 더해 봐.`,
            principle: `수 배열은 <b>얼마씩 커지거나 작아지는지</b> 먼저 봐! 한 칸마다 ${step}씩 더해지는 규칙이야.` };
    }
    if (d === 2) {
        if (Math.random() < 0.5) {
            // 등비(곱하기 규칙)
            const r = pick([2, 3, 10]), s0 = (r === 10) ? pick([1, 2]) : pick([1, 2, 3, 5]);
            const t = [s0, s0 * r, s0 * r * r, s0 * r * r * r], ans = s0 * r * r * r * r;
            return { type: 'input', cat: 'ruleSeq', text: `${t.join(', ')}, ? … 다음 수는?`, answer: String(ans), placeholder: '다음 수',
                solution: `${r}배씩 커지는 규칙! ${t[3]} × ${r} = ${ans}`, hint: `몇 배씩 커지지? 바로 앞 수에 ${r}을(를) 곱해 봐.`,
                principle: `더하기 말고 <b>곱하기 규칙</b>도 있어! 한 칸마다 ${r}배씩 커지고 있어.` };
        }
        // 등차 — 가운데 빈칸
        const step = pick([2, 3, 4, 5, 6]), s0 = ri(2, 15);
        const t = [s0, s0 + step, s0 + 2 * step, s0 + 3 * step, s0 + 4 * step];
        return { type: 'input', cat: 'ruleSeq', text: `${t[0]}, ${t[1]}, ?, ${t[3]}, ${t[4]} … ?에 알맞은 수는?`, answer: String(t[2]), placeholder: '수',
            solution: `${step}씩 커지는 규칙! ${t[1]} + ${step} = ${t[2]}`, hint: `앞뒤 수를 보고 얼마씩 커지는지 알아내!`,
            principle: `빈칸은 <b>양옆 수의 규칙</b>으로 찾아! 여기선 ${step}씩 커지니까 앞 수에 ${step}을(를) 더하면 돼.` };
    }
    if (d === 3) {
        // 대응 관계 — 대응표 빈칸
        const m = pick([2, 3, 4, 5]);
        if (Math.random() < 0.5) {
            const q = pick([6, 7, 8, 9, 10]);
            return { type: 'input', cat: 'ruleCorr', text: `대응표: ○가 1, 2, 3일 때 △는 ${m}, ${2 * m}, ${3 * m}. ○가 ${q}이면 △는?`, answer: String(q * m), placeholder: '△ 값',
                solution: `△는 ○의 ${m}배! ${q} × ${m} = ${q * m}`, hint: `○ 하나에 △는 ${m}씩! △ = ○ × ${m}.`,
                principle: `두 양의 <b>대응 관계</b>를 찾아! △는 늘 ○의 ${m}배(△ = ○ × ${m})라서 ○를 ${m}배 하면 △가 나와.` };
        }
        const c = pick([3, 4, 5, 6, 10]), q = pick([7, 8, 9, 12, 15]);
        return { type: 'input', cat: 'ruleCorr', text: `대응표: ○가 1, 2, 3일 때 △는 ${1 + c}, ${2 + c}, ${3 + c}. ○가 ${q}이면 △는?`, answer: String(q + c), placeholder: '△ 값',
            solution: `△는 ○보다 ${c} 큰 수! ${q} + ${c} = ${q + c}`, hint: `○와 △의 차이는 늘 ${c}! △ = ○ + ${c}.`,
            principle: `대응 관계는 <b>곱셈일 수도 덧셈일 수도</b> 있어! 여기선 △가 ○보다 늘 ${c} 크니까 △ = ○ + ${c}.` };
    }
    if (d === 4) {
        // 도형 규칙 (성냥개비/다리) — 1개 늘 때마다 a씩 (선형 a·n + b)
        const pats = [
            { desc: '성냥개비로 정사각형을 한 줄로 이어 붙여요', a: 3, b: 1, obj: '성냥개비', unit: '개' },
            { desc: '성냥개비로 삼각형을 한 줄로 이어 붙여요', a: 2, b: 1, obj: '성냥개비', unit: '개' },
            { desc: '의자를 한 줄로 놓고 다리 수를 세요', a: 4, b: 0, obj: '다리', unit: '개' }
        ];
        const p = pick(pats), n = ri(4, 8);
        const c1 = p.a + p.b, c2 = 2 * p.a + p.b, c3 = 3 * p.a + p.b, ans = p.a * n + p.b;
        return { type: 'input', cat: 'ruleShape', text: `${p.desc}. 1개에 ${p.obj} ${c1}${p.unit}, 2개에 ${c2}${p.unit}, 3개에 ${c3}${p.unit}… <b>${n}개</b>면 ${p.obj}${josa(p.obj, '은/는')} 몇 ${p.unit}일까?`, answer: String(ans), placeholder: `${p.unit} 수`,
            solution: `1개 늘 때마다 ${p.a}${p.unit}씩! ${p.a} × ${n} = ${p.a * n}${p.b ? `, 처음 ${p.b}${p.unit}${josa(p.unit, '을/를')} 더해 ${ans}${p.unit}` : `${p.unit}`}`,
            hint: `모양이 1개 늘면 ${p.obj}${josa(p.obj, '이/가')} ${p.a}${p.unit}씩 늘어!`,
            principle: `도형 규칙은 <b>1개 늘 때마다 몇 개 느는지</b>가 핵심! ${p.a}${p.unit}씩 늘어나니까 ○개일 때 ${p.a}×○${p.b ? ` + ${p.b}` : ''}(${p.unit})로 구해.` };
    }
    // d === 5: 일반화·식 표현·복합 (심화)
    const v = ri(1, 3);
    if (v === 1) {
        // n번째 값 (등차 일반화)
        const s = pick([3, 4, 5, 6, 7]), b1 = pick([2, 3, 5, 7, 10]), n = pick([8, 10, 12, 15]);
        const ans = b1 + (n - 1) * s;
        return { type: 'input', cat: 'ruleGen', text: `일정하게 커지는 수: 첫째 ${b1}, 둘째 ${b1 + s}, 셋째 ${b1 + 2 * s}… <b>${n}번째</b> 수는?`, answer: String(ans), placeholder: '수',
            solution: `${s}씩 커지는 규칙! 첫째에서 ${n - 1}번 더 뛰니까 ${s} × ${n - 1} = ${s * (n - 1)}, 첫째 ${b1}에 더하면 ${ans}`, hint: `첫째에서 ${n}번째까지 ${n - 1}번 뛰어! 한 번에 ${s}씩.`,
            principle: `${n}번째를 한 칸씩 세지 말고 <b>한 번에</b>! 첫째에서 ${n - 1}칸 뛰니까 ${s}×${n - 1}을(를) 첫째에 더해.` };
    }
    if (v === 2) {
        // 대응 관계를 식으로 (MC)
        const m = pick([2, 3, 4, 5]);
        return { type: 'mc', cat: 'ruleCorr', text: `○가 1, 2, 3일 때 △가 ${m}, ${2 * m}, ${3 * m}이에요. ○와 △의 관계를 바르게 나타낸 식은?`, answer: `△=○×${m}`, choices: shuffle([`△=○×${m}`, `△=○+${m}`, `○=△×${m}`]),
            hint: `○가 1 늘면 △는 ${m} 늘어 — 곱셈일까 덧셈일까?`,
            principle: `대응 관계를 <b>식</b>으로! △가 늘 ○의 ${m}배니까 <b>△=○×${m}</b>. 방향(○=△…)을 헷갈리지 말자.` };
    }
    // 복합 규칙 (×then+)
    const mul = pick([2, 3]), add = pick([1, 2, 3]), s0 = pick([1, 2, 3]);
    const t1 = s0, t2 = mul * t1 + add, t3 = mul * t2 + add, t4 = mul * t3 + add, ans = mul * t4 + add;
    return { type: 'input', cat: 'ruleGen', text: `규칙: 앞 수에 ${mul}을(를) 곱하고 ${add}을(를) 더해요. ${t1}, ${t2}, ${t3}, ${t4}, ? … 다음 수는?`, answer: String(ans), placeholder: '다음 수',
        solution: `앞 수 ×${mul} 후 +${add}! ${t4} × ${mul} = ${mul * t4}, ${add}을(를) 더하면 ${ans}`, hint: `앞 수에 ${mul}을(를) 곱하고 ${add}을(를) 더해! ${t4} × ${mul} = ${mul * t4}.`,
        principle: `복합 규칙은 <b>두 연산</b>이 섞여! 여기선 곱하기(×${mul})와 더하기(+${add})를 차례로 적용해.` };
}

function genLarge(diff) {
    const d = Math.max(1, Math.min((diff | 0) || 1, 5));
    if (d === 1) {
        // 만·억·조 단위 개념 (input)
        const v = ri(1, 4);
        if (v === 1) return { type: 'input', cat: 'numUnit', text: `1000이 10개이면 얼마일까?`, answer: '10000', placeholder: '수를 쓰세요',
            solution: `1000이 10개 → <b>10000</b> (만)`, hint: `1000을 10번 모으면? 1000이 10개야.`,
            principle: `<b>1000이 10개</b>이면 <b>10000</b>, 곧 <b>만</b>이야! 네 자리 다음으로 나오는 다섯 자리 수의 시작이지.` };
        if (v === 2) return { type: 'input', cat: 'numUnit', text: `10000은 1000이 몇 개 모인 수일까?`, answer: '10', placeholder: '개수를 쓰세요',
            solution: `10000 = 1000이 <b>10</b>개`, hint: `1000, 2000, … 10000까지 몇 번 뛰지?`,
            principle: `<b>10000(만)은 1000이 10개</b> 모인 수야! 1000씩 10번 뛰면 만에 닿아.` };
        if (v === 3) return { type: 'input', cat: 'numUnit', text: `10000이 10개이면 얼마일까?`, answer: '100000', placeholder: '수를 쓰세요',
            solution: `10000이 10개 → <b>100000</b> (십만)`, hint: `만이 10개면 십만이야.`,
            principle: `만이 10개이면 <b>십만</b>! 자리가 하나 올라갈 때마다 0이 하나씩 늘어나.` };
        return { type: 'input', cat: 'numUnit', text: `1억(100000000)에는 0이 모두 몇 개 있을까?`, answer: '8', placeholder: '개수를 쓰세요',
            solution: `100000000 → 0이 <b>8</b>개`, hint: `1 뒤에 0을 세어 봐: 100000000.`,
            principle: `<b>1억은 0이 8개</b>(100000000), <b>1조는 0이 12개</b>! 만(0이 4개)에서 네 개씩 늘어나.` };
    }
    if (d === 2) {
        // 수 읽기/쓰기
        if (Math.random() < 0.5) {
            // 숫자 → 한글 (MC, 한글 보기) — 닮은 수의 읽기를 오답으로
            const n = bigNum(), correct = korNum(n), wrongs = new Set();
            let guard = 0;
            while (wrongs.size < 3 && guard++ < 60) { const w = korNum(perturbNum(n)); if (w !== correct) wrongs.add(w); }
            return { type: 'mc', cat: 'numRead', text: `${fmt(n)}을(를) 바르게 읽은 것은?`, answer: correct,
                choices: shuffle([correct, ...wrongs]),
                hint: `뒤에서 네 자리씩 끊어 봐! 만 단위 묶음을 먼저 읽어.`,
                principle: `큰 수는 <b>뒤에서 네 자리씩</b> 끊어 읽어! 만 자리 묶음을 읽고 '만'을 붙인 뒤, 나머지 네 자리를 이어 읽어.` };
        }
        // 한글 → 숫자 (input) — 빈 자리 0 채우기
        const n = bigNum();
        return { type: 'input', cat: 'numRead', text: `'${korNum(n)}'을(를) 숫자로 쓰면?`, answer: String(n), placeholder: '숫자로 쓰세요',
            solution: `${korNum(n)} → <b>${fmt(n)}</b>`, hint: `빈 자리는 0으로 채워! 만 단위부터 차례로.`,
            principle: `한글을 숫자로 옮길 땐 <b>빈 자리에 0</b>을 꼭 채워! '삼만 이백'은 30200 — 천의 자리가 비었으니 0을 넣어야 해.` };
    }
    if (d === 3) {
        // 자릿값: 한 자리 숫자가 나타내는 값 (그 수에서 유일하게 등장하는 숫자만 출제 → 모호성 0)
        let n, digits, pos = -1, dig, guard = 0;
        do {
            n = bigNum(); digits = String(n).split('').map(Number);
            const uniq = [];
            for (let i = 0; i < digits.length; i++)
                if (digits[i] !== 0 && digits.filter(x => x === digits[i]).length === 1) uniq.push(i);
            if (uniq.length) { pos = pick(uniq); dig = digits[pos]; } else pos = -1;
        } while (pos < 0 && guard++ < 40);
        if (pos < 0) { n = 50703; digits = [5, 0, 7, 0, 3]; pos = 0; dig = 5; }
        const place = Math.pow(10, digits.length - 1 - pos), val = dig * place;
        const placeName = PLACE_NAME[String(place)] || (fmt(place) + '의 자리');
        return { type: 'input', cat: 'numPlace', text: `${fmt(n)}에서 숫자 ${dig}이(가) 나타내는 값은?`, answer: String(val), placeholder: '값을 쓰세요',
            solution: `${dig}은(는) ${placeName} → <b>${fmt(val)}</b>`,
            hint: `${dig}이(가) 어느 자리에 있는지 보고, 그 자리의 값으로 읽어!`,
            principle: `같은 숫자라도 <b>자리에 따라 나타내는 값이 달라</b>! ${dig}이(가) ${placeName}에 있으면 ${fmt(val)}을(를) 뜻해. 뒤의 빈 자리는 0으로.` };
    }
    if (d === 4) {
        if (Math.random() < 0.5) {
            // 뛰어 세기 (input)
            const step = pick([1000, 10000, 100000]), start = ri(10, 90) * step;
            const a0 = start, a1 = start + step, a3 = start + 3 * step, ans = start + 2 * step;
            return { type: 'input', cat: 'numSeq', text: `${fmt(step)}씩 뛰어 세기: ${fmt(a0)}, ${fmt(a1)}, ?, ${fmt(a3)} … ?에 알맞은 수는?`, answer: String(ans), placeholder: '수를 쓰세요',
                solution: `${fmt(a1)}에서 ${fmt(step)} 더 뛰면 → <b>${fmt(ans)}</b>`, hint: `바로 앞 수 ${fmt(a1)}에 ${fmt(step)}을(를) 더해 봐.`,
                principle: `뛰어 세기는 <b>일정한 수만큼 더하기</b>! 한 칸 뛸 때마다 ${fmt(step)}씩 커져. 어느 자리가 바뀌는지 보면 규칙이 보여.` };
        }
        // 크기 비교 (MC, 부등호)
        let a, b; do { a = bigNum(); b = bigNum(); } while (a === b);
        return { type: 'mc', cat: 'numSeq', text: `${fmt(a)} ◯ ${fmt(b)} … ◯에 알맞은 부등호는?`, answer: a > b ? '>' : '<', choices: ['>', '<', '='],
            hint: `자리 수가 같으면 가장 높은 자리부터 한 자리씩 비교!`,
            principle: `큰 수 비교는 <b>자리 수가 많은 쪽이 큰 수</b>! 자리 수가 같으면 가장 높은 자리부터 차례로 비교해.` };
    }
    // d === 5: 숫자 카드로 수 만들기 (심화)
    const k = ri(4, 5), pool = shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, k);
    const big = Number(_desc(pool).join('')), small = Number(smallestArrange(pool).join('')), cards = pool.join(', ');
    const v = ri(1, 3);
    if (v === 1) return { type: 'input', cat: 'numMake', text: `숫자 카드 ${cards} 를 모두 한 번씩 써서 만들 수 있는 가장 큰 수는?`, answer: String(big), placeholder: '수를 쓰세요',
        solution: `큰 숫자를 높은 자리부터! → <b>${fmt(big)}</b>`, hint: `가장 큰 숫자를 가장 높은 자리에 놓아.`,
        principle: `가장 큰 수는 <b>큰 숫자를 높은 자리부터</b> 차례로! 자리가 높을수록 그 숫자의 값이 커지니까.` };
    if (v === 2) {
        const naive = Number(_asc(pool).join('')); // 0을 맨 앞에 둔 잘못된 배열(트랩)
        const obj = { type: 'input', cat: 'numMake', text: `숫자 카드 ${cards} 를 모두 한 번씩 써서 만들 수 있는 가장 작은 수는?`, answer: String(small), placeholder: '수를 쓰세요',
            solution: `작은 숫자를 앞에! 단 <b>0은 맨 앞 금지</b> → <b>${fmt(small)}</b>`, hint: `작은 숫자를 앞에! 하지만 0은 맨 앞에 올 수 없어.`,
            principle: `가장 작은 수는 <b>작은 숫자를 높은 자리부터</b>! 단 <b>0은 맨 앞에 못 와</b> — 0이 아닌 가장 작은 수를 맨 앞에 두고 그 뒤에 0을 놓아.` };
        if (pool.includes(0)) obj.traps = { [String(naive)]: `<b>0을 맨 앞에 두면 안 돼!</b> 0으로 시작하면 자리 수가 줄어들어. 0이 아닌 가장 작은 숫자를 맨 앞에 두자 → ${fmt(small)}` };
        return obj;
    }
    const dd = big - small;
    return { type: 'input', cat: 'numMake', text: `숫자 카드 ${cards} 로 만든 가장 큰 수와 가장 작은 수의 차는?`, answer: String(dd), placeholder: '차를 쓰세요',
        steps: [
            { text: `①단계 — 가장 큰 수는?`, answer: String(big), placeholder: '수를 쓰세요', hint: `큰 숫자를 높은 자리부터!` },
            { text: `②단계 — 가장 작은 수는? (0은 맨 앞 금지!)`, answer: String(small), placeholder: '수를 쓰세요', hint: `작은 숫자를 앞에, 단 0은 맨 앞 금지.` },
            { text: `③단계 — 차를 구하자! ${fmt(big)} − ${fmt(small)} 는?`, answer: String(dd), placeholder: '차를 쓰세요', hint: `${fmt(big)} − ${fmt(small)} = ?` }
        ],
        solution: `가장 큰 수 ${fmt(big)}, 가장 작은 수 ${fmt(small)} → ${fmt(big)} − ${fmt(small)} = <b>${fmt(dd)}</b>`,
        hint: `가장 큰 수와 가장 작은 수를 먼저 만들고 빼!`,
        principle: `먼저 <b>가장 큰 수</b>와 <b>가장 작은 수</b>를 만든 뒤 <b>빼기</b>! 큰 수 단원과 뺄셈을 잇는 문제야.` };
}

// ════ 게임 상태 ════
const game = {
    caught: new Set(JSON.parse(localStorage.getItem(STORE + 'dex') || '[]')),
    briefed: new Set(JSON.parse(localStorage.getItem(STORE + 'briefed') || '[]')),
    teraSet: new Set(JSON.parse(localStorage.getItem(STORE + 'tera') || '[]')),
    stats: JSON.parse(localStorage.getItem(STORE + 'stats') || '{}'),  // 유형별 {c:정답, t:시도}
    vmaxCleared: new Set(JSON.parse(localStorage.getItem(STORE + 'vmax') || '[]')),
    shinySet: new Set(JSON.parse(localStorage.getItem(STORE + 'shiny') || '[]')),
    normalSet: new Set(JSON.parse(localStorage.getItem(STORE + 'normal') || '[]')),  // 일반 색 보유(둘 다 판별)
    evolvedSet: new Set(JSON.parse(localStorage.getItem(STORE + 'evolved') || '[]')),
    dust: parseInt(localStorage.getItem(STORE + 'dust') || '0', 10),
    daily: JSON.parse(localStorage.getItem(STORE + 'daily') || 'null'),
    pendingArea: null,
    area: null,
    enemy: null,   // { id, name, lv, maxHp, hp, tera?, raid? }
    hearts: 3,
    missStreak: 0, // 연속 오답 수 (2회부터 자동 힌트)
    currentQ: null,
    phase: 'idle', // question | catchReady | throwing | done
    combo: 0,      // 연속 정답 (세션 동안 유지)
    mega: false,   // 메가 진화 상태 (배틀 끝나면 해제)
    teraIdx: 0,
    raidSteps: null,
    soundOn: true
};
let audioCtx = null;

// ════ 장기 플레이: 출석·일일 미션 · 이로치 · 진화 ════



// 정답마다: 진화의 돌 +1, 오늘의 미션 진행

// 진화: { 베이스id: { to:진화형id, name, cost(진화의 돌) } }
const EVOLVE = {10:{to:11,name:'단데기',cost:12},16:{to:17,name:'피죤',cost:15},19:{to:20,name:'레트라',cost:15},13:{to:14,name:'딱충이',cost:25},39:{to:40,name:'푸크린',cost:20},1:{to:2,name:'이상해풀',cost:20},4:{to:5,name:'리자드',cost:20},7:{to:8,name:'어니부기',cost:20},133:{to:134,name:'샤미드',cost:30},215:{to:461,name:'포푸니라',cost:30},190:{to:424,name:'겟핸보숭',cost:25}};




// save()는 engine.js로 이동 (4게임 공통 — STORE 프리픽스만 위에서 정의).

// ════ VMAX 레이드 보스 (지역 포켓몬을 모두 잡으면 출현) ════
// 단원별 VMAX 레이드 보스 (P3, 2026-06-22) — 단원 도감을 다 모으면 그 단원의 보스가 출현. id는 4게임 비중복(기존 보스 재사용 + 미사용 전설).
const RAIDS = {
    'm41-num':  { id: 150, name: '뮤츠',   lv: 60 },
    'm41-mul':  { id: 384, name: '레쿠쟈', lv: 55 },
    'm41-ang':  { id: 68,  name: '괴력몬', lv: 55 },
    'm41-move': { id: 151, name: '뮤',     lv: 60 },
    'm41-rule': { id: 149, name: '망나뇽', lv: 58 },
    'm41-bar':  { id: 248, name: '마기라스', lv: 58 },
    'm42-frac': { id: 146, name: '파이어', lv: 62 },
    'm42-tri':  { id: 144, name: '프리져', lv: 62 },
    'm42-dec':  { id: 12,  name: '버터플', lv: 60 },
    'm42-quad': { id: 376, name: '메타그로스', lv: 65 },
    'm42-line': { id: 145, name: '썬더',   lv: 62 },
    'm42-poly': { id: 890, name: '무한다이노', lv: 70 }
};



// 메가스톤: VMAX 레이드를 1번이라도 클리어하면 획득


// ════ 메가 진화 ════



// ════ 작전 브리핑 (지역 첫 입장 시 1회) ════
const BRIEFINGS = {
    // 단원 모델(P1/P2) — 지역 키가 단원이라 단원별 작전 브리핑.
    'm41-num': `&#x2460; 큰 수는 <b>뒤에서 네 자리씩</b> 끊어 읽기! (만·억·조)<br>
                &#x2461; 같은 숫자라도 <b>자리에 따라 값이 달라</b>! 빈 자리는 0으로 채워!<br>
                &#x2462; 뛰어 세기는 <b>일정한 수만큼 더하기</b>!<br>
                &#x2463; 수 만들기 — 큰 수는 큰 숫자를 앞에, 작은 수는 <b>0을 맨 앞에 두지 않기</b>!`,
    'm41-mul': `&#x2460; 곱셈은 <b>일 → 십 → 백</b> 자리 순서로! 받아올림 조심!<br>
                &#x2461; 몇십을 곱할 땐 <b>(몇)을 곱하고 0 붙이기</b>! 0을 빠뜨리면 10배 작아져!<br>
                &#x2462; 두 자리 수는 <b>쪼개서 곱하기</b>! 36 = 30 + 6<br>
                &#x2463; <b>나머지 &lt; 나누는 수</b>! 검산: 나누는 수 × 몫 + 나머지 = 나눠지는 수`,
    'm41-ang': `&#x2460; 각도기는 <b>중심을 꼭짓점에</b>, 밑금을 한 변에!<br>
                &#x2461; <b>0°에서 시작한 쪽 눈금</b>을 따라 읽기!<br>
                &#x2462; 90°보다 작으면 <b>예각</b>, 딱 90°는 <b>직각</b>, 크면 <b>둔각</b>!<br>
                &#x2463; 삼각형 세 각의 합은 언제나 <b>180°</b>!`,
    'm41-move': `&#x2460; <b>밀기</b>는 위치만! 모양·크기·방향은 그대로!<br>
                 &#x2461; <b>뒤집기</b>는 거울처럼 좌우(세로축)·상하(가로축)가 바뀜!<br>
                 &#x2462; <b>돌리기</b>는 중심을 잡고 시계/반시계로 90°·180°·270°!<br>
                 &#x2463; 어떤 이동이든 <b>모양과 크기는 안 변해</b>! 같은 뒤집기 두 번은 제자리!`,
    'm41-rule': `&#x2460; 수 배열은 <b>얼마씩 커지나(더하기)? 몇 배씩(곱하기)?</b> 먼저 확인!<br>
                 &#x2461; <b>대응 관계</b>는 두 양의 규칙 — △=○×■ 또는 △=○+■!<br>
                 &#x2462; 도형 규칙은 <b>1개 늘 때마다 몇 개 느는지</b> 세기!<br>
                 &#x2463; n번째는 한 칸씩 세지 말고 <b>한 번에</b> — 규칙 × 칸 수!`,
    'm41-bar': `&#x2460; 막대그래프는 <b>막대가 길수록 큰 값</b>! 가장 많은·적은 것 한눈에!<br>
                &#x2461; 두 항목 비교는 <b>큰 값 − 작은 값</b>(차), <b>큰 값 ÷ 작은 값</b>(몇 배)!<br>
                &#x2462; <b>눈금 한 칸</b>이 1이 아닐 수 있어! 한 칸 크기 × 칸 수로 읽기!<br>
                &#x2463; 전체는 <b>모든 막대를 더하기</b>!`,
    'm42-frac': `&#x2460; 분모가 같은 분수는 <b>분자끼리만</b> 더하고 빼! 분모는 그대로!<br>
                 &#x2461; 분자 &lt; 분모면 <b>진분수</b>, 분자 ≥ 분모면 <b>가분수</b>!<br>
                 &#x2462; 단위분수 1/■이 ●개면 ●/■!<br>
                 &#x2463; 빈칸은 <b>분자끼리의 식</b>을 거꾸로 풀면 나와!`,
    'm42-tri': `&#x2460; 변으로 분류: 두 변 같으면 <b>이등변</b>, 세 변 같으면 <b>정삼각형</b>(세 각 60°)!<br>
                &#x2461; 각으로 분류: 가장 큰 각이 90°보다 작으면 <b>예각</b>, 90°면 <b>직각</b>, 크면 <b>둔각</b>삼각형!<br>
                &#x2462; <b>세 각의 합은 언제나 180°</b>!<br>
                &#x2463; 이등변삼각형은 <b>두 밑각이 같아</b>!`,
    'm42-dec': `&#x2460; 소수의 덧셈·뺄셈은 <b>소수점끼리 자리를 맞춰</b> 같은 자리끼리!<br>
                &#x2461; 0.1이 10개면 1, 0.01이 10개면 0.1 — 차면 <b>받아올림</b>, 모자라면 <b>받아내림</b>!<br>
                &#x2462; 1/10 = 0.1, 1/100 = 0.01!<br>
                &#x2463; 소수는 <b>0.1·0.01의 개수</b>로도 볼 수 있어!`,
    'm42-quad': `&#x2460; <b>직사각형</b>은 네 각이 직각, <b>정사각형</b>은 거기에 네 변까지 같음!<br>
                 &#x2461; <b>사다리꼴</b>(한 쌍 평행)·<b>평행사변형</b>(두 쌍 평행)·<b>마름모</b>(네 변 같음)!<br>
                 &#x2462; 직각으로 만나면 <b>수직</b>, 안 만나면 <b>평행</b>!<br>
                 &#x2463; 평행사변형은 마주 보는 각 같음·이웃한 각 합 180°!`,
    'm42-line': `&#x2460; <b>꺾은선그래프</b>는 시간에 따른 <b>변화</b>를 보여 주기에 좋아!<br>
                 &#x2461; 선이 <b>위로</b>면 늘고, <b>아래로</b>면 줄어! 가파를수록 변화가 커!<br>
                 &#x2462; 변화량 = <b>두 값의 차</b>(큰 값 − 작은 값)!<br>
                 &#x2463; 가장 높은·낮은 점, 일정한 변화로 다음 값 예측까지!`,
    'm42-poly': `&#x2460; 다각형은 <b>변의 개수</b>로 이름! 5개 오각형, 6개 육각형…<br>
                 &#x2461; <b>정다각형</b>은 변의 길이도 각의 크기도 모두 같아!<br>
                 &#x2462; 정다각형 둘레 = <b>한 변 × 변의 수</b>!<br>
                 &#x2463; 한 각 = <b>각의 합 ÷ 각의 수</b>! 대각선은 이웃하지 않은 꼭짓점을 이은 선!`,
    'm41-legend': `✨ <b>4-1 전설의 제단</b> — 1학기 <b>종합</b>!<br>큰 수·곱셈나눗셈·각도·평면도형이동·막대그래프·규칙찾기가 한데 섞여 나와요. 그동안 익힌 걸 모두 꺼내 전설 포켓몬에 도전!`,
    'm42-legend': `✨ <b>4-2 전설의 제단</b> — 2학기 <b>종합</b>!<br>분수·삼각형·소수·사각형·꺾은선그래프·다각형이 섞여 나와요. 2학기 실력을 모두 모아 전설에 도전!`
};
// 브리핑 카드도 분수는 쌓아 표시(예: 소수 단원의 1/10, 1/100). innerHTML 렌더라 안전.
for (const k in BRIEFINGS) BRIEFINGS[k] = fracHtml(BRIEFINGS[k]);





function openSchool() {
    // 방금 틀린 문제 유형에 맞는 워크시트로 (큰 수면 1단원, 각도면 2단원, 그 외는 3단원)
    const cat = game.currentQ && game.currentQ.cat;
    const file = (cat && cat.indexOf('angle') === 0) ? 'math-4-1-unit2-angle.html'
        : (cat && cat.indexOf('num') === 0) ? 'math-4-1-unit1-large-numbers.html'
        : 'math-4-1-unit3-mult-div.html';
    window.open(file, '_blank');
}

// ════ 화면 전환 ════









// ════ 배틀 시작 ════




// ════ VMAX 레이드 ════
function startRaid(key) {
    game.area = key;
    const area = AREAS[key];
    const boss = RAIDS[key];
    // 단원 모델: 그 단원 생성기로 4단계(단원 내 최고 난이도). math는 전 지역이 area.gen 보유.
    game.raidSteps = [0, 1, 2, 3].map(() => area.gen(area.diffMax || 5));
    game.raidSteps.forEach(s => { if (!s.cat) s.cat = 'word'; });

    game.enemy = {
        id: boss.id, name: boss.name, lv: boss.lv,
        maxHp: game.raidSteps.length, hp: game.raidSteps.length,
        raid: true
    };
    game.hearts = 3;
    game.missStreak = 0;
    game.phase = 'question';

    const stage = $('battleStage');
    stage.className = 'battle-stage ' + area.bg;
    const sprite = $('enemySprite');
    sprite.src = SPRITE + boss.id + '.png';
    sprite.className = 'enemy-sprite appear vmax';
    setTimeout(() => sprite.className = 'enemy-sprite idle vmax', 600);

    $('teraJewel').style.display = 'none';
    $('enemyName').textContent = 'VMAX ' + boss.name;
    $('enemyLv').textContent = 'Lv.' + boss.lv;
    $('thrownBall').className = 'thrown-ball';
    updateBattleUI();
    showScreen('battleScreen');

    setDialog(`땅이 흔들린다...! <span class="em">VMAX ${boss.name}</span>${ga(boss.name)} 길을 막아섰다! <b>${game.raidSteps.length}단계 문제</b>를 모두 풀어 쓰러뜨리자!`);
    playSound('boss');
    setTimeout(nextQuestion, 1500);
}

// (구형 레이드 함수 genAngleRaid·genRaidScenario는 단원 모델 전환으로 startRaid가 area.gen을 쓰며 사장 → 2026-06-22 제거.
//  영어·국어는 tier 모델이라 자체 data에 동일 함수를 유지한다.)





// ════ 문제 출제 ════
// 테라스탈: 테라스탈한 야생 개체는 결정화된 채 등장하며, 테라 타입 '하나'로 배틀 내내 고정 출제 (원작 고증)
const TERA_TYPES = { 1: '기초 연산', 2: '곱셈·나눗셈', 3: '몫과 나머지', 4: '문장제', 5: '각도' };
// 테라 타입은 지역 난이도를 넘지 않게 (초보 지역에 각도·심화가 튀어나오지 않도록)
// 단원 모델: 테라는 그 단원 안의 (보통 더 높은) 난이도로 고정 출제. m41-mul=곱셈·나눗셈 난이도 2~4, m41-ang=각도(diff5=각도 라벨).
const TERA_CANDIDATES = { 'm41-num': [3, 4], 'm41-mul': [2, 3, 4], 'm41-ang': [5], 'm41-move': [3, 4], 'm41-rule': [3, 4], 'm41-bar': [2, 4], 'm42-frac': [2, 3], 'm42-tri': [3, 4], 'm42-dec': [3, 4], 'm42-quad': [2, 4], 'm42-line': [2, 4], 'm42-poly': [3, 4], 'm41-legend': [3, 4, 5], 'm42-legend': [3, 4, 5] };

// 테라 타입 라벨(단원 모델): genQuestion tier에 매인 TERA_TYPES는 곱셈·각도엔 맞지만 큰 수엔 안 맞아
// 단원별로 그 단원 안 난이도의 의미를 라벨링. engine teraTypeName이 이 함수를 우선 사용(없는 과목은 TERA_TYPES 폴백).
function teraLabel(diff, areaKey) {
    const a = (typeof AREAS !== 'undefined') && AREAS[areaKey];
    if (a && a.unit === '큰 수') return ({ 3: '자릿값', 4: '뛰어 세기·비교' })[diff] || '큰 수';
    if (a && a.unit === '평면도형의 이동') return ({ 3: '돌리기', 4: '뒤집기' })[diff] || '도형 이동';
    if (a && a.unit === '규칙 찾기') return ({ 3: '대응 관계', 4: '도형 규칙' })[diff] || '규칙';
    if (a && a.unit === '막대그래프') return ({ 2: '차이 구하기', 4: '눈금 읽기' })[diff] || '그래프';
    if (a && a.unit === '분수의 덧셈과 뺄셈') return ({ 2: '분수 덧셈', 3: '분수 뺄셈' })[diff] || '분수';
    if (a && a.unit === '삼각형') return ({ 3: '내각의 합', 4: '이등변삼각형' })[diff] || '삼각형';
    if (a && a.unit === '소수의 덧셈과 뺄셈') return ({ 3: '소수 뺄셈', 4: '두 자리 소수' })[diff] || '소수';
    if (a && a.unit === '사각형') return ({ 2: '사각형 분류', 4: '평행사변형 각' })[diff] || '사각형';
    if (a && a.unit === '꺾은선그래프') return ({ 2: '변화량', 4: '최고·최저' })[diff] || '꺾은선';
    if (a && a.unit === '다각형') return ({ 3: '둘레', 4: '내각' })[diff] || '다각형';
    return (TERA_TYPES && TERA_TYPES[diff]) || '문제';
}

// 약한 유형 가중 출제: 두 번 뽑아 정답률 낮은 유형을 우선 (60% 확률로 적용)


function nextQuestion() {
    if (game.phase === 'done') return;
    game.phase = 'question';
    game.retryUsed = false; // 문제마다 같은 문제 재시도 1회
    const tier = AREAS[game.area].tier;
    let q;
    if (game.enemy.raid) {
        q = game.raidSteps[game.enemy.maxHp - game.enemy.hp];
    } else if (game.enemy.tera) {
        q = weightedQuestion(game.enemy.teraTier); // 테라 타입 유형으로 고정 출제
    } else {
        q = weightedQuestion(tier);
    }
    game.currentQ = q;
    // 분수 표시 보정: 풀이·원리는 innerHTML이라 분수로 쌓고, 힌트는 textContent라 평문 "b분의 a"로.
    // 슬래시가 사라져 멱등 → 재시도 재렌더에도 안전(레이드 단계 재사용 포함).
    if (q.principle) q.principle = fracHtml(q.principle);
    if (q.solution) q.solution = fracHtml(q.solution);
    if (q.hint) q.hint = fracRead(q.hint);
    $('hintLine').className = 'hint-line';
    $('hintLine').textContent = '';

    if (game.enemy.raid) {
        const step = game.enemy.maxHp - game.enemy.hp + 1;
        setDialog(`<b>[단계 ${step}/${game.enemy.maxHp}]</b> 차근차근 풀어서 VMAX를 쓰러뜨리자!`);
    } else if (game.enemy.tera) {
        setDialog(`✦ 테라 타입 <b>${teraTypeName(game.enemy.teraTier, game.area)}</b>! ${game.enemy.name}에게 수학 공격!`);
    } else {
        setDialog(`${game.enemy.name}에게 수학 공격!`);
    }

    const qa = $('questionArea');
    const isExpr = /^[\d\s×÷+\-=?°·…,()]+$/.test(q.text.replace(/<[^>]+>/g, ''));
    const qCard = `<div class="q-card${isExpr ? ' expr' : ''}">${fracHtml(q.text)}</div>`;
    const svgPart = q.svg ? `<div style="text-align:center; margin-bottom:4px;">${q.svg}</div>` : '';
    if (q.type === 'mc') {
        qa.innerHTML = qCard + svgPart + '<div class="q-options">' +
            q.choices.map((c, i) => `<div class="q-option" data-i="${i}" onclick="answerMC(this,${i})">${fmtAns(c)}</div>`).join('') +
            '</div>';
    } else {
        qa.innerHTML = qCard + svgPart + `<div class="q-input-row">
            <input type="text" class="q-input" id="qInput" inputmode="numeric" placeholder="${q.placeholder || '답을 쓰세요'}" onkeydown="if(event.key==='Enter')answerInput()">
            <button class="pixel-btn red" onclick="answerInput()">공격!</button>
        </div>`;
        setTimeout(() => { const i = $('qInput'); if (i) i.focus(); }, 100);
    }
    renderBattleActions(); // 공통 chrome(힌트·도망 + 약점공략) — engine 단일 소스

    // 연속 2회 오답 → 피카츄가 먼저 힌트를 들고 온다 (좌절 방지)
    if (game.missStreak >= 2 && q.hint) {
        const h = $('hintLine');
        h.innerHTML = '⚡ <b>피카츄의 응원 힌트:</b> ' + q.hint;
        h.classList.add('show');
    }
}



// ════ 학습 루프(answerMC·answerInput·resolveAnswer·renderSplitStep·answerSplit)는 engine.js 공통 ════
// 과목별 차이만 상수로 주입: 복습 버튼 라벨 / 분할 입력 숫자 키패드 여부.
const REVIEW_BTN = '&#x1F3EB; 스쿨에서 복습하기';
const SPLIT_NUMERIC = true;
const SELF_EXPLAIN = true; // 자기설명 프롬프트 파일럿 — math만(효과 보고 타 과목 확대). engine selfExplainCue가 읽음.
const FLUENCY_CATS = ['multBasic', 'divBasic']; // 유창성(자동화) 대상 = 단일 단계 기초 연산. 다단계(multAdv·divAdv·inverse·word·angle)는 느려도 정상이라 제외.
const GREET_FRIENDS = true; // 환영 인사 파일럿 — math만(수학 회피 대응). engine welcomeGreeting이 읽어 세션 첫 맵 진입에 모은 친구 환영.

// ════ 포획 ════














// ════ 도감 ════



// ════ 트레이너 카드 (유형별 학습 리포트) ════
const CATS = [
    ['numUnit',   '큰 수 개념',   '🔢 큰 수의 탑'],
    ['numRead',   '수 읽기·쓰기', '🔢 큰 수의 탑'],
    ['numPlace',  '자릿값',       '🔢 큰 수의 탑'],
    ['numSeq',    '뛰어세기·비교','🔢 큰 수의 탑'],
    ['numMake',   '수 만들기',    '🔢 큰 수의 탑'],
    ['movePoint', '점의 이동',    '🌀 도형 이동 미로'],
    ['moveType',  '이동 종류',    '🌀 도형 이동 미로'],
    ['moveProp',  '이동 성질',    '🌀 도형 이동 미로'],
    ['moveRot',   '돌리기',       '🌀 도형 이동 미로'],
    ['moveFlip',  '뒤집기',       '🌀 도형 이동 미로'],
    ['moveCombo', '복합 이동',    '🌀 도형 이동 미로'],
    ['ruleSeq',   '수 배열 규칙', '🌾 규칙의 들판'],
    ['ruleCorr',  '대응 관계',    '🌾 규칙의 들판'],
    ['ruleShape', '도형 규칙',    '🌾 규칙의 들판'],
    ['ruleGen',   '규칙 활용',    '🌾 규칙의 들판'],
    ['barRead',   '그래프 읽기',  '📊 막대그래프 전망대'],
    ['barSum',    '자료 합계',    '📊 막대그래프 전망대'],
    ['barScale',  '눈금 읽기',    '📊 막대그래프 전망대'],
    ['fracIdea',  '분수 개념',    '🏞 분수의 호수'],
    ['fracAdd',   '분수 덧셈',    '🏞 분수의 호수'],
    ['fracSub',   '분수 뺄셈',    '🏞 분수의 호수'],
    ['fracFill',  '분수 빈칸',    '🏞 분수의 호수'],
    ['triSide',   '변 분류',      '🔺 삼각형 신전'],
    ['triAngle',  '각 분류',      '🔺 삼각형 신전'],
    ['triSum',    '내각의 합',    '🔺 삼각형 신전'],
    ['triIso',    '이등변삼각형', '🔺 삼각형 신전'],
    ['decIdea',   '소수 개념',    '💧 소수의 폭포'],
    ['decAdd',    '소수 덧셈',    '💧 소수의 폭포'],
    ['decSub',    '소수 뺄셈',    '💧 소수의 폭포'],
    ['decCount',  '소수 자릿값',  '💧 소수의 폭포'],
    ['quadDef',   '사각형 분류',  '🏰 사각형 성채'],
    ['quadPerp',  '수직과 평행',  '🏰 사각형 성채'],
    ['quadAngle', '사각형 각',    '🏰 사각형 성채'],
    ['quadPeri',  '둘레',         '🏰 사각형 성채'],
    ['lineRead',  '꺾은선 읽기',  '📈 꺾은선 언덕'],
    ['lineChange','변화량',       '📈 꺾은선 언덕'],
    ['lineTrend', '변화 구간',    '📈 꺾은선 언덕'],
    ['linePredict','변화 예측',   '📈 꺾은선 언덕'],
    ['polyName',  '다각형 이름',  '⬡ 다각형 회랑'],
    ['polyDef',   '정다각형·대각선','⬡ 다각형 회랑'],
    ['polyPeri',  '다각형 둘레',  '⬡ 다각형 회랑'],
    ['polyAngle', '다각형 각',    '⬡ 다각형 회랑'],
    ['multBasic', '곱셈 기초',   '➗ 곱셈·나눗셈 골짜기'],
    ['multAdv',   '곱셈 고급',   '➗ 곱셈·나눗셈 골짜기'],
    ['divBasic',  '나눗셈 기초', '➗ 곱셈·나눗셈 골짜기'],
    ['divAdv',    '몫과 나머지', '➗ 곱셈·나눗셈 골짜기'],
    ['inverse',   '역산·검산',   '➗ 곱셈·나눗셈 골짜기'],
    ['word',      '문장제',      '➗ 곱셈·나눗셈 골짜기'],
    ['angleRead',     '각도 읽기',      '📐 각도 도장'],
    ['angleClass',    '예각·직각·둔각', '📐 각도 도장'],
    ['angleEstimate', '각도 어림',      '📐 각도 도장'],
    ['angleCompare',  '각도 비교',      '📐 각도 도장'],
    ['angleSum',      '각도 합과 차',   '📐 각도 도장'],
    ['angleTriSum',   '삼각형 내각합',  '📐 각도 도장']
];




// ════ 사운드 (Web Audio) ════

document.addEventListener('click', ensureAudio, { once: true });




// ════ 초기화 ════
updateMapUI();
