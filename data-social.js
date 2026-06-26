// data-social.js — social 과목 데이터 (trio 구조로 재구축, 2026-06-17)
// 공유 engine.js + engine.css 사용(인라인 CSS 제거). 지역 = 난이도 tier(trio식: grass/cave/dragon/angle/legend = tier 1/2/3/5/4).
// 문항은 개념 5지선다라 trio의 steps(계산단계)가 없음 → 오답 스캐폴딩은 '보기 좁히기'(startSplit/answerSplit)를 과목 훅으로 유지.
// 통계·원리카드는 문항의 topic(지도/역사/공공기관)으로 묶음(cat 접두사에서 파생) → 트레이너 카드는 단원별 이해도 유지.
// 저장 키 프리픽스 social41-. 포켓몬은 4게임과 비중복, PokeAPI 권위 한글명.

const STORE = 'social41-';  // 저장 키 프리픽스 (engine.js의 save/load가 사용). SPRITE 등 엔진계층 상수는 engine.js.
const SUBJECT = 'social';   // 과목 키 (engine.js의 과목별 도장/보상이 사용). 전역 edu:stamps/edu:rewards 안에서 이 과목 칸을 가리킨다.

// ── 유틸 ──
const $ = id => document.getElementById(id);
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const fmtAns = v => v;
const hasJong = n => { const c = n.charCodeAt(n.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; };
const ga = n => hasJong(n) ? '이' : '가';

// ════ 사냥터 = 난이도 tier (engine 계약: name,bg,hits,lv,tier,pool) — 4게임 비중복 포켓몬 ════
// 단원 모델(P2, 2026-06-22): 지역 = 4학년 사회 단원. semester(학기)로 2단 맵. 난이도는 단원 내(diffMax) — gen=genTopic(주제, diff).
// 4-1 3단원은 기존 map/his/gov 콘텐츠를 주제별로 재사용(콘텐츠 무변), 4-2 3단원은 신규 사실검수 콘텐츠. 전설(s41/s42-legend)·VMAX 레이드(RAIDS)는 구현·활성(학기별 종합 도전).
// 포켓몬은 기존 social 풀의 부분집합(48종) 재배치 — 4게임 비중복 보존(새 id 없음).
const AREAS = {
    's41-map': {
        semester: '4-1', unit: '지도와 우리 지역', name: '지도 마을', bg: 'bg-grass', hits: 2, lv: [3, 12], tier: 1, diffMax: 5, gen: d => genTopic('map', d),
        pool: [
            { id: 175, name: '토게피' }, { id: 187, name: '통통코' }, { id: 161, name: '꼬리선' }, { id: 165, name: '레디바' },
            { id: 204, name: '피콘' }, { id: 194, name: '우파' }, { id: 108, name: '내루미' }, { id: 427, name: '이어롤' },
            { id: 292, name: '껍질몬' }, { id: 293, name: '소곤룡' }, { id: 294, name: '노공룡' }, { id: 295, name: '폭음룡' } ]
    },
    's41-his': {
        semester: '4-1', unit: '우리 지역의 역사', name: '역사 유적지', bg: 'bg-dojo', hits: 2, lv: [6, 16], tier: 2, diffMax: 5, gen: d => genTopic('his', d),
        pool: [
            { id: 152, name: '치코리타' }, { id: 155, name: '브케인' }, { id: 158, name: '리아코' }, { id: 179, name: '메리프' },
            { id: 27, name: '모래두지' }, { id: 220, name: '꾸꾸리' }, { id: 231, name: '코코리' }, { id: 200, name: '무우마' },
            { id: 299, name: '코코파스' }, { id: 301, name: '델케티' }, { id: 302, name: '깜까미' }, { id: 307, name: '요가랑' } ]
    },
    's41-gov': {
        semester: '4-1', unit: '공공기관과 주민참여', name: '시청 광장', bg: 'bg-cave', hits: 2, lv: [9, 18], tier: 2, diffMax: 5, gen: d => genTopic('gov', d),
        pool: [
            { id: 138, name: '암나이트' }, { id: 140, name: '투구' }, { id: 345, name: '릴링' }, { id: 347, name: '아노딥스' },
            { id: 410, name: '방패톱스' }, { id: 564, name: '프로토가' }, { id: 207, name: '글라이거' }, { id: 195, name: '누오' },
            { id: 309, name: '썬더라이' }, { id: 312, name: '마이농' }, { id: 313, name: '볼비트' }, { id: 314, name: '네오비트' } ]
    },
    's42-rural': {
        semester: '4-2', unit: '촌락과 도시', name: '촌락과 도시', bg: 'bg-grass', hits: 2, lv: [12, 22], tier: 2, diffMax: 5, gen: d => genTopic('rural', d),
        pool: [
            { id: 246, name: '애버라스' }, { id: 696, name: '티고라스' }, { id: 58, name: '가디' }, { id: 310, name: '썬더볼트' },
            { id: 335, name: '쟝고' }, { id: 221, name: '메꾸리' }, { id: 193, name: '왕자리' }, { id: 234, name: '노라키' },
            { id: 316, name: '꼴깍몬' }, { id: 317, name: '꿀꺽몬' }, { id: 318, name: '샤프니아' }, { id: 319, name: '샤크니아' } ]
    },
    's42-econ': {
        semester: '4-2', unit: '생산과 교환', name: '시장 거리', bg: 'bg-cave', hits: 2, lv: [14, 24], tier: 3, diffMax: 5, gen: d => genTopic('econ', d),
        pool: [
            { id: 315, name: '로젤리아' }, { id: 183, name: '마릴' }, { id: 298, name: '루리리' }, { id: 163, name: '부우부' },
            { id: 400, name: '비버통' }, { id: 311, name: '플러시' }, { id: 261, name: '포챠나' }, { id: 264, name: '직구리' },
            { id: 320, name: '고래왕자' }, { id: 321, name: '고래왕' }, { id: 327, name: '얼루기' }, { id: 328, name: '톱치' } ]
    },
    's42-society': {
        semester: '4-2', unit: '사회 변화와 문화 다양성', name: '문화 광장', bg: 'bg-dragon', hits: 2, lv: [16, 26], tier: 3, diffMax: 5, gen: d => genTopic('society', d),
        pool: [
            { id: 206, name: '노고치' }, { id: 287, name: '게을로' }, { id: 325, name: '피그점프' }, { id: 209, name: '블루' },
            { id: 241, name: '밀탱크' }, { id: 235, name: '루브도' }, { id: 216, name: '깜지곰' }, { id: 304, name: '가보리' },
            { id: 329, name: '비브라바' }, { id: 331, name: '선인왕' }, { id: 332, name: '밤선인' }, { id: 334, name: '파비코리' } ]
    },
    's41-legend': {
        semester: '4-1', legend: true, unit: '4-1 전설', name: '4-1 전설의 유적', bg: 'bg-legend',
        hits: 3, lv: [40, 55], tier: 3, diffMax: 5, gen: d => genSemesterMix('4-1', d),
        pool: [
            { id: 488, name: '크레세리아' }, { id: 489, name: '피오네' }, { id: 490, name: '마나피' }, { id: 491, name: '다크라이' }, { id: 492, name: '쉐이미' } ]
    },
    's42-legend': {
        semester: '4-2', legend: true, unit: '4-2 전설', name: '4-2 전설의 유적', bg: 'bg-legend',
        hits: 3, lv: [50, 65], tier: 5, diffMax: 5, gen: d => genSemesterMix('4-2', d),
        pool: [
            { id: 716, name: '제르네아스' }, { id: 717, name: '이벨타르' }, { id: 718, name: '지가르데' }, { id: 719, name: '디안시' }, { id: 720, name: '후파' } ]
    }
};

// 테라스탈: 결정화된 개체가 "다른 난이도(tier)" 문제를 낸다 (engine startEncounter가 enemy.teraTier 사용)
const TERA_TYPES = { 1: '입문', 2: '기초', 3: '응용', 5: '심화' };
const TERA_CANDIDATES = { 's41-map': [1, 3], 's41-his': [2, 3], 's41-gov': [2, 3], 's42-rural': [2, 3], 's42-econ': [3, 5], 's42-society': [3, 5], 's41-legend': [2, 3, 5], 's42-legend': [3, 5] };
// 트레이너 카드 능력치 = 단원(topic) — 문항 cat 접두사에서 파생 (engine renderTrainer 계약: [statKey, 라벨, 추천 사냥터])
const CATS = [['map', '지도와 위치', '지도 마을'], ['his', '지역의 역사', '역사 유적지'], ['gov', '공공기관·참여', '시청 광장'],
    ['rural', '촌락과 도시', '촌락과 도시'], ['econ', '생산과 교환', '시장 거리'], ['society', '사회 변화', '문화 광장']];
const topicOf = cat => (cat || '').split('-')[0] || 'etc';

const RANKS = [[0, '새내기 탐험가'], [3, '견습 탐험가'], [6, '마을 탐험가'], [9, '지역 박사'], [12, '고장 지킴이'], [15, '사회 마스터']];

// ════ 검증된 한국 사회 데이터 (생성기용) — 교사 검수 통과(사실 오류 없음) ════
const KOR = {
  gwangyeoksi: ['부산광역시', '대구광역시', '인천광역시', '광주광역시', '대전광역시', '울산광역시'],
  notGwangyeoksi: ['서울특별시', '세종특별자치시', '경기도', '강원특별자치도', '충청북도', '충청남도', '전북특별자치도', '전라남도', '경상북도', '경상남도', '제주특별자치도'],
  // 맨 도시 이름(어미 없음) — '~광역시' 어미만으로 소거되지 않도록 도시명만으로 출제(차원6, D2)
  gwangyeoksiName: ['부산', '대구', '인천', '광주', '대전', '울산'],   // 광역시 6곳
  doSiName: ['수원', '청주', '전주', '춘천', '창원', '포항', '천안', '목포', '강릉'],   // 도(道)에 속한 시 — 광역시가 아님
  // 두 도시의 남북 위치 관계 — [4사05-02] 우리 지역 위치 파악(어미가 아니라 실제 위치 지식)
  cityDir: [['서울', '부산', '북쪽'], ['부산', '서울', '남쪽'], ['제주도', '서울', '남쪽'], ['서울', '제주도', '북쪽']],   // 남북 단일축이 분명한 쌍만 — 부산↔인천(남/동 대각선)은 정답 모호라 제외(B6)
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
    { k: '주민센터', r: '전입신고와 서류 발급 등 생활 행정을 돕는' }],
  // 적용형(상황→기관): 정의 암기가 아니라 실제 상황에서 알맞은 공공기관을 고르게 함 [4사08/09]
  govScenarios: [
    { s: '집에 불이 나서 빨리 꺼야 해요!', k: '소방서' },
    { s: '길에서 위험한 일을 당해 도움이 필요해요.', k: '경찰서' },
    { s: '읽고 싶은 책을 빌리고 자료를 찾고 싶어요.', k: '도서관' },
    { s: '독감 예방접종을 맞고 건강을 검사받고 싶어요.', k: '보건소' },
    { s: '멀리 사는 할머니께 편지와 소포를 보내고 싶어요.', k: '우체국' },
    { s: '다른 동네로 이사해서 전입신고를 하려고 해요.', k: '주민센터' },
    { s: '소풍 가는 날 날씨가 어떨지 미리 알고 싶어요.', k: '기상청' },
    { s: '우리 동네 공원을 고쳐 달라고 건의하고 싶어요.', k: '시청·구청' }]
};
// answer를 0번으로, 나머지 풀에서 중복 없이 distractor 4개 → 5지선다
function mc5(answer, pool) { const d = []; const cand = pool.filter(x => x !== answer); while (d.length < 4 && cand.length) { const i = Math.floor(Math.random() * cand.length); d.push(cand.splice(i, 1)[0]); } return [answer, ...d]; }

