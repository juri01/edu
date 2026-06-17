// data-math.js — math 과목 데이터·생성기·과목 훅·게임 상태 (extract.mjs 생성)
// 공유 엔진은 engine.js. 이 파일은 engine.js 뒤에 로드된다(끝의 init이 엔진 함수 호출).

const SPRITE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';

// ════ 포켓몬 데이터 ════
const AREAS = {
    grass: {
        name: '초보의 풀숲', bg: 'bg-grass', hits: 1, lv: [3, 7], tier: 1,
        pool: [
            { id: 10,  name: '캐터피' }, { id: 16,  name: '구구' },
            { id: 19,  name: '꼬렛' },  { id: 13,  name: '뿔충이' },
            { id: 39,  name: '푸린' },  { id: 133, name: '이브이' }, { id: 46, name: '파라스' }, { id: 48, name: '콘팡' }, { id: 60, name: '발챙이' }, { id: 98, name: '크랩' }, { id: 129, name: '잉어킹' }, { id: 118, name: '콘치' } ]
    },
    cave: {
        name: '바위 동굴', bg: 'bg-cave', hits: 2, lv: [12, 18], tier: 2,
        pool: [
            { id: 1,   name: '이상해씨' }, { id: 4,   name: '파이리' },
            { id: 7,   name: '꼬부기' },   { id: 52,  name: '나옹' },
            { id: 95,  name: '롱스톤' },   { id: 147, name: '미뇽' }, { id: 23, name: '아보' }, { id: 24, name: '아보크' }, { id: 105, name: '텅구리' }, { id: 112, name: '코뿌리' }, { id: 34, name: '니드킹' }, { id: 31, name: '니드퀸' } ]
    },
    dragon: {
        name: '용의 둥지', bg: 'bg-dragon', hits: 3, lv: [28, 36], tier: 3,
        pool: [
            { id: 59,  name: '윈디' },   { id: 79,  name: '야돈' },
            { id: 130, name: '갸라도스' }, { id: 142, name: '프테라' },
            { id: 148, name: '신뇽' },   { id: 149, name: '망나뇽' }, { id: 3, name: '이상해꽃' }, { id: 9, name: '거북왕' }, { id: 131, name: '라프라스' }, { id: 115, name: '캥카' }, { id: 128, name: '켄타로스' }, { id: 117, name: '시드라' } ]
    },
    angle: {
        name: '각도의 도장', bg: 'bg-dojo', hits: 2, lv: [15, 22], tier: 5,
        pool: [
            { id: 54,  name: '고라파덕' }, { id: 63,  name: '캐이시' },
            { id: 64,  name: '윤겔라' },   { id: 122, name: '마임맨' },
            { id: 359, name: '압솔' },     { id: 448, name: '루카리오' }, { id: 196, name: '에브이' }, { id: 97, name: '슬리퍼' }, { id: 124, name: '루주라' }, { id: 121, name: '아쿠스타' }, { id: 197, name: '블래키' }, { id: 107, name: '홍수몬' } ]
    },
    legend: {
        name: '전설의 제단', bg: 'bg-legend', hits: 3, lv: [50, 60], tier: 4,
        pool: [
            { id: 144, name: '프리져' }, { id: 145, name: '썬더' },
            { id: 146, name: '파이어' }, { id: 150, name: '뮤츠' },
            { id: 151, name: '뮤' }
        ]
    }
};
const LEGEND_UNLOCK = 8;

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
const fmtAns = v => isNaN(Number(v)) ? v : fmt(Number(v)); // '예각' 같은 문자 정답 지원
// 한글 받침 여부로 주격 조사(이/가) 자동 선택
const hasJong = name => { const c = name.charCodeAt(name.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; };
const ga = name => hasJong(name) ? '이' : '가';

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
                const w = pick([ans + 100, ans - 100, ans + 200, (a / 10) * (b / 10) * 10, (a / 10) * b]);
                if (w !== ans && w > 0) wrongs.add(w);
            }
            return { type: 'mc', cat: 'multBasic', text: `${a} × ${b} = ?`, answer: String(ans),
                     choices: shuffle([ans, ...wrongs]).map(String),
                     hint: `${a / 10} × ${b / 10} = ${(a / 10) * (b / 10)}이야. 0이 두 개니까 뒤에 00을 붙여 봐!`,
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
                     hint: `${b} = ${b / 10} × 10이야. 먼저 ${a} × ${b / 10} = ${a * (b / 10)}을 구하고 0을 붙이자!`,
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
                  hint:`${a} × ${tDigit} = ${fmt(a * tDigit)}, 끝에 0을 붙이면 ${a} × ${t} = ${fmt(a * t)}.` },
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
        if (r5 < 0.25) {
            // 각도기에서 각도 읽기 (눈금과 일치하도록 10° 단위로만 출제)
            const ang = ri(1, 17) * 10;
            return { type: 'input', cat: 'angle', svg: angleSVG(ang),
                     text: `각도기 위 <b style="color:#1565c0;">파란 변</b>이 가리키는 각도는 몇 도(°)일까?`,
                     answer: String(ang), placeholder: '각도(°)',
                     solution: `밑금(0°)에서 출발해서 눈금을 따라가면 파란 변은 <b>${ang}°</b> 눈금에 닿아 있어!`,
                     hint: `파란 변이 닿은 눈금의 숫자를 읽으면 돼! 밑금(0°)에서 시작해 따라가 보자.`,
                     principle: `각도기 읽기 3단계: ① <b>중심을 꼭짓점에</b> ② <b>밑금을 한 변에</b> ③ <b>0°에서 시작한 쪽 눈금</b>을 따라 읽기! 안쪽/바깥쪽 눈금을 헷갈리지 않게 항상 0°부터 따라가자.` };
        } else if (r5 < 0.48) {
            // 예각/직각/둔각 분류
            const kind = ri(1, 3);
            const ang = kind === 1 ? ri(2, 8) * 10 : kind === 2 ? 90 : ri(10, 17) * 10;
            const answer = kind === 1 ? '예각' : kind === 2 ? '직각' : '둔각';
            return { type: 'mc', cat: 'angle', svg: angleSVG(ang),
                     text: `이 각(${ang}°)은 어떤 각일까?`,
                     answer, choices: shuffle(['예각', '직각', '둔각']),
                     hint: `90°와 비교해 보자! ${ang}°는 90°보다 ${ang < 90 ? '작아' : ang === 90 ? '크지도 작지도 않아' : '커'}.`,
                     principle: `기준은 언제나 <b>직각(90°)</b>! 90°보다 작으면 <b>예각</b>, 딱 90°면 <b>직각</b>, 90°보다 크고 180°보다 작으면 <b>둔각</b>이야.` };
        } else if (r5 < 0.65) {
            // 두 각도 크기 비교 — 예각 vs 둔각, 어느 쪽이 더 큰지 판단하기
            // 50%는 가가 둔각·나가 예각, 나머지 50%는 반대 — 정답이 한쪽으로 치우치지 않게
            const flip = Math.random() < 0.5;
            const acute = ri(1, 8) * 10 + pick([0, 5]);   // 10~85 (예각)
            const obtuse = ri(10, 17) * 10 + pick([0, 5]); // 100~175 (둔각)
            const angA = flip ? obtuse : acute;
            const angB = flip ? acute : obtuse;
            const biggerLabel = angA > angB ? `가(${angA}°)` : `나(${angB}°)`;
            const kindA = angA < 90 ? '예각' : angA === 90 ? '직각' : '둔각';
            const kindB = angB < 90 ? '예각' : angB === 90 ? '직각' : '둔각';
            return { type: 'mc', cat: 'angle',
                     text: `각 <b>가</b>는 ${angA}°, 각 <b>나</b>는 ${angB}°야. <b>더 큰 각</b>은 어느 쪽일까?`,
                     answer: biggerLabel,
                     choices: shuffle([`가(${angA}°)`, `나(${angB}°)`]),
                     hint: `${angA}°와 ${angB}°를 비교해 봐. 숫자가 클수록 더 벌어진 각이야!`,
                     principle: `각도는 숫자가 클수록 더 벌어진 각! ${angA}°(${kindA})와 ${angB}°(${kindB}) 중 <b>${Math.max(angA, angB)}°</b>가 더 크니까 ${biggerLabel}이 더 큰 각이야. 직각(90°)을 기준으로 두 각의 위치를 먼저 확인하면 쉽게 판단할 수 있어!` };
        } else if (r5 < 0.82) {
            // 각도의 합과 차
            const x = ri(25, 95), y = ri(15, 80);
            const isSum = Math.random() < 0.5;
            const big = Math.max(x, y), sm = Math.min(x, y);
            const ans = isSum ? x + y : big - sm;
            return { type: 'input', cat: 'angle',
                     text: isSum ? `${x}° + ${y}° = 몇 도일까?` : `${big}° - ${sm}° = 몇 도일까?`,
                     answer: String(ans), placeholder: '각도(°)',
                     solution: isSum ? `${x} + ${y} = <b>${ans}</b> → ${ans}°` : `${big} − ${sm} = <b>${ans}</b> → ${ans}°`,
                     hint: `각도도 보통 수처럼 계산해! ${isSum ? `${x} + ${y}` : `${big} - ${sm}`} = ?`,
                     principle: `각도의 합과 차는 <b>자연수 계산과 똑같이</b> 하고 단위(°)만 붙이면 돼! 자나 각도기 없이도 계산으로 새 각도를 알 수 있어.` };
        } else {
            // 삼각형 세 각의 합 = 180°
            const x = ri(25, 85), y = ri(25, Math.min(85, 150 - x));
            const ans = 180 - x - y;
            return { type: 'input', cat: 'angle',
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
        const item = pick([['사과', '봉지에', '개씩 담으면, 봉지는'], ['학생', '버스에', '명씩 타면, 버스는'], ['연필', '상자에', '자루씩 담으면, 상자는']]);
        return { type: 'input', cat: 'word',
                 text: `${item[0]} ${fmt(total)}${item[2].includes('명') ? '명' : '개'}을(를) 한 ${item[1]} ${per}${item[2]} 최소 몇 개(대) 필요할까?`,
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
                 text: `용돈 ${fmt(money)}원으로 ${fmt(note)}원짜리 공책 1권을 사고, 남은 돈으로 ${pencil}원짜리 연필을 최대 몇 자루 살 수 있을까?`,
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

// ════ 게임 상태 ════
const game = {
    caught: new Set(JSON.parse(localStorage.getItem('pokemath-dex') || '[]')),
    briefed: new Set(JSON.parse(localStorage.getItem('pokemath-briefed') || '[]')),
    teraSet: new Set(JSON.parse(localStorage.getItem('pokemath-tera') || '[]')),
    stats: JSON.parse(localStorage.getItem('pokemath-stats') || '{}'),  // 유형별 {c:정답, t:시도}
    vmaxCleared: new Set(JSON.parse(localStorage.getItem('pokemath-vmax') || '[]')),
    shinySet: new Set(JSON.parse(localStorage.getItem('pokemath-shiny') || '[]')),
    evolvedSet: new Set(JSON.parse(localStorage.getItem('pokemath-evolved') || '[]')),
    dust: parseInt(localStorage.getItem('pokemath-dust') || '0', 10),
    daily: JSON.parse(localStorage.getItem('pokemath-daily') || 'null'),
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
const SHINY_SPRITE = SPRITE.replace('/pokemon/', '/pokemon/shiny/');
const DAILY_TARGET = 12;



// 정답마다: 진화의 돌 +1, 오늘의 미션 진행

// 진화: { 베이스id: { to:진화형id, name, cost(진화의 돌) } }
const EVOLVE = {10:{to:11,name:'단데기',cost:12},16:{to:17,name:'피죤',cost:15},19:{to:20,name:'레트라',cost:15},13:{to:14,name:'딱충이',cost:25},39:{to:40,name:'푸크린',cost:20},1:{to:2,name:'이상해풀',cost:20},4:{to:5,name:'리자드',cost:20},7:{to:8,name:'어니부기',cost:20},133:{to:134,name:'샤미드',cost:30}};




function save() {
    try {
        localStorage.setItem('pokemath-dex', JSON.stringify([...game.caught]));
        localStorage.setItem('pokemath-briefed', JSON.stringify([...game.briefed]));
        localStorage.setItem('pokemath-tera', JSON.stringify([...game.teraSet]));
        localStorage.setItem('pokemath-vmax', JSON.stringify([...game.vmaxCleared]));
        localStorage.setItem('pokemath-stats', JSON.stringify(game.stats));
        localStorage.setItem('pokemath-shiny', JSON.stringify([...game.shinySet]));
        localStorage.setItem('pokemath-evolved', JSON.stringify([...game.evolvedSet]));
        localStorage.setItem('pokemath-dust', String(game.dust));
        localStorage.setItem('pokemath-daily', JSON.stringify(game.daily));
    } catch (e) {}
}

// ════ VMAX 레이드 보스 (지역 포켓몬을 모두 잡으면 출현) ════
const RAIDS = {
    grass:  { id: 12,  name: '버터플',   lv: 45 },
    cave:   { id: 248, name: '마기라스', lv: 55 },
    dragon: { id: 384, name: '레쿠쟈',   lv: 70 },
    angle:  { id: 68,  name: '괴력몬',   lv: 60 },
    legend: { id: 890, name: '무한다이노', lv: 90 }  // 다이맥스 현상의 근원 — VMAX 보스로 고증 정확
};



// 메가스톤: VMAX 레이드를 1번이라도 클리어하면 획득


// ════ 메가 진화 ════



// ════ 작전 브리핑 (지역 첫 입장 시 1회) ════
const BRIEFINGS = {
    grass: `&#x2460; 곱셈은 <b>일 → 십 → 백</b> 자리 순서로! 받아올림 조심!<br>
            &#x2461; 나눗셈은 반대로 <b>높은 자리부터</b> 나눠!`,
    cave: `&#x2460; 몇십을 곱할 땐 <b>(몇)을 곱하고 0 붙이기</b>! 0을 빠뜨리면 10배 작아져!<br>
           &#x2461; 두 자리 수로 나눌 땐 <b>× 10, × 20...으로 어림</b>부터!`,
    dragon: `&#x2460; 계산 전에 <b>어림 먼저</b>! 약 250 × 40 = 10,000쯤… 하고 짐작해 두기<br>
             &#x2461; 두 자리 수는 <b>쪼개서 곱하기</b>! 36 = 30 + 6<br>
             &#x2462; <b>나머지 &lt; 나누는 수</b>! 더 크면 몫을 키워!<br>
             &#x2463; 검산 공식: <b>나누는 수 × 몫 + 나머지 = 나눠지는 수</b>`,
    angle: `&#x2460; 각도기는 <b>중심을 꼭짓점에</b>, 밑금을 한 변에!<br>
            &#x2461; <b>0°에서 시작한 쪽 눈금</b>을 따라 읽기!<br>
            &#x2462; 90°보다 작으면 <b>예각</b>, 딱 90°는 <b>직각</b>, 크면 <b>둔각</b>!<br>
            &#x2463; 삼각형 세 각의 합은 언제나 <b>180°</b>!`,
    legend: `문장제 3단계 작전!<br>
             &#x2460; 구하는 것이 뭔지 밑줄 긋기<br>
             &#x2461; 식을 세우고 <b>한 단계씩</b> 계산<br>
             &#x2462; 나머지 처리 확인 — <b>올림? 버림?</b> 상황을 따져 보기!`
};





function openSchool() {
    // 방금 틀린 문제 유형에 맞는 워크시트로 (각도면 2단원, 그 외는 3단원)
    const cat = game.currentQ && game.currentQ.cat;
    const file = cat === 'angle' ? 'math-4-1-unit2-angle.html' : 'math-4-1-unit3-mult-div.html';
    window.open(file, '_blank');
}

// ════ 화면 전환 ════









// ════ 배틀 시작 ════




// ════ VMAX 레이드 ════
function startRaid(key) {
    game.area = key;
    const area = AREAS[key];
    const boss = RAIDS[key];
    game.raidSteps = key === 'angle' ? genAngleRaid() : genRaidScenario();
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

// 각도 레이드: 시계 각도를 4단계로 (한 칸 → 칸 수 → 각도 → 분류)
function genAngleRaid() {
    const hour = pick([1, 2, 3, 4, 5]);
    const ang = hour * 30;
    const cls = ang < 90 ? '예각' : ang === 90 ? '직각' : '둔각';
    return [
        { type:'input', cat:'angle', text:`시계가 <b>${hour}시 정각</b>이야. 시계 한 바퀴는 360°, 큰 눈금은 12칸! 큰 눈금 <b>한 칸</b>은 몇 도일까?`, answer:'30', placeholder:'각도(°)',
          solution:`360 ÷ 12 = <b>30°</b>`,
          hint:`360 ÷ 12 = ?`, principle:`한 바퀴 360°를 12칸으로 똑같이 나누면 <b>360 ÷ 12 = 30°</b>! 나눗셈이 각도에서도 활약해.` },
        { type:'input', cat:'angle', text:`${hour}시 정각, 시침과 분침 사이는 큰 눈금 <b>몇 칸</b>일까?`, answer:String(hour), placeholder:'칸',
          solution:`정각엔 분침이 12, 시침이 ${hour}를 가리켜 → 사이는 <b>${hour}칸</b>`,
          hint:`정각이면 분침은 12를, 시침은 ${hour}를 가리켜!`, principle:`정각에는 분침이 항상 12! 시침이 가리키는 숫자만큼 칸이 벌어져 있어.` },
        { type:'input', cat:'angle', text:`그럼 ${hour}시 정각에 시침과 분침이 이루는 <b>각도</b>는 몇 도?`, answer:String(ang), placeholder:'각도(°)',
          solution:`30° × ${hour}칸 = <b>${ang}°</b>`,
          hint:`한 칸 30° × ${hour}칸 = ?`, principle:`<b>한 칸의 각도 × 칸 수 = 전체 각도</b>! 30° × ${hour} = ${ang}°. 곱셈과 각도의 만남이야.` },
        { type:'mc', cat:'angle', text:`마지막! ${ang}°는 어떤 각일까?`, answer:cls, choices:shuffle(['예각','직각','둔각']),
          hint:`90°와 비교해 보자!`, principle:`90°보다 작으면 <b>예각</b>, 딱 90°면 <b>직각</b>, 90°보다 크면 <b>둔각</b>!` }
    ];
}

// 레이드 시나리오: 하나의 문장제를 4단계로 쪼갠다 (한 단계 = 한 타격)
function genRaidScenario() {
    const kind = ri(1, 3);
    if (kind === 1) {
        // 버스 시나리오
        const seat = pick([28, 35, 40, 45]), q = ri(4, 7), rem = ri(1, seat - 1);
        const students = seat * q + rem, buses = q + 1;
        return [
            { type:'input', text:`학생 ${students}명이 ${seat}인승 버스를 타고 가요. ${students} ÷ ${seat}의 <b>몫</b>은?`, answer:String(q), placeholder:'몫',
              solution:`${seat} × ${q} = ${seat * q} → ${students} ÷ ${seat}의 몫은 <b>${q}</b>`,
              hint:`${seat} × ${q} = ${seat * q}이에요.`, principle:`두 자리 수로 나눌 땐 <b>몇십으로 어림</b>부터! 나누는 수 × 10, × 5...를 계산해 범위를 좁히자.` },
            { type:'input', text:`그럼 <b>나머지</b>는? (몇 명이 남지?)`, answer:String(rem), placeholder:'나머지',
              solution:`${students} − ${seat * q} = <b>${rem}</b>`,
              hint:`${students} - ${seat * q} = ?`, principle:`나머지 = 나눠지는 수 − (나누는 수 × 몫)! <b>나누는 수보다 작아야</b> 해.` },
            { type:'input', text:`남은 ${rem}명도 타야 해요. 버스는 <b>최소 몇 대</b> 필요할까?`, answer:String(buses), placeholder:'대',
              solution:`몫 ${q}대 + 남은 ${rem}명이 탈 1대 = <b>${buses}대</b>`,
              hint:`몫 ${q}대에 1대를 더해야 해요.`, principle:`남는 것이 있으면 <b>올림</b>! 나머지를 담을 자리가 하나 더 필요하니까 몫 + 1.` },
            { type:'input', text:`마지막! 버스 ${buses}대의 전체 좌석(${seat} × ${buses}) 중 <b>빈 좌석</b>은 몇 개?`, answer:String(seat * buses - students), placeholder:'빈 좌석',
              solution:`① ${seat} × ${buses} = ${seat * buses}석<br>② ${seat * buses} − ${students} = <b>${seat * buses - students}석</b>`,
              hint:`전체 좌석 ${seat * buses}석에서 학생 수를 빼요.`, principle:`<b>전체 − 사용한 것 = 남은 것</b>! 곱셈으로 전체를 구하고 뺄셈으로 마무리.` }
        ];
    }
    if (kind === 2) {
        // 용돈 시나리오
        const note = pick([1500, 2000, 2500]), pencil = pick([600, 700, 800]);
        const cnt = ri(9, 15), rem = ri(1, pencil - 1);
        const money = note + pencil * cnt + rem;
        return [
            { type:'input', text:`용돈 ${fmt(money)}원으로 ${fmt(note)}원짜리 공책을 1권 사요. <b>남은 돈</b>은?`, answer:String(money - note), placeholder:'남은 돈',
              solution:`${fmt(money)} − ${fmt(note)} = <b>${fmt(money - note)}원</b>`,
              hint:`${fmt(money)} - ${fmt(note)} = ?`, principle:`다단계 문장제는 <b>한 번에 한 단계씩</b>! 먼저 쓴 돈부터 빼자.` },
            { type:'input', text:`남은 ${fmt(money - note)}원으로 ${pencil}원짜리 연필을 사요. ${fmt(money - note)} ÷ ${pencil}의 <b>몫</b>은?`, answer:String(cnt), placeholder:'몫',
              solution:`${pencil} × ${cnt} = ${fmt(pencil * cnt)} → ${fmt(money - note)} ÷ ${pencil}의 몫은 <b>${cnt}</b>`,
              hint:`${pencil} × 10 = ${fmt(pencil * 10)}부터 어림해 보세요.`, principle:`"최대 몇 개"는 나눗셈의 <b>몫</b>이 답! 나머지 돈으로는 하나를 더 살 수 없어.` },
            { type:'input', text:`연필을 ${cnt}자루 사면 <b>남는 돈(나머지)</b>은?`, answer:String(rem), placeholder:'나머지',
              solution:`${fmt(money - note)} − ${fmt(pencil * cnt)} = <b>${rem}원</b>`,
              hint:`${fmt(money - note)} - ${pencil} × ${cnt} = ?`, principle:`나머지 = 나눠지는 수 − (나누는 수 × 몫)!` },
            { type:'input', text:`마지막! 연필을 <b>한 자루 더</b> 사려면 얼마가 더 필요할까?`, answer:String(pencil - rem), placeholder:'원',
              solution:`${pencil} − ${rem} = <b>${pencil - rem}원</b>`,
              hint:`연필값 ${pencil}원에서 남은 돈을 빼면?`, principle:`부족한 양 = 필요한 것 − 가진 것! 나머지를 활용하는 거꾸로 생각이야.` }
        ];
    }
    // 사과 봉지 시나리오
    const per = pick([12, 15, 18, 24]), q = ri(15, 30), rem = ri(1, per - 1);
    const total = per * q + rem;
    return [
        { type:'input', text:`사과 ${total}개를 한 봉지에 ${per}개씩 담아요. ${total} ÷ ${per}의 <b>몫</b>은?`, answer:String(q), placeholder:'몫',
          solution:`${per} × ${q} = ${per * q} → ${total} ÷ ${per}의 몫은 <b>${q}</b>`,
          hint:`${per} × ${q} = ${per * q}이에요.`, principle:`두 자리 수로 나눌 땐 <b>몇십으로 어림</b>부터!` },
        { type:'input', text:`그럼 <b>나머지</b>는? (몇 개가 남지?)`, answer:String(rem), placeholder:'나머지',
          solution:`${total} − ${per * q} = <b>${rem}</b>`,
          hint:`${total} - ${per * q} = ?`, principle:`나머지 = 나눠지는 수 − (나누는 수 × 몫)! <b>나누는 수보다 작아야</b> 해.` },
        { type:'input', text:`남은 사과 ${rem}개도 담아야 해요. 봉지는 <b>최소 몇 개</b> 필요할까?`, answer:String(q + 1), placeholder:'봉지',
          solution:`몫 ${q}개 + 남은 ${rem}개를 담을 1개 = <b>${q + 1}개</b>`,
          hint:`몫 ${q}개에 1개를 더!`, principle:`남는 것이 있으면 <b>올림</b>! 몫 + 1.` },
        { type:'input', text:`마지막! 마지막 봉지에 사과를 <b>몇 개 더</b> 담을 수 있을까?`, answer:String(per - rem), placeholder:'개',
          solution:`${per} − ${rem} = <b>${per - rem}개</b>`,
          hint:`봉지 하나에 ${per}개까지 들어가는데 지금 ${rem}개 있어요.`, principle:`남은 공간 = 전체 칸 − 채운 것! 나머지를 거꾸로 생각해 보는 문제야.` }
    ];
}





// ════ 문제 출제 ════
// 테라스탈: 테라스탈한 야생 개체는 결정화된 채 등장하며, 테라 타입 '하나'로 배틀 내내 고정 출제 (원작 고증)
const TERA_TYPES = { 1: '기초 연산', 2: '곱셈·나눗셈', 3: '몫과 나머지', 4: '문장제', 5: '각도' };
// 테라 타입은 지역 난이도를 넘지 않게 (초보 지역에 각도·심화가 튀어나오지 않도록)
const TERA_CANDIDATES = { grass: [1, 2], cave: [1, 3], dragon: [2, 4, 5], angle: [1, 2, 3], legend: [3, 5] };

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
    $('hintLine').className = 'hint-line';
    $('hintLine').textContent = '';

    if (game.enemy.raid) {
        const step = game.enemy.maxHp - game.enemy.hp + 1;
        setDialog(`<b>[단계 ${step}/${game.enemy.maxHp}]</b> 차근차근 풀어서 VMAX를 쓰러뜨리자!`);
    } else if (game.enemy.tera) {
        setDialog(`✦ 테라 타입 <b>${TERA_TYPES[game.enemy.teraTier]}</b>! ${game.enemy.name}에게 수학 공격!`);
    } else {
        setDialog(`${game.enemy.name}에게 수학 공격!`);
    }

    const qa = $('questionArea');
    const isExpr = /^[\d\s×÷+\-=?°·…,()]+$/.test(q.text.replace(/<[^>]+>/g, ''));
    const qCard = `<div class="q-card${isExpr ? ' expr' : ''}">${q.text}</div>`;
    const svgPart = q.svg ? `<div style="text-align:center; margin-bottom:4px;">${q.svg}</div>` : '';
    if (q.type === 'mc') {
        qa.innerHTML = qCard + svgPart + '<div class="q-options">' +
            q.choices.map(c => `<div class="q-option" data-val="${c}" onclick="answerMC(this,'${c}')">${fmtAns(c)}</div>`).join('') +
            '</div>';
    } else {
        qa.innerHTML = qCard + svgPart + `<div class="q-input-row">
            <input type="text" class="q-input" id="qInput" inputmode="numeric" placeholder="${q.placeholder || '답을 쓰세요'}" onkeydown="if(event.key==='Enter')answerInput()">
            <button class="pixel-btn red" onclick="answerInput()">공격!</button>
        </div>`;
        setTimeout(() => { const i = $('qInput'); if (i) i.focus(); }, 100);
    }
    $('battleActions').innerHTML = `
        <button class="pixel-btn gold" onclick="showHintLine()">힌트</button>
        <button class="pixel-btn" onclick="flee()">도망가기</button>`;

    // 연속 2회 오답 → 피카츄가 먼저 힌트를 들고 온다 (좌절 방지)
    if (game.missStreak >= 2 && q.hint) {
        const h = $('hintLine');
        h.innerHTML = '⚡ <b>피카츄의 응원 힌트:</b> ' + q.hint;
        h.classList.add('show');
    }
}



function answerMC(el, val) {
    if (game.phase !== 'question') return;
    game.lastAnswer = val;
    const correct = val === game.currentQ.answer;
    // 정답 보기 공개는 맞혔거나 재시도까지 쓴 뒤에만 (첫 오답엔 스스로 고칠 기회)
    if (correct || game.retryUsed) {
        document.querySelectorAll('.q-option').forEach(o => {
            if (o.dataset.val === game.currentQ.answer) o.classList.add('correct');
        });
    }
    if (!correct) el.classList.add('wrong');
    resolveAnswer(correct);
}

function answerInput() {
    if (game.phase !== 'question') return;
    const input = $('qInput');
    const val = (input.value || '').replace(/[\s,]/g, '');
    if (!val) { setDialog('답을 입력해 줘!'); return; }
    game.lastAnswer = val;
    resolveAnswer(val === game.currentQ.answer);
}

// ════ 정답 처리 ════
function resolveAnswer(correct) {
    game.phase = 'resolving';
    // 유형별 학습 통계 누적 (트레이너 카드)
    const statCat = (game.currentQ && game.currentQ.cat) || 'etc';
    const st = game.stats[statCat] || (game.stats[statCat] = { c: 0, t: 0 });
    st.t++; if (correct) st.c++;
    if (correct) {
        playSound('correct');
        const sprite = $('enemySprite');
        sprite.classList.remove('idle');
        sprite.classList.add('hit');
        setTimeout(() => { sprite.classList.remove('hit'); sprite.classList.add('idle'); }, 550);

        game.combo++;
        game.missStreak = 0;
        gainProgress();

        // 데미지: 메가 진화 중엔 2 (레이드는 단계 학습이라 항상 1)
        const wasMega = game.mega;
        const dmg = (game.mega && !game.enemy.raid) ? 2 : 1;
        game.enemy.hp = Math.max(0, game.enemy.hp - dmg);

        // 메가 진화 발동 체크 (메가스톤 보유 + 3콤보)
        let megaMsg = '';
        if (!game.mega && game.combo >= 3 && hasMegaStone() && game.enemy.hp > 0) {
            activateMega();
        } else if (game.combo === 3 && !hasMegaStone()) {
            megaMsg = ' <span style="font-size:0.85rem; color:#888;">(메가스톤이 있다면 메가 진화했을 텐데... VMAX 레이드를 클리어하자!)</span>';
        }

        updateBattleUI();

        if (game.enemy.hp <= 0) {
            setDialog(`효과는 굉장했다! <span class="em">${game.enemy.name}</span>${ga(game.enemy.name)} 비틀거린다... 지금이 기회야!`);
            readyCatch();
        } else {
            const hitMsg = wasMega && dmg === 2
                ? `<b>메가 펀치!</b> 데미지 2! (남은 HP ${game.enemy.hp})`
                : `명중! ${game.enemy.name}의 HP가 줄었다! (남은 HP ${game.enemy.hp})`;
            setDialog(hitMsg + megaMsg);
            setTimeout(nextQuestion, 1300);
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
            game.missStreak = (game.missStreak || 0) + 1;
            const megaBroke = game.mega;
            if (game.mega) endMega();
            updateBattleUI();
            megaNote = megaBroke ? ' <b>메가 진화가 풀렸다...</b>' : '';
        }

        if (game.hearts <= 0) {
            game.phase = 'rest';
            setDialog(`정답은 <b>${fmtAns(game.currentQ.answer)}</b>. 후유, 좀 힘들었지? 그런데 ${game.enemy.name}${ga(game.enemy.name)} <b>도망가지 않고 너를 기다리고 있어</b>!`);
            setTimeout(() => {
                showPrincipleCard(`
                    <button class="pixel-btn red" onclick="retryBattle()">&#x1F4AA; 기운 차리고 다시 도전!</button>
                    <button class="pixel-btn blue" onclick="openSchool()">&#x1F3EB; 스쿨에서 복습하기</button>
                    <button class="pixel-btn" onclick="goMap()">맵으로 돌아가기</button>`,
                    null,
                    '괜찮아! 틀린 만큼 강해지는 거야');
            }, 1300);
        } else if (firstMiss) {
            // A'. 같은 문제 1회 재시도: 정답은 아직 비밀! 힌트와 함께 스스로 고칠 기회
            game.retryUsed = true;
            const cheer = pick(['괜찮아, 한 번 더 생각해 보자!', '아깝다! 다시 도전!', '거의 다 왔어, 한 번만 더!']);
            setDialog(`${cheer} 같은 문제 <b>재도전</b>!${megaNote} (하트 ${game.hearts}개 남음)`);
            setTimeout(() => {
                game.phase = 'question';
                showHintLine();
                const input = $('qInput');
                if (input) { input.value = ''; input.focus(); }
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

// ════ 원리 카드 (오답 직후 = 배움의 골든타임) ════


// ════ 재도전: 하트가 다 닳아도 포켓몬은 기다려 준다 (좌절 방지) ════


// ════ B. 분할 공격: 한 문제를 단계별로 차근차근 (스캐폴딩) ════

function renderSplitStep() {
    const step = game.splitSteps[game.splitIdx];
    const n = game.splitSteps.length;
    setDialog(`&#x1F50D; <b>분할 공격</b> — 한 단계씩 차근차근! (${game.splitIdx + 1}/${n})`);
    $('hintLine').className = 'hint-line'; $('hintLine').textContent = '';
    $('questionArea').innerHTML = `<div class="q-card">${step.text}</div>
        <div class="q-input-row">
            <input type="text" class="q-input" id="splitInput" inputmode="numeric" placeholder="${step.placeholder || '답을 쓰세요'}" onkeydown="if(event.key==='Enter')answerSplit()">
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
    if (val === String(step.answer)) {
        playSound('correct');
        game.splitIdx++;
        if (game.splitIdx >= game.splitSteps.length) {
            // 분할 완료 → 적에게 한 방 (학습 보조라 콤보/메가는 없음)
            const sprite = $('enemySprite'); sprite.classList.remove('idle'); sprite.classList.add('hit');
            setTimeout(() => { sprite.classList.remove('hit'); sprite.classList.add('idle'); }, 550);
            game.enemy.hp = Math.max(0, game.enemy.hp - 1);
            gainProgress();
            game.phase = 'resolving';
            let healMsg = '';
            if (game.hearts < 3) { game.hearts++; healMsg = ' 끝까지 푼 보상으로 <b>하트 1개 회복</b>! ❤️'; }
            updateBattleUI();
            setDialog('&#x2728; 차근차근 풀어서 명중! 단계로 나누니 쉽지?' + healMsg);
            setTimeout(() => {
                if (game.enemy.hp <= 0) { setDialog(`${game.enemy.name}${ga(game.enemy.name)} 비틀거린다... 지금이 기회야!`); readyCatch(); }
                else nextQuestion();
            }, 1300);
        } else {
            renderSplitStep();
        }
    } else {
        playSound('wrong');
        setDialog('거의 다 왔어! 힌트를 보고 다시 해볼까?');
        showSplitHint();
    }
}

// ════ 포획 ════














// ════ 도감 ════



// ════ 트레이너 카드 (유형별 학습 리포트) ════
const CATS = [
    ['multBasic', '곱셈 기초',   '🌿 풀숲 · ⛰ 동굴'],
    ['multAdv',   '곱셈 고급',   '🐉 용의 둥지'],
    ['divBasic',  '나눗셈 기초', '🌿 풀숲 · ⛰ 동굴'],
    ['divAdv',    '몫과 나머지', '🐉 용의 둥지'],
    ['inverse',   '역산·검산',   '🐉 용의 둥지'],
    ['word',      '문장제',      '✨ 전설의 제단 · ⚡VMAX 레이드'],
    ['angle',     '각도',        '🥋 각도의 도장']
];




// ════ 사운드 (Web Audio) ════

document.addEventListener('click', ensureAudio, { once: true });




// ════ 초기화 ════
updateMapUI();
