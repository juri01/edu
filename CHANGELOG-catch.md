# 캐치 게임 변경 이력 (CHANGELOG)

> 설계 정본은 [catch-game-design.md](catch-game-design.md). 이 파일은 거기서 분리한 **과거 경위(retrospective)** 기록 — *현재 어떤 상태인가*가 아니라 *어떻게 그 상태가 됐는가*를 남긴다. 정본 문서는 현재 상태만 단언하도록 유지하고, 날짜가 붙은 회고는 여기에 모은다.

## 2026-06-22 — 단원별 지역 재편(P0~P5) 완료

**배경:** 2026-06-17에 social을 "지역=단원 → 난이도 5-tier"로 통일했으나, 교과서 단원에 깔끔히 매핑되는 **수학·사회는 다시 "지역=단원"으로 재편**(`plan-unit-regions.md`). 단순 복귀가 아니라 tier에 의존하던 시스템(적응 난이도·테라·전설·대시보드)과의 충돌을 푼 재설계 — 영어·국어는 영역/기능 기반이라 tier 모델 유지(이중 모드).

- **P1 엔진 이중 모드:** `weightedQuestion`이 `AREAS[area].gen`이면 단원 생성기로(없으면 `genQuestion(tier)`), `effectiveTier`가 `diffMax`로 단원 내 난이도 클램프. `renderUnitMap`이 `semester` 있으면 2단 맵(학기 탭→단원 카드). `markTier`가 단원 지역은 '단원명 난이도'로 키잉. 합성 지역 headless 검증 후 실게임 점진 이주.
- **P2 콘텐츠:** 수학 12단원(`genLarge·genMove·genRule·genBar`(4-1) + `genFrac·genTri·genDec·genQuad·genLine·genPoly`(4-2)) + 사회 단원 이주 6단원(`genTopic` 주제별 + 4-2 신규 `RURAL/ECON/SOCIETY` 24문항 사실검수). 정답 오라클(`chkEq/chkAns`)이 못 보는 한글 수읽기·도형 변환·분수·소수는 진리표/표본으로 직접 검산, 해설은 단일 연산식만 노출해 검산 활용. 테라 라벨 단원화(`teraTypeName`/`teraLabel`). 간헐 버그 1건(`genDec` 정수 피연산자가 `X.YZ − 1`을 `YZ−1`로 오인) pre-commit 검출·수정.
- **P3/P4 엔드게임 회복:** `raidAvailable`에 `RAIDS[key]` 가드(완성 단원 진입 크래시 수정). 단원별 VMAX 레이드(`startRaid`가 `area.gen` 4단계), 학기별 전설(`legendUnlocked(legendKey)` 학기 필터·`genSemesterMix` 종합), `renderUnitMap` 레이드/전설 배지. 대시보드 `tierStats` '단원명' 키를 단원별 정답률로 묶어 표시.
- **P5 검증·정본:** headless 구조 불변 가드(모든 지역 `gen·diffMax·BRIEFINGS·TERA` 배선 + `RAIDS` 키 실재) → 배선 누락 회귀 차단. 정본(§1-3·§9-1)에 단원 모델 반영. `npm run check` 그린(headless 288).

## social 패리티 백포트 (초기)

**이력:** `social-4-1-catch.html`(716줄)은 구버전 템플릿에서 갈라져 커밋 `8ae497a`의 오답 학습 흐름·분할 공격이 빠져 있었으나, 이후 `retryBattle`(재시도, 깎은 HP 유지)과 보기-좁히기 분할 공격을 백포트해 패리티를 맞췄다. 트레이너 카드는 처음부터 `goTrainer`로 구현돼 있었다(함수명만 다름).

## 2026-06-16 — social 엔진 정합 (C3)

**2026-06-16 social 엔진 정합(C3):** social은 그동안 공유 엔진과 byte-다른 compact 변형(엔진 함수 23개 로직 분기·6개 결여, `LEGEND_UNLOCK`·원리카드·트레이너 DOM 부재)이라 추출 부적합이었다. 측정 끝에 **공유 `engine.js`(40함수)를 그대로 인라인 재사용**하도록 정합했다: ① data 레이어(질문 스키마 `{q,choices,expl}`·`answer`/`resolve`/`drawQuestion`·보기-좁히기)는 social 고유로 유지(다른 3게임도 answerMC/nextQuestion 등 자기 data 보유와 동일), ② 엔진 계약 충족을 위해 AREAS에 `hits/lv`·`legend` 영역, `TERA_TYPES/TERA_CANDIDATES`(=enemy.teraTier 모델), `CATS`, `BRIEFINGS`, `ri`, 트레이너 DOM(`trainerCardTitle/Sub`·`trainerAdvice`·`playerRankSm`)·`legendCard` 추가, ③ **콘텐츠 증가**로 원리카드(질문별 `principle/solution/hint`, 교사 검수 통과·사실오류 0)·전설 해금(`LEGEND_UNLOCK=8` → 레지기가스 486)을 추가. 엔진의 `startSplit`만 개념 5지선다용 보기-좁히기로 의도적 오버라이드(verify `KNOWN_DIVERGENT` 등록). engine.js는 무변경 → math/eng/kor 무손상. 라이브는 단일파일 인라인 교체(파일명·`social41-` origin 유지 → 아이 진행 보존). verify.mjs는 social을 파리티(`full:true`)에 편입해 인라인 엔진 드리프트를 감시하고, social 전투 회귀는 당시 `headless-social.mjs`가 커버했다(2026-06-17 `headless.mjs <과목>`로 일반화·대체 — 4과목 공통 흐름 + social 보기좁히기·원리카드까지 포함). social smoke는 당시 `drawQuestion` 기반이라 SKIP였다.

## 2026-06-17 — social trio 구조 재구축

**2026-06-17 social trio 구조 재구축:** social을 trio 셸(korean 복제)로 재작성해 **CSS·구조·지역 체계를 완전 통일**했다. ① 인라인 CSS 폐지 → `engine.css` 공유, ② 지역을 단원(지도/역사/공공기관)에서 **난이도 5-tier**(입문/기초/응용/심화 + 전설 종합)로 재편(영역 4→5, 풀 41→53, 신규 비중복 14종), ③ 문항은 검증된 콘텐츠를 **재배치(난이도 재태깅)**하고 `genQuestion(tier)`+trio 형태(`text/answer/choices`)로 통일, ④ 통계·원리카드는 문항 `cat` 접두사에서 topic(지도/역사/공공기관)을 파생해 **트레이너 단원별 이해도 유지**, ⑤ 오답 스캐폴딩은 개념 5지선다 특성상 **보기 좁히기(startSplit/answerSplit)**를 과목 훅으로 유지. 저장 키 `social41-` 보존(아이 진행 유지). 기존 오표기 5종(187 통통코·193 왕자리·304 가보리·325 피그점프·347 아노딥스)도 교정. **교육과정 매핑은 단원→난이도로 바뀌어 약화**(수용된 트레이드오프) — [4사05/06/08]은 tier 전반에 분산 커버.