// ════ 원리 카드: 함정 오답 교정 개념 카드 (cat별 principle/solution/hint) — 교사 저작·검수 ════
const PRINCIPLES = {
  'map-요소': { principle: '지도의 요소는 역할이 모두 달라요. <b>방위표</b>는 방향, <b>범례</b>는 기호의 뜻, <b>축척</b>은 실제 거리를 줄인 정도, <b>등고선</b>은 땅의 높낮이, <b>기호</b>는 건물·시설을 간단히 나타낸 약속이에요.', solution: '설명이 방향이면 방위표, 기호의 뜻이면 범례, 거리를 줄인 정도면 축척, 높낮이면 등고선, 간단히 나타낸 약속이면 기호예요.', hint: '그 설명이 방향·기호 뜻·줄인 거리·높낮이 중 무엇을 말하는지 먼저 찾아봐요.' },
  'map-방위': { principle: '방위는 짝으로 반대예요. <b>동↔서</b>, <b>남↔북</b>, <b>북동↔남서</b>, <b>북서↔남동</b>! 방위표가 없으면 지도의 <b>위쪽이 북쪽</b>이라고 약속해요.', solution: '동서남북을 머릿속 시계처럼 그리고 정반대 방향을 골라요. 위=북, 아래=남, 오른쪽=동, 왼쪽=서.', hint: '지도를 시계처럼 떠올려 봐요 — 그 방향의 정반대편은 어느 쪽일까요?' },
  'map-중심지': { principle: '<b>중심지</b>는 사람들이 생활에 필요한 일을 보러 많이 모이는 곳이에요. 시청·군청 같은 <b>관공서</b>, 시장·백화점 같은 <b>상업 시설</b>, 병원·터미널이 모여 있어 주변 마을 사람들이 여러 일을 한 번에 보러 찾아와요.', solution: '"여러 시설이 모여 사람들이 많이 찾는 곳"이면 중심지예요. 촌락·평야·갯벌처럼 한적한 곳은 중심지가 아니에요.', hint: '사람들이 필요한 일(장보기·병원·관공서)을 보러 많이 모이는 곳을 떠올려 봐요.' },
  'map-개념': { principle: '지도는 <b>위에서 내려다본 땅</b>을 일정하게 줄여 약속된 기호로 나타낸 그림이에요. 많이 줄일수록 같은 종이에 <b>더 넓은 지역</b>을 담을 수 있고, 위치·지형은 담아도 사람의 기분 같은 건 담을 수 없어요.', solution: '"옆에서 본 모습/실제 크기/상상"은 지도가 아니에요. "내려다본 모습을 줄였다"를 고르고, 담을 수 없는 정보(기분 등)는 제외해요.', hint: '지도는 하늘에서 땅을 내려다본 모습을 줄인 그림이라는 점을 떠올려 봐요.' },
  'map-위치': { principle: '우리나라 광역자치단체는 <b>모두 17개</b>예요(특별시1·광역시6·특별자치시1·도6·특별자치도3). <b>광역시</b>는 부산·대구·인천·광주·대전·울산 <b>6곳</b>뿐이에요.', solution: '이름 끝이 "광역시"인 6곳만 광역시예요. 서울(특별시)·세종(특별자치시)·도(道)는 광역시가 아니에요.', hint: '광역시 6곳은 부산·대구·인천·광주·대전·울산! 이 도시들을 떠올려 봐요.' },
  'his-유형': { principle: '문화유산은 <b>형태가 있으면 유형</b>(건축물·그림·책·탑), <b>형태가 없으면 무형</b>(노래·춤·기술·풍습)으로 나눠요. 둘 다 조상이 남긴 소중한 문화유산이에요.', solution: '손으로 만지거나 눈에 보이는 물건·건물이면 유형, 솜씨·공연처럼 행동으로 이어가면 무형이에요.', hint: '그것을 손으로 만질 수 있는지(유형), 아니면 솜씨·공연으로만 남는지(무형) 생각해 봐요.' },
  'his-답사': { principle: '<b>답사</b>는 문화유산이 있는 곳에 <b>직접 찾아가</b> 살펴보고 조사하는 활동이에요. 책·누리집 검색, 해설사에게 묻기, 박물관 방문도 좋지만 문화유산을 <b>망가뜨리는 것은 절대 안 돼요</b>.', solution: '"직접 가서 본다"면 답사예요. 조사 방법은 보호하는 방법만 옳고, 훼손하는 보기는 항상 틀린 답이에요.', hint: '답사는 직접 찾아가 살펴보는 거예요. 보기 중 문화유산을 지키며 조사하는 방법인지 하나씩 따져 봐요.' },
  'his-지역': { principle: '문화유산은 그 지역의 역사와 이어져 있어요. <b>경주</b>는 신라의 옛 도읍이라 불국사·석굴암·첨성대가 모여 있고, 수원화성은 수원, 종묘·경복궁은 서울에 있어요.', solution: '유명 문화유산이 어느 도시의 역사와 연결되는지 짝지어요. 신라=경주, 조선 궁궐·종묘=서울처럼 묶어 외우면 쉬워요.', hint: '불국사·석굴암은 신라의 도읍이던 도시에 모여 있어요. 그 도시는 어디일까요?' },
  'his-개념': { principle: '<b>문화유산</b>은 조상이 남긴 소중한 문화적 가치가 있는 것이라 잘 보존해야 해요. <b>유네스코</b>는 세계유산을 정하고 보호하는 국제기구, <b>박물관</b>은 유물을 모아 전시·보존하는 곳이에요. 역사 조사 대상은 과거의 것이라 미래(내일 날씨)는 해당 없어요.', solution: '보존 까닭은 조상의 지혜가 담겨서, 국제기구는 유네스코, 유물 전시 장소는 박물관으로 골라요. 역사 조사는 옛 건물·인물·기록·지명처럼 과거의 것만이에요.', hint: '역사 조사는 지나간 과거의 일을 다뤄요. 보기 중 과거의 것이 아닌 게 무엇인지 찾아봐요.' },
  'gov-기관': { principle: '<b>공공기관</b>은 주민 모두의 이익을 위해 나라·지자체가 세운 곳이에요(개인 가게는 아님). 소방서=화재·구조, 경찰서=질서·안전, 도서관=책·자료, 보건소=건강·예방접종, 우체국=우편물처럼 역할이 정해져 있어요.', solution: '"역할→기관"이면 그 일을 하는 기관을, "기관→역할"이면 그 기관이 맡은 일을 골라요. 개인이 운영하는 가게는 공공기관이 아니에요.', hint: '그 일이 불 끄기·안전·책·건강·우편 중 무엇인지 보면 어느 기관인지 알 수 있어요.' },
  'gov-참여': { principle: '<b>주민 참여</b>는 지역 문제를 풀기 위해 주민이 뜻을 모아 함께하는 거예요. 서명 운동·공청회·누리집 의견·주민 투표가 참여이고, <b>선거</b>는 대표(시장·도지사)를 직접 뽑는 방법이에요. 혼자 불평만 하는 건 참여가 아니에요.', solution: '의견을 내거나 행동으로 함께하는 보기를 고르고, 행동 없는 보기(불평만)는 참여가 아니므로 제외해요.', hint: '주민 참여는 의견을 내거나 함께 행동하는 거예요. 보기 중 함께하는 행동이 없는 게 무엇인지 가려 봐요.' },
  'gov-자치': { principle: '<b>학급 자치</b>는 우리 반의 일을 친구들이 <b>스스로 의논해 정하는</b> 거예요. <b>학급 회의</b>로 의견을 모으고, 뜻이 갈리면 <b>다수결</b>로 정하되 <b>적은 의견도 존중</b>해요. 이렇게 함께 정하고 지키는 것이 학교에서 배우는 민주주의예요.', solution: '함께 의논해 정하는 활동(학급 회의·다수결)과 서로 존중하는 태도를 골라요. 혼자 우기거나 힘으로 정하는 건 민주적이지 않아요.', hint: '우리 반 일을 함께 의논해 정하는 것! 회의로 의견을 모으고, 더 많은 쪽으로 정하되 적은 의견도 존중해요.' },
  'rural-촌락': { principle: '<b>촌락</b>은 자연환경을 이용해 살아가요. <b>농촌</b>=논밭 농사, <b>어촌</b>=고기잡이·양식, <b>산지촌</b>=임업·밭농사! 무엇을 이용해 무슨 일을 하는지로 구분해요.', solution: '논밭이면 농촌, 바다면 어촌, 산이면 산지촌이에요.', hint: '그 촌락이 이용하는 자연환경(논밭·바다·산)을 먼저 봐요.' },
  'rural-도시': { principle: '<b>도시</b>는 많은 사람이 모여 살고 건물·교통·시설·일자리가 다양한 곳이에요. 넓은 논밭에서 농사를 짓는 모습은 촌락(농촌)이에요.', solution: '인구가 많고 시설이 다양하면 도시, 자연에서 생산하면 촌락이에요.', hint: '사람과 시설이 많이 모여 있는 곳일까, 자연을 이용하는 곳일까요?' },
  'rural-문제': { principle: '<b>도시</b>는 사람이 많아 교통 혼잡·주택 부족·환경 오염, <b>촌락</b>은 사람이 줄어 일손 부족·고령화·빈집 문제를 겪어요. 서로 반대 방향의 문제예요.', solution: '"너무 많아서" 생기면 도시 문제, "줄어들어서" 생기면 촌락 문제예요.', hint: '사람이 너무 많아 생긴 문제인지, 사람이 줄어 생긴 문제인지 구분해요.' },
  'rural-교류': { principle: '<b>교류</b>는 촌락과 도시가 서로 부족한 것을 주고받으며 돕는 거예요. 직거래 장터·농촌 체험·자매결연처럼 오가며 도와요. 따로 지내는 건 교류가 아니에요.', solution: '서로 오가며 주고받고 돕는 보기를 고르면 돼요.', hint: '서로 도우며 주고받는 모습인지 살펴봐요.' },
  'econ-개념': { principle: '<b>생산</b>은 물건을 만들거나 자연에서 얻거나 생활을 편리하게 해 주는 활동, <b>소비</b>는 그것을 사서 쓰는 활동이에요. 사고파는 곳은 <b>시장</b>이에요.', solution: '만들거나 얻으면 생산, 사서 쓰면 소비예요.', hint: '만드는(얻는) 쪽일까, 사서 쓰는 쪽일까요?' },
  'econ-활동': { principle: '생산 활동은 ① 자연에서 얻기(농사·고기잡이·채취) ② 만들기(공장) ③ 생활을 편리·즐겁게(미용·공연·진료·배달)로 나뉘어요. 사서 쓰는 것은 생산이 아니라 소비예요.', solution: '무엇을 어떻게 하는지 보고 세 가지 생산 중 어디인지, 아니면 소비인지 가려요.', hint: '자연에서 얻기·만들기·서비스 중 무엇인지, 아니면 소비인지 생각해요.' },
  'econ-선택': { principle: '쓰고 싶은 건 많지만 자원은 한정돼 선택해야 하는데 이를 <b>희소성</b>이라 해요. <b>현명한 소비</b>는 가진 돈 안에서 꼭 필요한 것을 정보를 모아 고르는 거예요.', solution: '"한정돼 선택"이면 희소성, 알맞은 소비는 따져 보고 사는 보기예요.', hint: '필요한지 따져 보고 사는 것이 현명한 소비예요.' },
  'society-변화': { principle: '<b>저출산</b>(아이 감소)·<b>고령화</b>(노인 비율 증가)·<b>정보화</b>(인터넷 발달)·<b>세계화</b>(나라 간 교류)로 사회가 변해요. 정보화는 편리하지만 개인정보 유출 같은 문제도 있어요.', solution: '현상의 뜻을 떠올려 알맞은 이름을 고르고, 정보화의 좋은 점과 문제점을 구분해요.', hint: '각 변화의 뜻(아이 수·노인 비율·인터넷·나라 간 교류)을 떠올려 봐요.' },
  'society-문화': { principle: '<b>문화</b>는 함께 살며 만든 생활 방식(옷·음식·집·언어)이에요. 서로 다른 문화는 <b>존중</b>해야 하고, 한쪽으로 치우친 <b>편견</b>과 <b>차별</b>은 옳지 않아요.', solution: '다름을 존중하는 보기를 고르고, 무시·차별하는 보기는 제외해요.', hint: '서로 다른 문화를 존중하는 태도를 골라요.' }
};

