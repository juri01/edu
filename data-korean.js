// data-korean.js — korean 과목 데이터·생성기·과목 훅·게임 상태 (extract.mjs 생성)
// 공유 엔진은 engine.js. 이 파일은 engine.js 뒤에 로드된다(끝의 init이 엔진 함수 호출).

const SPRITE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';

// ════ 포켓몬 데이터 ════
const AREAS = {
    grass: {
        name: '낱말의 숲', bg: 'bg-grass', hits: 1, lv: [3, 7], tier: 1,
        pool: [
            { id: 43,  name: '뚜벅쵸' }, { id: 69,  name: '모다피' },
            { id: 70,  name: '우츠동' }, { id: 114, name: '덩쿠리' },
            { id: 182, name: '아르코' }, { id: 270, name: '연꽃몬' }, { id: 274, name: '잎새코' }, { id: 275, name: '다탱구' }, { id: 420, name: '체리버' }, { id: 421, name: '체리꼬' }, { id: 357, name: '트로피우스' }, { id: 556, name: '마라카치' } ]
    },
    cave: {
        name: '맞춤법 동굴', bg: 'bg-cave', hits: 2, lv: [12, 18], tier: 2,
        pool: [
            { id: 322, name: '둔타' },   { id: 76,  name: '딱구리' },
            { id: 213, name: '단단지' },   { id: 218, name: '마그마그' },
            { id: 305, name: '코코파스' }, { id: 324, name: '코터스' }, { id: 77, name: '포니타' }, { id: 78, name: '날쌩마' }, { id: 126, name: '마그마' }, { id: 323, name: '폭타' }, { id: 37, name: '식스테일' }, { id: 38, name: '나인테일' } ]
    },
    dragon: {
        name: '높임말 둥지', bg: 'bg-dragon', hits: 3, lv: [28, 36], tier: 3,
        pool: [
            { id: 35,  name: '삐삐' },     { id: 36,  name: '픽시' },
            { id: 174, name: '푸푸린' },   { id: 173, name: '삐' },
            { id: 440, name: '핑복' },   { id: 468, name: '토게키스' }, { id: 113, name: '럭키' }, { id: 242, name: '해피너스' }, { id: 184, name: '마릴리' }, { id: 303, name: '입치트' }, { id: 222, name: '코산호' }, { id: 225, name: '딜리버드' } ]
    },
    angle: {
        name: '문장의 도장', bg: 'bg-dojo', hits: 2, lv: [15, 22], tier: 4,
        pool: [
            { id: 56,  name: '망키' },   { id: 57,  name: '성원숭' },
            { id: 67,  name: '근육몬' }, { id: 236, name: '배루키' },
            { id: 237, name: '카포에라' }, { id: 296, name: '마크탕' }, { id: 286, name: '버섯모' }, { id: 297, name: '하리뭉' }, { id: 447, name: '리오르' }, { id: 538, name: '던지미' }, { id: 539, name: '타격귀' }, { id: 620, name: '비조도' } ]
    },
    legend: {
        name: '전설의 제단', bg: 'bg-legend', hits: 3, lv: [50, 60], tier: 5,
        pool: [
            { id: 480, name: '유크시' },   { id: 481, name: '엠라이트' },
            { id: 482, name: '아그놈' },   { id: 251, name: '세레비' },
            { id: 385, name: '지라치' }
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

// ════ 듣기 (브라우저 내장 음성) ════
function speak(text) {
    try {
        if (!window.speechSynthesis) return;
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'en-US';
        u.rate = 0.8;
        speechSynthesis.speak(u);
    } catch (e) {}
}
function speakCurrent() {
    if (game.currentQ && game.currentQ.tts) speak(game.currentQ.tts);
}

// ════ 국어 콘텐츠 (초등 3~4학년군 교육과정 기준) ════
// 모든 문제: { type:'mc'|'input', cat, text, answer, choices?/placeholder?, hint, principle, solution, steps? }

// ── MC/입력 빌더 ──
const sampleN = (arr, n) => shuffle(arr.slice()).slice(0, n);
function mcq(cat, text, answer, distractors, extra) {
    const ds = [];
    for (const d of distractors) { if (d !== answer && !ds.includes(d)) ds.push(d); }
    return Object.assign({ type: 'mc', cat, text, answer, choices: shuffle([answer, ...ds]) }, extra || {});
}
function inq(cat, text, answer, extra) {
    return Object.assign({ type: 'input', cat, text, answer, placeholder: (extra && extra.ph) || '답을 쓰세요' }, extra || {});
}

// ══════════ 1단계: 낱말의 숲 (반대말·비슷한 말·흉내 내는 말·낱말 뜻) ══════════
const ANTO = [
    ['크다','작다'],['높다','낮다'],['길다','짧다'],['빠르다','느리다'],
    ['무겁다','가볍다'],['많다','적다'],['넓다','좁다'],['깊다','얕다'],
    ['두껍다','얇다'],['밝다','어둡다'],['뜨겁다','차갑다'],['기쁘다','슬프다'],
    ['가깝다','멀다'],['쉽다','어렵다'],['부지런하다','게으르다'],['시끄럽다','조용하다'],
    ['열다','닫다'],['사다','팔다'],['웃다','울다'],['앉다','서다'],
    ['오다','가다'],['이기다','지다'],['올라가다','내려가다'],['주다','받다'],
    ['묻다','대답하다'],['모으다','흩다'],['시작하다','끝나다'],['잊다','기억하다'],
    ['늘다','줄다'],['새롭다','낡다']
];
const CONFUSE = [['작다','적다'],['얇다','얕다']]; // 헷갈리는 낱말은 보기에서 함께 내지 않기

const SYN = [
    { w:'예쁘다', a:'아름답다', d:['더럽다','시끄럽다','무겁다'] },
    { w:'기쁘다', a:'즐겁다', d:['슬프다','졸리다','차갑다'] },
    { w:'무섭다', a:'두렵다', d:['반갑다','즐겁다','가볍다'] },
    { w:'똑똑하다', a:'영리하다', d:['게으르다','무겁다','조용하다'] },
    { w:'친절하다', a:'상냥하다', d:['사납다','어둡다','빠르다'] },
    { w:'끝나다', a:'마치다', d:['시작하다','떠나다','멈추다'] },
    { w:'돕다', a:'거들다', d:['다투다','막다','버리다'] },
    { w:'말하다', a:'이야기하다', d:['듣다','웃다','달리다'] },
    { w:'참다', a:'견디다', d:['포기하다','울다','웃다'] },
    { w:'깨끗하다', a:'말끔하다', d:['지저분하다','복잡하다','시끄럽다'] },
    { w:'갑자기', a:'별안간', d:['천천히','가끔','드디어'] },
    { w:'바라다', a:'원하다', d:['미루다','잊다','버리다'] },
    { w:'빠르다', a:'날쌔다', d:['느리다','무겁다','둔하다'] },
    { w:'고치다', a:'수리하다', d:['망가뜨리다','버리다','감추다'] },
    { w:'전부', a:'모두', d:['조금','반쯤','거의'] },
    { w:'매우', a:'몹시', d:['약간','가끔','거의'] },
    { w:'용감하다', a:'씩씩하다', d:['소심하다','느리다','조용하다'] },
    { w:'보다', a:'바라보다', d:['듣다','달리다','숨다'] },
    { w:'슬프다', a:'서글프다', d:['기쁘다','즐겁다','반갑다'] },
    { w:'소중하다', a:'귀하다', d:['흔하다','버리다','시끄럽다'] },
    { w:'쓸쓸하다', a:'외롭다', d:['즐겁다','반갑다','시끄럽다'] },
    { w:'이상하다', a:'괴상하다', d:['보통이다','익숙하다','착하다'] }
];

const MIMETIC = [
    { m:'멍멍', t:'개가 짖는 소리', kind:'sound' },
    { m:'야옹', t:'고양이가 우는 소리', kind:'sound' },
    { m:'짹짹', t:'참새가 우는 소리', kind:'sound' },
    { m:'꿀꿀', t:'돼지가 내는 소리', kind:'sound' },
    { m:'음매', t:'소가 우는 소리', kind:'sound' },
    { m:'개굴개굴', t:'개구리가 우는 소리', kind:'sound' },
    { m:'졸졸', t:'시냇물이 흐르는 소리', kind:'sound' },
    { m:'쨍그랑', t:'그릇이 깨지는 소리', kind:'sound' },
    { m:'똑똑', t:'문을 두드리는 소리', kind:'sound' },
    { m:'깡충깡충', t:'토끼가 뛰는 모양', kind:'shape' },
    { m:'아장아장', t:'아기가 걷는 모양', kind:'shape' },
    { m:'엉금엉금', t:'거북이 기어가는 모양', kind:'shape' },
    { m:'살금살금', t:'몰래 조심조심 걷는 모양', kind:'shape' },
    { m:'데굴데굴', t:'무엇이 굴러가는 모양', kind:'shape' },
    { m:'반짝반짝', t:'별이 빛나는 모양', kind:'shape' },
    { m:'뒤뚱뒤뚱', t:'오리가 걷는 모양', kind:'shape' },
    { m:'팔짝팔짝', t:'물고기나 개구리가 뛰어오르는 모양', kind:'shape' },
    { m:'쿵쿵', t:'무거운 것이 바닥에 부딪히는 소리', kind:'sound' },
    { m:'찰랑찰랑', t:'물이 가볍게 흔들리는 모양', kind:'shape' },
    { m:'두근두근', t:'가슴이 설레거나 긴장될 때 뛰는 모양', kind:'shape' }
];

const WORDDEF = [
    { w:'으뜸', d:'여럿 가운데 가장 뛰어난 것' },
    { w:'메아리', d:'산에서 소리가 되울려 오는 것' },
    { w:'노을', d:'해 질 무렵 하늘이 붉게 물드는 것' },
    { w:'이슬', d:'풀잎에 맺힌 작은 물방울' },
    { w:'단짝', d:'서로 매우 친한 친구' },
    { w:'텃밭', d:'집 가까이에 있는 작은 밭' },
    { w:'부리', d:'새의 입' },
    { w:'그림자', d:'빛을 가려 생기는 검은 모양' },
    { w:'한가위', d:'추석을 달리 이르는 말' },
    { w:'발자국', d:'발을 디딘 자리에 남은 자국' },
    { w:'다짐', d:'굳게 마음먹어 약속하는 것' },
    { w:'어깨동무', d:'서로 어깨를 끼고 친하게 지내는 것' },
    { w:'샛별', d:'새벽에 동쪽 하늘에 보이는 금성' },
    { w:'물결', d:'바람이나 움직임으로 물이 흔들리는 것' },
    { w:'솜씨', d:'일을 잘 해내는 재주나 능력' },
    { w:'나들이', d:'집을 떠나 가까운 곳으로 잠깐 다녀오는 것' }
];

function tier1() {
    const r = Math.random();
    if (r < 0.3) {
        const [w, o] = pick(ANTO);
        const conf = (CONFUSE.find(g => g.includes(o)) || []);
        const pool = ANTO.map(p => p[1]).filter(x => x !== o && x !== w && !conf.includes(x));
        return mcq('word', `‘<b>${w}</b>’의 <b>반대말</b>은?`, o, sampleN(pool, 3), {
            hint: `뜻이 정반대인 낱말을 찾아봐!`,
            principle: `반대말은 뜻이 서로 맞서는 낱말이야. ‘${w}’ ↔ ‘${o}’처럼 짝을 지어 외우면 오래 기억돼!`,
            solution: `${w} ↔ <b>${o}</b>` });
    } else if (r < 0.55) {
        const s = pick(SYN);
        return mcq('word', `‘<b>${s.w}</b>’와(과) <b>뜻이 비슷한 말</b>은?`, s.a, s.d, {
            hint: `‘${s.w}’와 바꿔 써도 말이 되는 낱말을 찾아봐!`,
            principle: `비슷한 말은 뜻이 거의 같아서 서로 바꿔 쓸 수 있어. ‘${s.w}’ = ‘${s.a}’`,
            solution: `${s.w} ≒ <b>${s.a}</b>` });
    } else if (r < 0.8) {
        const x = pick(MIMETIC);
        if (Math.random() < 0.6) {
            const pool = MIMETIC.filter(y => y.m !== x.m).map(y => y.m);
            return mcq('word', `‘${x.t}’을(를) 흉내 낸 말은?`, x.m, sampleN(pool, 3), {
                hint: `소리나 모양을 떠올려 봐! ${x.t}.`,
                principle: `소리를 흉내 낸 말은 <b>의성어</b>(멍멍, 졸졸), 모양을 흉내 낸 말은 <b>의태어</b>(깡충깡충, 반짝반짝)야.`,
                solution: `${x.t} → <b>${x.m}</b>` });
        } else {
            const ans = x.kind === 'sound' ? '의성어' : '의태어';
            return mcq('word', `‘<b>${x.m}</b>’처럼 ${x.kind === 'sound' ? '소리' : '모양'}를 흉내 낸 말을 무엇이라 할까?`,
                ans, ['의성어', '의태어', '꾸밈말', '높임말'], {
                hint: `‘${x.m}’은 ${x.t}! ${x.kind === 'sound' ? '소리' : '모양'}를 흉내 냈어.`,
                principle: `<b>의성어</b>는 소리 흉내(멍멍·짹짹), <b>의태어</b>는 모양 흉내(깡충깡충·살금살금)!`,
                solution: `${x.m} = ${x.kind === 'sound' ? '소리' : '모양'} 흉내 → <b>${ans}</b>` });
        }
    } else {
        const x = pick(WORDDEF);
        const pool = WORDDEF.filter(y => y.w !== x.w).map(y => y.w);
        return mcq('word', `다음 뜻에 알맞은 낱말은?<br>‘<b>${x.d}</b>’`, x.w, sampleN(pool, 3), {
            hint: `뜻을 천천히 읽고 떠오르는 낱말을 골라 봐!`,
            principle: `낱말의 뜻을 정확히 알면 글을 읽을 때 훨씬 잘 이해돼. 새 낱말은 뜻과 함께 외우자!`,
            solution: `${x.d} → <b>${x.w}</b>` });
    }
}

// ══════════ 2단계: 맞춤법 동굴 (헷갈리는 맞춤법) ══════════
// 보기를 직접 만들어 정확성 보장 (a=정답 표기, d=틀린 표기들)
const SPELL_MC = [
    { ctx:`이건 정말 ___. (해도 좋다)`, a:'돼요', d:['되요'], pr:`<b>돼 = 되어</b>! ‘되어요’를 줄이면 ‘돼요’. ‘하면 안 돼(되어)’도 마찬가지야.` },
    { ctx:`그렇게 하면 안 ___. (금지)`, a:'돼', d:['되'], pr:`‘안 되어’를 줄이면 <b>안 돼</b>! ‘되’로 끝나면 어색해.` },
    { ctx:`숙제를 ___ 했어. (아직 못 한 상태)`, a:'안', d:['않'], pr:`<b>안</b>은 ‘아니’(숙제를 안 했다=아니 했다). <b>않</b>은 ‘하지 않다’처럼 써!` },
    { ctx:`가지 ___을래. (~하지 ___다)`, a:'않', d:['안'], pr:`‘하지 <b>않</b>다’는 한 낱말! ‘아니’로 바꿔지면 ‘안’, 아니면 ‘않’.` },
    { ctx:`손가락으로 칠판을 ___. (방향을 보이다)`, a:'가리키다', d:['가르키다','가르치다'], pr:`<b>가리키다</b>=방향을 보임, <b>가르치다</b>=공부를 알려 줌!` },
    { ctx:`선생님이 수학을 ___. (알려 주다)`, a:'가르치다', d:['가르키다','가리키다'], pr:`<b>가르치다</b>=알려 주다, <b>가리키다</b>=손으로 가리키다!` },
    { ctx:`내 생각은 너와 ___. (같지 않다)`, a:'달라', d:['틀려'], pr:`<b>다르다</b>=같지 않다, <b>틀리다</b>=답이 맞지 않다! 생각은 ‘다른’ 거야.` },
    { ctx:`이 답은 ___. (정답이 아니다)`, a:'틀려', d:['달라'], pr:`정답이 아닐 땐 <b>틀리다</b>! 비교해서 같지 않을 땐 <b>다르다</b>.` },
    { ctx:`이거 이제 ___! (어찌하면 좋을지)`, a:'어떡해', d:['어떻해','어떻게'], pr:`<b>어떡해</b>=‘어떻게 해’의 준말(혼잣말). <b>어떻게</b>=방법을 물을 때!` },
    { ctx:`이 문제를 ___ 풀까? (방법)`, a:'어떻게', d:['어떡해','어떻해'], pr:`방법을 물을 땐 <b>어떻게</b>! ‘어떡해’는 ‘어떻게 해’의 준말이야.` },
    { ctx:`친구를 도와주지 ___. (형편이 안 돼서)`, a:'못해', d:['몯해','모태'], pr:`'-지 못하다'는 붙여 써서 <b>못해</b>! '몯해·모태'는 잘못된 표기야.` },
    { ctx:`이 약은 직접 ___야 해. (맡아서 관리)`, a:'맡아야', d:['맞아야','마타야'], pr:`책임지고 관리할 땐 <b>맡다</b>! '맞다'는 정답이거나 때림을 당하는 것.` },
    { ctx:`아침 일찍 ___. (잠에서 깨다, 기본형)`, a:'일어나다', d:['이러나다','인나다'], pr:`잠에서 깨는 것은 <b>일어나다</b>! '이러나다·인나다'는 잘못된 말이야.` },
    { ctx:`밖이 ___ 추워. (생각보다 많이)`, a:'꽤', d:['괘','꿰'], pr:`예상보다 많이를 뜻할 땐 <b>꽤</b>! '괘·꿰'로 쓰면 틀려.` }
];
// 입력형: 뜻/상황을 주고 바른 표기를 쓰게 함 (모두 한 낱말)
const SPELL_IN = [
    { ctx:`오늘이 ___이야? (날짜를 묻는 바른 말)`, a:'며칠', wrong:'몇일', pr:`날짜는 언제나 <b>며칠</b>! ‘몇일’은 없는 말이야.` },
    { ctx:`밥 먹은 그릇을 씻는 일을 ___라고 해. (바른 말)`, a:'설거지', wrong:'설겆이', pr:`<b>설거지</b>가 바른 말! ‘설겆이’가 아니야.` },
    { ctx:`개가 큰 소리로 ___. (소리를 내다, 기본형)`, a:'짖다', wrong:'짓다', pr:`개가 소리 내는 건 <b>짖다</b>, 집·밥을 만드는 건 <b>짓다</b>!` },
    { ctx:`방을 ___ 청소했어. (티 없이 깨끗하게, 바른 말)`, a:'깨끗이', wrong:'깨끗히', pr:`<b>깨끗이</b>가 바른 말! 발음은 [깨끄시].` },
    { ctx:`참 ___ 만났네. (오래간만에, 바른 말)`, a:'오랜만에', wrong:'오랫만에', pr:`<b>오랜만에</b>가 바른 말(오래간만의 준말)! 단, ‘오랫동안’은 ㅅ받침이야.` },
    { ctx:`연극에서 내가 맡은 ___. (배역, 바른 말)`, a:'역할', wrong:'역활', pr:`<b>역할</b>이 바른 말! ‘역활’이 아니야.` },
    { ctx:`편지를 우체통에 ___. (보내다, 기본형)`, a:'부치다', wrong:'붙이다', pr:`편지를 보낼 땐 <b>부치다</b>, 풀로 붙일 땐 <b>붙이다</b>!` },
    { ctx:`감기가 빨리 ___. (병이 다 나아 좋아지다, 기본형)`, a:'낫다', wrong:'낮다', pr:`병이 나아지는 건 <b>낫다</b>, 높이가 낮은 건 <b>낮다</b>, 아기를 낳는 건 <b>낳다</b>! (셋 다 소리가 비슷해 주의!)` },
    { ctx:`책가방을 ___ 내려놓았어. (살그머니)`, a:'살며시', wrong:'살며히', pr:`<b>살며시</b>가 바른 말! '살며히'는 없는 말이야.` },
    { ctx:`양말이 두 ___야. (신발·양말 세는 단위)`, a:'켤레', wrong:'켤례', pr:`신발·양말을 세는 말은 <b>켤레</b>! '켤례'가 아니야.` },
    { ctx:`그 걱정이 깨끗이 ___. (없어지다)`, a:'없어졌어', wrong:'업어졌어', pr:`없어지다는 <b>없어졌어</b>! '업어졌어'는 '업다(들어올리다)'와 혼동한 잘못된 말이야.` },
    { ctx:`엄마가 케이크를 ___. (열로 익히다, 기본형)`, a:'굽다', wrong:'굽히다', pr:`빵·고기를 열로 익힐 때는 <b>굽다</b>! '굽히다'는 몸을 구부리게 하다는 뜻이야.` }
];

function tier2() {
    const r = Math.random();
    if (r < 0.55) {
        const x = pick(SPELL_MC);
        return mcq('spell', `빈칸에 <b>바르게 쓴 말</b>을 고르세요.<br>${x.ctx}`, x.a, x.d, {
            hint: `소리 내 읽으며 어느 쪽이 맞는지 생각해 봐!`,
            principle: x.pr,
            solution: `바른 말: <b>${x.a}</b>` });
    } else {
        const x = pick(SPELL_IN);
        return inq('spell', `맞춤법! ${x.ctx}<br><span style="font-size:0.85rem;color:#888;">(‘${x.wrong}’ 아님 주의!)</span>`, x.a, {
            ph: '바르게 쓰세요',
            hint: `‘${x.wrong}’은 틀린 말이야. 바르게 써 보자!`,
            principle: x.pr,
            solution: `바른 말: <b>${x.a}</b> (‘${x.wrong}’ ✗)` });
    }
}

// ══════════ 3단계: 높임말 둥지 (높임말·문장 성분·이어 주는 말) ══════════
const HONOR = [
    ['밥','진지'],['나이','연세'],['이름','성함'],['집','댁'],['말','말씀'],
    ['생일','생신'],['먹다','드시다'],['자다','주무시다'],['있다','계시다'],['아프다','편찮으시다']
];
const SENT_PARTS = [
    { s:'강아지가 밥을 먹는다', 주어:'강아지가', 목적어:'밥을', 서술어:'먹는다' },
    { s:'누나가 책을 읽는다', 주어:'누나가', 목적어:'책을', 서술어:'읽는다' },
    { s:'동생이 우유를 마신다', 주어:'동생이', 목적어:'우유를', 서술어:'마신다' },
    { s:'친구가 노래를 부른다', 주어:'친구가', 목적어:'노래를', 서술어:'부른다' },
    { s:'아빠가 신문을 본다', 주어:'아빠가', 목적어:'신문을', 서술어:'본다' },
    { s:'고양이가 생선을 먹는다', 주어:'고양이가', 목적어:'생선을', 서술어:'먹는다' },
    { s:'학생들이 운동장을 달린다', 주어:'학생들이', 목적어:'운동장을', 서술어:'달린다' }
];
const CONNECT = [
    { q:'비가 내렸다. ___ 길이 미끄러웠다.', a:'그래서', d:['그러나','왜냐하면','하지만'], why:'앞 일 때문에 뒤 일이 생겼으니 <b>그래서</b>(원인→결과)!' },
    { q:'열심히 공부했다. ___ 시험을 잘 봤다.', a:'그래서', d:['그러나','하지만','왜냐하면'], why:'노력의 결과니까 <b>그래서</b>!' },
    { q:'동생은 키가 작다. ___ 힘은 세다.', a:'하지만', d:['그래서','그리고','왜냐하면'], why:'앞뒤 내용이 반대라서 <b>하지만</b>(반대 이어주기)!' },
    { q:'나는 사과를 좋아한다. ___ 바나나도 좋아한다.', a:'그리고', d:['그러나','그래서','하지만'], why:'비슷한 내용을 더하니까 <b>그리고</b>!' },
    { q:'우산을 챙겼다. ___ 비가 올 것 같았기 때문이다.', a:'왜냐하면', d:['그래서','그리고','하지만'], why:'뒤에 까닭이 나오니까 <b>왜냐하면</b>(결과→원인)!' },
    { q:'날씨가 추웠다. ___ 두꺼운 옷을 입었다.', a:'그래서', d:['그러나','왜냐하면','하지만'], why:'추워서 옷을 입었으니 <b>그래서</b>!' }
];

function tier3() {
    const r = Math.random();
    if (r < 0.38) {
        const [p, h] = pick(HONOR);
        const pool = HONOR.map(x => x[1]).filter(x => x !== h);
        return mcq('honor', `‘<b>${p}</b>’의 <b>높임말</b>은?`, h, sampleN(pool, 3), {
            hint: `웃어른께 쓰는 공손한 말을 떠올려 봐!`,
            principle: `웃어른께는 높임말을 써. 밥→진지, 나이→연세, 이름→성함, 집→댁, 먹다→드시다처럼!`,
            solution: `${p} → <b>${h}</b>` });
    } else if (r < 0.7) {
        const x = pick(SENT_PARTS);
        const role = pick(['주어', '목적어', '서술어']);
        const roleHint = role === '주어' ? '누가/무엇이' : role === '목적어' ? '무엇을' : '어찌하다/어떠하다';
        const extra = pick(['아주', '빠르게', '천천히', '매우']);
        return mcq('honor', `다음 문장에서 <b>${role}</b>(${roleHint})를 찾으세요.<br>‘<b>${x.s}</b>’`,
            x[role], [x.주어, x.목적어, x.서술어, extra].filter(c => c !== x[role]).slice(0, 3), {
            hint: `${role}는 ‘${roleHint}’에 해당하는 말이야!`,
            principle: `<b>주어</b>(누가/무엇이) + <b>목적어</b>(무엇을) + <b>서술어</b>(어찌하다)로 문장이 이루어져.`,
            solution: `${x.s} → ${role}: <b>${x[role]}</b>`,
            steps: [
                { text:`①단계 — ‘${x.s}’에서 <b>주어</b>(누가)는?`, answer:x.주어, placeholder:'주어', hint:`‘누가/무엇이’에 해당!` },
                { text:`②단계 — <b>목적어</b>(무엇을)는?`, answer:x.목적어, placeholder:'목적어', hint:`‘무엇을’에 해당!` },
                { text:`③단계 — <b>서술어</b>(어찌하다)는?`, answer:x.서술어, placeholder:'서술어', hint:`‘어찌하다/어떠하다’에 해당!` }
            ] });
    } else {
        const x = pick(CONNECT);
        return mcq('honor', `빈칸에 알맞은 <b>이어 주는 말</b>은?<br>‘${x.q}’`, x.a, x.d, {
            hint: `앞뒤 문장이 어떤 관계인지 살펴봐! (더하기? 반대? 원인? 결과?)`,
            principle: `이어 주는 말: <b>그리고</b>(더함) · <b>하지만/그러나</b>(반대) · <b>그래서</b>(결과) · <b>왜냐하면</b>(까닭)`,
            solution: `${x.why}` });
    }
}

// ══════════ 4단계: 문장의 도장 (문장 부호·품사·꾸며 주는 말·띄어쓰기) ══════════
const PUNCT = [
    { q:`묻는 문장의 끝에 쓰는 부호는?`, a:'물음표 ?', d:['마침표 .','느낌표 !','쉼표 ,'], why:`묻는 문장 끝에는 <b>물음표(?)</b>!` },
    { q:`설명하는 보통 문장의 끝에 쓰는 부호는?`, a:'마침표 .', d:['물음표 ?','느낌표 !','쉼표 ,'], why:`평범한 문장 끝에는 <b>마침표(.)</b>!` },
    { q:`놀라거나 기쁜 마음을 나타낼 때 쓰는 부호는?`, a:'느낌표 !', d:['마침표 .','물음표 ?','쉼표 ,'], why:`느낌·놀람을 나타낼 땐 <b>느낌표(!)</b>!` },
    { q:`‘사과, 배, 감’처럼 여러 가지를 늘어놓을 때 사이에 쓰는 부호는?`, a:'쉼표 ,', d:['마침표 .','물음표 ?','느낌표 !'], why:`낱말을 나열할 땐 <b>쉼표(,)</b>!` },
    { q:`‘너 지금 어디 가니’ 끝에 알맞은 부호는?`, a:'물음표 ?', d:['마침표 .','느낌표 !','쉼표 ,'], why:`묻는 문장이니까 <b>물음표(?)</b>!` },
    { q:`‘와, 정말 멋지다’ 끝에 알맞은 부호는?`, a:'느낌표 !', d:['마침표 .','물음표 ?','쉼표 ,'], why:`감탄하는 문장이니까 <b>느낌표(!)</b>!` }
];
const POS = [
    { w:'학교', t:'이름' }, { w:'친구', t:'이름' }, { w:'사과', t:'이름' }, { w:'강아지', t:'이름' }, { w:'하늘', t:'이름' }, { w:'연필', t:'이름' },
    { w:'달리다', t:'움직임' }, { w:'먹다', t:'움직임' }, { w:'읽다', t:'움직임' }, { w:'웃다', t:'움직임' }, { w:'마시다', t:'움직임' }, { w:'날다', t:'움직임' },
    { w:'예쁘다', t:'성질·상태' }, { w:'크다', t:'성질·상태' }, { w:'빠르다', t:'성질·상태' }, { w:'착하다', t:'성질·상태' }, { w:'노랗다', t:'성질·상태' }, { w:'즐겁다', t:'성질·상태' }
];
const POS_LABEL = { '이름':'이름을 나타내는 말', '움직임':'움직임을 나타내는 말', '성질·상태':'성질·상태를 나타내는 말' };
const MODIFIER = [
    { s:'하얀 눈이 내린다.', a:'하얀', d:['눈이','내린다'] },
    { s:'토끼가 빠르게 달린다.', a:'빠르게', d:['토끼가','달린다'] },
    { s:'예쁜 꽃이 피었다.', a:'예쁜', d:['꽃이','피었다'] },
    { s:'아기가 방긋 웃는다.', a:'방긋', d:['아기가','웃는다'] },
    { s:'커다란 풍선이 떠올랐다.', a:'커다란', d:['풍선이','떠올랐다'] }
];
const SPACING = [
    { a:'나는 학교에 간다.', d:['나는학교에간다.','나 는학교에 간다.','나는학교 에간다.'] },
    { a:'우리 집 강아지', d:['우리집강아지','우리집 강아지','우리 집강아지'] },
    { a:'나는 책을 읽는다.', d:['나는책을읽는다.','나는 책을읽는다.','나 는 책을 읽는다.'] },
    { a:'예쁜 꽃이 피었다.', d:['예쁜꽃이피었다.','예쁜꽃이 피었다.','예쁜 꽃이피었다.'] }
];

function tier4() {
    const r = Math.random();
    if (r < 0.3) {
        const x = pick(PUNCT);
        return mcq('sent', `${x.q}`, x.a, x.d, {
            hint: `문장의 끝맺음이나 마음을 생각해 봐!`,
            principle: `<b>마침표(.)</b> 설명 · <b>물음표(?)</b> 질문 · <b>느낌표(!)</b> 감탄 · <b>쉼표(,)</b> 나열`,
            solution: `${x.why}` });
    } else if (r < 0.58) {
        const x = pick(POS);
        if (Math.random() < 0.5) {
            const target = pick(['이름', '움직임', '성질·상태']);
            const ans = pick(POS.filter(p => p.t === target)).w;
            const dpool = POS.filter(p => p.t !== target).map(p => p.w);
            return mcq('sent', `다음 중 <b>${POS_LABEL[target]}</b>은?`, ans, sampleN(dpool, 3), {
                hint: `${target === '이름' ? '사물·사람의 이름' : target === '움직임' ? '움직임·행동(~다)' : '성질이나 상태(어떠하다)'}를 나타내는 말을 찾아!`,
                principle: `<b>이름을 나타내는 말</b>(학교·친구) · <b>움직임을 나타내는 말</b>(달리다·먹다) · <b>성질·상태를 나타내는 말</b>(예쁘다·크다)`,
                solution: `${POS_LABEL[target]} → <b>${ans}</b>` });
        } else {
            return mcq('sent', `‘<b>${x.w}</b>’은(는) 무엇을 나타내는 말일까?`, POS_LABEL[x.t],
                Object.values(POS_LABEL).filter(v => v !== POS_LABEL[x.t]), {
                hint: `‘${x.w}’이(가) 이름인지, 움직임인지, 성질·상태인지 생각해 봐!`,
                principle: `이름(사람·사물) / 움직임(행동) / 성질·상태(어떠하다)로 낱말을 나눌 수 있어.`,
                solution: `${x.w} → <b>${POS_LABEL[x.t]}</b>` });
        }
    } else if (r < 0.8) {
        const x = pick(MODIFIER);
        return mcq('sent', `다음 문장에서 <b>꾸며 주는 말</b>을 찾으세요.<br>‘<b>${x.s}</b>’`, x.a, x.d, {
            hint: `바로 뒤의 말을 더 자세히 꾸며 주는 말을 찾아!`,
            principle: `<b>꾸며 주는 말</b>은 뒤의 말을 자세하게 해 줘. ‘하얀 눈’에서 ‘하얀’이 ‘눈’을 꾸며!`,
            solution: `‘${x.s}’ → 꾸며 주는 말: <b>${x.a}</b>` });
    } else {
        const x = pick(SPACING);
        return mcq('sent', `<b>띄어쓰기가 바른</b> 것은?`, x.a, x.d, {
            hint: `낱말과 낱말 사이는 띄어 써! 너무 붙거나 너무 떨어지지 않았는지 봐.`,
            principle: `낱말끼리는 띄어 쓰는 것이 기본이야. ‘나는 학교에 간다.’처럼!`,
            solution: `바른 띄어쓰기: <b>${x.a}</b>` });
    }
}

// ══════════ 5단계: 속담의 제단 (속담·관용어·상황 적용) ══════════
const PROVERB = [
    { p:'티끌 모아 태산', m:'아무리 작은 것도 모으면 큰 것이 된다' },
    { p:'백지장도 맞들면 낫다', m:'쉬운 일도 서로 힘을 합치면 더 쉽다' },
    { p:'소 잃고 외양간 고친다', m:'일이 잘못된 뒤에야 뒤늦게 손을 쓴다' },
    { p:'우물 안 개구리', m:'넓은 세상을 알지 못하는 사람' },
    { p:'등잔 밑이 어둡다', m:'가까이 있는 것을 오히려 잘 알지 못한다' },
    { p:'발 없는 말이 천 리 간다', m:'말은 빠르게 퍼지니 말조심해야 한다' },
    { p:'천 리 길도 한 걸음부터', m:'큰일도 작은 일부터 시작해야 한다' },
    { p:'바늘 도둑이 소도둑 된다', m:'작은 나쁜 버릇이 큰 잘못이 된다' },
    { p:'원숭이도 나무에서 떨어진다', m:'아무리 잘하는 사람도 실수할 때가 있다' },
    { p:'세 살 버릇 여든까지 간다', m:'어릴 때 든 버릇은 늙어서도 고치기 어렵다' },
    { p:'빈 수레가 요란하다', m:'잘 알지 못하는 사람이 더 시끄럽게 떠든다' },
    { p:'가는 말이 고와야 오는 말이 곱다', m:'내가 남에게 좋게 말해야 남도 나에게 좋게 한다' },
    { p:'공든 탑이 무너지랴', m:'정성을 다한 일은 헛되지 않는다' },
    { p:'호랑이도 제 말 하면 온다', m:'마침 이야기하던 사람이 나타난다' },
    { p:'낮말은 새가 듣고 밤말은 쥐가 듣는다', m:'아무도 없는 데서 한 말도 남에게 전해지니 말조심해야 한다' },
    { p:'콩 심은 데 콩 나고 팥 심은 데 팥 난다', m:'원인에 맞는 결과가 생긴다' },
    { p:'가재는 게 편이다', m:'비슷한 처지에 있는 사람끼리 서로 편을 든다' },
    { p:'배보다 배꼽이 더 크다', m:'주된 것보다 딸린 것이 더 크거나 많다' }
];
const IDIOM = [
    { i:'발이 넓다', m:'아는 사람이 많다' },
    { i:'손이 크다', m:'씀씀이가 커서 넉넉하게 마련한다' },
    { i:'입이 무겁다', m:'비밀을 잘 지킨다' },
    { i:'귀가 얇다', m:'남의 말을 쉽게 잘 믿는다' },
    { i:'발 벗고 나서다', m:'어떤 일에 적극적으로 나선다' },
    { i:'어깨가 으쓱하다', m:'뿌듯하고 자랑스럽다' },
    { i:'간이 콩알만 해지다', m:'몹시 겁이 난다' },
    { i:'손꼽아 기다리다', m:'무엇을 몹시 기다린다' },
    { i:'머리를 맞대다', m:'여럿이 모여 함께 의논한다' },
    { i:'코가 납작해지다', m:'창피를 당해 기가 죽는다' },
    { i:'시치미를 떼다', m:'알면서도 모르는 척한다' },
    { i:'눈이 높다', m:'무엇을 고르는 기준이 높다' },
    { i:'발등에 불이 떨어지다', m:'급한 일이 닥쳐 서둘러야 한다' },
    { i:'손을 씻다', m:'이제까지 하던 나쁜 짓을 그만두다' },
    { i:'귀에 못이 박히다', m:'같은 말을 너무 여러 번 들어 지겹다' },
    { i:'마음을 먹다', m:'어떤 것을 하려고 굳게 결심하다' }
];
const APPLY = [
    { q:'친구와 힘을 합쳐 무거운 짐을 들었더니 훨씬 쉬웠어요.', a:'백지장도 맞들면 낫다' },
    { q:'매일 조금씩 용돈을 모았더니 어느새 큰돈이 되었어요.', a:'티끌 모아 태산' },
    { q:'물건을 잃어버리고 나서야 자물쇠를 채웠어요.', a:'소 잃고 외양간 고친다' },
    { q:'수영을 잘하는 형이 얕은 물에서 미끄러졌어요.', a:'원숭이도 나무에서 떨어진다' },
    { q:'좁은 우물만 알던 개구리가 넓은 바다를 보고 놀랐어요.', a:'우물 안 개구리' },
    { q:'아무도 없는 곳에서 한 말이 어느새 온 동네에 퍼졌어요.', a:'발 없는 말이 천 리 간다' }
];

function tier5() {
    const r = Math.random();
    if (r < 0.4) {
        const x = pick(PROVERB);
        if (Math.random() < 0.5) {
            const pool = PROVERB.filter(y => y.p !== x.p).map(y => y.m);
            return mcq('idiom', `<b>속담</b> ‘${x.p}’의 뜻으로 알맞은 것은?`, x.m, sampleN(pool, 3), {
                hint: `속담을 천천히 읽고 어떤 상황에 쓰는 말일지 생각해 봐!`,
                principle: `속담은 조상들의 지혜가 담긴 짧은 말이야. 뜻과 함께 기억하면 글을 더 잘 이해할 수 있어.`,
                solution: `${x.p} → <b>${x.m}</b>` });
        } else {
            const pool = PROVERB.filter(y => y.p !== x.p).map(y => y.p);
            return mcq('idiom', `‘<b>${x.m}</b>’이라는 뜻의 <b>속담</b>은?`, x.p, sampleN(pool, 3), {
                hint: `뜻에 어울리는 속담을 골라 봐!`,
                principle: `속담은 뜻과 짝지어 외우면 좋아. ‘${x.m}’ = ${x.p}`,
                solution: `${x.m} → <b>${x.p}</b>` });
        }
    } else if (r < 0.78) {
        const x = pick(IDIOM);
        const pool = IDIOM.filter(y => y.i !== x.i).map(y => y.m);
        return mcq('idiom', `<b>관용어</b> ‘${x.i}’의 뜻은?`, x.m, sampleN(pool, 3), {
            hint: `낱말 그대로의 뜻이 아니라 굳어진 특별한 뜻이 있어!`,
            principle: `관용어는 낱말이 합쳐져 새로운 뜻이 된 표현이야. ‘발이 넓다’=아는 사람이 많다처럼!`,
            solution: `${x.i} → <b>${x.m}</b>` });
    } else {
        const x = pick(APPLY);
        const pool = PROVERB.map(y => y.p).filter(p => p !== x.a);
        return mcq('idiom', `다음 상황에 어울리는 <b>속담</b>은?<br>‘${x.q}’`, x.a, sampleN(pool, 3), {
            hint: `상황의 핵심을 한 문장으로 정리하면 어울리는 속담이 보여!`,
            principle: `속담은 ‘상황’에 딱 맞게 쓸 줄 알아야 진짜 아는 거야. 비슷한 상황을 떠올려 보자!`,
            solution: `이 상황 → <b>${x.a}</b>` });
    }
}

// ══════════ 독해(읽기) — 중심 생각 [4국02-02] · 사실과 의견 [4국02-04] ══════════
const READING = [
    { p:['우리는 쓰레기를 줄여야 합니다.','종이는 모아서 재활용하고 물건은 아껴 써야 합니다.','작은 실천이 깨끗한 지구를 만듭니다.'], c:0,
      detail:{ q:'이 글에서 권하는 행동으로 알맞은 것은?', a:'종이를 모아 재활용하기', d:['쓰레기를 많이 버리기','물건을 함부로 쓰기'] } },
    { p:['책은 우리에게 많은 것을 줍니다.','책을 읽으면 새로운 지식을 얻습니다.','상상력도 풍부해집니다.'], c:0,
      detail:{ q:'책을 읽으면 풍부해진다고 한 것은?', a:'상상력', d:['키','시력'] } },
    { p:['꾸준한 운동은 건강에 좋습니다.','운동을 하면 몸이 튼튼해집니다.','기분도 한결 좋아집니다.'], c:0,
      detail:{ q:'운동을 하면 좋아진다고 글에 나온 것은?', a:'기분', d:['성적','시력'] } },
    { p:['강낭콩은 알맞은 조건이 갖춰지면 잘 자랍니다.','따뜻한 곳에 두고 물을 주면 며칠 뒤에 싹이 틉니다.','시간이 지나면 줄기가 길어지고 잎도 넓어집니다.'], c:0,
      detail:{ q:'강낭콩에 물을 주면 며칠 뒤에 트는 것은?', a:'싹', d:['꽃','열매'] } },
    { p:['친구와 사이좋게 지내려면 노력이 필요합니다.','고운 말을 쓰고 서로 양보해야 합니다.','약속을 잘 지키는 것도 중요합니다.'], c:0,
      detail:{ q:'친구와 사이좋게 지내는 방법으로 글에 나온 것은?', a:'고운 말 쓰기', d:['큰 소리로 다투기','약속 어기기'] } },
    { p:['물은 소중한 자원이라 아껴 써야 합니다.','양치할 때는 컵을 사용합시다.','쓰지 않는 수도는 꼭 잠급시다.'], c:0,
      detail:{ q:'물을 아끼는 방법으로 알맞은 것은?', a:'양치할 때 컵 사용하기', d:['수도를 계속 틀어 놓기','물을 함부로 쓰기'] } },
    { p:['가을이 되면 단풍이 곱게 물듭니다.','나뭇잎은 빨강과 노랑으로 변합니다.','산과 들이 알록달록 가을 옷으로 갈아입습니다.'], c:0,
      detail:{ q:'가을에 나뭇잎이 변하는 색으로 글에 나온 것은?', a:'빨강과 노랑', d:['파랑과 보라','검정과 하양'] } },
    { p:['손을 깨끗이 씻으면 병을 예방할 수 있습니다.','밖에서 돌아오면 손을 씻어야 합니다.','비누로 꼼꼼히 씻는 것이 좋습니다.'], c:0,
      detail:{ q:'병을 예방하려면 어떻게 해야 한다고 했나요?', a:'손을 깨끗이 씻는다', d:['손을 씻지 않는다','물로만 살짝 헹군다'] } }
];
const FACTOP = [
    { s:'물은 100도에서 끓는다.', t:'사실' }, { s:'일주일은 7일이다.', t:'사실' },
    { s:'해는 동쪽에서 뜬다.', t:'사실' }, { s:'개미는 다리가 여섯 개다.', t:'사실' },
    { s:'한글은 세종대왕이 만들었다.', t:'사실' }, { s:'한 손에는 손가락이 다섯 개 있다.', t:'사실' },
    { s:'봄이 가장 아름다운 계절이다.', t:'의견' }, { s:'강아지는 정말 귀엽다.', t:'의견' },
    { s:'책 읽기는 즐거운 일이다.', t:'의견' }, { s:'겨울보다 여름이 더 좋다.', t:'의견' },
    { s:'우리 반 친구들은 모두 착하다.', t:'의견' }, { s:'줄넘기는 가장 재미있는 운동이다.', t:'의견' }
];
const passageHtml = arr => `<div style="background:#f5f8ff; border-left:4px solid #6390f0; border-radius:6px; padding:8px 10px; margin:4px 0; font-size:0.92rem; line-height:1.6; font-weight:500;">${arr.join(' ')}</div>`;
function genReading() {
    const r = Math.random();
    if (r < 0.45) {
        const x = pick(READING);
        return { type:'mc', cat:'read',
            text:`📖 다음 글을 읽고 <b>중심 문장</b>을 찾으세요.${passageHtml(x.p)}`,
            answer:x.p[x.c], choices:shuffle(x.p.slice()),
            hint:`글쓴이가 가장 하고 싶은 말(전체를 대표하는 문장)을 찾아!`,
            principle:`문단에서 가장 중요한 생각이 <b>중심 문장</b>, 그것을 돕는 문장이 <b>뒷받침 문장</b>이야. 보통 중심 문장이 더 넓은 내용을 담아.`,
            solution:`중심 문장 → <b>${x.p[x.c]}</b>` };
    } else if (r < 0.75) {
        const x = pick(READING);
        return { type:'mc', cat:'read',
            text:`📖 다음 글을 읽고 물음에 답하세요.${passageHtml(x.p)}${x.detail.q}`,
            answer:x.detail.a, choices:shuffle([x.detail.a, ...x.detail.d]),
            hint:`답이 글 속에 그대로 들어 있어! 다시 천천히 읽어 봐.`,
            principle:`글을 읽을 땐 <b>무엇을 묻는지</b> 먼저 확인하고, 글에서 <b>근거</b>를 찾아 답하자.`,
            solution:`정답 → <b>${x.detail.a}</b>` };
    } else {
        const askOpinion = Math.random() < 0.5;
        const want = askOpinion ? '의견' : '사실';
        const other = askOpinion ? '사실' : '의견';
        const ans = pick(FACTOP.filter(f => f.t === want)).s;
        const ds = shuffle(FACTOP.filter(f => f.t === other)).slice(0, 3).map(f => f.s);
        return { type:'mc', cat:'read',
            text:`📖 다음 중 <b>${want}</b>을 나타낸 문장은?`,
            answer:ans, choices:shuffle([ans, ...ds]),
            hint:`<b>사실</b>은 누가 봐도 그러해서 확인할 수 있고, <b>의견</b>은 생각·느낌이야.`,
            principle:`<b>사실</b>: 확인할 수 있는 일(물은 100도에서 끓는다). <b>의견</b>: 생각·느낌(~같다·좋다·~해야 한다).`,
            solution:`${want} → <b>${ans}</b>` };
    }
}

// ══════════ 서술형(논술식) 공격 — 쓰기 [4국03] (가끔 등장) ══════════
// 객관 조건(글자 수·핵심어·문장 종결·목적어) 자동 확인 + 자기확인 폴백, 하트 차감 없음, 항상 모범 답안 제시
const MIM_WRITE = [
    { word:'깡충깡충', model:'토끼가 깡충깡충 뛰어간다.' }, { word:'반짝반짝', model:'밤하늘에 별이 반짝반짝 빛난다.' },
    { word:'졸졸', model:'시냇물이 졸졸 흐른다.' }, { word:'살금살금', model:'고양이가 살금살금 다가온다.' },
    { word:'데굴데굴', model:'공이 데굴데굴 굴러간다.' }
];
const PROV_WRITE = [
    { p:'티끌 모아 태산', model:'나는 매일 백 원씩 저금했다. 티끌 모아 태산이라더니 어느새 큰돈이 되었다.' },
    { p:'천 리 길도 한 걸음부터', model:'줄넘기를 잘하고 싶어 오늘부터 연습했다. 천 리 길도 한 걸음부터다.' },
    { p:'백지장도 맞들면 낫다', model:'친구와 함께 교실을 청소했다. 백지장도 맞들면 낫다고 금세 끝났다.' }
];
function genWrite(tier) {
    if (tier === 3) {
        if (Math.random() < 0.5) {
            return { type:'write', cat:'write', placeholder:'높임말 문장으로 바꿔 써 보자',
                text:`✍️ <b>서술형!</b> ‘<b>할머니가 밥을 먹는다.</b>’를 <b>높임말 문장</b>으로 바꿔 써 보자.`,
                must:['께서','진지'], needEnding:true, minLen:9,
                model:'할머니께서 진지를 드신다.', points:'‘께서’ + ‘진지’ + ‘드신다(드세요)’를 모두!',
                hint:`밥→진지, ~가→~께서, 먹는다→드신다!`,
                principle:`높임은 조사(께서)·낱말(진지)·서술어(드시다)를 모두 갖춰야 완성돼!` };
        }
        return { type:'write', cat:'write', placeholder:'‘그래서 ~’로 이어 써 보자',
            text:`✍️ <b>서술형!</b> ‘<b>비가 내렸다.</b>’ 뒤에 <b>‘그래서’</b>로 자연스럽게 이어지는 문장을 써 보자.`,
            must:['그래서'], needEnding:true, minLen:10,
            model:'비가 내렸다. 그래서 나는 우산을 썼다.', points:'‘그래서’ + 앞 일의 결과가 되는 문장',
            hint:`비가 와서 생긴 ‘결과’를 ‘그래서’로 이어 봐!`,
            principle:`‘그래서’는 앞 일이 <b>원인</b>, 뒤 일이 <b>결과</b>일 때 쓰는 이어 주는 말이야.` };
    }
    if (tier === 4) {
        if (Math.random() < 0.55) {
            const m = pick(MIM_WRITE);
            return { type:'write', cat:'write', placeholder:'문장을 만들어 보자',
                text:`✍️ <b>서술형!</b> 흉내 내는 말 ‘<b>${m.word}</b>’를 넣어 재미있는 문장을 만들어 보자.`,
                must:[m.word], needEnding:true, minLen:7,
                model:m.model, points:`‘${m.word}’ 넣기 + 문장 끝맺기`,
                hint:`무엇이 ‘${m.word}’ 하는지 떠올려 봐!`,
                principle:`흉내 내는 말을 넣으면 문장이 생생해져! 소리·모양을 실감 나게 표현해 보자.` };
        }
        return { type:'write', cat:'write', placeholder:'주어+목적어+서술어 문장',
            text:`✍️ <b>서술형!</b> <b>주어·목적어·서술어</b>를 모두 갖춘 문장을 써 보자. (누가 + 무엇을 + 어찌하다)`,
            must:[], needObject:true, needEnding:true, minLen:7,
            model:'동생이 우유를 마신다.', points:'주어(누가) + 목적어(무엇을, 을/를) + 서술어(어찌하다)',
            hint:`‘무엇을’에 ‘을/를’을 꼭 넣어 봐! 예: 책을, 공을`,
            principle:`완전한 문장은 <b>주어(누가)+목적어(무엇을)+서술어(어찌하다)</b>로 이루어져.` };
    }
    const r = Math.random();
    if (r < 0.3) {
        return { type:'write', cat:'write', placeholder:'왜냐하면 ~ 때문이다.',
            text:`✍️ <b>서술형!</b> ‘나는 책 읽기를 좋아한다.’ 그 <b>까닭</b>을 ‘<b>왜냐하면 ~ 때문이다.</b>’ 모양으로 써 보자.`,
            must:['왜냐하면','때문'], needEnding:true, minLen:13,
            model:'왜냐하면 재미있는 이야기를 많이 알 수 있기 때문이다.', points:'‘왜냐하면’ + ‘때문이다’로 까닭 밝히기',
            hint:`좋아하는 ‘까닭’을 ‘왜냐하면 ~ 때문이다’ 사이에 채워 봐!`,
            principle:`까닭을 쓸 때는 <b>왜냐하면 ~ 때문이다</b> 짜임을 쓰면 생각이 또렷해져.` };
    }
    if (r < 0.6) {
        const w = pick(PROV_WRITE);
        return { type:'write', cat:'write', placeholder:'속담을 넣어 한두 문장',
            text:`✍️ <b>서술형!</b> 속담 ‘<b>${w.p}</b>’를 넣어 짧은 글(한두 문장)을 써 보자.`,
            must:[w.p], needEnding:true, minLen:16,
            model:w.model, points:`속담 ‘${w.p}’ 넣기 + 어울리는 상황 쓰기`,
            hint:`‘${w.p}’가 어울리는 내 경험이나 상황을 떠올려 봐!`,
            principle:`속담은 알맞은 <b>상황</b>에 넣어 써야 진짜 내 것이 돼!` };
    }
    if (r < 0.8) {
        return { type:'write', cat:'write', placeholder:'한 문장으로 써 보자',
            text:`✍️ <b>서술형!</b> 여름방학에 <b>가장 하고 싶은 일</b>을 한 문장으로 써 보자.`,
            must:[], needEnding:true, minLen:11,
            model:'나는 여름방학에 가족과 함께 바다에 가서 수영을 하고 싶다.', points:'무엇을 하고 싶은지 + 문장 끝맺기',
            hint:`‘나는 여름방학에 ~을(를) 하고 싶다.’로 써 보면 쉬워!`,
            principle:`내 생각을 한 문장으로 또렷하게 쓰는 연습! 끝맺음(~다/~요)을 잊지 말자.` };
    }
    return { type:'write', cat:'write', placeholder:'내 생각을 한 문장으로',
        text:`✍️ <b>서술형!</b> 친구와 사이좋게 지내려면 어떻게 해야 할까? <b>내 생각</b>을 한 문장으로 써 보자.`,
        must:[], needEnding:true, minLen:13,
        model:'친구와 사이좋게 지내려면 고운 말을 쓰고 서로 양보해야 한다.', points:'어떻게 해야 하는지 + 문장 끝맺기',
        hint:`고운 말, 양보, 도와주기처럼 ‘어떻게’를 떠올려 봐!`,
        principle:`내 생각을 까닭과 함께 한 문장으로 정리하면 좋은 글이 돼!` };
}

// ════ 문제 생성기 ════
function genQuestion(tier, roll) {
    if (tier === 1) return tier1();
    if (tier === 2) return tier2();
    // 3~5단계: 가끔 서술형(논술, 쓰기) / 4~5단계: 가끔 독해(읽기)
    if (tier >= 3 && Math.random() < 0.15) return genWrite(tier);
    if ((tier === 4 || tier === 5) && Math.random() < 0.18) return genReading();
    if (tier === 3) return tier3();
    if (tier === 4) return tier4();
    return tier5();
}

// ════ 게임 상태 ════
const game = {
    caught: new Set(JSON.parse(localStorage.getItem('pokekor-dex') || '[]')),
    briefed: new Set(JSON.parse(localStorage.getItem('pokekor-briefed') || '[]')),
    teraSet: new Set(JSON.parse(localStorage.getItem('pokekor-tera') || '[]')),
    stats: JSON.parse(localStorage.getItem('pokekor-stats') || '{}'),  // 유형별 {c:정답, t:시도}
    vmaxCleared: new Set(JSON.parse(localStorage.getItem('pokekor-vmax') || '[]')),
    shinySet: new Set(JSON.parse(localStorage.getItem('pokekor-shiny') || '[]')),
    evolvedSet: new Set(JSON.parse(localStorage.getItem('pokekor-evolved') || '[]')),
    dust: parseInt(localStorage.getItem('pokekor-dust') || '0', 10),
    daily: JSON.parse(localStorage.getItem('pokekor-daily') || 'null'),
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
const EVOLVE = {43:{to:44,name:'냄새꼬',cost:15},70:{to:71,name:'우츠보트',cost:20},114:{to:465,name:'덩그리무',cost:25},218:{to:219,name:'마그카르고',cost:20},305:{to:306,name:'보스로라',cost:30},236:{to:106,name:'홍수몬',cost:25}};




function save() {
    try {
        localStorage.setItem('pokekor-dex', JSON.stringify([...game.caught]));
        localStorage.setItem('pokekor-briefed', JSON.stringify([...game.briefed]));
        localStorage.setItem('pokekor-tera', JSON.stringify([...game.teraSet]));
        localStorage.setItem('pokekor-vmax', JSON.stringify([...game.vmaxCleared]));
        localStorage.setItem('pokekor-stats', JSON.stringify(game.stats));
        localStorage.setItem('pokekor-shiny', JSON.stringify([...game.shinySet]));
        localStorage.setItem('pokekor-evolved', JSON.stringify([...game.evolvedSet]));
        localStorage.setItem('pokekor-dust', String(game.dust));
        localStorage.setItem('pokekor-daily', JSON.stringify(game.daily));
    } catch (e) {}
}

// ════ VMAX 레이드 보스 (지역 포켓몬을 모두 잡으면 출현) ════
const RAIDS = {
    grass:  { id: 154, name: '메가니움',   lv: 45 },
    cave:   { id: 208, name: '강철톤',     lv: 55 },
    dragon: { id: 282, name: '가디안',     lv: 70 },
    angle:  { id: 308, name: '요가램',     lv: 60 },
    legend: { id: 445, name: '한카리아스', lv: 90 }
};



// 메가스톤: VMAX 레이드를 1번이라도 클리어하면 획득


// ════ 메가 진화 ════



// ════ 작전 브리핑 (지역 첫 입장 시 1회) ════
const BRIEFINGS = {
    grass: `&#x2460; 낱말은 <b>반대말·비슷한 말</b>을 짝지어 외우자! (크다 ↔ 작다)<br>
            &#x2461; 흉내 내는 말 — 소리는 <b>의성어</b>(멍멍), 모양은 <b>의태어</b>(깡충깡충)!`,
    cave: `&#x2460; 맞춤법은 <b>소리 내 읽으며</b> 바른 쪽을 골라!<br>
           &#x2461; 헷갈림 주의: <b>돼=되어</b>, 날짜는 <b>며칠</b>, 가르치다(알려줌)/가리키다(손가락)!`,
    dragon: `&#x2460; 웃어른께는 <b>높임말</b>! 밥→진지, 나이→연세, 먹다→드시다!<br>
             &#x2461; 문장은 <b>누가(주어)+무엇을(목적어)+어찌하다(서술어)</b>!<br>
             &#x2462; 이어 주는 말: 그리고(더함)·하지만(반대)·그래서(결과)·왜냐하면(까닭)!`,
    angle: `&#x2460; 문장 부호: <b>.(설명) ?(질문) !(감탄) ,(나열)</b><br>
            &#x2461; 낱말 나누기: 이름(학교)·움직임(달리다)·성질상태(예쁘다)!<br>
            &#x2462; 낱말과 낱말 사이는 <b>띄어쓰기</b>!`,
    legend: `속담·관용어 3단계 작전!<br>
             &#x2460; 속담의 <b>뜻</b>을 정확히 알기<br>
             &#x2461; <b>상황</b>에 어울리는 속담 찾기<br>
             &#x2462; 관용어는 <b>굳어진 특별한 뜻</b>으로 외우기!`
};





function openSchool() {
    // 국어 게임: 속담·관용어·헷갈리는 맞춤법 학습 노트
    const list = $('wordbookList');
    const sec = (title, rows) => `<div style="font-weight:900; color:#a06000; margin:6px 0 3px;">${title}</div>` + rows;
    const prov = PROVERB.map(p => `<div style="padding:3px 0; border-bottom:1px dashed #ddd; font-size:0.86rem;"><b>${p.p}</b><br><span style="color:#555;">${p.m}</span></div>`).join('');
    const idi = IDIOM.map(p => `<div style="padding:3px 0; border-bottom:1px dashed #ddd; font-size:0.86rem;"><b>${p.i}</b> &mdash; <span style="color:#555;">${p.m}</span></div>`).join('');
    const spel = SPELL_IN.map(x => `<div style="padding:3px 0; border-bottom:1px dashed #ddd; font-size:0.86rem;"><b style="color:#1565c0;">${x.a}</b> (O) / <span style="color:#c0392b;">${x.wrong}</span> (X)</div>`).join('');
    list.innerHTML = sec('📜 속담', prov) + sec('💬 관용어', idi) + sec('✍️ 헷갈리는 맞춤법', spel);
    $('wordbookOverlay').classList.add('show');
}
function closeWordbook() { $('wordbookOverlay').classList.remove('show'); }

// ════ 화면 전환 ════









// ════ 배틀 시작 ════




// ════ VMAX 레이드 ════
function startRaid(key) {
    game.area = key;
    const area = AREAS[key];
    const boss = RAIDS[key];
    game.raidSteps = key === 'angle' ? genAngleRaid() : genRaidScenario();
    game.raidSteps.forEach(s => { if (!s.cat) s.cat = 'idiom'; });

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

// 문장 레이드 (문장의 도장 VMAX): 품사 → 문장 성분 → 문장 부호 → 띄어쓰기
function genAngleRaid() {
    return [
        mcq('sent', `[1/4] 다음 중 <b>움직임을 나타내는 말</b>은?`, '달리다', ['학교', '예쁘다', '하늘'], {
            hint:`행동·움직임(~다)을 나타내는 말!`, principle:`움직임을 나타내는 말: 달리다·먹다·읽다처럼 행동을 나타내!`,
            solution:`움직임을 나타내는 말 → <b>달리다</b>` }),
        mcq('sent', `[2/4] ‘<b>토끼가 풀을 먹는다</b>’에서 <b>목적어</b>(무엇을)는?`, '풀을', ['토끼가', '먹는다', '깡충'], {
            hint:`‘무엇을’에 해당하는 말!`, principle:`목적어는 ‘무엇을’에 해당해. ‘풀을 먹는다’의 ‘풀을’!`,
            solution:`목적어 → <b>풀을</b>` }),
        mcq('sent', `[3/4] <b>묻는 문장</b>의 끝에 쓰는 부호는?`, '물음표 ?', ['마침표 .', '느낌표 !', '쉼표 ,'], {
            hint:`질문하는 문장 끝!`, principle:`묻는 문장 끝에는 <b>물음표(?)</b>!`,
            solution:`묻는 문장 → <b>물음표(?)</b>` }),
        mcq('sent', `[4/4] 마지막! <b>띄어쓰기가 바른</b> 것은?`, '나는 책을 읽는다.', ['나는책을읽는다.', '나는 책을읽는다.', '나 는 책을 읽는다.'], {
            hint:`낱말과 낱말 사이는 띄어 써!`, principle:`낱말끼리 띄어 쓰는 것이 기본! ‘나는 책을 읽는다.’`,
            solution:`바른 띄어쓰기 → <b>나는 책을 읽는다.</b>` })
    ];
}

// 레이드 시나리오: 하나의 상황을 4단계로 (한 단계 = 한 타격)
function genRaidScenario() {
    const kind = ri(1, 3);
    if (kind === 1) {
        // 속담·관용어 마스터
        const p1 = pick(PROVERB), p2 = pick(PROVERB.filter(x => x.p !== p1.p));
        const id = pick(IDIOM), ap = pick(APPLY);
        return [
            mcq('idiom', `[1/4] 속담 ‘<b>${p1.p}</b>’의 뜻은?`, p1.m, sampleN(PROVERB.filter(x => x.p !== p1.p).map(x => x.m), 3), {
                hint:`어떤 상황에 쓰는 말일지 생각해 봐!`, principle:`속담은 조상의 지혜! 뜻과 함께 기억하자.`, solution:`${p1.p} → <b>${p1.m}</b>` }),
            mcq('idiom', `[2/4] ‘<b>${p2.m}</b>’이라는 뜻의 속담은?`, p2.p, sampleN(PROVERB.filter(x => x.p !== p2.p).map(x => x.p), 3), {
                hint:`뜻에 어울리는 속담을 골라 봐!`, principle:`뜻 ↔ 속담을 짝지어 외우면 좋아.`, solution:`${p2.m} → <b>${p2.p}</b>` }),
            mcq('idiom', `[3/4] 관용어 ‘<b>${id.i}</b>’의 뜻은?`, id.m, sampleN(IDIOM.filter(x => x.i !== id.i).map(x => x.m), 3), {
                hint:`낱말 그대로가 아니라 굳어진 특별한 뜻이야!`, principle:`관용어는 합쳐져 새 뜻이 된 표현! ‘${id.i}’=${id.m}`, solution:`${id.i} → <b>${id.m}</b>` }),
            mcq('idiom', `[4/4] 마지막! 다음 상황에 어울리는 속담은?<br>‘${ap.q}’`, ap.a, sampleN(PROVERB.map(x => x.p).filter(p => p !== ap.a), 3), {
                hint:`상황의 핵심을 한 문장으로 정리해 봐!`, principle:`속담은 상황에 딱 맞게 쓸 줄 알아야 진짜 아는 거야!`, solution:`이 상황 → <b>${ap.a}</b>` })
        ];
    }
    if (kind === 2) {
        // 높임말 대화 (할머니 방문)
        return [
            mcq('honor', `[1/4] ‘<b>밥</b>’의 높임말은?`, '진지', ['연세', '성함', '말씀'], {
                hint:`웃어른이 드시는 ‘밥’의 공손한 말!`, principle:`밥→진지, 나이→연세, 이름→성함!`, solution:`밥 → <b>진지</b>` }),
            mcq('honor', `[2/4] ‘<b>나이</b>’의 높임말은?`, '연세', ['진지', '성함', '댁'], {
                hint:`웃어른의 ‘나이’를 높여 부르는 말!`, principle:`나이→연세, 생일→생신!`, solution:`나이 → <b>연세</b>` }),
            mcq('honor', `[3/4] 주무시려는 할머니께 드리는 <b>밤 인사</b>는?`, '안녕히 주무세요.', ['안녕히 계세요.', '안녕히 가세요.', '잘 자.'], {
                hint:`‘자다’의 높임말은 ‘주무시다’!`, principle:`주무실 때 ‘안녕히 주무세요’, 남는 분께 ‘안녕히 계세요’, 떠나는 분께 ‘안녕히 가세요’!`, solution:`밤 인사 → <b>안녕히 주무세요.</b>` }),
            mcq('honor', `[4/4] 마지막! <b>높임 표현이 모두 바른</b> 문장은?`, '할머니께서 진지를 드세요.', ['할머니가 밥을 먹어요.', '할머니께서 밥을 드세요.', '할머니가 진지를 드셔요.'], {
                hint:`‘께서’ + ‘진지’ + ‘드세요’가 모두 맞아야 해!`, principle:`높임은 ‘께서(주어)+진지(낱말)+드세요(서술어)’를 모두 갖춰야 완성!`, solution:`<b>할머니께서 진지를 드세요.</b>` })
        ];
    }
    // 맞춤법 정리
    return [
        mcq('spell', `[1/4] 빈칸에 바른 말! ‘이렇게 해도 ___.’ (괜찮다)`, '돼', ['되'], {
            hint:`‘되어’로 바꿔지면 ‘돼’!`, principle:`<b>돼 = 되어</b>! ‘해도 되어’ → ‘해도 돼’.`, solution:`바른 말 → <b>돼</b>` }),
        mcq('spell', `[2/4] ‘오늘이 ___이야?’ (날짜)`, '며칠', ['몇일'], {
            hint:`날짜를 묻는 말!`, principle:`날짜는 언제나 <b>며칠</b>! ‘몇일’은 없는 말.`, solution:`바른 말 → <b>며칠</b>` }),
        mcq('spell', `[3/4] ‘숙제를 ___ 했어.’ (아직 못 한 상태)`, '안', ['않'], {
            hint:`‘아니’로 바꿔지면 ‘안’!`, principle:`<b>안</b>=아니(안 했다), <b>않</b>=‘하지 않다’!`, solution:`바른 말 → <b>안</b>` }),
        mcq('spell', `[4/4] 마지막! 밥 먹은 그릇 씻는 일을 바르게 쓰면?`, '설거지', ['설겆이', '설것이'], {
            hint:`소리 내 읽어 봐!`, principle:`<b>설거지</b>가 바른 말! ‘설겆이’ ✗`, solution:`바른 말 → <b>설거지</b>` })
    ];
}





// ════ 문제 출제 ════
// 테라스탈: 테라스탈한 야생 개체는 결정화된 채 등장하며, 테라 타입 '하나'로 배틀 내내 고정 출제 (원작 고증)
const TERA_TYPES = { 1: '낱말', 2: '맞춤법', 3: '높임말', 4: '문장', 5: '속담' };
// 테라 타입은 지역 난이도를 넘지 않게 (초보 지역에 어려운 유형이 튀어나오지 않도록)
const TERA_CANDIDATES = { grass: [1], cave: [1, 2], dragon: [2, 3], angle: [3, 4], legend: [4, 5] };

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
        setDialog(`✦ 테라 타입 <b>${TERA_TYPES[game.enemy.teraTier]}</b>! ${game.enemy.name}에게 국어 공격!`);
    } else {
        setDialog(`${game.enemy.name}에게 국어 공격!`);
    }

    const qa = $('questionArea');
    const isExpr = /^[\d\s×÷+\-=?°·…,()]+$/.test(q.text.replace(/<[^>]+>/g, ''));
    const qCard = `<div class="q-card${isExpr ? ' expr' : ''}">${q.text}</div>`;
    const ttsPart = q.tts ? `<div style="text-align:center; margin:2px 0 6px;"><button class="pixel-btn blue" onclick="speakCurrent()">&#x1F50A; 다시 듣기</button></div>` : '';
    const svgPart = q.svg ? `<div style="text-align:center; margin-bottom:4px;">${q.svg}</div>` : '';
    if (q.type === 'mc') {
        const wide = q.choices.some(c => String(c).replace(/<[^>]+>/g, '').length > 9); // 긴 보기(속담·문장)는 1열로
        qa.innerHTML = qCard + ttsPart + svgPart + `<div class="q-options${wide ? ' wide' : ''}">` +
            q.choices.map((c, i) => `<div class="q-option" data-i="${i}" onclick="answerMC(this,${i})">${c}</div>`).join('') +
            '</div>';
    } else if (q.type === 'write') {
        qa.innerHTML = qCard + `<textarea class="q-textarea" id="qWrite" rows="2" placeholder="${q.placeholder || '여기에 문장을 써 보자'}"></textarea>`;
        setTimeout(() => { const i = $('qWrite'); if (i) i.focus(); }, 100);
    } else {
        qa.innerHTML = qCard + ttsPart + svgPart + `<div class="q-input-row">
            <input type="text" class="q-input" id="qInput" placeholder="${q.placeholder || '답을 쓰세요'}" onkeydown="if(event.key==='Enter')answerInput()">
            <button class="pixel-btn red" onclick="answerInput()">공격!</button>
        </div>`;
        setTimeout(() => { const i = $('qInput'); if (i) i.focus(); }, 100);
    }
    $('battleActions').innerHTML = q.type === 'write'
        ? `<button class="pixel-btn red" onclick="resolveWrite(false)">&#x270D;&#xFE0F; 제출!</button>
           <button class="pixel-btn gold" onclick="showHintLine()">힌트</button>
           <button class="pixel-btn" onclick="flee()">도망가기</button>`
        : `<button class="pixel-btn gold" onclick="showHintLine()">힌트</button>
           <button class="pixel-btn" onclick="flee()">도망가기</button>`;

    if (q.tts) setTimeout(() => speak(q.tts), 450); // 듣기 문제는 자동으로 한 번 읽어 주기

    // 연속 2회 오답 → 피카츄가 먼저 힌트를 들고 온다 (좌절 방지)
    if (game.missStreak >= 2 && q.hint) {
        const h = $('hintLine');
        h.innerHTML = '⚡ <b>피카츄의 응원 힌트:</b> ' + q.hint;
        h.classList.add('show');
    }
}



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
    resolveAnswer(correct);
}

function answerInput() {
    if (game.phase !== 'question') return;
    const input = $('qInput');
    const val = (input.value || '').replace(/[\s,]/g, '');
    if (!val) { setDialog('답을 입력해 줘!'); return; }
    game.lastAnswer = val;
    resolveAnswer(val.toLowerCase() === String(game.currentQ.answer).toLowerCase());
}

// ════ 서술형(논술) 처리 — 조건 자동 확인 + 자기확인 폴백, 하트 차감 없음 ════
// 서술형 AI 채점 — 동일 origin 로컬 /grade 호출. 서버 없거나 폴백 신호면 null → 객관조건 폴백.
async function gradeWriteAI(q, val) {
    try {
        const r = await fetch('/grade', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ answer: val, question: {
                text: q.text, model: q.model, points: q.points,
                must: q.must || [], needObject: !!q.needObject, needEnding: !!q.needEnding,
                minLen: q.minLen || 0, cat: q.cat } }),
        });
        if (!r.ok) return null;
        const data = await r.json();
        if (!data || data.fallback || typeof data.pass !== 'boolean') return null;
        return { pass: data.pass, feedback: String(data.feedback || '') };
    } catch (e) { return null; } // 오프라인·서버 없음 → 폴백
}

