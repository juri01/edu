// data-social.js — social 과목 데이터 (trio 구조로 재구축, 2026-06-17)
// 공유 engine.js + engine.css 사용(인라인 CSS 제거). 지역 = 난이도 tier(trio식: grass/cave/dragon/angle/legend = tier 1/2/3/5/4).
// 문항은 개념 5지선다라 trio의 steps(계산단계)가 없음 → 오답 스캐폴딩은 '보기 좁히기'(startSplit/answerSplit)를 과목 훅으로 유지.
// 통계·원리카드는 문항의 topic(지도/역사/공공기관)으로 묶음(cat 접두사에서 파생) → 트레이너 카드는 단원별 이해도 유지.
// 저장 키 프리픽스 social41-. 포켓몬은 4게임과 비중복, PokeAPI 권위 한글명.

const SPRITE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/';

// ── 유틸 ──
const $ = id => document.getElementById(id);
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmtAns = v => v;
const hasJong = n => { const c = n.charCodeAt(n.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; };
const ga = n => hasJong(n) ? '이' : '가';

// ════ 사냥터 = 난이도 tier (engine 계약: name,bg,hits,lv,tier,pool) — 4게임 비중복 포켓몬 ════
const AREAS = {
    grass: {
        name: '새내기 마을', bg: 'bg-grass', hits: 2, lv: [3, 8], tier: 1,
        pool: [
            { id: 175, name: '토게피' }, { id: 187, name: '통통코' }, { id: 161, name: '꼬리선' }, { id: 165, name: '레디바' },
            { id: 204, name: '피콘' },   { id: 194, name: '우파' },   { id: 108, name: '내루미' }, { id: 427, name: '이어롤' },
            { id: 315, name: '로젤리아' }, { id: 183, name: '마릴' },  { id: 298, name: '루리리' }, { id: 163, name: '부우부' }
        ]
    },
    cave: {
        name: '우리 고장', bg: 'bg-cave', hits: 3, lv: [9, 16], tier: 2,
        pool: [
            { id: 152, name: '치코리타' }, { id: 155, name: '브케인' }, { id: 158, name: '리아코' }, { id: 179, name: '메리프' },
            { id: 27, name: '모래두지' },  { id: 220, name: '꾸꾸리' }, { id: 231, name: '코코리' }, { id: 200, name: '무우마' },
            { id: 400, name: '비버통' },   { id: 311, name: '플러시' }, { id: 261, name: '포챠나' }, { id: 264, name: '직구리' }
        ]
    },
    dragon: {
        name: '탐험의 언덕', bg: 'bg-dragon', hits: 3, lv: [17, 26], tier: 3,
        pool: [
            { id: 138, name: '암나이트' }, { id: 140, name: '투구' },   { id: 345, name: '릴링' },   { id: 347, name: '아노딥스' },
            { id: 410, name: '방패톱스' }, { id: 564, name: '프로토가' }, { id: 207, name: '글라이거' }, { id: 195, name: '누오' },
            { id: 206, name: '노고치' },   { id: 287, name: '게을로' }, { id: 325, name: '피그점프' }, { id: 209, name: '블루' }
        ]
    },
    angle: {
        name: '지혜의 전당', bg: 'bg-dojo', hits: 4, lv: [24, 34], tier: 5,
        pool: [
            { id: 246, name: '애버라스' }, { id: 696, name: '티고라스' }, { id: 58, name: '가디' },   { id: 310, name: '썬더볼트' },
            { id: 335, name: '쟝고' },     { id: 221, name: '메꾸리' },  { id: 193, name: '왕자리' }, { id: 234, name: '노라키' },
            { id: 241, name: '밀탱크' },   { id: 235, name: '루브도' },  { id: 216, name: '깜지곰' }, { id: 304, name: '가보리' }
        ]
    },
    legend: {
        name: '시간의 유적', bg: 'bg-legend', hits: 5, lv: [46, 52], tier: 4,
        pool: [
            { id: 486, name: '레지기가스' }, { id: 377, name: '레지락' }, { id: 378, name: '레지아이스' },
            { id: 379, name: '레지스틸' },   { id: 894, name: '레지에레키' }
        ]
    }
};
const LEGEND_UNLOCK = 8; // 8마리 잡으면 전설의 유적 해금 (4게임 공통값)

// 테라스탈: 결정화된 개체가 "다른 난이도(tier)" 문제를 낸다 (engine startEncounter가 enemy.teraTier 사용)
const TERA_TYPES = { 1: '입문', 2: '기초', 3: '응용', 5: '심화' };
const TERA_CANDIDATES = { grass: [2, 3], cave: [1, 3], dragon: [2, 5], angle: [2, 3], legend: [2, 3, 5] };
// 트레이너 카드 능력치 = 단원(topic) — 문항 cat 접두사에서 파생 (engine renderTrainer 계약: [statKey, 라벨, 추천 사냥터])
const CATS = [['map', '지도 읽기', '탐험의 언덕'], ['his', '지역의 역사', '지혜의 전당'], ['gov', '공공기관·참여', '우리 고장']];
const topicOf = cat => (cat || '').split('-')[0] || 'etc';

const RANKS = [[0, '새내기 탐험가'], [3, '견습 탐험가'], [6, '마을 탐험가'], [9, '지역 박사'], [12, '고장 지킴이'], [15, '사회 마스터']];

// ════ 검증된 한국 사회 데이터 (생성기용) — 교사 검수 통과(사실 오류 없음) ════
const KOR = {
  gwangyeoksi: ['부산광역시', '대구광역시', '인천광역시', '광주광역시', '대전광역시', '울산광역시'],
  notGwangyeoksi: ['서울특별시', '세종특별자치시', '경기도', '강원특별자치도', '충청북도', '충청남도', '전북특별자치도', '전라남도', '경상북도', '경상남도', '제주특별자치도'],
  mapTerms: [
    { t: '방위표', d: '지도에서 방향(동서남북)을 알려 주는 것' },
    { t: '범례', d: '지도에 쓰인 기호의 뜻을 모아 설명해 둔 것' },
    { t: '축척', d: '실제 거리를 지도에서 줄인 정도를 나타낸 것' },
    { t: '등고선', d: '땅의 높낮이를 같은 높이끼리 선으로 이어 나타낸 것' },
    { t: '기호', d: '건물·시설 등을 지도에 간단히 나타낸 약속' }],
  directions: [['동쪽', '서쪽'], ['서쪽', '동쪽'], ['남쪽', '북쪽'], ['북쪽', '남쪽'], ['북동쪽', '남서쪽'], ['남서쪽', '북동쪽'], ['북서쪽', '남동쪽'], ['남동쪽', '북서쪽']],
  tangible: ['불국사', '석굴암', '수원화성', '경복궁', '첨성대', '숭례문', '다보탑', '석가탑', '팔만대장경'],
  intangible: ['판소리', '탈춤', '강강술래', '김장 문화', '종묘제례악', '줄다리기', '택견', '아리랑', '농악', '씨름'],
  // 위치 묻기용 — 유산명에 지역명이 들어간 쌍(예 '수원화성'→수원)은 정답 노출이라 제외(수원화성은 tangible엔 유지)
  heritageRegion: [['불국사', '경주'], ['석굴암', '경주'], ['첨성대', '경주'], ['종묘', '서울'], ['경복궁', '서울'], ['창덕궁', '서울'], ['해인사 장경판전', '합천'], ['공산성', '공주'], ['부석사', '영주'], ['미륵사지', '익산'], ['무령왕릉', '공주']],
  regions: ['경주', '수원', '서울', '합천', '공주', '부여', '안동', '강릉', '전주', '영주', '익산'],
  govRoles: [
    { k: '소방서', r: '불을 끄고 화재를 예방하며 위급한 사람을 구조하는' },
    { k: '경찰서', r: '질서를 지키고 주민의 안전을 책임지는' },
    { k: '도서관', r: '책을 빌려주고 자료를 찾아볼 수 있게 하는' },
    { k: '보건소', r: '예방접종을 하고 주민의 건강을 돌보는' },
    { k: '우체국', r: '편지와 물건(우편물)을 부치고 배달하는' },
    { k: '시청·구청', r: '지역의 살림과 행정 업무를 맡아보는' },
    { k: '기상청', r: '날씨를 관측하고 예보하는' },
    { k: '주민센터', r: '전입신고와 서류 발급 등 생활 행정을 돕는' }]
};
// answer를 0번으로, 나머지 풀에서 중복 없이 distractor 4개 → 5지선다
function mc5(answer, pool) { const d = []; const cand = pool.filter(x => x !== answer); while (d.length < 4 && cand.length) { const i = Math.floor(Math.random() * cand.length); d.push(cand.splice(i, 1)[0]); } return [answer, ...d]; }

// ════ 원리 카드: 함정 오답 교정 개념 카드 (cat별 principle/solution/hint) — 교사 저작·검수 ════
const PRINCIPLES = {
  'map-요소': { principle: '지도의 요소는 역할이 모두 달라요. <b>방위표</b>는 방향, <b>범례</b>는 기호의 뜻, <b>축척</b>은 실제 거리를 줄인 정도, <b>등고선</b>은 땅의 높낮이, <b>기호</b>는 건물·시설을 간단히 나타낸 약속이에요.', solution: '설명이 방향이면 방위표, 기호의 뜻이면 범례, 거리를 줄인 정도면 축척, 높낮이면 등고선, 간단히 나타낸 약속이면 기호예요.', hint: '그 설명이 방향·기호 뜻·줄인 거리·높낮이 중 무엇을 말하는지 먼저 찾아봐요.' },
  'map-방위': { principle: '방위는 짝으로 반대예요. <b>동↔서</b>, <b>남↔북</b>, <b>북동↔남서</b>, <b>북서↔남동</b>! 방위표가 없으면 지도의 <b>위쪽이 북쪽</b>이라고 약속해요.', solution: '동서남북을 머릿속 시계처럼 그리고 정반대 방향을 골라요. 위=북, 아래=남, 오른쪽=동, 왼쪽=서.', hint: '지도를 시계처럼 떠올려 봐요 — 그 방향의 정반대편은 어느 쪽일까요?' },
  'map-개념': { principle: '지도는 <b>위에서 내려다본 땅</b>을 일정하게 줄여 약속된 기호로 나타낸 그림이에요. 많이 줄일수록 같은 종이에 <b>더 넓은 지역</b>을 담을 수 있고, 위치·지형은 담아도 사람의 기분 같은 건 담을 수 없어요.', solution: '"옆에서 본 모습/실제 크기/상상"은 지도가 아니에요. "내려다본 모습을 줄였다"를 고르고, 담을 수 없는 정보(기분 등)는 제외해요.', hint: '지도는 하늘에서 땅을 내려다본 모습을 줄인 그림이라는 점을 떠올려 봐요.' },
  'map-위치': { principle: '우리나라 광역자치단체는 <b>모두 17개</b>예요(특별시1·광역시6·특별자치시1·도6·특별자치도3). <b>광역시</b>는 부산·대구·인천·광주·대전·울산 <b>6곳</b>뿐이에요.', solution: '이름 끝이 "광역시"인 6곳만 광역시예요. 서울(특별시)·세종(특별자치시)·도(道)는 광역시가 아니에요.', hint: '이름 끝이 "광역시"인 곳을 찾아봐요 — 특별시나 도(道)는 빼요.' },
  'his-유형': { principle: '문화유산은 <b>형태가 있으면 유형</b>(건축물·그림·책·탑), <b>형태가 없으면 무형</b>(노래·춤·기술·풍습)으로 나눠요. 둘 다 조상이 남긴 소중한 문화유산이에요.', solution: '손으로 만지거나 눈에 보이는 물건·건물이면 유형, 솜씨·공연처럼 행동으로 이어가면 무형이에요.', hint: '그것을 손으로 만질 수 있는지(유형), 아니면 솜씨·공연으로만 남는지(무형) 생각해 봐요.' },
  'his-답사': { principle: '<b>답사</b>는 문화유산이 있는 곳에 <b>직접 찾아가</b> 살펴보고 조사하는 활동이에요. 책·누리집 검색, 해설사에게 묻기, 박물관 방문도 좋지만 문화유산을 <b>망가뜨리는 것은 절대 안 돼요</b>.', solution: '"직접 가서 본다"면 답사예요. 조사 방법은 보호하는 방법만 옳고, 훼손하는 보기는 항상 틀린 답이에요.', hint: '문화유산은 소중히 지켜야 해요 — 망가뜨리는 방법은 옳은 조사가 아니에요.' },
  'his-지역': { principle: '문화유산은 그 지역의 역사와 이어져 있어요. <b>경주</b>는 신라의 옛 도읍이라 불국사·석굴암·첨성대가 모여 있고, 수원화성은 수원, 종묘·경복궁은 서울에 있어요.', solution: '유명 문화유산이 어느 도시의 역사와 연결되는지 짝지어요. 신라=경주, 조선 궁궐·종묘=서울처럼 묶어 외우면 쉬워요.', hint: '불국사·석굴암은 신라의 도읍이던 도시에 모여 있어요. 그 도시는 어디일까요?' },
  'his-개념': { principle: '<b>문화유산</b>은 조상이 남긴 소중한 문화적 가치가 있는 것이라 잘 보존해야 해요. <b>유네스코</b>는 세계유산을 정하고 보호하는 국제기구, <b>박물관</b>은 유물을 모아 전시·보존하는 곳이에요. 역사 조사 대상은 과거의 것이라 미래(내일 날씨)는 해당 없어요.', solution: '보존 까닭은 조상의 지혜가 담겨서, 국제기구는 유네스코, 유물 전시 장소는 박물관으로 골라요. 역사 조사는 옛 건물·인물·기록·지명처럼 과거의 것만이에요.', hint: '역사는 지나간 일이에요 — 미래(내일 날씨)는 역사 조사 대상이 아니에요.' },
  'gov-기관': { principle: '<b>공공기관</b>은 주민 모두의 이익을 위해 나라·지자체가 세운 곳이에요(개인 가게는 아님). 소방서=화재·구조, 경찰서=질서·안전, 도서관=책·자료, 보건소=건강·예방접종, 우체국=우편물처럼 역할이 정해져 있어요.', solution: '"역할→기관"이면 그 일을 하는 기관을, "기관→역할"이면 그 기관이 맡은 일을 골라요. 개인이 운영하는 가게는 공공기관이 아니에요.', hint: '그 일이 불 끄기·안전·책·건강·우편 중 무엇인지 보면 어느 기관인지 알 수 있어요.' },
  'gov-참여': { principle: '<b>주민 참여</b>는 지역 문제를 풀기 위해 주민이 뜻을 모아 함께하는 거예요. 서명 운동·공청회·누리집 의견·주민 투표가 참여이고, <b>선거</b>는 대표(시장·도지사)를 직접 뽑는 방법이에요. 혼자 불평만 하는 건 참여가 아니에요.', solution: '의견을 내거나 행동으로 함께하는 보기를 고르고, 행동 없는 보기(불평만)는 참여가 아니므로 제외해요.', hint: '진짜 참여는 행동이 있어야 해요 — 불평만 하는 건 참여일까요?' }
};

// ════ 난이도 tier별 생성기 (지역특화 = 한국 전국 기준 랜덤) — choices[0]이 정답(출제 시 셔플), cat=topic-subtopic ════
const GEN = {
  1: [
    () => { const [a, b] = pick(KOR.directions); return { q: `<b>${a}</b>의 반대 방위는 무엇일까요?`, choices: mc5(b, KOR.directions.map(d => d[0])), expl: `${a}의 반대는 ${b}이에요. (동↔서, 남↔북, 북동↔남서, 북서↔남동)`, cat: 'map-방위' }; }
  ],
  2: [
    () => { const x = pick(KOR.mapTerms); return { q: `다음 설명에 알맞은 것은?<br>"${x.d}"`, choices: mc5(x.t, KOR.mapTerms.map(o => o.t)), expl: `${x.t}: ${x.d}.`, cat: 'map-요소' }; },
    () => { const x = pick(KOR.govRoles); return { q: `<b>${x.r}</b> 일을 하는 공공기관은?`, choices: mc5(x.k, KOR.govRoles.map(o => o.k)), expl: `${x.k}는 ${x.r} 일을 해요.`, cat: 'gov-기관' }; },
    () => { const x = pick(KOR.govRoles); return { q: `<b>${x.k}</b>에서 하는 일로 알맞은 것은?`, choices: mc5(x.r + ' 일', KOR.govRoles.map(o => o.r + ' 일')), expl: `${x.k}는 ${x.r} 일을 해요.`, cat: 'gov-기관' }; }
  ],
  3: [
    () => { const g = pick(KOR.gwangyeoksi); return { q: '다음 중 <b>광역시</b>는 어느 것일까요?', choices: mc5(g, KOR.notGwangyeoksi), expl: '광역시는 부산·대구·인천·광주·대전·울산 6곳이에요.', cat: 'map-위치' }; },
    () => { const a = pick(KOR.intangible); return { q: '다음 중 <b>무형 문화유산</b>은 어느 것일까요?', choices: mc5(a, KOR.tangible), expl: `${a}처럼 형태가 없는 것이 무형 문화유산이에요. (건축물·그림 등 형태가 있으면 유형)`, cat: 'his-유형' }; },
    () => { const a = pick(KOR.tangible); return { q: '다음 중 <b>유형 문화유산</b>은 어느 것일까요?', choices: mc5(a, KOR.intangible), expl: `${a}처럼 형태가 있는 것이 유형 문화유산이에요.`, cat: 'his-유형' }; },
    () => { const [h, reg] = pick(KOR.heritageRegion); return { q: `<b>${h}</b>${ga(h)} 있는 지역은 어디일까요?`, choices: mc5(reg, KOR.regions), expl: `${h}은(는) ${reg}에 있는 문화유산이에요.`, cat: 'his-지역' }; }
  ],
  5: [
    () => { return { q: '우리나라의 광역자치단체(시·도)는 모두 몇 개일까요?', choices: mc5('17개', ['15개', '16개', '18개', '19개', '20개']), expl: '특별시 1, 광역시 6, 특별자치시 1, 도 6, 특별자치도 3 → 모두 17개예요.', cat: 'map-위치' }; },
    () => { const n = pick(KOR.notGwangyeoksi); return { q: '다음 중 <b>광역시가 아닌</b> 곳은 어느 것일까요?', choices: mc5(n, KOR.gwangyeoksi), expl: `${n}은(는) 광역시가 아니에요. 광역시는 부산·대구·인천·광주·대전·울산 6곳이에요.`, cat: 'map-위치' }; },
    () => { return { q: '다음 중 <b>공공기관이 아닌</b> 곳은 어느 것일까요?', choices: mc5('개인이 운영하는 가게', shuffle(KOR.govRoles.map(o => o.k)).slice(0, 4)), expl: '공공기관은 주민 모두를 위해 나라·지방자치단체가 세운 곳이에요. 개인이 운영하는 가게는 공공기관이 아니에요.', cat: 'gov-기관' }; }
  ]
};

// ════ 고정 문제은행 (난이도 tier별, 5지선다) — choices[0]이 정답(출제 시 셔플), cat=topic-subtopic ════
const BANK = {
  1: [
    { q: '방위표가 없을 때, 지도의 위쪽은 어느 방위일까요?', choices: ['북쪽', '남쪽', '동쪽', '서쪽', '아래쪽'], expl: '약속상 지도의 위쪽은 북쪽, 아래쪽은 남쪽이에요.', cat: 'map-방위' },
    { q: '지도에서 방향(동서남북)을 알려 주는 것은 무엇일까요?', choices: ['방위표', '범례', '축척', '등고선', '기호'], expl: '방위표는 지도에서 방향을 알려 줘요. 방위표가 없으면 지도의 위쪽이 북쪽이에요.', cat: 'map-요소' },
    { q: '학교, 우체국 같은 것을 지도에 간단히 나타낸 약속을 무엇이라 할까요?', choices: ['기호', '범례', '축척', '방위', '등고선'], expl: '기호는 건물·시설 등을 지도에 간단히 나타낸 약속이에요.', cat: 'map-요소' },
    { q: '동쪽의 반대 방위는 무엇일까요?', choices: ['서쪽', '남쪽', '북쪽', '동남쪽', '북동쪽'], expl: '동↔서, 남↔북이 서로 반대 방위예요.', cat: 'map-방위' },
    { q: '옛날 사람들이 남긴, 문화적으로 가치가 큰 것을 무엇이라고 할까요?', choices: ['문화유산', '자연재해', '특산물', '공공기관', '일기예보'], expl: '문화유산은 조상이 남긴 소중한 문화적 가치가 있는 것이에요.', cat: 'his-개념' },
    { q: '문화유산을 직접 찾아가 살펴보고 조사하는 활동을 무엇이라 할까요?', choices: ['답사', '상상', '발명', '수출', '예방'], expl: '답사는 직접 현장에 가서 보고 조사하는 것이에요.', cat: 'his-답사' },
    { q: '옛 기록이나 유물을 모아 전시하고 보존하는 곳은 어디일까요?', choices: ['박물관', '놀이공원', '시장', '터미널', '병원'], expl: '박물관은 유물과 문화유산을 모아 전시·보존하는 곳이에요.', cat: 'his-개념' },
    { q: '주민 전체의 이익과 편의를 위해 국가나 지방자치단체가 세우고 관리하는 기관은?', choices: ['공공기관', '백화점', '놀이터', '편의점', '아파트'], expl: '공공기관은 주민 모두를 위해 나라·지자체가 세운 기관이에요.', cat: 'gov-기관' },
    { q: '불을 끄고 화재를 예방하며 위급할 때 사람을 구조하는 공공기관은?', choices: ['소방서', '우체국', '도서관', '은행', '시장'], expl: '소방서는 화재를 끄고 예방하며 구조 활동을 해요.', cat: 'gov-기관' },
    { q: '책을 빌려주고 자료를 찾아볼 수 있게 해 주는 공공기관은?', choices: ['도서관', '경찰서', '소방서', '보건소', '우체국'], expl: '도서관은 책과 자료를 제공하는 공공기관이에요.', cat: 'gov-기관' },
    { q: '법과 질서를 지키고 주민의 안전을 책임지는 공공기관은?', choices: ['경찰서', '도서관', '우체국', '보건소', '시청'], expl: '경찰서는 질서 유지와 안전을 책임지는 공공기관이에요.', cat: 'gov-기관' },
    { q: '편지와 물건(우편물)을 부치고 배달해 주는 공공기관은?', choices: ['우체국', '보건소', '시장', '박물관', '은행'], expl: '우체국은 우편물을 부치고 배달하는 일을 해요.', cat: 'gov-기관' }
  ],
  2: [
    { q: '지도에 쓰인 기호가 무엇을 뜻하는지 모아서 설명해 둔 것은?', choices: ['범례', '방위표', '축척', '등고선', '나침반'], expl: '범례는 지도에 쓰인 기호의 뜻을 모아 놓은 것이에요.', cat: 'map-요소' },
    { q: '실제 거리를 지도에서 줄인 정도를 나타낸 것은?', choices: ['축척', '범례', '방위표', '기호', '등고선'], expl: '축척은 실제 거리를 지도에 얼마나 줄였는지 나타내요.', cat: 'map-요소' },
    { q: '땅의 높낮이를 같은 높이끼리 선으로 이어 나타낸 것은?', choices: ['등고선', '축척', '방위표', '범례', '기호'], expl: '등고선은 같은 높이의 땅을 이은 선이에요. 촘촘할수록 경사가 급해요.', cat: 'map-요소' },
    { q: '산, 하천, 들판처럼 땅의 생김새를 무엇이라고 할까요?', choices: ['지형', '기후', '인구', '산업', '교통'], expl: '산·하천·들·바다 같은 땅의 생김새를 지형이라고 해요.', cat: 'map-개념' },
    { q: '건축물, 그림, 책처럼 형태가 있는 문화유산을 무엇이라 할까요?', choices: ['유형 문화유산', '무형 문화유산', '자연유산', '관광지', '박물관'], expl: '형태가 있으면 유형 문화유산, 형태가 없으면 무형 문화유산이에요.', cat: 'his-유형' },
    { q: '노래, 춤, 기술처럼 형태가 없는 문화유산을 무엇이라 할까요?', choices: ['무형 문화유산', '유형 문화유산', '자연유산', '유적지', '기념물'], expl: '판소리·탈춤·전통 기술처럼 형태가 없는 것은 무형 문화유산이에요.', cat: 'his-유형' },
    { q: '세계적으로 가치 있는 유산을 정하고 보호하는 국제기구는?', choices: ['유네스코', '적십자', '올림픽위원회', '기상청', '국립공원'], expl: '유네스코는 세계유산을 지정하고 보호하는 국제기구예요.', cat: 'his-개념' },
    { q: '유네스코가 인류 전체를 위해 보호할 가치가 있다고 정한 유산을 무엇이라 할까요?', choices: ['세계유산', '관광지', '특산물', '자연재해', '기념품'], expl: '유네스코는 인류가 함께 지킬 가치가 있는 것을 세계유산으로 정해 보호해요.', cat: 'his-개념' },
    { q: '예방 접종을 하고 주민의 건강을 돌보는 공공기관은?', choices: ['보건소', '소방서', '도서관', '우체국', '경찰서'], expl: '보건소는 예방접종·건강 관리 등 주민 건강을 돌봐요.', cat: 'gov-기관' },
    { q: '지역의 문제를 해결하기 위해 주민이 뜻을 모아 참여하는 것을 무엇이라 할까요?', choices: ['주민 참여', '수출', '이사', '관광', '예방'], expl: '주민 참여는 지역 문제 해결에 주민이 함께 참여하는 것이에요.', cat: 'gov-참여' },
    { q: '지역의 대표(시장·도지사 등)를 주민이 직접 뽑는 일을 무엇이라 할까요?', choices: ['선거', '답사', '수출', '관람', '예방'], expl: '선거는 주민이 대표를 직접 뽑는 민주적인 방법이에요.', cat: 'gov-참여' },
    { q: '날씨를 관측하고 예보해 주는 공공기관은 어디일까요?', choices: ['기상청', '우체국', '도서관', '경찰서', '시장'], expl: '기상청은 날씨를 관측하고 예보하는 공공기관이에요.', cat: 'gov-기관' },
    { q: '전입신고나 서류 발급 같은 생활 행정을 도와주는 공공기관은?', choices: ['주민센터', '소방서', '박물관', '은행', '놀이터'], expl: '주민센터(행정복지센터)는 전입신고·서류 발급 등 생활 행정을 도와줘요.', cat: 'gov-기관' }
  ],
  3: [
    { q: '지도는 무엇을 어떻게 나타낸 그림일까요?', choices: ['위에서 내려다본 모습을 줄여 나타낸 것', '옆에서 본 모습을 그대로 그린 것', '상상해서 그린 그림', '실제 크기 그대로 그린 것', '사진을 그대로 붙인 것'], expl: '지도는 위에서 내려다본 땅의 모습을 일정하게 줄여 약속된 기호로 나타내요.', cat: 'map-개념' },
    { q: '북쪽과 동쪽 사이의 방위를 무엇이라고 할까요?', choices: ['북동쪽', '북서쪽', '남동쪽', '남서쪽', '정북쪽'], expl: '네 방위 사이를 북동·북서·남동·남서로 더 자세히 나타내요.', cat: 'map-방위' },
    { q: '다음 중 지도에서 찾을 수 있는 정보가 아닌 것은?', choices: ['그날의 기분', '도로와 길', '산과 강의 위치', '건물의 위치', '땅의 높낮이'], expl: '지도는 위치·지형·시설 정보를 담아요. 사람의 기분은 알 수 없어요.', cat: 'map-개념' },
    { q: '남쪽과 서쪽의 사이 방위는 무엇일까요?', choices: ['남서쪽', '북동쪽', '남동쪽', '북서쪽', '정남쪽'], expl: '네 방위 사이를 북동·북서·남동·남서로 나타내요. 남쪽과 서쪽 사이는 남서쪽이에요.', cat: 'map-방위' },
    { q: '우리나라의 특별시는 어디일까요?', choices: ['서울특별시', '부산광역시', '세종특별자치시', '대전광역시', '제주특별자치도'], expl: '특별시는 서울특별시 한 곳이에요.', cat: 'map-위치' },
    { q: '불국사와 석굴암이 있는, 신라의 옛 도읍 지역은 어디일까요?', choices: ['경주', '부산', '인천', '대전', '강릉'], expl: '경주는 신라의 도읍으로 불국사·석굴암 등 문화유산이 많아요.', cat: 'his-지역' },
    { q: '문화유산을 조사하는 방법으로 알맞지 않은 것은?', choices: ['문화유산을 망가뜨려 본다', '직접 답사를 간다', '책이나 누리집에서 찾아본다', '문화 관광 해설사에게 묻는다', '박물관을 방문한다'], expl: '문화유산은 소중히 보호해야 해요. 망가뜨리는 것은 옳지 않아요.', cat: 'his-답사' },
    { q: '지역의 역사를 알기 위해 조사할 수 있는 대상이 아닌 것은?', choices: ['내일의 날씨', '옛 건물과 유적', '역사적 인물', '옛이야기와 기록', '오래된 지명'], expl: '역사는 과거의 일이에요. 내일의 날씨는 역사 조사 대상이 아니에요.', cat: 'his-개념' },
    { q: '문화유산을 잘 보존해야 하는 까닭으로 알맞은 것은?', choices: ['조상의 지혜가 담긴 소중한 것이라서', '돈이 많이 들어서', '오래되어 쓸모없어서', '새것으로 바꾸기 위해서', '관광을 막기 위해서'], expl: '문화유산에는 조상의 지혜와 우리 역사가 담겨 있어 잘 보존해야 해요.', cat: 'his-개념' },
    { q: '서울에 있는 조선의 궁궐 문화유산으로 알맞은 것은?', choices: ['경복궁', '불국사', '석굴암', '첨성대', '수원화성'], expl: '경복궁은 서울에 있는 조선의 궁궐이에요.', cat: 'his-지역' },
    { q: '다음 중 무형 문화유산으로 알맞은 것은?', choices: ['판소리', '다보탑', '석굴암', '숭례문', '첨성대'], expl: '판소리처럼 형태가 없는 솜씨·공연은 무형 문화유산이에요. 탑·건축물은 유형 문화유산이에요.', cat: 'his-유형' },
    { q: '사람과 시설, 가게가 많이 모여 있어 사람들이 많이 찾는 곳을 무엇이라 할까요?', choices: ['중심지', '외곽', '농촌', '갯벌', '산골'], expl: '중심지는 사람과 시설이 많이 모인 곳이에요.', cat: 'gov-기관' },
    { q: '지역의 문제를 의논하려고 주민들이 모여 의견을 나누는 공개 회의를 무엇이라 할까요?', choices: ['공청회', '운동회', '학예회', '음악회', '박람회'], expl: '공청회는 주민들이 모여 의견을 나누는 공개 회의로, 주민 참여의 한 방법이에요.', cat: 'gov-참여' },
    { q: '공공기관이 있어서 좋은 점으로 알맞은 것은?', choices: ['주민 모두가 편리하고 안전하게 생활할 수 있다', '일부 사람만 이용할 수 있다', '개인의 재산이 된다', '이용할 수 없다', '돈을 벌기 위해서이다'], expl: '공공기관은 주민 모두의 편의와 안전을 위해 일해요.', cat: 'gov-기관' },
    { q: '다음 중 주민 참여의 방법으로 알맞은 것은?', choices: ['주민 투표에 참여한다', '아무 관심도 갖지 않는다', '혼자 불평만 한다', '쓰레기를 함부로 버린다', '규칙을 어긴다'], expl: '주민 투표·서명 운동·공청회 참여처럼 함께 행동하는 것이 주민 참여예요.', cat: 'gov-참여' }
  ],
  5: [
    { q: '축척에서 줄인 정도가 클수록(많이 줄일수록) 지도에 나타나는 범위는?', choices: ['더 넓은 지역을 나타낸다', '더 좁은 지역만 나타낸다', '범위가 변하지 않는다', '건물만 나타난다', '색이 진해진다'], expl: '많이 줄이면 같은 종이에 더 넓은 지역을 담을 수 있어요.', cat: 'map-개념' },
    { q: '등고선의 간격이 좁고 촘촘한 곳의 땅은 어떠할까요?', choices: ['경사가 급하다', '경사가 완만하다', '평평하다', '물이 많다', '길이 넓다'], expl: '등고선이 촘촘할수록 짧은 거리에 높이 차가 커서 경사가 급해요.', cat: 'map-요소' },
    { q: '우리나라에서 이름이 "광역시"로 끝나는 곳은 모두 몇 곳일까요?', choices: ['6곳', '4곳', '5곳', '7곳', '8곳'], expl: '부산·대구·인천·광주·대전·울산 6곳이 광역시예요.', cat: 'map-위치' },
    { q: '다음 중 지도의 요소가 아닌 것은?', choices: ['지도를 그린 사람의 이름', '방위표', '범례', '축척', '등고선'], expl: '방위표·범례·축척·기호·등고선이 지도의 요소예요. 그린 사람의 이름은 지도의 요소가 아니에요.', cat: 'map-요소' },
    { q: '다음 중 신라의 옛 도읍 경주에 있는 문화유산이 아닌 것은?', choices: ['수원화성', '불국사', '석굴암', '첨성대', '다보탑'], expl: '수원화성은 경기도 수원에 있는 조선 시대의 문화유산이에요. 불국사·석굴암·첨성대·다보탑은 경주에 있어요.', cat: 'his-지역' },
    { q: '문화유산을 답사할 때의 바른 태도로 알맞은 것은?', choices: ['함부로 만지거나 낙서하지 않는다', '마음대로 떼어 가져온다', '위에 올라가 본다', '색칠을 해 본다', '돌을 던져 본다'], expl: '문화유산은 소중히 보호해야 해요. 함부로 만지거나 훼손하면 안 돼요.', cat: 'his-답사' },
    { q: '주민 참여의 방법으로 알맞지 않은 것은?', choices: ['혼자 불평만 하고 아무것도 안 한다', '서명 운동에 참여한다', '공청회에 참석한다', '시·도청 누리집에 의견을 낸다', '주민 투표에 참여한다'], expl: '불평만 하는 것은 참여가 아니에요. 의견을 내고 행동하는 것이 주민 참여예요.', cat: 'gov-참여' },
    { q: '다음 중 공공기관이 아닌 곳은?', choices: ['개인이 운영하는 분식집', '시청', '경찰서', '도서관', '보건소'], expl: '개인 가게는 공공기관이 아니에요. 공공기관은 주민 모두를 위한 곳이에요.', cat: 'gov-기관' }
  ]
};

// ════ 문제 생성 (engine weightedQuestion이 호출) — tier4(전설)=1·2·3·5 종합 ════
// 내부 항목은 {q, choices(0=정답), expl, cat}. genQuestion은 trio 계약 형태로 반환(type/text/answer/choices).
function pickRaw(tier) {
    if (tier === 4) {
        const banks = [].concat(BANK[1], BANK[2], BANK[3], BANK[5]);
        const gens = [].concat(GEN[1], GEN[2], GEN[3], GEN[5]);
        if (Math.random() < 0.5) return pick(gens)();
        return pick(banks);
    }
    const gens = GEN[tier] || [];
    if (gens.length && Math.random() < 0.55) return pick(gens)();
    return pick(BANK[tier]);
}
function genQuestion(tier) {
    const raw = pickRaw(tier);
    return { type: 'mc', cat: raw.cat, text: raw.q, answer: raw.choices[0], choices: raw.choices, expl: raw.expl };
}

const UNIT_LABEL = { map: '지도와 위치', his: '지역의 역사', gov: '공공기관·주민참여' };
// engine showBriefing 계약: BRIEFINGS[key] (영역 = 난이도 tier)
const BRIEFINGS = {
  grass: '🌱 <b>입문</b> — 가장 쉬운 사회 용어부터!<br>&#x2460; <b>방위표</b>=방향, <b>기호</b>=시설 약속, <b>문화유산</b>=조상이 남긴 것, <b>공공기관</b>=주민을 위한 곳!',
  cave: '🏘 <b>기초</b> — 단원 핵심 개념!<br>&#x2460; <b>범례</b>=기호 뜻, <b>축척</b>=줄인 정도, <b>등고선</b>=높낮이<br>&#x2461; 형태 있으면 <b>유형</b>, 없으면 <b>무형</b> · 대표 뽑기는 <b>선거</b>!',
  dragon: '🗺 <b>응용</b> — 골라내고 적용하기!<br>&#x2460; <b>광역시</b>는 6곳, <b>무형/유형</b> 구분, 문화유산↔<b>지역</b> 연결<br>&#x2461; \'<b>아닌 것</b>\' 문제를 조심해서 읽어요!',
  angle: '🏛 <b>심화</b> — 까다로운 변별!<br>&#x2460; \'아닌 것 고르기\', <b>사이 방위</b>(남서·북동…), <b>광역시 6곳</b><br>&#x2461; 보기를 끝까지 읽고 함정을 가려내요!',
  legend: '✨ <b>전설의 유적</b> — 세 단원 <b>종합</b>!<br>&#x2460; 지도·역사·공공기관이 한데 섞여 나와요. 그동안 익힌 걸 모두 꺼내 전설 포켓몬에 도전!'
};

// ════ 게임 상태 (저장 키 social41-) ════
const game = {
    caught: new Set(JSON.parse(localStorage.getItem('social41-dex') || '[]')),
    briefed: new Set(JSON.parse(localStorage.getItem('social41-briefed') || '[]')),
    teraSet: new Set(JSON.parse(localStorage.getItem('social41-tera') || '[]')),
    stats: JSON.parse(localStorage.getItem('social41-stats') || '{}'),
    vmaxCleared: new Set(JSON.parse(localStorage.getItem('social41-vmax') || '[]')),
    shinySet: new Set(JSON.parse(localStorage.getItem('social41-shiny') || '[]')),
    evolvedSet: new Set(JSON.parse(localStorage.getItem('social41-evolved') || '[]')),
    dust: parseInt(localStorage.getItem('social41-dust') || '0', 10),
    daily: JSON.parse(localStorage.getItem('social41-daily') || 'null'),
    pendingArea: null, area: null, enemy: null, hearts: 3, missStreak: 0,
    currentQ: null, phase: 'idle', combo: 0, mega: false, teraIdx: 0,
    raidSteps: null, retryUsed: false, splitOpts: null, soundOn: true
};
let audioCtx = null;

const SHINY_SPRITE = SPRITE.replace('/pokemon/', '/pokemon/shiny/');
const DAILY_TARGET = 12;

// 진화: { 베이스id: { to, name, cost } }
const EVOLVE = { 152: { to: 153, name: '베이리프', cost: 15 }, 155: { to: 156, name: '마그케인', cost: 15 }, 158: { to: 159, name: '엘리게이', cost: 15 }, 175: { to: 176, name: '토게틱', cost: 20 }, 27: { to: 28, name: '고지', cost: 18 }, 246: { to: 247, name: '데기라스', cost: 25 }, 209: { to: 210, name: '그랑블루', cost: 20 } };

function save() {
    try {
        localStorage.setItem('social41-dex', JSON.stringify([...game.caught]));
        localStorage.setItem('social41-briefed', JSON.stringify([...game.briefed]));
        localStorage.setItem('social41-tera', JSON.stringify([...game.teraSet]));
        localStorage.setItem('social41-vmax', JSON.stringify([...game.vmaxCleared]));
        localStorage.setItem('social41-stats', JSON.stringify(game.stats));
        localStorage.setItem('social41-shiny', JSON.stringify([...game.shinySet]));
        localStorage.setItem('social41-evolved', JSON.stringify([...game.evolvedSet]));
        localStorage.setItem('social41-dust', String(game.dust));
        localStorage.setItem('social41-daily', JSON.stringify(game.daily));
    } catch (e) {}
}

// VMAX 레이드 보스 (영역별) — 4게임과 겹치지 않는 전설
const RAIDS = {
    grass: { id: 249, name: '루기아', lv: 45 },
    cave: { id: 250, name: '칠색조', lv: 50 },
    dragon: { id: 245, name: '스이쿤', lv: 60 },
    angle: { id: 483, name: '디아루가', lv: 70 },
    legend: { id: 484, name: '펄기아', lv: 90 }
};

// ════ VMAX 레이드: 해당 영역 난이도 종합 4문제 (한 문제 = 한 타격) ════
function startRaid(key) {
    game.area = key;
    const area = AREAS[key], boss = RAIDS[key];
    game.raidSteps = [0, 1, 2, 3].map(() => prepQ(genQuestion(area.tier)));
    game.enemy = { id: boss.id, name: boss.name, lv: boss.lv, maxHp: 4, hp: 4, raid: true };
    game.hearts = 3; game.missStreak = 0; game.phase = 'question';
    const st = $('battleStage'); st.className = 'battle-stage ' + area.bg;
    const sp = $('enemySprite'); sp.src = SPRITE + boss.id + '.png'; sp.className = 'enemy-sprite appear vmax';
    setTimeout(() => sp.className = 'enemy-sprite idle vmax', 600);
    $('teraJewel').style.display = 'none';
    $('enemyName').textContent = 'VMAX ' + boss.name; $('enemyLv').textContent = 'Lv.' + boss.lv;
    $('thrownBall').className = 'thrown-ball';
    updateBattleUI(); showScreen('battleScreen');
    setDialog(`거대한 <span class="em">VMAX ${boss.name}</span>${ga(boss.name)} 나타났다! <b>종합 4문제</b>를 모두 풀어 쓰러뜨리자!`); playSound('boss');
    setTimeout(nextQuestion, 1500);
}

// 출제 항목 준비(genQuestion 반환 형태 → 화면용): 보기 셔플 + 원리/풀이/힌트 부착
function prepQ(item) {
    const opts = shuffle([...item.choices]);
    const pr = PRINCIPLES[item.cat] || {};
    return { q: item.text, answer: item.answer, opts, expl: item.expl, cat: item.cat,
        hint: pr.hint || '문제를 천천히 다시 읽어 봐요.', principle: pr.principle || '', solution: pr.solution || '' };
}

// ════ 출제: engine의 startEncounter/retryBattle/startRaid가 호출 ════
function nextQuestion() {
    if (game.phase === 'done') return;
    game.phase = 'question'; game.retryUsed = false;
    let item;
    if (game.enemy.raid) { item = game.raidSteps[game.enemy.maxHp - game.enemy.hp]; }
    else if (game.enemy.tera) { item = prepQ(weightedQuestion(game.enemy.teraTier)); }
    else { item = prepQ(weightedQuestion(AREAS[game.area].tier)); }
    game.currentQ = item;
    $('hintLine').className = 'hint-line'; $('hintLine').textContent = '';
    if (game.enemy.raid) { const step = game.enemy.maxHp - game.enemy.hp + 1; setDialog(`<b>[${step}/${game.enemy.maxHp}단계]</b> 차근차근 풀어 VMAX를 쓰러뜨리자!`); }
    else if (game.enemy.tera) { setDialog(`✦ <b>${TERA_TYPES[game.enemy.teraTier]}</b> 타입! ${game.enemy.name}에게 문제 공격!`); }
    else { setDialog(`${game.enemy.name}에게 문제 공격!`); }
    renderChoices(item.opts, 'answer');
    $('battleActions').innerHTML = `<button class="pixel-btn gold" onclick="showHintLine()">힌트</button><button class="pixel-btn" onclick="flee()">도망가기</button>`;
}

// 5지선다 렌더 (trio q-options.wide 사용 — 개념 보기는 길어서 한 열)
function renderChoices(opts, handler) {
    $('questionArea').innerHTML = `<div class="q-card">${game.currentQ.q}</div>`
        + `<div class="q-options wide">`
        + opts.map((c, i) => `<div class="q-option" onclick="${handler}(this,${i})">${c}</div>`).join('')
        + `</div>`;
}

function answer(el, i) {
    if (game.phase !== 'question') return;
    const chosen = game.currentQ.opts[i];
    const correct = chosen === game.currentQ.answer;
    // 정답 공개는 맞혔거나 재시도(보기 좁히기)까지 쓴 뒤에만 — 첫 오답엔 스스로 고칠 기회
    if (correct || game.retryUsed) document.querySelectorAll('.q-option').forEach((o, idx) => { if (game.currentQ.opts[idx] === game.currentQ.answer) o.classList.add('correct'); });
    if (!correct) el.classList.add('wrong');
    bumpStat(correct);
    resolve(correct);
}

// 통계는 topic(지도/역사/공공기관) 기준 — 트레이너 카드 단원별 이해도
function bumpStat(correct) {
    const key = topicOf(game.currentQ.cat);
    const st = game.stats[key] || (game.stats[key] = { c: 0, t: 0 });
    st.t++; if (correct) st.c++;
}

// 정답 적중 처리 (일반 정답 / 보기 좁히기 보조 정답 공용)
function landHit(assisted) {
    playSound('correct');
    const sp = $('enemySprite'); sp.classList.remove('idle'); sp.classList.add('hit');
    setTimeout(() => { sp.className = 'enemy-sprite idle' + (game.enemy.tera ? ' tera' : '') + (game.enemy.raid ? ' vmax' : ''); }, 550);
    if (assisted) { game.combo = 0; } else { game.combo++; }
    game.missStreak = 0;
    gainProgress();
    const wasMega = game.mega;
    const dmg = (!assisted && game.mega && !game.enemy.raid) ? 2 : 1;
    game.enemy.hp = Math.max(0, game.enemy.hp - dmg);
    let megaMsg = '';
    if (!assisted) {
        if (!game.mega && game.combo >= 3 && hasMegaStone() && game.enemy.hp > 0) { activateMega(); }
        else if (game.combo === 3 && !hasMegaStone()) { megaMsg = ' <span style="font-size:.82rem;color:#888;">(메가스톤이 있다면 메가 진화했을 텐데! VMAX 레이드를 깨 보자)</span>'; }
    }
    updateBattleUI();
    if (game.enemy.hp <= 0) { setDialog(`잘했어! <span class="em">${game.enemy.name}</span>${ga(game.enemy.name)} 지쳤다... 지금이 기회야!`); readyCatch(); }
    else {
        const msg = assisted
            ? `&#x1F50D; 차근차근 잘 풀었어! ${game.enemy.name}의 HP가 줄었다! (남은 HP ${game.enemy.hp})`
            : (wasMega && dmg === 2 ? `<b>메가 적중!</b> 데미지 2! ` : `정답! `) + `(남은 HP ${game.enemy.hp})` + megaMsg;
        setDialog(msg); setTimeout(nextQuestion, 1200);
    }
}

function resolve(correct) {
    game.phase = 'resolving';
    if (correct) { landHit(false); return; }
    playSound('wrong');
    const e = $('enemySprite'); e.classList.remove('idle'); e.classList.add('attacking');
    const pl = $('playerSprite'); setTimeout(() => { if (pl) pl.classList.add('hit'); playSound('hit'); }, 280);
    setTimeout(() => { e.className = 'enemy-sprite idle' + (game.enemy.tera ? ' tera' : '') + (game.enemy.raid ? ' vmax' : ''); if (pl) pl.classList.remove('hit'); }, 700);
    game.hearts--; game.combo = 0; game.missStreak = (game.missStreak || 0) + 1;
    const megaBroke = game.mega; if (game.mega) endMega();
    updateBattleUI();
    const note = megaBroke ? ' <b>메가 진화가 풀렸다...</b>' : '';
    if (game.hearts <= 0) {
        game.phase = 'rest';
        setDialog(`정답은 <b>${game.currentQ.answer}</b>. 그래도 ${game.enemy.name}${ga(game.enemy.name)} <b>도망가지 않고 기다려</b> 줘!`);
        setTimeout(() => showExpl(`<button class="pixel-btn green" onclick="retryBattle()">&#x1F4AA; 기운 차리고 다시 도전!</button><button class="pixel-btn" onclick="goMap()">맵으로 돌아가기</button>`), 1300);
    } else if (!game.retryUsed && !game.enemy.raid && game.currentQ.opts.length > 3) {
        // 보기 좁히기(차근차근): 5지선다를 3지선다로 좁혀 같은 문제 재도전 — 정답은 아직 비밀
        game.retryUsed = true;
        setDialog(`아쉽다!${note} 보기를 좁혀서 <b>차근차근</b> 다시 풀어 보자! (하트 ${game.hearts}개 남음)`);
        setTimeout(startSplit, 1300);
    } else {
        setDialog(`아쉽다! ${game.enemy.name}의 반격!${note} (하트 ${game.hearts}개 남음)`);
        setTimeout(() => showExpl(`<button class="pixel-btn green" onclick="nextQuestion()">알겠어, 다시!</button>`), 1300);
    }
}

// ════ 보기 좁히기(차근차근): 5지선다를 정답+오답 2개의 3지선다로 (engine startSplit 오버라이드) ════
function startSplit() {
    const q = game.currentQ;
    const wrongs = shuffle(q.opts.filter(o => o !== q.answer)).slice(0, 2);
    game.splitOpts = shuffle([q.answer, ...wrongs]);
    game.phase = 'split';
    setDialog('&#x1F50D; <b>차근차근 (보기 좁히기)</b> — 보기를 3개로 줄였어! 천천히 골라 봐.');
    $('hintLine').className = 'hint-line'; $('hintLine').textContent = '';
    $('questionArea').innerHTML = `<div class="q-card">${q.q}</div><div class="q-options wide">`
        + game.splitOpts.map((c, i) => `<div class="q-option" onclick="answerSplit(this,${i})">${c}</div>`).join('') + `</div>`;
    $('battleActions').innerHTML = `<button class="pixel-btn gold" onclick="showHintLine()">힌트</button>`;
}

function answerSplit(el, i) {
    if (game.phase !== 'split') return;
    const correct = game.splitOpts[i] === game.currentQ.answer;
    document.querySelectorAll('.q-option').forEach((o, idx) => { if (game.splitOpts[idx] === game.currentQ.answer) o.classList.add('correct'); });
    if (!correct) el.classList.add('wrong');
    bumpStat(correct);
    game.phase = 'resolving';
    if (correct) { setTimeout(() => landHit(true), 250); return; }
    playSound('wrong'); game.hearts--; game.combo = 0; updateBattleUI();
    if (game.hearts <= 0) {
        game.phase = 'rest';
        setDialog(`정답은 <b>${game.currentQ.answer}</b>. 그래도 ${game.enemy.name}${ga(game.enemy.name)} 기다려 줄게!`);
        setTimeout(() => showExpl(`<button class="pixel-btn green" onclick="retryBattle()">&#x1F4AA; 기운 차리고 다시 도전!</button><button class="pixel-btn" onclick="goMap()">맵으로 돌아가기</button>`), 1200);
    } else {
        setDialog(`아쉽다! 정답을 확인해 보자. (하트 ${game.hearts}개 남음)`);
        setTimeout(() => showExpl(`<button class="pixel-btn green" onclick="nextQuestion()">알겠어, 다시!</button>`), 1200);
    }
}

// 원리 카드: 정답 공개 + 개념 교정(principle)·풀이(solution) — engine showPrincipleCard 재사용
function showExpl(actions) {
    const q = game.currentQ;
    const body = `<b>정답: ${q.answer}</b><br>${q.expl}` + (q.principle ? `<br><br>&#x1F4CC; <b>원리:</b> ${q.principle}` : '');
    showPrincipleCard(actions, body, '토게피의 사회 노트');
}

// 사운드 (첫 클릭에 오디오 켜기)
document.addEventListener('click', () => { if (!audioCtx) { try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {} } }, { once: true });

updateMapUI();