// ════ 난이도 tier별 생성기 (지역특화 = 한국 전국 기준 랜덤) — choices[0]이 정답(출제 시 셔플), cat=topic-subtopic ════
const GEN = {
  1: [
    () => { const [a, b] = pick(KOR.directions); return { q: `<b>${a}</b>의 반대 방위는 무엇일까요?`, choices: mc5(b, KOR.directions.map(d => d[0])), expl: `${a}의 반대는 ${b}이에요. (동↔서, 남↔북, 북동↔남서, 북서↔남동)`, cat: 'map-방위' }; }
  ],
  2: [
    () => { const x = pick(KOR.mapTerms); return { q: `다음 설명에 알맞은 것은?<br>"${x.d}"`, choices: mc5(x.t, KOR.mapTerms.map(o => o.t)), expl: `${x.t}: ${x.d}.`, cat: 'map-요소' }; },
    () => { const x = pick(KOR.govRoles); return { q: `<b>${x.r}</b> 일을 하는 공공기관은?`, choices: mc5(x.k, KOR.govRoles.map(o => o.k)), expl: `${x.k}는 ${x.r} 일을 해요.`, cat: 'gov-기관' }; },
    () => { const x = pick(KOR.govRoles); return { q: `<b>${x.k}</b>에서 하는 일로 알맞은 것은?`, choices: mc5(x.r + ' 일', KOR.govRoles.map(o => o.r + ' 일')), expl: `${x.k}는 ${x.r} 일을 해요.`, cat: 'gov-기관' }; },
    () => { const x = pick(KOR.govScenarios); const role = (KOR.govRoles.find(o => o.k === x.k) || {}).r; return { q: `${x.s}<br>이럴 때 <b>도움을 받을 수 있는 곳</b>은 어디일까요?`, choices: mc5(x.k, KOR.govRoles.map(o => o.k)), expl: `${x.k}에 가면 돼요. ${x.k}는 ${role} 일을 해요.`, cat: 'gov-기관' }; }
  ],
  3: [
    () => { const g = pick(KOR.gwangyeoksiName); return { q: '다음 중 <b>광역시</b>인 도시는 어느 것일까요?', choices: mc5(g, KOR.doSiName), expl: `${g}은(는) 광역시예요. 광역시는 부산·대구·인천·광주·대전·울산 6곳이에요.`, cat: 'map-위치' }; },
    () => { const [a, b, dir] = pick(KOR.cityDir); return { q: `<b>${a}</b>은(는) <b>${b}</b>보다 우리나라에서 어느 쪽에 있을까요?`, choices: mc5(dir, ['북쪽', '남쪽', '동쪽', '서쪽', '가운데']), expl: `${a}은(는) ${b}보다 ${dir}에 있어요.`, cat: 'map-위치' }; },
    () => { const a = pick(KOR.intangible); return { q: '다음 중 <b>무형 문화유산</b>은 어느 것일까요?', choices: mc5(a, KOR.tangible), expl: `${a}처럼 형태가 없는 것이 무형 문화유산이에요. (건축물·그림 등 형태가 있으면 유형)`, cat: 'his-유형' }; },
    () => { const a = pick(KOR.tangible); return { q: '다음 중 <b>유형 문화유산</b>은 어느 것일까요?', choices: mc5(a, KOR.intangible), expl: `${a}처럼 형태가 있는 것이 유형 문화유산이에요.`, cat: 'his-유형' }; },
    () => { const isT = Math.random() < 0.5; const item = pick(isT ? KOR.tangible : KOR.intangible); const ans = isT ? '유형 문화유산' : '무형 문화유산'; return { q: `<b>${item}</b>은(는) 어떤 문화유산일까요?`, choices: mc5(ans, ['유형 문화유산', '무형 문화유산', '자연유산', '관광 상품', '현대 미술품']), expl: `${item}은(는) ${isT ? '눈에 보이고 만질 수 있어 <b>유형</b>' : '솜씨·공연으로 이어가는 것이라 <b>무형</b>'} 문화유산이에요.`, cat: 'his-유형' }; },
    () => { const [h, reg] = pick(KOR.heritageRegion); return { q: `<b>${h}</b>${ga(h)} 있는 지역은 어디일까요?`, choices: mc5(reg, KOR.regions), expl: `${h}은(는) ${reg}에 있는 문화유산이에요.`, cat: 'his-지역' }; }
  ],
  5: [
    () => { return { q: '우리나라의 광역자치단체(시·도)는 모두 몇 개일까요?', choices: mc5('17개', ['15개', '16개', '18개', '19개', '20개']), expl: '특별시 1, 광역시 6, 특별자치시 1, 도 6, 특별자치도 3 → 모두 17개예요.', cat: 'map-위치' }; },
    () => { const n = pick(KOR.doSiName); return { q: '다음 중 <b>광역시가 아닌</b> 도시는 어느 것일까요?', choices: mc5(n, KOR.gwangyeoksiName), expl: `${n}은(는) 광역시가 아니에요(도(道)에 속한 시). 광역시는 부산·대구·인천·광주·대전·울산 6곳이에요.`, cat: 'map-위치' }; },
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
    { q: '주민 모두의 편리와 안전을 위해 나라나 지역(시·군·구)이 세우고 관리하는 기관은?', choices: ['공공기관', '백화점', '놀이터', '편의점', '아파트'], expl: '공공기관은 주민 모두를 위해 나라나 지역(시·군·구)이 세운 기관이에요.', cat: 'gov-기관' },
    { q: '불을 끄고 화재를 예방하며 위급할 때 사람을 구조하는 공공기관은?', choices: ['소방서', '우체국', '도서관', '은행', '시장'], expl: '소방서는 화재를 끄고 예방하며 구조 활동을 해요.', cat: 'gov-기관' },
    { q: '책을 빌려주고 자료를 찾아볼 수 있게 해 주는 공공기관은?', choices: ['도서관', '경찰서', '소방서', '보건소', '우체국'], expl: '도서관은 책과 자료를 제공하는 공공기관이에요.', cat: 'gov-기관' },
    { q: '법과 질서를 지키고 주민의 안전을 책임지는 공공기관은?', choices: ['경찰서', '도서관', '우체국', '보건소', '시청'], expl: '경찰서는 질서 유지와 안전을 책임지는 공공기관이에요.', cat: 'gov-기관' },
    { q: '편지와 물건(우편물)을 부치고 배달해 주는 공공기관은?', choices: ['우체국', '보건소', '시장', '박물관', '은행'], expl: '우체국은 우편물을 부치고 배달하는 일을 해요.', cat: 'gov-기관' },
    { q: '우리 반의 일을 정할 때 친구들이 모여 의견을 나누고 함께 정하는 회의를 무엇이라 할까요?', choices: ['학급 회의', '운동회', '소풍', '청소 시간', '급식 시간'], expl: '학급 회의는 반 친구들이 모여 의견을 나누고 함께 결정하는 회의예요. 학교에서 배우는 민주주의의 한 모습이에요.', cat: 'gov-자치' }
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
    { q: '전입신고나 서류 발급 같은 생활 행정을 도와주는 공공기관은?', choices: ['주민센터', '소방서', '박물관', '은행', '놀이터'], expl: '주민센터(행정복지센터)는 전입신고·서류 발급 등 생활 행정을 도와줘요.', cat: 'gov-기관' },
    { q: '학급 회의에서 의견이 갈릴 때, 더 많은 사람이 찬성하는 쪽으로 정하는 방법을 무엇이라 할까요?', choices: ['다수결', '가위바위보', '제비뽑기', '힘센 사람 뜻대로', '맨 먼저 말한 사람 뜻대로'], expl: '다수결은 더 많은 사람이 찬성하는 의견으로 정하는 민주적인 방법이에요. 단, 적은 수의 의견도 존중해야 해요.', cat: 'gov-자치' }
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
    { q: '사람과 시설, 가게가 많이 모여 있어 사람들이 여러 일을 보러 많이 찾는 곳을 무엇이라 할까요?', choices: ['중심지', '촌락', '평야', '갯벌', '산지'], expl: '중심지는 관공서·시장·병원 같은 시설이 모여 사람들이 여러 일을 보러 많이 찾는 곳이에요.', cat: 'map-중심지' },
    { q: '지역의 문제를 의논하려고 주민들이 모여 의견을 나누는 공개 회의를 무엇이라 할까요?', choices: ['공청회', '운동회', '학예회', '음악회', '박람회'], expl: '공청회는 주민들이 모여 의견을 나누는 공개 회의로, 주민 참여의 한 방법이에요.', cat: 'gov-참여' },
    { q: '공공기관이 있어서 좋은 점으로 알맞은 것은?', choices: ['주민 모두가 편리하고 안전하게 생활할 수 있다', '일부 사람만 이용할 수 있다', '개인의 재산이 된다', '이용할 수 없다', '돈을 벌기 위해서이다'], expl: '공공기관은 주민 모두의 편의와 안전을 위해 일해요.', cat: 'gov-기관' },
    { q: '다음 중 주민 참여의 방법으로 알맞은 것은?', choices: ['주민 투표에 참여한다', '아무 관심도 갖지 않는다', '혼자 불평만 한다', '쓰레기를 함부로 버린다', '규칙을 어긴다'], expl: '주민 투표·서명 운동·공청회 참여처럼 함께 행동하는 것이 주민 참여예요.', cat: 'gov-참여' },
    { q: '학급 회의에서 민주적으로 회의하는 바른 태도로 알맞은 것은?', choices: ['친구의 의견을 끝까지 듣고 존중한다', '내 생각만 옳다고 끝까지 우긴다', '마음에 안 들면 끼어들어 말을 끊는다', '관심 없이 딴짓을 한다', '큰 소리로 윽박질러 정한다'], expl: '민주적인 회의는 서로의 의견을 끝까지 듣고 존중하며, 다수결로 정하되 적은 의견도 배려해요.', cat: 'gov-자치' }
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

// ════ 4-2 단원 콘텐츠 (촌락과 도시·생산과 교환·사회 변화와 문화 다양성) — 2022 개정 표준 사실, 교사 검수 대상(§5-2) ════
// {tier, prod:()=>{q,choices(0=정답),expl,cat}}. choices는 모두 서로 달라야 함(checkQ 중복 검사).
const RURAL = [
    { tier: 1, prod: () => ({ q: '주로 논과 밭에서 농사를 지으며 사는 촌락은?', choices: ['농촌', '어촌', '산지촌', '도시', '신도시'], expl: '농촌은 논밭에서 곡식과 채소를 기르는 농사를 주로 해요.', cat: 'rural-촌락' }) },
    { tier: 1, prod: () => ({ q: '바다에서 물고기를 잡거나 김·미역을 기르며 사는 촌락은?', choices: ['어촌', '농촌', '산지촌', '도시', '신도시'], expl: '어촌은 바다에서 고기잡이와 양식을 하며 살아가요.', cat: 'rural-촌락' }) },
    { tier: 2, prod: () => ({ q: '산을 이용해 나무를 가꾸고 베는 일(임업)을 주로 하는 촌락은?', choices: ['산지촌', '어촌', '농촌', '도시', '신도시'], expl: '산지촌은 산에서 나무를 기르고 베는 임업과 밭농사 등을 해요.', cat: 'rural-촌락' }) },
    { tier: 2, prod: () => ({ q: '많은 사람이 모여 살고 건물·시설·일자리가 다양한 곳은?', choices: ['도시', '농촌', '어촌', '산지촌', '시골'], expl: '도시는 인구가 많고 회사·시설·일자리가 다양해요.', cat: 'rural-도시' }) },
    { tier: 3, prod: () => ({ q: '도시에서 주로 생기는 문제로 알맞은 것은?', choices: ['교통이 혼잡하다', '농사지을 사람이 부족하다', '빈집이 늘어난다', '인구가 점점 줄어든다', '높은 건물이 많다'], expl: '도시는 사람·차가 많아 교통 혼잡·주택 부족·환경 오염이 생겨요. 높은 건물이 많은 것은 도시의 특징일 뿐 문제가 아니고, 나머지는 촌락의 문제예요.', cat: 'rural-문제' }) },
    { tier: 3, prod: () => ({ q: '촌락에서 주로 겪는 어려움으로 알맞은 것은?', choices: ['일손이 부족하다', '주차 공간이 부족하다', '교통이 너무 복잡하다', '쓰레기가 넘친다', '공기가 맑다'], expl: '촌락은 인구가 줄고 어르신이 많아져 일손 부족을 겪어요. 공기가 맑은 것은 촌락의 좋은 점이고, 나머지는 도시의 문제예요.', cat: 'rural-문제' }) },
    { tier: 3, prod: () => ({ q: '촌락과 도시가 서로 부족한 것을 주고받으며 돕는 것을 무엇이라 할까요?', choices: ['교류', '경쟁', '이사', '선거', '저축'], expl: '촌락과 도시는 농수산물·일손·문화 시설 등을 주고받는 교류로 서로 도와요.', cat: 'rural-교류' }) },
    { tier: 5, prod: () => ({ q: '촌락과 도시의 교류 모습으로 알맞은 것은?', choices: ['도시 사람이 촌락에서 농촌 체험을 한다', '도시 사람은 도시에서만 지낸다', '촌락 사람은 도시에 가지 않는다', '서로 돕지 않고 따로 산다', '서로 소식을 전혀 주고받지 않는다'], expl: '직거래 장터·농촌 체험·자매결연처럼 오가며 돕는 것이 교류예요.', cat: 'rural-교류' }) },
    { tier: 5, prod: () => ({ q: '다음 중 도시의 특징으로 알맞지 않은 것은?', choices: ['넓은 논과 밭에서 농사를 짓는다', '높은 건물이 많다', '버스·지하철 등 교통이 발달했다', '일자리와 시설이 다양하다', '인구가 많아 복잡하다'], expl: '넓은 논밭 농사는 촌락(농촌)의 모습이에요. 도시는 건물·교통·시설이 발달하고 인구가 많아 복잡해요.', cat: 'rural-도시' }) }
];
const ECON = [
    { tier: 1, prod: () => ({ q: '생활에 필요한 물건을 만들거나 자연에서 얻는 활동을 무엇이라 할까요?', choices: ['생산', '소비', '저금', '선거', '교환'], expl: '생산은 물건을 만들거나 자연에서 얻거나 생활을 편리하게 해 주는 활동이에요.', cat: 'econ-개념' }) },
    { tier: 1, prod: () => ({ q: '물건을 사서 쓰거나 서비스를 이용하는 활동은?', choices: ['소비', '생산', '수출', '답사', '저축'], expl: '소비는 생산한 것을 사서 쓰거나 이용하는 활동이에요.', cat: 'econ-개념' }) },
    { tier: 2, prod: () => ({ q: '다음 중 생산 활동인 것은?', choices: ['빵집에서 빵을 만든다', '가게에서 빵을 사 먹는다', '용돈을 저금한다', '텔레비전을 본다', '영화관에서 영화를 본다'], expl: '물건을 만드는 것은 생산, 사서 쓰거나 이용하는 것은 소비예요.', cat: 'econ-활동' }) },
    { tier: 2, prod: () => ({ q: '물건이나 서비스를 사고파는 곳을 무엇이라 할까요?', choices: ['시장', '학교', '박물관', '소방서', '도서관'], expl: '시장은 사람들이 물건과 서비스를 사고파는 곳이에요.', cat: 'econ-개념' }) },
    { tier: 3, prod: () => ({ q: '쓰고 싶은 것은 많지만 자원이 한정되어 어쩔 수 없이 선택해야 하는 까닭을 무엇이라 할까요?', choices: ['희소성', '다양성', '정보화', '세계화', '저출산'], expl: '자원이 한정돼 모든 것을 가질 수 없어 선택해야 하는데, 이를 희소성이라고 해요.', cat: 'econ-선택' }) },
    { tier: 3, prod: () => ({ q: '현명한 소비 생활로 알맞은 것은?', choices: ['필요한지 따져 보고 산다', '갖고 싶은 것을 모두 산다', '가격을 보지 않고 산다', '용돈을 한 번에 다 쓴다', '광고만 믿고 산다'], expl: '현명한 소비는 가진 돈 안에서 꼭 필요한 것을 정보를 모아 신중히 고르는 거예요.', cat: 'econ-선택' }) },
    { tier: 5, prod: () => ({ q: "다음 중 '생활을 편리하고 즐겁게 해 주는' 생산 활동은?", choices: ['미용사가 머리를 손질해 준다', '농부가 벼농사를 짓는다', '어부가 물고기를 잡는다', '광부가 석탄을 캔다', '공장에서 자동차를 만든다'], expl: '미용·공연·진료·배달처럼 서비스를 주는 것이 생활을 편리하게 해 주는 생산이에요. 자동차 만들기는 물건을 만드는 생산, 나머지는 자연에서 얻는 생산이에요.', cat: 'econ-활동' }) },
    { tier: 5, prod: () => ({ q: '다음 중 자연에서 직접 얻는 생산 활동이 아닌 것은?', choices: ['자동차를 만든다', '바다에서 물고기를 잡는다', '밭에서 채소를 기른다', '산에서 버섯을 캔다', '바다에서 소금을 얻는다'], expl: '자동차 만들기는 공장에서 물건을 만드는 생산이에요. 나머지는 자연에서 얻는 생산이에요.', cat: 'econ-활동' }) }
];
const SOCIETY = [
    { tier: 1, prod: () => ({ q: '태어나는 아이의 수가 점점 줄어드는 현상을 무엇이라 할까요?', choices: ['저출산', '고령화', '정보화', '세계화', '다문화'], expl: '저출산은 태어나는 아이의 수가 줄어드는 현상이에요.', cat: 'society-변화' }) },
    { tier: 1, prod: () => ({ q: '전체 인구 중 노인이 차지하는 비율이 높아지는 현상은?', choices: ['고령화', '저출산', '정보화', '세계화', '다문화'], expl: '고령화는 노인 인구의 비율이 높아지는 현상이에요.', cat: 'society-변화' }) },
    { tier: 2, prod: () => ({ q: '컴퓨터와 인터넷이 발달해 정보와 지식이 중요해지는 사회 변화는?', choices: ['정보화', '세계화', '저출산', '고령화', '다문화'], expl: '정보화는 정보가 생활의 중심이 되고 인터넷·컴퓨터가 발달하는 변화예요.', cat: 'society-변화' }) },
    { tier: 2, prod: () => ({ q: '세계 여러 나라가 활발히 교류하며 서로 가까워지는 현상은?', choices: ['세계화', '정보화', '저출산', '고령화', '다문화'], expl: '세계화는 나라 간 교류가 활발해져 서로 영향을 주고받는 현상이에요.', cat: 'society-변화' }) },
    { tier: 3, prod: () => ({ q: '정보화 사회에서 생길 수 있는 문제점으로 알맞은 것은?', choices: ['개인 정보가 유출된다', '정보를 빠르게 얻는다', '멀리 있는 사람과 쉽게 연락한다', '집에서 물건을 주문한다', '필요한 자료를 쉽게 찾는다'], expl: '개인 정보 유출·악성 댓글·인터넷 중독·저작권 침해가 문제예요. 나머지는 정보화의 좋은 점이에요.', cat: 'society-변화' }) },
    { tier: 3, prod: () => ({ q: '사람들이 함께 살아가며 만들어 낸 옷·음식·집 같은 생활 방식을 무엇이라 할까요?', choices: ['문화', '법', '선거', '희소성', '경제'], expl: '문화는 사람들이 더불어 살며 만들어 온 공통의 생활 방식이에요.', cat: 'society-문화' }) },
    { tier: 5, prod: () => ({ q: '나와 다른 문화를 대하는 바람직한 태도는?', choices: ['다른 문화를 존중한다', '다른 문화를 무시한다', '놀리거나 따돌린다', '내 문화만 옳다고 한다', '낯설다고 무조건 피한다'], expl: '서로 다른 문화를 이해하고 존중하는 태도가 필요해요.', cat: 'society-문화' }) },
    { tier: 5, prod: () => ({ q: '한쪽으로 치우쳐 공정하지 못한 생각을 무엇이라 할까요?', choices: ['편견', '존중', '배려', '양보', '협동'], expl: '편견은 한쪽으로 치우친 생각이고, 그 때문에 부당하게 대하는 것이 차별이에요.', cat: 'society-문화' }) }
];

// ════ 단원(주제)별 출제 — 기존 BANK/GEN(map/his/gov) + 4-2 신규(rural/econ/society)를 주제·난이도별로 모아 dispatch ════
function rawToTrio(raw) { return { type: 'mc', cat: raw.cat, text: raw.q, answer: raw.choices[0], choices: raw.choices, expl: raw.expl }; }
const TOPIC_POOLS = (() => {
    const pools = {}; // topic -> { tier: [producer] }
    const add = (topic, tier, prod) => { (pools[topic] = pools[topic] || {})[tier] = (pools[topic][tier] || []); pools[topic][tier].push(prod); };
    for (const t of [1, 2, 3, 5]) {
        for (const it of BANK[t]) add(it.cat.split('-')[0], t, () => it);
        for (const g of GEN[t]) add(g().cat.split('-')[0], t, g);
    }
    for (const [topic, arr] of [['rural', RURAL], ['econ', ECON], ['society', SOCIETY]]) for (const e of arr) add(topic, e.tier, e.prod);
    return pools;
})();
function genTopic(topic, diff) {
    const buckets = TOPIC_POOLS[topic], tiers = Object.keys(buckets).map(Number);
    const d = Math.max(1, Math.min((diff | 0) || 1, 5));
    const tier = tiers.includes(d) ? d : tiers.reduce((a, b) => Math.abs(b - d) < Math.abs(a - d) ? b : a);
    return rawToTrio(pick(buckets[tier])());
}
// 학기 전설(종합) — 그 학기 단원들의 생성기에서 무작위로 한 문제.
function genSemesterMix(sem, diff) {
    const ks = Object.keys(AREAS).filter(k => AREAS[k].semester === sem && !AREAS[k].legend && AREAS[k].gen);
    return AREAS[pick(ks)].gen(diff);
}

const UNIT_LABEL = { map: '지도와 위치', his: '지역의 역사', gov: '공공기관·주민참여', rural: '촌락과 도시', econ: '생산과 교환', society: '사회 변화와 문화 다양성' };
// engine showBriefing 계약: BRIEFINGS[key] (단원 모델 — 키 = 단원/전설 지역)
const BRIEFINGS = {
  's41-map': '🗺 <b>지도와 우리 지역</b><br>&#x2460; <b>방위표</b>=방향, <b>범례</b>=기호 뜻, <b>축척</b>=줄인 정도, <b>등고선</b>=높낮이!<br>&#x2461; 방위표 없으면 위쪽이 북쪽! 광역시는 6곳!',
  's41-his': '🏛 <b>우리 지역의 역사</b><br>&#x2460; <b>문화유산</b>=조상이 남긴 소중한 것! 형태 있으면 <b>유형</b>, 없으면 <b>무형</b>!<br>&#x2461; <b>답사</b>는 직접 찾아가 조사 — 망가뜨리면 안 돼요!',
  's41-gov': '🏢 <b>공공기관과 주민참여</b><br>&#x2460; <b>공공기관</b>=주민 모두를 위한 곳(소방서·경찰서·도서관·보건소…)!<br>&#x2461; <b>주민 참여</b>=서명·공청회·투표! 혼자 불평만은 참여가 아니에요!',
  's42-rural': '🌾 <b>촌락과 도시</b><br>&#x2460; 촌락=농촌·어촌·산지촌(자연환경 이용)! 도시=많은 인구·시설!<br>&#x2461; 서로 부족한 걸 주고받는 <b>교류</b>로 도와요!',
  's42-econ': '🛒 <b>생산과 교환</b><br>&#x2460; <b>생산</b>=만들거나 얻는 활동, <b>소비</b>=사서 쓰는 활동!<br>&#x2461; 자원은 한정(<b>희소성</b>) → 현명하게 선택! 사고파는 곳은 <b>시장</b>!',
  's42-society': '🌍 <b>사회 변화와 문화 다양성</b><br>&#x2460; <b>저출산·고령화·정보화·세계화</b>로 사회가 변해요!<br>&#x2461; 서로 다른 <b>문화를 존중</b>! 편견과 차별은 안 돼요!',
  's41-legend': '✨ <b>4-1 전설의 유적</b> — 1학기 <b>종합</b>!<br>지도·역사·공공기관이 한데 섞여 나와요. 익힌 걸 모두 꺼내 전설에 도전!',
  's42-legend': '✨ <b>4-2 전설의 유적</b> — 2학기 <b>종합</b>!<br>촌락과 도시·경제·사회 변화가 섞여 나와요. 2학기 실력으로 전설에 도전!'
};

// ════ 게임 상태 (저장 키 social41-) ════
const game = {
    caught: new Set(JSON.parse(localStorage.getItem(STORE + 'dex') || '[]')),
    briefed: new Set(JSON.parse(localStorage.getItem(STORE + 'briefed') || '[]')),
    teraSet: new Set(JSON.parse(localStorage.getItem(STORE + 'tera') || '[]')),
    stats: JSON.parse(localStorage.getItem(STORE + 'stats') || '{}'),
    vmaxCleared: new Set(JSON.parse(localStorage.getItem(STORE + 'vmax') || '[]')),
    shinySet: new Set(JSON.parse(localStorage.getItem(STORE + 'shiny') || '[]')),
    normalSet: new Set(JSON.parse(localStorage.getItem(STORE + 'normal') || '[]')),  // 일반 색 보유(둘 다 판별)
    evolvedSet: new Set(JSON.parse(localStorage.getItem(STORE + 'evolved') || '[]')),
    dust: parseInt(localStorage.getItem(STORE + 'dust') || '0', 10),
    daily: JSON.parse(localStorage.getItem(STORE + 'daily') || 'null'),
    pendingArea: null, area: null, enemy: null, hearts: 3, missStreak: 0,
    currentQ: null, phase: 'idle', combo: 0, mega: false, teraIdx: 0,
    raidSteps: null, retryUsed: false, splitOpts: null, soundOn: true
};
let audioCtx = null;

// 엔진 계약 플래그(콘텐츠 영역 밖 — 사실 검수 무관). 자기설명·환영 인사 파일럿 4과목 확장(2026-06-23).
const SELF_EXPLAIN = true; // engine selfExplainCue가 currentQ.principle 있는 정답에 가끔 노출.
const GREET_FRIENDS = true; // engine welcomeGreeting이 세션 첫 맵 진입에 모은 친구 환영.


// 진화: { 베이스id: { to, name, cost } }
const EVOLVE = { 152: { to: 153, name: '베이리프', cost: 15 }, 155: { to: 156, name: '마그케인', cost: 15 }, 158: { to: 159, name: '엘리게이', cost: 15 }, 175: { to: 176, name: '토게틱', cost: 20 }, 27: { to: 28, name: '고지', cost: 18 }, 246: { to: 247, name: '데기라스', cost: 25 }, 209: { to: 210, name: '그랑블루', cost: 20 }, 207: { to: 472, name: '글라이온', cost: 28 }, 200: { to: 429, name: '무우마직', cost: 28 }, 315: { to: 407, name: '로즈레이드', cost: 28 }, 193: { to: 469, name: '메가자리', cost: 28 }, 221: { to: 473, name: '맘모꾸리', cost: 30 }, 108: { to: 463, name: '내룸벨트', cost: 26 } };

// save()는 engine.js로 이동 (4게임 공통 — STORE 프리픽스만 위에서 정의).

// 단원별 VMAX 레이드 보스 (P3, 2026-06-22) — 단원 도감 완성 시 출현. 4게임 비중복(기존 보스 재사용 + 구 전설 풀 id 재활용).
const RAIDS = {
    's41-map': { id: 249, name: '루기아', lv: 45 },
    's41-his': { id: 250, name: '칠색조', lv: 48 },
    's41-gov': { id: 245, name: '스이쿤', lv: 50 },
    's42-rural': { id: 483, name: '디아루가', lv: 60 },
    's42-econ': { id: 484, name: '펄기아', lv: 62 },
    's42-society': { id: 486, name: '레지기가스', lv: 65 }
};

// ════ VMAX 레이드: 해당 영역 난이도 종합 4문제 (한 문제 = 한 타격) ════
function startRaid(key) {
    game.area = key;
    const area = AREAS[key], boss = RAIDS[key];
    game.raidSteps = [0, 1, 2, 3].map(() => prepQ(area.gen ? area.gen(area.diffMax || 5) : genQuestion(area.tier)));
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
    return { q: item.text, answer: item.answer, opts, expl: item.expl, cat: item.cat, _tier: item._tier,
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
    renderBattleActions(); // 공통 chrome(힌트·도망 + 약점공략) — engine 단일 소스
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
    game._wasWeak = isWeakCat(topicOf(game.currentQ.cat), game.currentQ.cat); // 급소 판정 — bumpStat(stats 반영) 전 캡처
    bumpStat(correct);
    updateReview(game.currentQ && game.currentQ.cat, correct && !game.retryUsed); // 간격 반복(engine 공통) — social은 자체 채점 경로라 여기서 훅
    markTier(correct); // 난이도(tier)별 정답률(engine 공통) — social도 자체 경로라 여기서 훅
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
    // 숙달 콤보(engine 패리티): 보조(보기 좁히기)나 완화된(_eased) 문제는 메가로 안 이어지게 — 보상을 실제 난도 정복에 묶음.
    if (assisted) { game.combo = 0; game.masteryCombo = 0; }
    else { game.combo++; if (game.currentQ && !game.currentQ._eased && !game.enemy.raid) game.masteryCombo = (game.masteryCombo || 0) + 1; }
    game.missStreak = 0;
    gainProgress();
    sessionState().solved++; // 세션 요약/그리움(engine resolveAnswer 패리티) — social은 자체 채점 경로라 여기서 푼 문제 누적
    { const lr = longingRecoveryToast(); if (lr) toast(lr, 3500); } // 그리움 회복: 비웠다 돌아와 첫 정답에 1회
    // 급소(engine 패리티): 약점 유형을 첫 시도(비보조)에 맞히면 포획률↑+돌(캡). 데미지 아님 → 페이싱/연습량 보존.
    let critMsg = '';
    if (!assisted && game._wasWeak && !game.enemy.raid) {
        sessionState().weakImproved++; // 세션 요약: 약점 돌파 누적(engine resolveAnswer 패리티)
        game.ballBonus = (game.ballBonus || 0) + 0.12;
        if (game.daily && !game.daily.done) game.dust = (game.dust || 0) + 1;
        critMsg = `<br>💥 <b>급소!</b> 약했던 '${catLabel(topicOf(game.currentQ.cat))}'를 맞혔어 — 포획률 ↑!`;
    }
    const wasMega = game.mega;
    const dmg = (!assisted && game.mega && !game.enemy.raid) ? 2 : 1;
    game.enemy.hp = Math.max(0, game.enemy.hp - dmg);
    let megaMsg = '';
    if (!assisted) {
        if (!game.mega && (game.masteryCombo || 0) >= 3 && hasMegaStone() && game.enemy.hp > 0) { activateMega(); }
        else if ((game.masteryCombo || 0) === 3 && !hasMegaStone()) { megaMsg = ' <span style="font-size:.82rem;color:#888;">(메가스톤이 있다면 메가 진화했을 텐데! VMAX 레이드를 깨 보자)</span>'; }
    }
    updateBattleUI();
    if (game.enemy.hp <= 0) { setDialog(`잘했어! <span class="em">${game.enemy.name}</span>${ga(game.enemy.name)} 지쳤다... 지금이 기회야!${critMsg}`); readyCatch(); }
    else {
        const msg = assisted
            ? `&#x1F50D; 차근차근 잘 풀었어! ${game.enemy.name}의 HP가 줄었다! (남은 HP ${game.enemy.hp})`
            : (wasMega && dmg === 2 ? `<b>메가 적중!</b> 데미지 2! ` : `정답! `) + `(남은 HP ${game.enemy.hp})` + megaMsg + critMsg;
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
    game.hearts--; game.combo = 0; game.masteryCombo = 0; game.missStreak = (game.missStreak || 0) + 1;
    if (game.mega) endMega(); // 메가는 조용히 해제 — '풀렸다...' 상실 메시지 제거(무낙인 기조, engine 패리티)
    updateBattleUI();
    const note = '';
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
    playSound('wrong'); game.hearts--; game.combo = 0; game.masteryCombo = 0; updateBattleUI();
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