async function resolveWrite(forced) {
    if (game.phase !== 'question') return;
    const q = game.currentQ;
    const ta = $('qWrite');
    const val = (ta && ta.value || '').trim();
    if (!val) { setDialog('생각을 한 문장 써 보자! ✍️'); return; }
    game.lastAnswer = val;
    // 객관 조건 (폴백 채점 + 자기확인 제출 안내용)
    const miss = [];
    const charLen = val.replace(/\s/g, '').length;
    if (q.minLen && charLen < q.minLen) miss.push(`조금 더 길게 (${q.minLen}자쯤)`);
    if (q.must) for (const k of q.must) if (!val.includes(k)) miss.push(`‘${k}’ 넣기`);
    if (q.needObject && !/[을를]/.test(val)) miss.push('‘무엇을’(을/를) 넣기');
    if (q.needEnding && !/([다요죠까네군자라][.!?]?|[!?])\s*$/.test(val)) miss.push('문장을 ‘~다/~요’로 끝맺기');
    let aiFeedback = '';
    if (!forced) {
        // 1) 로컬 서버 AI 채점 시도 → 2) 실패하면 객관조건 폴백 (기존 동작)
        game.phase = 'grading';
        setDialog('토게피가 글을 꼼꼼히 읽고 있어... ✍️');
        $('battleActions').innerHTML = '';
        const ai = await gradeWriteAI(q, val);
        if (game.phase !== 'grading') return; // 그 사이 화면이 바뀌었으면 중단
        game.phase = 'question';
        if (ai) {
            aiFeedback = ai.feedback;
            if (!ai.pass) { // 미흡 — AI 피드백 + 다시 제출/자기확인 제출
                setDialog(`✍️ ${ai.feedback}`);
                $('battleActions').innerHTML = `
                    <button class="pixel-btn red" onclick="resolveWrite(false)">&#x270D;&#xFE0F; 다시 제출</button>
                    <button class="pixel-btn gold" onclick="resolveWrite(true)">이만하면 됐어! (제출)</button>
                    <button class="pixel-btn" onclick="flee()">도망가기</button>`;
                if (ta) ta.focus();
                return;
            }
        } else if (miss.length) { // 폴백: 객관조건 미달
            setDialog(`거의 다 됐어! 이런 점을 더해 볼까? — <b>${miss.join(', ')}</b>`);
            $('battleActions').innerHTML = `
                <button class="pixel-btn red" onclick="resolveWrite(false)">&#x270D;&#xFE0F; 다시 제출</button>
                <button class="pixel-btn gold" onclick="resolveWrite(true)">이만하면 됐어! (제출)</button>
                <button class="pixel-btn" onclick="flee()">도망가기</button>`;
            if (ta) ta.focus();
            return;
        }
    }
    game.phase = 'resolving';
    playSound('correct');
    const sprite = $('enemySprite');
    sprite.classList.remove('idle'); sprite.classList.add('hit');
    setTimeout(() => { sprite.classList.remove('hit'); sprite.classList.add('idle'); }, 550);
    game.combo++;
    game.missStreak = 0;
    gainProgress(); // 일일 미션·진화의 돌 진행
    const dmg = (game.mega && !game.enemy.raid) ? 2 : 1;
    game.enemy.hp = Math.max(0, game.enemy.hp - dmg);
    if (!game.mega && game.combo >= 3 && hasMegaStone() && game.enemy.hp > 0) activateMega();
    updateBattleUI();
    const lead = aiFeedback ? `${aiFeedback}<br>` : ((forced && miss.length) ? '스스로 점검하고 제출했어, 멋져! ' : '조건을 잘 갖춰 썼어! ');
    const body = `${lead}<br><b>✍️ 내가 쓴 글</b><br><span style="color:#1565c0;">${val}</span>`
        + `<br><br><b>📝 모범 답안</b><br>${q.model}`
        + (q.points ? `<br><span style="font-size:0.85rem; color:#666;">평가 포인트: ${q.points}</span>` : '');
    setDialog('멋진 글로 공격 성공! ✨');
    setTimeout(() => {
        showPrincipleCard(`<button class="pixel-btn blue" onclick="writeContinue()">좋았어, 계속!</button>`, body, '서술형 공격 성공!');
    }, 900);
}
function writeContinue() {
    if (game.phase !== 'resolving') return;
    if (game.enemy.hp <= 0) {
        setDialog(`효과는 굉장했다! <span class="em">${game.enemy.name}</span>${ga(game.enemy.name)} 비틀거린다... 지금이 기회야!`);
        readyCatch();
    } else {
        setDialog(`명중! ${game.enemy.name}의 HP가 줄었다! (남은 HP ${game.enemy.hp})`);
        setTimeout(nextQuestion, 1100);
    }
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
                    <button class="pixel-btn blue" onclick="openSchool()">&#x1F4D2; 학습 노트 보기</button>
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
            <input type="text" class="q-input" id="splitInput" placeholder="${step.placeholder || '답을 쓰세요'}" onkeydown="if(event.key==='Enter')answerSplit()">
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
    ['word',  '낱말',        '🌳 낱말의 숲'],
    ['spell', '맞춤법',      '⛰ 맞춤법 동굴'],
    ['honor', '높임말·문장', '🐉 높임말 둥지'],
    ['sent',  '문장 규칙',   '🥋 문장의 도장'],
    ['idiom', '속담·관용어', '✨ 속담의 제단 · ⚡레이드'],
    ['read',  '독해(읽기)',  '📖 문장의 도장 · 전설의 제단']
];




// ════ 사운드 (Web Audio) ════

document.addEventListener('click', ensureAudio, { once: true });




// ════ 초기화 ════
updateMapUI();
