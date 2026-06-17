// data-english.js — english 과목 데이터·생성기·과목 훅·게임 상태 (extract.mjs 생성)
// 공유 엔진은 engine.js. 이 파일은 engine.js 뒤에 로드된다(끝의 init이 엔진 함수 호출).

const SPRITE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';

// ════ 포켓몬 데이터 ════
const AREAS = {
    grass: {
        name: '단어의 풀숲', bg: 'bg-grass', hits: 1, lv: [3, 7], tier: 1,
        pool: [
            { id: 172, name: '피츄' },     { id: 252, name: '나무지기' },
            { id: 255, name: '아차모' },   { id: 258, name: '물짱이' },
            { id: 263, name: '지그제구리' }, { id: 300, name: '에나비' }, { id: 265, name: '개무소' }, { id: 276, name: '테일로' }, { id: 278, name: '갈모매' }, { id: 283, name: '비구술' }, { id: 285, name: '버섯꼬' }, { id: 273, name: '도토링' } ]
    },
    cave: {
        name: '스펠링 동굴', bg: 'bg-cave', hits: 2, lv: [12, 18], tier: 2,
        pool: [
            { id: 41,  name: '주뱃' },   { id: 50,  name: '디그다' },
            { id: 66,  name: '알통몬' }, { id: 74,  name: '꼬마돌' },
            { id: 104, name: '탕구리' }, { id: 111, name: '뿔카노' }, { id: 109, name: '또가스' }, { id: 110, name: '또도가스' }, { id: 337, name: '루나톤' }, { id: 338, name: '솔록' }, { id: 524, name: '단굴' }, { id: 525, name: '암트르' } ]
    },
    dragon: {
        name: '회화의 둥지', bg: 'bg-dragon', hits: 3, lv: [28, 36], tier: 3,
        pool: [
            { id: 21,  name: '깨비참' }, { id: 83,  name: '파오리' },
            { id: 84,  name: '두두' },   { id: 227, name: '무장조' },
            { id: 333, name: '파비코' }, { id: 441, name: '페라페' }, { id: 22, name: '깨비드릴조' }, { id: 85, name: '두트리오' }, { id: 164, name: '야부엉' }, { id: 198, name: '니로우' }, { id: 279, name: '패리퍼' }, { id: 277, name: '스왈로' } ]
    },
    angle: {
        name: '문장의 도장', bg: 'bg-dojo', hits: 2, lv: [15, 22], tier: 4,
        pool: [
            { id: 96,  name: '슬리프' },  { id: 177, name: '네이티' },
            { id: 203, name: '키링키' },  { id: 280, name: '랄토스' },
            { id: 343, name: '오뚝군' },  { id: 374, name: '메탕' }, { id: 102, name: '아라리' }, { id: 103, name: '나시' }, { id: 605, name: '리그레' }, { id: 326, name: '피그킹' }, { id: 238, name: '뽀뽀라' }, { id: 358, name: '치렁' } ]
    },
    legend: {
        name: '전설의 제단', bg: 'bg-legend', hits: 3, lv: [50, 60], tier: 5,
        pool: [
            { id: 243, name: '라이코' },   { id: 244, name: '앤테이' },
            { id: 380, name: '라티아스' }, { id: 381, name: '라티오스' },
            { id: 386, name: '테오키스' }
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

// ════ 영어 콘텐츠 (초등 3~4학년군 교육과정 어휘·표현) ════
const WORDS = [
    // 동물
    { en: 'dog', ko: '개', e: '🐶' }, { en: 'cat', ko: '고양이', e: '🐱' },
    { en: 'bird', ko: '새', e: '🐦' }, { en: 'fish', ko: '물고기', e: '🐟' },
    { en: 'rabbit', ko: '토끼', e: '🐰' }, { en: 'bear', ko: '곰', e: '🐻' },
    { en: 'lion', ko: '사자', e: '🦁' }, { en: 'monkey', ko: '원숭이', e: '🐵' },
    { en: 'pig', ko: '돼지', e: '🐷' }, { en: 'duck', ko: '오리', e: '🦆' },
    // 음식
    { en: 'apple', ko: '사과', e: '🍎' }, { en: 'banana', ko: '바나나', e: '🍌' },
    { en: 'milk', ko: '우유', e: '🥛' }, { en: 'bread', ko: '빵', e: '🍞' },
    { en: 'egg', ko: '달걀', e: '🥚' }, { en: 'pizza', ko: '피자', e: '🍕' },
    { en: 'water', ko: '물', e: '💧' }, { en: 'grape', ko: '포도', e: '🍇' },
    { en: 'cake', ko: '케이크', e: '🍰' }, { en: 'orange', ko: '오렌지', e: '🍊' },
    // 학교·물건
    { en: 'book', ko: '책', e: '📖' }, { en: 'pencil', ko: '연필', e: '✏️' },
    { en: 'bag', ko: '가방', e: '🎒' }, { en: 'chair', ko: '의자', e: '🪑' },
    { en: 'school', ko: '학교', e: '🏫' }, { en: 'ball', ko: '공', e: '⚽' },
    { en: 'cup', ko: '컵', e: '🥤' }, { en: 'box', ko: '상자', e: '📦' },
    { en: 'umbrella', ko: '우산', e: '☂️' }, { en: 'watch', ko: '손목시계', e: '⌚' },
    // 몸
    { en: 'hand', ko: '손', e: '✋' }, { en: 'eye', ko: '눈(몸)', e: '👀' },
    { en: 'nose', ko: '코', e: '👃' }, { en: 'mouth', ko: '입', e: '👄' },
    { en: 'ear', ko: '귀', e: '👂' }, { en: 'foot', ko: '발', e: '🦶' },
    // 가족·사람
    { en: 'mom', ko: '엄마', e: '👩' }, { en: 'dad', ko: '아빠', e: '👨' },
    { en: 'baby', ko: '아기', e: '👶' }, { en: 'family', ko: '가족', e: '👨‍👩‍👧‍👦' },
    { en: 'friend', ko: '친구', e: '🧑‍🤝‍🧑' },
    // 자연·날씨
    { en: 'sun', ko: '해', e: '☀️' }, { en: 'moon', ko: '달', e: '🌙' },
    { en: 'star', ko: '별', e: '⭐' }, { en: 'rain', ko: '비', e: '🌧️' },
    { en: 'snow', ko: '눈(날씨)', e: '❄️' }, { en: 'tree', ko: '나무', e: '🌳' },
    { en: 'flower', ko: '꽃', e: '🌸' },
    // 동작
    { en: 'run', ko: '달리다', e: '🏃' }, { en: 'jump', ko: '점프하다', e: '🦘' },
    { en: 'swim', ko: '수영하다', e: '🏊' }, { en: 'sing', ko: '노래하다', e: '🎤' },
    { en: 'dance', ko: '춤추다', e: '💃' }, { en: 'sleep', ko: '자다', e: '😴' },
    { en: 'walk', ko: '걷다', e: '🚶' }, { en: 'fly', ko: '날다', e: '🕊️' },
    // 색깔
    { en: 'red', ko: '빨간색', e: '🔴' }, { en: 'blue', ko: '파란색', e: '🔵' },
    { en: 'green', ko: '초록색', e: '🟢' }, { en: 'yellow', ko: '노란색', e: '🟡' },
    { en: 'black', ko: '검은색', e: '⚫' }, { en: 'white', ko: '흰색', e: '⚪' },
    { en: 'pink', ko: '분홍색', e: '🌷' },
    // 숫자
    { en: 'one', ko: '1 (하나)', e: '1️⃣' }, { en: 'two', ko: '2 (둘)', e: '2️⃣' },
    { en: 'three', ko: '3 (셋)', e: '3️⃣' }, { en: 'four', ko: '4 (넷)', e: '4️⃣' },
    { en: 'five', ko: '5 (다섯)', e: '5️⃣' }, { en: 'six', ko: '6 (여섯)', e: '6️⃣' },
    { en: 'seven', ko: '7 (일곱)', e: '7️⃣' }, { en: 'eight', ko: '8 (여덟)', e: '8️⃣' },
    { en: 'nine', ko: '9 (아홉)', e: '9️⃣' }, { en: 'ten', ko: '10 (열)', e: '🔟' },
    // 동물 추가
    { en: 'cow', ko: '소', e: '🐄' }, { en: 'horse', ko: '말', e: '🐴' },
    { en: 'frog', ko: '개구리', e: '🐸' }, { en: 'ant', ko: '개미', e: '🐜' },
    // 음식·음료 추가
    { en: 'rice', ko: '밥/쌀', e: '🍚' }, { en: 'soup', ko: '국/수프', e: '🍲' },
    { en: 'juice', ko: '주스', e: '🧃' }, { en: 'cookie', ko: '쿠키', e: '🍪' },
    // 학교·물건 추가
    { en: 'desk', ko: '책상', e: '🪑' }, { en: 'pen', ko: '펜', e: '🖊️' },
    { en: 'ruler', ko: '자', e: '📏' }, { en: 'door', ko: '문', e: '🚪' },
    // 형용사 추가
    { en: 'big', ko: '큰', e: '🔆' }, { en: 'small', ko: '작은', e: '🔅' },
    { en: 'fast', ko: '빠른', e: '⚡' }
];

// 회화: 묻는 말 ↔ 답하는 말 (3~4학년군 의사소통 표현)
const TALKS = [
    { q: `A: How are you?<br>B: ___`, a: `I'm fine, thank you.`, tts: 'How are you?',
      w: [`I'm ten years old.`, `It's Monday.`, `Yes, I can.`],
      hint: `안부를 물으면 '기분'으로 답해!`,
      pr: `<b>How are you?</b>는 안부 인사! <b>I'm fine / I'm great / I'm good</b>처럼 기분으로 답해.` },
    { q: `A: What's this? 🐶<br>B: ___`, a: `It's a dog.`, tts: `What's this?`,
      w: [`I'm fine.`, `Yes, I do.`, `See you later.`],
      hint: `'이게 뭐야?'에는 물건 이름으로!`,
      pr: `<b>What's this?</b>(이게 뭐야?)에는 <b>It's a ___</b>로 이름을 답해!` },
    { q: `A: Can you swim?<br>B: ___ (응, 할 수 있어!)`, a: `Yes, I can.`, tts: 'Can you swim?',
      w: [`No, I don't.`, `I'm sorry.`, `It's sunny.`],
      hint: `can으로 물으면 can으로 답해!`,
      pr: `<b>Can you ~?</b>로 물으면 <b>Yes, I can. / No, I can't.</b>로 답해!` },
    { q: `A: How old are you?<br>B: ___ (열 살이야)`, a: `I'm ten years old.`, tts: 'How old are you?',
      w: [`I'm fine, thank you.`, `It's ten o'clock.`, `I like apples.`],
      hint: `나이를 묻고 있어!`,
      pr: `<b>How old ~?</b>는 나이! <b>I'm ___ years old.</b>로 답해. 시각(o'clock)과 헷갈리지 마!` },
    { q: `A: What time is it?<br>B: ___ (3시야)`, a: `It's three o'clock.`, tts: 'What time is it?',
      w: [`I'm three years old.`, `It's Tuesday.`, `Three apples, please.`],
      hint: `시각을 묻고 있어!`,
      pr: `<b>What time is it?</b>은 시각! <b>It's ___ o'clock.</b>으로 답해.` },
    { q: `A: What day is it today?<br>B: ___ (월요일이야)`, a: `It's Monday.`, tts: 'What day is it today?',
      w: [`It's three o'clock.`, `It's sunny.`, `It's my book.`],
      hint: `요일을 묻고 있어!`,
      pr: `<b>What day ~?</b>는 요일! Monday, Tuesday... 요일 이름으로 답해.` },
    { q: `A: Do you like pizza?<br>B: ___ (응, 좋아해!)`, a: `Yes, I do.`, tts: 'Do you like pizza?',
      w: [`Yes, I can.`, `No, I can't.`, `I'm fine.`],
      hint: `Do로 물으면 do로 답해!`,
      pr: `<b>Do you like ~?</b>에는 <b>Yes, I do. / No, I don't.</b> can이 아니야!` },
    { q: `A: How's the weather? ☀️<br>B: ___`, a: `It's sunny.`, tts: `How's the weather?`,
      w: [`It's Monday.`, `I'm happy.`, `It's a sun.`],
      hint: `날씨를 묻고 있어!`,
      pr: `<b>How's the weather?</b>는 날씨! It's sunny / rainy / snowy / cloudy로 답해.` },
    { q: `A: Where is my bag?<br>B: ___ (책상 위에 있어!)`, a: `It's on the desk.`, tts: 'Where is my bag?',
      w: [`It's three o'clock.`, `Yes, it is.`, `I have a bag.`],
      hint: `위치를 묻고 있어! '위에'는?`,
      pr: `<b>Where ~?</b>는 위치! <b>on(위) / in(안) / under(아래)</b>로 답해.` },
    { q: `A: Let's play soccer!<br>B: ___ (좋아!)`, a: `Sounds good!`, tts: `Let's play soccer!`,
      w: [`I'm sorry to hear that.`, `Good night.`, `It's a ball.`],
      hint: `'같이 하자!'에 찬성하는 말은?`,
      pr: `<b>Let's ~!</b>(같이 하자!)에 찬성할 땐 <b>Sounds good! / Okay!</b>` },
    { q: `처음 만난 친구에게 <b>이름을 알려 줄 때</b>는?`, a: `Hi, my name is Mina.`,
      w: [`How much is it?`, `See you later.`, `Don't run!`],
      hint: `'내 이름은 ~야'라고 말해 보자!`,
      pr: `이름 소개는 <b>My name is ___.</b> 또는 <b>I'm ___.</b>` },
    { q: `복도에서 뛰는 친구에게 <b>'뛰지 마!'</b>라고 말하려면?`, a: `Don't run!`,
      w: [`Let's run!`, `Can you run?`, `I can run.`],
      hint: `하지 말라고 할 때 쓰는 말!`,
      pr: `하지 말라고 할 땐 <b>Don't + 동작!</b> (Don't run! Don't push!)` },
    { q: `A: What color is this? 🔴<br>B: ___ (빨간색이야!)`, a: `It's red.`, tts: `What color is this?`,
      w: [`It's a cat.`, `I'm fine.`, `It's Monday.`],
      hint: `색깔을 묻고 있어! 빨강은?`,
      pr: `색깔을 말할 때는 <b>It's + 색깔</b>! It's red(빨강) / blue(파랑) / green(초록).` },
    { q: `A: How many cats are there? 🐱🐱🐱<br>B: ___ (세 마리야!)`, a: `There are three.`, tts: `How many cats are there?`,
      w: [`It's three o'clock.`, `I'm three years old.`, `Three cats like me.`],
      hint: `수를 셀 때는 There are ~!`,
      pr: `개수는 <b>There are + 숫자</b>! There is(하나) / There are(둘 이상).` },
    { q: `A: What do you want? 🍕<br>B: ___ (피자 먹고 싶어!)`, a: `I want pizza.`, tts: `What do you want?`,
      w: [`I like pizza.`, `Yes, I do.`, `It's pizza.`],
      hint: `원하는 것을 말할 땐 I want ~!`,
      pr: `원하는 것을 말할 땐 <b>I want + 물건</b>! I want pizza. I want juice.` },
    { q: `A: Whose book is this?<br>B: ___ (내 책이야!)`, a: `It's my book.`, tts: `Whose book is this?`,
      w: [`It's a book.`, `I have a book.`, `Yes, it is.`],
      hint: `소유를 말할 때 my를 써!`,
      pr: `누구 것인지 말할 때는 <b>It's my ~</b>! my(내 것) / your(네 것).` },
    { q: `A: Can you help me, please?<br>B: ___ (물론이지!)`, a: `Sure!`, tts: `Can you help me, please?`,
      w: [`I'm sorry.`, `Good night.`, `No, thank you.`],
      hint: `부탁에 흔쾌히 응하는 말!`,
      pr: `부탁에 찬성할 때는 <b>Sure! / Of course! / Okay!</b>` }
];

// 문장 빈칸 (한 단어 입력)
const BLANKS = [
    { t: `I ___ swim. (나는 수영할 수 <b>있어</b>)`, a: 'can',
      hint: `'할 수 있다'는 c로 시작하는 3글자!`,
      pr: `'~할 수 있다'는 <b>can</b> + 동작! I can swim. I can sing.` },
    { t: `I ___ a dog. (나는 개를 <b>키우고 있어</b>)`, a: 'have',
      hint: `'가지고 있다'는 h로 시작하는 4글자!`,
      pr: `'가지고 있다'는 <b>have</b>! I have a dog. I have two books.` },
    { t: `I ___ apples. (나는 사과를 <b>좋아해</b>)`, a: 'like',
      hint: `'좋아하다'는 l로 시작하는 4글자!`,
      pr: `'좋아하다'는 <b>like</b>! I like apples.` },
    { t: `The cat is ___ the box. (고양이가 상자 <b>안에</b> 있어)`, a: 'in',
      hint: `'안'을 뜻하는 2글자!`,
      pr: `위치는 <b>in(안) / on(위) / under(아래)</b>! 상자 안이니까 in.` },
    { t: `The book is ___ the desk. (책이 책상 <b>위에</b> 있어)`, a: 'on',
      hint: `'위'를 뜻하는 2글자!`,
      pr: `위치는 <b>in(안) / on(위) / under(아래)</b>! 책상 위니까 on.` },
    { t: `The ball is ___ the chair. (공이 의자 <b>아래에</b> 있어)`, a: 'under',
      hint: `'아래'를 뜻하는 5글자, u로 시작!`,
      pr: `위치는 <b>in(안) / on(위) / under(아래)</b>! 의자 아래니까 under.` },
    { t: `I ___ happy. (나는 행복해)`, a: 'am',
      hint: `I와 짝꿍인 2글자!`,
      pr: `나(I)는 <b>am</b>과 짝꿍! I am happy. I am ten years old.` },
    { t: `It ___ sunny today. (오늘은 날씨가 맑아)`, a: 'is',
      hint: `It과 짝꿍인 2글자!`,
      pr: `It은 <b>is</b>와 짝꿍! It is sunny. = It's sunny.` },
    { t: `___ you help me? (나 좀 도와줄 수 있어?)`, a: 'can',
      hint: `'~할 수 있어?'라고 부탁할 때!`,
      pr: `부탁할 땐 <b>Can you ~?</b> Can you help me?` },
    { t: `___ down, please. (앉아 주세요)`, a: 'sit',
      hint: `'앉다'는 s로 시작하는 3글자!`,
      pr: `교실 표현! <b>Sit down(앉으세요) / Stand up(일어나세요) / Open your book(책을 펴세요)</b>` },
    { t: `I can ___ very fast. (나는 아주 빨리 <b>달릴</b> 수 있어)`, a: 'run',
      hint: `'달리다'는 r로 시작하는 3글자!`,
      pr: `can 뒤에는 동작! I can <b>run</b>. I can <b>jump</b>.` },
    { t: `Open your ___, please. (책을 펴 주세요)`, a: 'book',
      hint: `'책'을 영어로!`,
      pr: `교실 표현! <b>Open your book.</b> 책 = book.` },
    { t: `I ___ a rabbit. (나는 토끼를 <b>키우고 싶어</b>)`, a: 'want',
      hint: `'원하다·하고 싶다'는 w로 시작하는 4글자!`,
      pr: `'원하다/하고 싶다'는 <b>want</b>! I want a rabbit. I want juice.` },
    { t: `The dog is ___ the desk. (개가 책상 <b>아래에</b> 있어)`, a: 'under',
      hint: `'아래'를 뜻하는 5글자, u로 시작!`,
      pr: `위치는 <b>in(안) / on(위) / under(아래)</b>! 책상 아래니까 under.` },
    { t: `___ up, please. (일어나 주세요)`, a: 'stand',
      hint: `'서다·일어나다'는 s로 시작하는 5글자!`,
      pr: `교실 표현! <b>Stand up(일어서세요) / Sit down(앉으세요)</b> 짝으로 외우자!` },
    { t: `I ___ English. (나는 영어를 <b>좋아해</b>)`, a: 'like',
      hint: `'좋아하다'는 l로 시작하는 4글자!`,
      pr: `'좋아하다'는 <b>like</b>! I like English. I like apples.` },
    { t: `This is ___ book. (이것은 <b>내</b> 책이야)`, a: 'my',
      hint: `'내'를 뜻하는 2글자, m으로 시작!`,
      pr: `<b>my(내 것) / your(네 것)</b>! This is <b>my</b> book.` }
];

// 바른 어순 고르기
const ORDERS = [
    { ko: '나는 학생입니다.', a: 'I am a student.', w: ['Am I a student.', 'Student a am I.', 'I student am a.'] },
    { ko: '너는 수영할 수 있니?', a: 'Can you swim?', w: ['You can swim?', 'Swim you can?', 'Can swim you?'] },
    { ko: '나는 사과 두 개를 가지고 있어.', a: 'I have two apples.', w: ['I two have apples.', 'Have I apples two.', 'Apples two have I.'] },
    { ko: '이것은 내 책이야.', a: 'This is my book.', w: ['This my is book.', 'Is this book my.', 'My this book is.'] },
    { ko: '문을 열지 마!', a: `Don't open the door!`, w: [`Open don't the door!`, `The door open don't!`, `Don't the open door!`] },
    { ko: '같이 축구 하자!', a: `Let's play soccer!`, w: [`Play let's soccer!`, `Soccer play let's!`, `Let's soccer play!`] },
    { ko: '고양이가 상자 안에 있어.', a: 'The cat is in the box.', w: ['The cat in is the box.', 'In the cat is the box.', 'The box is in the cat.'] },
    { ko: '나는 노래를 잘 못해.', a: `I can't sing.`, w: [`I sing can't.`, `Can't I sing.`, `Sing I can't.`] }
];

// 듣기 종합 (문장 듣고 뜻/단어 찾기)
const LISTENS = [
    { en: 'I have two dogs.', ko: '나는 개 두 마리를 키워요.', blank: 'two' },
    { en: 'I can swim very well.', ko: '나는 수영을 아주 잘해요.', blank: 'swim' },
    { en: `It's sunny today.`, ko: '오늘은 날씨가 맑아요.', blank: 'sunny' },
    { en: `Don't run in the classroom.`, ko: '교실에서 뛰지 마세요.', blank: 'run' },
    { en: 'My birthday is on Monday.', ko: '내 생일은 월요일이에요.', blank: 'Monday' },
    { en: 'I like pizza and milk.', ko: '나는 피자와 우유를 좋아해요.', blank: 'pizza' },
    { en: 'The cat is under the desk.', ko: '고양이가 책상 아래에 있어요.', blank: 'under' },
    { en: 'Open your book, please.', ko: '책을 펴 주세요.', blank: 'book' },
    { en: 'She is my mom.', ko: '그분은 우리 엄마예요.', blank: 'mom' },
    { en: 'I am ten years old.', ko: '나는 열 살이에요.', blank: 'ten' }
];

// ════ 문제 생성기 ════
// 반환: { text, answer(문자열), type:'mc'|'input', choices?, hint, placeholder?, tts?, cat }
const spellOut = w => w.split('').join('-');
function pickOthers(list, item, n, field) {
    const out = new Set();
    let guard = 0;
    while (out.size < n && guard++ < 200) {
        const o = pick(list);
        if (o !== item && o[field] !== item[field]) out.add(o[field]);
    }
    return [...out];
}

// ─ 알파벳: 대소문자 식별·읽기 [4영01-02] / 듣고 알파벳 고르기 [4영01-01] ─
const A2Z = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const otherCaps = (ans, n) => shuffle(A2Z.filter(L => L !== ans)).slice(0, n);
function genAlphabet() {
    const up = pick(A2Z), low = up.toLowerCase();
    const r = Math.random();
    if (r < 0.4) {
        return { type: 'mc', cat: 'alpha',
            text: `대문자 <b style="font-size:1.5em;">${up}</b> 의 <b>소문자</b>는?`,
            answer: low, choices: shuffle([low, ...otherCaps(up, 3).map(L => L.toLowerCase())]),
            hint: `알파벳 ${up}의 작은 글자야!`,
            principle: `알파벳은 <b>대문자(${up})</b>와 <b>소문자(${low})</b>가 짝을 이뤄. 모양을 견주며 외우자!`,
            solution: `${up} ↔ <b>${low}</b>` };
    } else if (r < 0.7) {
        return { type: 'mc', cat: 'alpha',
            text: `소문자 <b style="font-size:1.5em;">${low}</b> 의 <b>대문자</b>는?`,
            answer: up, choices: shuffle([up, ...otherCaps(up, 3)]),
            hint: `알파벳 ${low}의 큰 글자야!`,
            principle: `대문자 ${up} ↔ 소문자 ${low}. 문장 첫 글자와 이름은 <b>대문자</b>로 시작해!`,
            solution: `${low} ↔ <b>${up}</b>` };
    } else {
        return { type: 'mc', cat: 'alpha', tts: up,
            text: `&#x1F50A; 잘 듣고, 들리는 <b>알파벳</b>을 골라 봐!`,
            answer: up, choices: shuffle([up, ...otherCaps(up, 3)]),
            hint: `대문자/소문자 짝은 ${up}/${low}야.`,
            principle: `알파벳 <b>이름 소리</b>를 듣고 글자를 찾는 연습! 🔊 버튼으로 다시 들어도 돼.`,
            solution: `들린 알파벳: <b>${up}</b> (${low})` };
    }
}
// ─ 파닉스: 소리-철자 관계 [4영01-04]·[4영02-03] ─
// 파닉스 안전 단어: 첫 글자=첫소리, 끝 글자=끝소리가 분명한 단어만
// (묵음 e: grape·cake·nose·dance·five·nine·one / sh·ch: fish·watch / 첫소리 불일치: one·umbrella·eye 제외)
const PHON_SAFE = new Set(['dog','cat','pig','duck','sun','hand','milk','bag','book','ball','bird','red','run','swim','jump','ten','moon','rain','green','black','pink','mom','dad','foot','bread','egg','lion']);
const PHON = WORDS.filter(w => PHON_SAFE.has(w.en));
function genPhonics() {
    const w = pick(PHON), first = w.en[0], last = w.en[w.en.length - 1];
    const r = Math.random();
    if (r < 0.4) {
        const ds = shuffle(A2Z.map(L => L.toLowerCase()).filter(L => L !== first)).slice(0, 3);
        return { type: 'mc', cat: 'phonics',
            text: `${w.e} '<b>${w.en}</b>' 의 <b>첫소리(첫 글자)</b>는?`,
            answer: first, choices: shuffle([first, ...ds]),
            hint: `'${w.en}'를 천천히 소리 내면 맨 앞 소리가 들려!`,
            principle: `단어의 <b>첫소리</b>를 잡으면 읽기가 쉬워져. ${w.en} → '${first}' 소리로 시작!`,
            solution: `${w.en}의 첫 글자 → <b>${first}</b>` };
    } else if (r < 0.7) {
        const ds = shuffle(A2Z.map(L => L.toLowerCase()).filter(L => L !== last)).slice(0, 3);
        return { type: 'mc', cat: 'phonics',
            text: `${w.e} '<b>${w.en}</b>' 의 <b>끝소리(끝 글자)</b>는?`,
            answer: last, choices: shuffle([last, ...ds]),
            hint: `'${w.en}'의 맨 끝 소리를 들어 봐!`,
            principle: `단어의 <b>끝소리</b>도 중요해. ${w.en} → '${last}' 소리로 끝나!`,
            solution: `${w.en}의 끝 글자 → <b>${last}</b>` };
    } else {
        const ds = shuffle(PHON.filter(x => x.en[0] !== first)).slice(0, 3);
        return { type: 'mc', cat: 'phonics',
            text: `다음 중 '<b>${first}</b>' 소리로 <b>시작하는</b> 단어는?`,
            answer: w.en, choices: shuffle([w.en, ...ds.map(x => x.en)]),
            hint: `맨 앞 글자가 '${first}'인 단어를 찾아!`,
            principle: `같은 소리로 시작하는 단어를 모으면 파닉스가 늘어! '${first}' → ${w.en}`,
            solution: `'${first}'로 시작 → <b>${w.en}</b> ${w.e}` };
    }
}

function genQuestion(tier, roll) {
    // ─ 1단계: 단어의 풀숲 (뜻 ↔ 단어, 듣고 고르기) + 알파벳 ─
    if (tier === 1) {
        if (Math.random() < 0.25) return genAlphabet(); // 입문 기초: 알파벳 대소문자
        const r1 = (roll !== undefined) ? roll : Math.random();
        const w = pick(WORDS);
        if (r1 < 0.35) {
            return { type: 'mc', cat: 'vocab',
                     text: `${w.e} '<b>${w.ko}</b>'를 영어로 하면?`,
                     answer: w.en, choices: shuffle([w.en, ...pickOthers(WORDS, w, 3, 'en')]),
                     hint: `'${w.en[0]}'로 시작하는 ${w.en.length}글자야!`,
                     principle: `단어는 <b>그림과 묶어서</b> 외우면 오래 남아! ${w.e} 하면 바로 <b>${w.en}</b>이 떠오르게 연습하자.`,
                     solution: `${w.ko} = <b>${w.en}</b> (${spellOut(w.en)})` };
        } else if (r1 < 0.7) {
            return { type: 'mc', cat: 'vocab',
                     text: `'<b>${w.en}</b>'의 뜻은 무엇일까?`,
                     answer: w.ko, choices: shuffle([w.ko, ...pickOthers(WORDS, w, 3, 'ko')]),
                     hint: `${w.e} 이 그림을 떠올려 봐!`,
                     principle: `모르는 단어가 나오면 <b>첫 소리</b>를 읽어 보자! ${w.en}의 '${w.en[0]}' 소리에서 힌트를 얻을 수 있어.`,
                     solution: `<b>${w.en}</b> = ${w.ko} ${w.e}` };
        } else {
            return { type: 'mc', cat: 'listen', tts: w.en,
                     text: `&#x1F50A; 잘 듣고, <b>들린 단어</b>를 골라 봐!`,
                     answer: w.en, choices: shuffle([w.en, ...pickOthers(WORDS, w, 3, 'en')]),
                     hint: `뜻은 '${w.ko}'야! ${w.e}`,
                     principle: `듣기는 <b>첫 소리</b>에 집중! 단어의 시작 소리만 잡아도 보기에서 고를 수 있어. 🔊 버튼으로 여러 번 들어도 돼.`,
                     solution: `들린 단어: <b>${w.en}</b> (${w.ko} ${w.e})` };
        }
    }
    // ─ 2단계: 스펠링 동굴 (철자 쓰기, 빠진 글자, 받아쓰기) + 파닉스 ─
    if (tier === 2) {
        if (Math.random() < 0.3) return genPhonics(); // 소리-철자 관계(파닉스)
        const r2 = (roll !== undefined) ? roll : Math.random();
        const w = pick(WORDS);
        if (r2 < 0.45) {
            return { type: 'input', cat: 'spell',
                     text: `${w.e} '<b>${w.ko}</b>'를 영어로 쓰면? (${w.en.length}글자)`,
                     answer: w.en, placeholder: '영어 단어를 쓰세요',
                     steps: [
                         { text: `①단계 — '${w.ko}'의 <b>첫 글자</b>만 써 봐!`, answer: w.en[0], placeholder: '한 글자',
                           hint: `'${w.en[0]}' 소리로 시작해!` },
                         { text: `②단계 — <b>${w.en[0]} ${'_ '.repeat(w.en.length - 1).trim()}</b> 나머지를 채워 전체 단어를 쓰자!`, answer: w.en, placeholder: '전체 단어',
                           hint: spellOut(w.en) }
                     ],
                     hint: `'${w.en[0]}'로 시작하는 ${w.en.length}글자야!`,
                     principle: `스펠링은 <b>소리 내면서 한 글자씩</b>! 입으로 읽으며 쓰면 손이 기억해.`,
                     solution: `${spellOut(w.en)} → <b>${w.en}</b> (${w.ko})` };
        } else if (r2 < 0.75) {
            const bi = ri(1, w.en.length - 1);
            const shown = w.en.split('').map((ch, i) => i === bi ? '◻' : ch).join(' ');
            return { type: 'input', cat: 'spell',
                     text: `${w.e} <b style="letter-spacing:2px;">${shown}</b> — 빈칸의 <b>글자 하나</b>는? (뜻: ${w.ko})`,
                     answer: w.en[bi], placeholder: '한 글자',
                     hint: `단어 전체를 소리 내 읽어 봐! '${w.ko}'를 영어로 하면 ${w.en.length}글자야.`,
                     principle: `빠진 글자는 <b>단어를 소리 내 읽으면서</b> 찾자! 입 모양이 글자를 알려 줘.`,
                     solution: `<b>${w.en}</b> (${spellOut(w.en)}) — 빈칸은 '<b>${w.en[bi]}</b>'` };
        } else {
            return { type: 'input', cat: 'listen', tts: w.en,
                     text: `&#x1F50A; 잘 듣고, 들린 단어를 <b>영어로</b> 써 보자!`,
                     answer: w.en, placeholder: '들린 단어',
                     hint: `뜻은 '${w.ko}'! '${w.en[0]}'로 시작하는 ${w.en.length}글자야.`,
                     principle: `받아쓰기는 <b>들리는 소리 순서대로</b> 한 글자씩! 🔊 버튼으로 다시 들으면서 써 봐.`,
                     solution: `들린 단어: <b>${w.en}</b> (${spellOut(w.en)}, ${w.ko})` };
        }
    }
    // ─ 3단계: 회화의 둥지 (대화 완성) ─
    if (tier === 3) {
        const t = pick(TALKS);
        const sol = t.q.includes('___') ? t.q.replace('___', `<b>${t.a}</b>`) : `정답 표현: <b>${t.a}</b>`;
        return { type: 'mc', cat: 'talk', tts: t.tts || null,
                 text: t.q,
                 answer: t.a, choices: shuffle([t.a, ...t.w]),
                 hint: t.hint, principle: t.pr, solution: sol };
    }
    // ─ 4단계: 문장의 도장 (빈칸 채우기, 어순) ─
    if (tier === 4) {
        const r4 = (roll !== undefined) ? roll : Math.random();
        if (r4 < 0.55) {
            const b = pick(BLANKS);
            return { type: 'input', cat: 'sent',
                     text: `빈칸에 알맞은 단어를 쓰자!<br><b>${b.t}</b>`,
                     answer: b.a, placeholder: '단어를 쓰세요',
                     hint: b.hint, principle: b.pr,
                     solution: b.t.replace('___', `<b>${b.a}</b>`) };
        } else {
            const o = pick(ORDERS);
            return { type: 'mc', cat: 'sent',
                     text: `'<b>${o.ko}</b>'<br>바르게 쓴 문장은?`,
                     answer: o.a, choices: shuffle([o.a, ...o.w]),
                     hint: `영어 문장은 <b>누가 → 어떻다/하다</b> 순서야!`,
                     principle: `영어 어순의 기본은 <b>누가(I, You) + 하다(am, can, have) + 무엇을</b>! 우리말과 순서가 달라서 통째로 소리 내 읽는 게 최고야.`,
                     solution: `${o.ko} → <b>${o.a}</b>` };
        }
    }
    // ─ 5단계: 전설의 제단 (듣기 종합) ─
    const r5 = (roll !== undefined) ? roll : Math.random();
    const L = pick(LISTENS);
    if (r5 < 0.5) {
        const wrongs = pickOthers(LISTENS, L, 3, 'ko');
        return { type: 'mc', cat: 'listen', tts: L.en,
                 text: `&#x1F50A; 문장을 잘 듣고, 알맞은 <b>뜻</b>을 골라 봐!`,
                 answer: L.ko, choices: shuffle([L.ko, ...wrongs]),
                 hint: `들리는 단어 중 <b>아는 단어 하나</b>만 잡아도 뜻을 짐작할 수 있어!`,
                 principle: `문장 듣기는 <b>다 안 들려도 괜찮아</b>! 아는 단어부터 잡고 뜻을 짐작하는 게 진짜 듣기 실력이야.`,
                 solution: `"<b>${L.en}</b>" = ${L.ko}` };
    } else {
        const shown = L.en.replace(L.blank, '___');
        return { type: 'input', cat: 'listen', tts: L.en,
                 text: `&#x1F50A; 들은 문장: <b>${shown}</b><br>빈칸에 들렸던 단어는?`,
                 answer: L.blank, placeholder: '들린 단어',
                 hint: `뜻은 "${L.ko}"야!`,
                 principle: `빈칸 받아쓰기는 <b>문장의 뜻</b>을 먼저 생각하면 쉬워져! 뜻이 단어를 알려 줘.`,
                 solution: `"<b>${L.en}</b>" (${L.ko}) — 빈칸은 <b>${L.blank}</b>` };
    }
}

// ════ 게임 상태 ════
const game = {
    caught: new Set(JSON.parse(localStorage.getItem('pokeeng-dex') || '[]')),
    briefed: new Set(JSON.parse(localStorage.getItem('pokeeng-briefed') || '[]')),
    teraSet: new Set(JSON.parse(localStorage.getItem('pokeeng-tera') || '[]')),
    stats: JSON.parse(localStorage.getItem('pokeeng-stats') || '{}'),  // 유형별 {c:정답, t:시도}
    vmaxCleared: new Set(JSON.parse(localStorage.getItem('pokeeng-vmax') || '[]')),
    shinySet: new Set(JSON.parse(localStorage.getItem('pokeeng-shiny') || '[]')),
    evolvedSet: new Set(JSON.parse(localStorage.getItem('pokeeng-evolved') || '[]')),
    dust: parseInt(localStorage.getItem('pokeeng-dust') || '0', 10),
    daily: JSON.parse(localStorage.getItem('pokeeng-daily') || 'null'),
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
const EVOLVE = {172:{to:25,name:'피카츄',cost:15},252:{to:253,name:'나무돌이',cost:20},255:{to:256,name:'영치코',cost:20},258:{to:259,name:'늪짱이',cost:20},41:{to:42,name:'골뱃',cost:15},74:{to:75,name:'데구리',cost:18},280:{to:281,name:'키르리아',cost:20},374:{to:375,name:'메탕그',cost:25}};




function save() {
    try {
        localStorage.setItem('pokeeng-dex', JSON.stringify([...game.caught]));
        localStorage.setItem('pokeeng-briefed', JSON.stringify([...game.briefed]));
        localStorage.setItem('pokeeng-tera', JSON.stringify([...game.teraSet]));
        localStorage.setItem('pokeeng-vmax', JSON.stringify([...game.vmaxCleared]));
        localStorage.setItem('pokeeng-stats', JSON.stringify(game.stats));
        localStorage.setItem('pokeeng-shiny', JSON.stringify([...game.shinySet]));
        localStorage.setItem('pokeeng-evolved', JSON.stringify([...game.evolvedSet]));
        localStorage.setItem('pokeeng-dust', String(game.dust));
        localStorage.setItem('pokeeng-daily', JSON.stringify(game.daily));
    } catch (e) {}
}

// ════ VMAX 레이드 보스 (지역 포켓몬을 모두 잡으면 출현) ════
const RAIDS = {
    grass:  { id: 6,   name: '리자몽',   lv: 45 },
    cave:   { id: 143, name: '잠만보',   lv: 55 },
    dragon: { id: 330, name: '플라이곤', lv: 70 },
    angle:  { id: 65,  name: '후딘',     lv: 60 },
    legend: { id: 487, name: '기라티나', lv: 90 }
};



// 메가스톤: VMAX 레이드를 1번이라도 클리어하면 획득


// ════ 메가 진화 ════



// ════ 작전 브리핑 (지역 첫 입장 시 1회) ════
const BRIEFINGS = {
    grass: `&#x2460; 단어는 <b>그림과 소리로</b> 묶어 외우자! 🐶 보면 바로 dog!<br>
            &#x2461; 모르는 단어는 <b>첫 소리</b>부터 읽어 보기!`,
    cave: `&#x2460; 스펠링은 <b>소리 내면서 한 글자씩</b>!<br>
           &#x2461; 🔊 듣기 문제는 <b>여러 번 들어도</b> 괜찮아!`,
    dragon: `&#x2460; <b>묻는 말</b>을 먼저 잡자! How(어떻게)? What(무엇)? Can(할 수 있어)?<br>
             &#x2461; can으로 물으면 <b>can</b>으로, do로 물으면 <b>do</b>로 답해!<br>
             &#x2462; 헷갈리면 대화를 <b>소리 내서</b> 읽어 보기!`,
    angle: `&#x2460; 영어 어순은 <b>누가 → 하다 → 무엇</b>! (I have a dog)<br>
            &#x2461; 위치는 <b>on(위) / in(안) / under(아래)</b>!<br>
            &#x2462; 문장은 통째로 <b>소리 내 읽기</b>가 최고!`,
    legend: `듣기 3단계 작전!<br>
             &#x2460; 다 안 들려도 <b>아는 단어</b>부터 잡기<br>
             &#x2461; 잡은 단어로 <b>뜻을 짐작</b>하기<br>
             &#x2462; 🔊 다시 듣기로 <b>확인</b>하기!`
};





function openSchool() {
    // 영어 게임은 워크시트 대신 단어장 (발음 듣기 지원)
    const list = $('wordbookList');
    list.innerHTML = WORDS.map(w => `<div style="display:flex; align-items:center; gap:8px; padding:4px 0; border-bottom:1px dashed #ddd;">
        <span style="width:30px; text-align:center; font-size:1.1rem;">${w.e}</span>
        <b style="width:92px;">${w.en}</b>
        <span style="flex:1; font-size:0.88rem;">${w.ko}</span>
        <button class="pixel-btn blue" style="padding:4px 9px; font-size:0.75rem;" onclick="speak('${w.en}')">&#x1F50A;</button>
    </div>`).join('');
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
    game.raidSteps.forEach(s => { if (!s.cat) s.cat = 'talk'; });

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

// 문장 레이드: 문장 만들기를 4단계로 (문장의 도장 VMAX)
function genAngleRaid() {
    return [
        { type: 'mc', cat: 'sent', text: `[1/4] '<b>나는 학생입니다</b>'를 바르게 쓴 문장은?`,
          answer: 'I am a student.', choices: shuffle(['I am a student.', 'Am I a student.', 'I student am a.', 'A student am I.']),
          hint: `누가(I) → 어떻다(am) 순서!`, principle: `영어 어순: <b>누가 + 하다 + 무엇</b>! I am a student.`,
          solution: `나는 학생입니다 → <b>I am a student.</b>` },
        { type: 'input', cat: 'sent', text: `[2/4] I ___ a dog. (나는 개를 <b>키우고 있어</b>)`,
          answer: 'have', placeholder: '단어를 쓰세요',
          hint: `'가지고 있다'는 h로 시작하는 4글자!`, principle: `'가지고 있다'는 <b>have</b>! I have a dog.`,
          solution: `I <b>have</b> a dog.` },
        { type: 'mc', cat: 'sent', text: `[3/4] A: Where is my bag?<br>B: ___ (책상 <b>위에</b> 있어!)`,
          answer: `It's on the desk.`, choices: shuffle([`It's on the desk.`, `It's in the desk.`, `It's under the desk.`, `It's three o'clock.`]),
          hint: `위 = on, 안 = in, 아래 = under!`, principle: `위치는 <b>on(위) / in(안) / under(아래)</b>로 말해!`,
          solution: `책상 위에 → <b>It's on the desk.</b>` },
        { type: 'mc', cat: 'listen', tts: `Don't run in the classroom.`,
          text: `[4/4] &#x1F50A; 마지막! 잘 듣고 알맞은 <b>뜻</b>을 고르자!`,
          answer: '교실에서 뛰지 마세요.', choices: shuffle(['교실에서 뛰지 마세요.', '교실에서 달려 보세요.', '교실 문을 열어 주세요.', '교실이 아주 넓어요.']),
          hint: `Don't는 '하지 마!'라는 뜻이야.`, principle: `<b>Don't + 동작</b> = 하지 마! Don't run = 뛰지 마.`,
          solution: `"<b>Don't run in the classroom.</b>" = 교실에서 뛰지 마세요.` }
    ];
}

// 회화 레이드: 하나의 대화 상황을 4단계로 (한 단계 = 한 타격)
function genRaidScenario() {
    const kind = ri(1, 3);
    if (kind === 1) {
        // 아침 인사 시나리오
        return [
            { type: 'mc', cat: 'talk', text: `[1/4] 아침에 만난 친구! 알맞은 인사는?`,
              answer: 'Good morning!', choices: shuffle(['Good morning!', 'Good night!', 'Goodbye!', 'Sweet dreams!']),
              hint: `아침 인사야! morning은 '아침'!`, principle: `<b>Good morning(아침) / afternoon(오후) / evening(저녁) / night(잘 자)</b> — 시간대별 인사!`,
              solution: `아침 인사 → <b>Good morning!</b>` },
            { type: 'mc', cat: 'talk', tts: 'How are you?', text: `[2/4] A: How are you?<br>B: ___ (아주 좋아, 고마워!)`,
              answer: `I'm great, thank you!`, choices: shuffle([`I'm great, thank you!`, `I'm ten years old.`, `It's Monday.`, `It's a dog.`]),
              hint: `안부 인사에는 '기분'으로 답해!`, principle: `<b>How are you?</b>에는 I'm great / fine / good처럼 기분으로!`,
              solution: `How are you? → <b>I'm great, thank you!</b>` },
            { type: 'input', cat: 'spell', text: `[3/4] 헤어질 때 인사! '잘 가!'를 영어로 쓰면? (3글자)`,
              answer: 'bye', placeholder: '영어로 쓰세요',
              hint: `'b'로 시작하는 3글자! Good___라고도 해.`, principle: `헤어질 땐 <b>Bye! / Goodbye! / See you!</b>`,
              solution: `잘 가! → <b>bye</b> (b-y-e)` },
            { type: 'mc', cat: 'listen', tts: 'See you later!', text: `[4/4] &#x1F50A; 마지막! 친구가 한 말의 <b>뜻</b>은?`,
              answer: '나중에 봐!', choices: shuffle(['나중에 봐!', '지금 몇 시야?', '잘 잤어?', '이게 뭐야?']),
              hint: `See you는 '또 보자'는 뜻!`, principle: `<b>See you later!</b> = 나중에 봐! 헤어질 때 쓰는 인사야.`,
              solution: `"<b>See you later!</b>" = 나중에 봐!` }
        ];
    }
    if (kind === 2) {
        // 할 수 있는 일 시나리오 (can)
        return [
            { type: 'mc', cat: 'talk', text: `[1/4] '너 수영할 수 있어?'라고 물으려면?`,
              answer: 'Can you swim?', choices: shuffle(['Can you swim?', 'Do you swim me?', 'Are you swim?', 'Swim you can?']),
              hint: `'할 수 있어?'는 Can으로 시작!`, principle: `능력을 물을 땐 <b>Can you + 동작?</b> Can you swim? Can you sing?`,
              solution: `수영할 수 있어? → <b>Can you swim?</b>` },
            { type: 'mc', cat: 'talk', tts: 'Can you swim?', text: `[2/4] A: Can you swim?<br>B: ___ (응, 할 수 있어!)`,
              answer: 'Yes, I can.', choices: shuffle(['Yes, I can.', 'Yes, I do.', `No, I don't.`, `I'm fine.`]),
              hint: `can으로 물으면 can으로 답해!`, principle: `<b>Can you ~?</b> → <b>Yes, I can. / No, I can't.</b> do로 답하지 않아!`,
              solution: `응, 할 수 있어! → <b>Yes, I can.</b>` },
            { type: 'input', cat: 'sent', text: `[3/4] I can ___. (나는 <b>점프</b>할 수 있어!)`,
              answer: 'jump', placeholder: '단어를 쓰세요',
              hint: `'점프하다'는 j로 시작하는 4글자!`, principle: `can 뒤에는 동작! I can <b>jump</b>. I can <b>run</b>.`,
              solution: `I can <b>jump</b>. (j-u-m-p)` },
            { type: 'mc', cat: 'listen', tts: 'I can sing very well.', text: `[4/4] &#x1F50A; 마지막! 잘 듣고 알맞은 <b>뜻</b>을 고르자!`,
              answer: '나는 노래를 아주 잘해.', choices: shuffle(['나는 노래를 아주 잘해.', '나는 수영을 아주 잘해.', '나는 노래를 못해.', '너는 노래할 수 있니?']),
              hint: `sing은 '노래하다'!`, principle: `<b>I can ___ very well</b> = 나는 ~를 아주 잘해!`,
              solution: `"<b>I can sing very well.</b>" = 나는 노래를 아주 잘해.` }
        ];
    }
    // 시간·요일 시나리오
    return [
        { type: 'mc', cat: 'talk', text: `[1/4] '지금 몇 시야?'라고 물으려면?`,
          answer: 'What time is it?', choices: shuffle(['What time is it?', 'How old are you?', 'What day is it?', 'Where is it?']),
          hint: `time은 '시간'!`, principle: `시각은 <b>What time is it?</b> 나이는 How old, 요일은 What day!`,
          solution: `지금 몇 시야? → <b>What time is it?</b>` },
        { type: 'mc', cat: 'talk', tts: 'What time is it?', text: `[2/4] A: What time is it?<br>B: ___ (3시야!)`,
          answer: `It's three o'clock.`, choices: shuffle([`It's three o'clock.`, `I'm three years old.`, `It's Thursday.`, `Three cats!`]),
          hint: `시각은 o'clock으로 답해!`, principle: `시각 답하기: <b>It's ___ o'clock.</b> 나이(years old)와 헷갈리지 마!`,
          solution: `3시야 → <b>It's three o'clock.</b>` },
        { type: 'input', cat: 'spell', text: `[3/4] '<b>월요일</b>'을 영어로 쓰면? (6글자, M으로 시작)`,
          answer: 'Monday', placeholder: '영어로 쓰세요',
          hint: `M-o-n까지는 '문'처럼 읽어!`, principle: `요일: <b>Monday, Tuesday, Wednesday, Thursday, Friday</b> + 주말 Saturday, Sunday!`,
          solution: `월요일 → <b>Monday</b> (M-o-n-d-a-y)` },
        { type: 'mc', cat: 'listen', tts: 'My birthday is on Monday.', text: `[4/4] &#x1F50A; 마지막! 잘 듣고 알맞은 <b>뜻</b>을 고르자!`,
          answer: '내 생일은 월요일이야.', choices: shuffle(['내 생일은 월요일이야.', '내 생일은 일요일이야.', '오늘은 월요일이야.', '월요일에 만나자.']),
          hint: `birthday는 '생일'!`, principle: `<b>My birthday is on + 요일/날짜</b> = 내 생일은 ~야!`,
          solution: `"<b>My birthday is on Monday.</b>" = 내 생일은 월요일이야.` }
    ];
}





// ════ 문제 출제 ════
// 테라스탈: 테라스탈한 야생 개체는 결정화된 채 등장하며, 테라 타입 '하나'로 배틀 내내 고정 출제 (원작 고증)
const TERA_TYPES = { 1: '단어', 2: '스펠링', 3: '회화', 4: '문장', 5: '듣기' };
// 테라 타입은 지역 난이도를 넘지 않게 (초보 지역에 어려운 유형이 튀어나오지 않도록)
const TERA_CANDIDATES = { grass: [1, 2], cave: [1, 2], dragon: [1, 3], angle: [3, 4], legend: [3, 4] };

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
        setDialog(`✦ 테라 타입 <b>${TERA_TYPES[game.enemy.teraTier]}</b>! ${game.enemy.name}에게 영어 공격!`);
    } else {
        setDialog(`${game.enemy.name}에게 영어 공격!`);
    }

    const qa = $('questionArea');
    const isExpr = /^[\d\s×÷+\-=?°·…,()]+$/.test(q.text.replace(/<[^>]+>/g, ''));
    const qCard = `<div class="q-card${isExpr ? ' expr' : ''}">${q.text}</div>`;
    const ttsPart = q.tts ? `<div style="text-align:center; margin:2px 0 6px;"><button class="pixel-btn blue" onclick="speakCurrent()">&#x1F50A; 다시 듣기</button></div>` : '';
    const svgPart = q.svg ? `<div style="text-align:center; margin-bottom:4px;">${q.svg}</div>` : '';
    if (q.type === 'mc') {
        const wide = q.choices.some(c => String(c).replace(/<[^>]+>/g, '').length > 9); // 긴 보기(문장)는 1열로
        qa.innerHTML = qCard + ttsPart + svgPart + `<div class="q-options${wide ? ' wide' : ''}">` +
            q.choices.map((c, i) => `<div class="q-option" data-i="${i}" onclick="answerMC(this,${i})">${c}</div>`).join('') +
            '</div>';
    } else {
        qa.innerHTML = qCard + ttsPart + svgPart + `<div class="q-input-row">
            <input type="text" class="q-input" id="qInput" placeholder="${q.placeholder || '답을 쓰세요'}" onkeydown="if(event.key==='Enter')answerInput()">
            <button class="pixel-btn red" onclick="answerInput()">공격!</button>
        </div>`;
        setTimeout(() => { const i = $('qInput'); if (i) i.focus(); }, 100);
    }
    $('battleActions').innerHTML = `
        <button class="pixel-btn gold" onclick="showHintLine()">힌트</button>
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
                    <button class="pixel-btn blue" onclick="openSchool()">&#x1F4D2; 단어장 보기</button>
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
    ['alpha',  '알파벳', '🌿 단어의 풀숲(입문)'],
    ['phonics','파닉스', '⛰ 스펠링 동굴'],
    ['vocab',  '단어',   '🌿 단어의 풀숲'],
    ['spell',  '스펠링', '⛰ 스펠링 동굴'],
    ['talk',   '회화',   '🐉 회화의 둥지 · ⚡레이드'],
    ['sent',   '문장',   '🥋 문장의 도장'],
    ['listen', '듣기',   '✨ 전설의 제단 · 곳곳의 🔊 문제']
];




// ════ 사운드 (Web Audio) ════

document.addEventListener('click', ensureAudio, { once: true });




// ════ 초기화 ════
updateMapUI();
