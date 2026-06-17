# 포켓몬 캐치 게임 설계 정본 (Catch Game Design)

> 대상: `*-catch.html` 4과목 (수학·사회·영어·국어)
> 성격: 문제를 풀어 포켓몬을 잡는 인터랙티브 탐험형 RPG. 외부 CDN 의존 없음.
> 배포: **로컬 우선(정적 파일 + 집 PC의 작은 로컬 서버). 2026-06-16 멀티파일 전환 완료.** 4게임(`*-catch.html`)은 공유 `engine.js` 한 벌 + 과목별 `data-*.js`를 `<script src>`로 로드 → **엔진 수정은 `engine.js` 한 곳**(더는 4중 인라인 동기화 불필요). CSS도 4게임 모두 공유 `engine.css`(`<link>`)를 로드 — **2026-06-17 social도 trio 구조로 재구축**되어 인라인 CSS를 폐지하고 engine.css를 공유한다(셸 인라인은 콘솔 프레임 등 과목 공통만). + 로컬 `/grade`(서술형 AI 채점)·`dashboard.html`(부모 학습현황). 서버 없으면/키 없으면 객관조건 폴백. AI 채점 활성화는 집 PC `ANTHROPIC_API_KEY`+`node server.mjs`(`HOST=0.0.0.0`이면 LAN). 참고: `extract.mjs`/`sync-ball.mjs`는 전환·동기화에 쓴 1회성 도구(전환 후 불필요).
> 이 문서가 4개 게임의 구조·메커니즘·기능 패리티의 **정본**이다. 한 게임을 고쳤으면 이 문서의 체크리스트로 나머지 반영 여부를 판단한다.

---

## 1. 2계층 아키텍처

4개 게임은 **공유 엔진 + 과목별 데이터**로 같은 템플릿에서 파생됐다. 새 과목을 만들거나 버그를 고칠 때 이 경계를 기준으로 작업한다.

### 1-1. 공유 엔진 (4과목 동일해야 함 — 한 곳을 고치면 전부 반영)

화면 전환, 전투 루프, 보상·진화, 저장이 모두 엔진에 속한다. 함수명도 4개 파일에서 동일하다.

| 영역 | 핵심 함수 | 역할 |
|------|-----------|------|
| 화면 | `showScreen` / `goTitle` / `goMap` / `goDex` | title·map·battle·dex·trainer 5개 스크린 전환 |
| 인카운터 | `enterArea` / `startEncounter` / `startRaid` | 사냥터 진입, 야생/레이드 전투 시작 |
| 출제 | `nextQuestion` / `weightedQuestion` / `showHintLine` | 티어 가중 출제, 힌트 표시 |
| 채점 | `answerMC` / `answerInput` / `resolveAnswer` | 객관식·주관식 채점, 콤보·통계 누적, 데미지 |
| **오답 흐름** | `retryBattle` | 하트 소진 후 재시도 — 깎은 HP는 유지 |
| **분할 공격(B)** | `startSplit` / `renderSplitStep` / `showSplitHint` / `answerSplit` | 한 문제를 단계별 스캐폴딩으로 분해 |
| **원리 카드(C)** | `showPrincipleCard` | 함정 오답 교정용 개념 카드 |
| 포획 | `readyCatch` / `pickBall` / `throwBall` / `breakOut` / `catchSuccess` / `flee` | 볼 등급별 확률 포획, 빗나감 재투척, 도감 등록 |
| 메가/테라/VMAX | `hasMegaStone` / `activateMega` / `endMega` / `raidAvailable` | 3콤보 메가 진화, 레이드, 테라스탈 |
| 진화·보상 | `gainProgress` / `evolvable` / `doEvolve` / `checkDaily` | EXP, 진화, 일일 보상 |
| **트레이너 카드** | `renderTrainer` / `trainerRank` | 유형별 학습 리포트 (정답/시도 통계) |
| 도감 | `renderDex` / `dexTotal` | 포획 도감 |
| 저장 | `save` / `todayKey` / `ymdShift` | localStorage 진행 저장. 키 프리픽스만 data의 `STORE`에서 받음(`STORE + 'dex'` 등) |

엔진계층 상수(과목 무관 — engine.js 단일 소스, 2026-06-17 추출 완료): `SPRITE` / `SHINY_SPRITE` / `DAILY_TARGET`(12) / `LEGEND_UNLOCK`(8) 와 `save()`. 이전엔 4개 `data-*.js`에 동일 복제돼 "엔진 한 곳 수정" 원칙을 부분 위반했으나, engine.js로 끌어올려 data는 저장 키 프리픽스 `const STORE`(예 `'pokemath-'`)만 정의한다. 값 변경은 이제 engine.js 한 곳. (`RANKS`·`CATS`는 과목 테마라 data 유지.)

핵심 전투 규칙(엔진 고정값):
- 데미지: 평상시 1, 메가 진화 중 2 (레이드는 단계 학습이라 항상 1).
- 메가 진화: 메가스톤(=VMAX 레이드 1회 클리어) 보유 + 3콤보 시 자동 발동.
- 오답: 하트 3개 소진 → 휴식(rest) → `retryBattle`로 재도전, 깎은 HP 유지.
- **몬스터볼 등급(전투 단위, 2026-06-16)**: 0HP 도달 시 **이번 전투 성적**으로 볼 결정(`pickBall`) — 하트3·무실수=하이퍼볼(95%), 하트2=슈퍼볼(80%), 하트1·재시도(`game.struggled`)=몬스터볼(60%), 무실수+콤보≥5=마스터볼(100%). 희귀(이로치·테라·레이드) −20%p(마스터볼 예외). 빗나가면(`breakOut`) 펑→재투척+`game.ballBonus` +8%p(pity)로 결국 포획. `goMap`이 전투 사이 `struggled`/`ballBonus` 리셋(다음 포켓몬은 몬스터볼부터). 데이터 레이어 무수정(엔진이 `game.hearts`/`combo`만 읽음).

### 1-2. 과목별 데이터 (과목마다 새로 정의 — 게임의 차별점)

| 정의 | 내용 | 비고 |
|------|------|------|
| `AREAS` | 사냥터별 `{name, bg, hits, lv:[min,max], tier, pool:[{id,name}]}` | **4게임 모두 5개 영역**(난이도 사냥터 4 + 전설), tier 1→5. **영역당 풀 12종 / 전설 영역 5종**(2026-06-17 표준화 — 단원 학습·복습 분량 확보, 영역당 12마리 수집이 곧 그 단원 반복 풀이). 포켓몬은 4게임 비중복(진화 `to:` 포함). |
| `genQuestion(tier, roll)` | **과목별 문제 생성기** — 가장 중요한 차별점 | MC/입력형, `cat`(유형), `steps`(분할), 해설 포함 |
| `EVOLVE` | 진화 체인 `{도감id:{to, name, cost}}` | 과목 캐릭터에 맞게 |
| `RAIDS` | 레이드 보스 `{영역key:{id, name}}` | 전설/준전설 포켓몬 |
| `TERA_TYPES` | 테라스탈 속성 = **과목 학습 영역** (예 수학 `{1:'기초 연산', ...}`) | 과목 커리큘럼 반영 |
| `TERA_CANDIDATES` | 영역별 출제 테라 속성 `{grass:[1,2], ...}` | |
| `genRaidScenario` | 레이드 시나리오(다단계 문제) | |
| `STORE` | localStorage 저장 키 프리픽스 (예 `'pokemath-'`) | **4게임 서로 달라야 함**(진행 분리). engine.js의 `save`/로드가 사용. verify가 충돌 검사 |

포켓몬 스프라이트는 PokeAPI 공식 아트워크 URL을 도감 id로 참조한다.

---

## 2. 게임 흐름

```
타이틀 → 맵(사냥터 선택) → 전투(문제 풀이) → 포획 → 도감/트레이너 카드
                ↑                  │
                └──── 오답 시 ──────┤ 하트 소진 → 재시도(retryBattle)
                                    └ 함정 오답 → 원리 카드(C) / 어려우면 분할 공격(B)
```

- 누적 포획 수로 상위 사냥터·레전드 영역이 해금된다 (예: 8마리 → 레전드).
- VMAX 레이드를 클리어하면 메가스톤을 얻어 이후 전투에서 메가 진화가 열린다.

---

## 3. 기능 패리티 체크리스트

엔진 기능을 추가/수정하면 4개 모두에 반영됐는지 여기서 확인한다.
(grep 매칭 횟수는 기준 게임 대비 대략치 — 0이면 미구현 의심)

| 기능 | math | english | korean | social |
|------|:---:|:---:|:---:|:---:|
| 메가 진화 | ✅ | ✅ | ✅ | ✅ |
| 테라스탈 | ✅ | ✅ | ✅ | ✅ |
| VMAX 레이드 | ✅ | ✅ | ✅ | ✅ |
| **분할 공격 스캐폴딩(B)** | ✅ | ✅ | ✅ | ✅ (번안) |
| **오답 학습 흐름(재시도)** | ✅ | ✅ | ✅ | ✅ |
| **트레이너 카드 리포트** | ✅ `renderTrainer` | ✅ | ✅ | ✅ `goTrainer` |
| **연속 2회 오답 자동 힌트** | ✅ | ✅ | ✅ | ✅ |
| **약한 유형 가중 출제** | ✅ `weightedQuestion` | ✅ | ✅ | ✅ |
| **장기 플레이(출석·일일미션·이로치·진화의 돌)** | ✅ | ✅ | ✅ | ✅ |
| **원리 카드(C) — 함정 오답 개념 교정** | ✅ `showPrincipleCard` | ✅ | ✅ | ✅ (showExpl에 principle/solution 통합) |
| **전설 해금(8마리 → 레전드 영역)** | ✅ | ✅ | ✅ | ✅ (레지기가스) |
| **몬스터볼 등급별 포획(전투 단위)** | ✅ `pickBall`/`breakOut` | ✅ | ✅ | ✅ |
| 게임 간 이동 링크(타 3종) | ✅ | ✅ | ✅ | ✅ |

> **과목 고유 콘텐츠(패리티 아님 — 그 과목만):** korean = 독해(`genReading`)·서술형 논술(`genWrite`/`resolveWrite`), english = 알파벳(`genAlphabet`)·파닉스(`genPhonics`). 이들은 해당 과목 교육과정 공백을 메우려 추가한 것으로 4게임 동기화 대상이 아니다. 공통 엔진 기능과 혼동하지 말 것.

> **과목별 분할 공격 형태 차이:** math/english/korean은 문제에 `steps` 데이터를 두고 *계산·풀이 단계*를 차례로 푼다. social은 개념 5지선다라 단계 데이터가 없어, 같은 스캐폴딩 취지를 **보기 좁히기(5→3지선다, `startSplit`/`answerSplit`)**로 번안했다. 새 과목을 만들 때 문제 유형이 단계 분해가 안 되면 이 보기-좁히기 방식을 따른다.
>
> **이력:** `social-4-1-catch.html`(716줄)은 구버전 템플릿에서 갈라져 커밋 `8ae497a`의 오답 학습 흐름·분할 공격이 빠져 있었으나, 이후 `retryBattle`(재시도, 깎은 HP 유지)과 보기-좁히기 분할 공격을 백포트해 패리티를 맞췄다. 트레이너 카드는 처음부터 `goTrainer`로 구현돼 있었다(함수명만 다름).
>
> **2026-06-16 social 엔진 정합(C3):** social은 그동안 공유 엔진과 byte-다른 compact 변형(엔진 함수 23개 로직 분기·6개 결여, `LEGEND_UNLOCK`·원리카드·트레이너 DOM 부재)이라 추출 부적합이었다. 측정 끝에 **공유 `engine.js`(40함수)를 그대로 인라인 재사용**하도록 정합했다: ① data 레이어(질문 스키마 `{q,choices,expl}`·`answer`/`resolve`/`drawQuestion`·보기-좁히기)는 social 고유로 유지(다른 3게임도 answerMC/nextQuestion 등 자기 data 보유와 동일), ② 엔진 계약 충족을 위해 AREAS에 `hits/lv`·`legend` 영역, `TERA_TYPES/TERA_CANDIDATES`(=enemy.teraTier 모델), `CATS`, `BRIEFINGS`, `ri`, 트레이너 DOM(`trainerCardTitle/Sub`·`trainerAdvice`·`playerRankSm`)·`legendCard` 추가, ③ **콘텐츠 증가**로 원리카드(질문별 `principle/solution/hint`, 교사 검수 통과·사실오류 0)·전설 해금(`LEGEND_UNLOCK=8` → 레지기가스 486)을 추가. 엔진의 `startSplit`만 개념 5지선다용 보기-좁히기로 의도적 오버라이드(verify `KNOWN_DIVERGENT` 등록). engine.js는 무변경 → math/eng/kor 무손상. 라이브는 단일파일 인라인 교체(파일명·`social41-` origin 유지 → 아이 진행 보존). verify.mjs는 social을 파리티(`full:true`)에 편입해 인라인 엔진 드리프트를 감시하고, social 전투 회귀는 당시 `headless-social.mjs`가 커버했다(2026-06-17 `headless.mjs <과목>`로 일반화·대체 — 4과목 공통 흐름 + social 보기좁히기·원리카드까지 포함). social smoke는 당시 `drawQuestion` 기반이라 SKIP였다.

> **2026-06-17 social trio 구조 재구축:** social을 trio 셸(korean 복제)로 재작성해 **CSS·구조·지역 체계를 완전 통일**했다. ① 인라인 CSS 폐지 → `engine.css` 공유, ② 지역을 단원(지도/역사/공공기관)에서 **난이도 5-tier**(입문/기초/응용/심화 + 전설 종합)로 재편(영역 4→5, 풀 41→53, 신규 비중복 14종), ③ 문항은 검증된 콘텐츠를 **재배치(난이도 재태깅)**하고 `genQuestion(tier)`+trio 형태(`text/answer/choices`)로 통일, ④ 통계·원리카드는 문항 `cat` 접두사에서 topic(지도/역사/공공기관)을 파생해 **트레이너 단원별 이해도 유지**, ⑤ 오답 스캐폴딩은 개념 5지선다 특성상 **보기 좁히기(startSplit/answerSplit)**를 과목 훅으로 유지. 저장 키 `social41-` 보존(아이 진행 유지). 기존 오표기 5종(187 통통코·193 왕자리·304 가보리·325 피그점프·347 아노딥스)도 교정. **교육과정 매핑은 단원→난이도로 바뀌어 약화**(수용된 트레이드오프) — [4사05/06/08]은 tier 전반에 분산 커버.

---

## 4. 작업 규칙

- 엔진 함수를 고치면 이 문서 §1-1 표로 4개 파일 일치 여부를 확인한다 — 기억이 아니라 `grep -c "함수명"`으로.
- 새 과목 게임은 `/make-catch-game` 스킬 절차를 따른다 (가장 완성도 높은 `pokemon-math-catch.html`을 기준 템플릿으로).
- 새 과목 추가 시 기존 3개 게임의 게임 간 이동 링크에 신규 파일을 추가하고, 신규 파일에도 3개 링크를 넣어 4×3 연결을 유지한다.
- 메커니즘·기준값을 바꿨으면 이 문서를 먼저 갱신해 정본을 유지한다.

---

## 5. 과목 생애주기 (Build → Verify → Reinforce)

새 과목을 추가하거나 기존 과목을 손볼 때의 **표준 파이프라인**. 한 게임을 "만들고 끝"이 아니라 아래 5단계를 거쳐야 교육과정 근거가 보장된다. (수학·국어·영어·사회 모두 이 단계를 거쳤다.)

| 단계 | 할 일 | 산출물 |
|------|-------|--------|
| **1. 생성(Build)** | `/make-catch-game`로 엔진 복제 + 과목 데이터 정의(§1-2) + 리브랜딩 + 포켓몬 비중복 스왑 + 4×3 링크 + 저장 키 분리 | `<과목>-…-catch.html` |
| **2. 교육과정 검증(Verify)** | 공식 성취기준을 **추정 말고 PDF 원문으로** 확보 → 게임 문제를 성취기준에 매핑 | `curriculum-analysis-<과목>.md` |
| **3. 사실 검수(Fact-check)** | 교사 에이전트(general-purpose)로 개별 문항 사실 정확성 검수. 영역을 나눠 병렬 | 오류 목록 → 수정 |
| **4. 감사(Audit)** | 매핑표로 **빈 성취기준·학년 수준 이슈**를 찾는다 | 공백·보강안 |
| **5. 보강(Reinforce)** | 공백 메우는 문항 추가 → **다시 3(검수)·§6(검증)** | 신규 문항 |

> 단계 2~5는 한 번에 안 끝나도 된다. 사용자 판단이 들어가는 인터랙티브 과정이므로 **단일 자동 워크플로로 묶지 않는다.** 각 단계는 결정 포인트다.

### 5-1. 성취기준 추출 방법 (단계 2)
공식 PDF는 압축(FlateDecode)이라 WebFetch가 본문을 못 읽지만 **로컬에 .bin으로 저장된다.** 이를 직접 추출한다.
```
# 1) PDF 받기 (ppzine 패턴: "(과목) 2022 개정 교육과정.pdf")
#    국어=별책5, 영어=별책14, 사회=별책7, 수학=별책8
#    WebFetch https://ppzine.kr/class_edu/download.php?id=%28<과목>%29+2022+개정+교육과정.pdf
#    → 결과에 "Binary content ... saved to .../tool-results/webfetch-*.bin" 경로가 찍힘
# 2) pypdf로 텍스트 추출 (PEP 668 회피용 venv)
python3 -m venv /tmp/pdfvenv && /tmp/pdfvenv/bin/pip install -q pypdf
/tmp/pdfvenv/bin/python -c "import pypdf;open('/tmp/c.txt','w').write('\n'.join((p.extract_text() or '') for p in pypdf.PdfReader('<bin경로>').pages))"
# 3) 3~4학년군 성취기준 원문 추출 (해설 '이 성취기준은…' 제외, 첫 '…다.' 종결까지)
#    정규식: \[4(국|영|사|수)0?\d{1,2}-\d{2}\]\s*([^\[]{4,170}?다\s*\.)
#    주의: 목록 표는 코드에 en-dash(–) 쓰는 경우가 있어 hyphen(-)만 찾으면 누락됨 → 둘 다 확인
```
산출 문서(`curriculum-analysis-<과목>.md`)에는 **성취기준 원문(영역별) + 게임↔성취기준 매핑표 + 공백/학년수준 이슈 + 보강안**을 담는다. 4과목 예시가 이미 있으니 형식을 그대로 따른다.

### 5-2. 사실 검수 (단계 3)
새로 만들거나 고친 문항은 **항상** 교사 에이전트로 사실 검수한다. 영역이 넓으면 둘로 나눠 병렬(예: 사회=지도·역사 / 공공기관). 프롬프트: "초등 4학년 교사로서 **실제 오류만** 지적, 형식 `[영역] 항목: 무엇이 틀렸나 → 수정`." 이번 세션 검출 예: 영어 파닉스 '철자=발음' 오개념(묵음 e·sh/ch), 국어 독해 중심문장 애매 지문 — 둘 다 검수로 잡았다.

---

## 6. 검증 레시피 (자동 — 브라우저 확인 전에 필수)

브라우저 수동 확인만으로는 부족하다. 커밋 전에 **`node verify.mjs`** 를 돌린다 — 아래 (1)(2)(3) + localStorage 프리픽스 분리·4×3 링크·엔진 함수 드리프트까지 코드화돼 있다. **FAIL=불변규칙 위반(커밋 차단), WARN=사람 검토, SKIP=자동검사 불가.** 그린 베이스라인(FAIL 0)이 현재 동작이며, 리팩터링 전/후로 돌려 동작 동일을 증명한다. 원리는 아래 레시피:

또한 **`node headless.mjs`** 로 4과목 **전투 플레이 회귀**를 돌린다(인자 없으면 4과목 전부, `node headless.mjs social`로 한 과목). 최소 DOM 셸 + 즉시 타이머로 인카운터→정답연타→포획, 오답 게이팅(trio=재시도/social=보기좁히기), 레이드, 전설 해금, 볼 등급, **save 라운드트립(STORE 프리픽스)** 을 구동해 throw·미정의 참조·저장 회귀를 잡는다. 엔진 공통 흐름은 일반화하고 답안 입력 방식(math=값/eng·kor·social=인덱스)만 과목 어댑터로 분리했다 — verify가 구조, headless가 동작을 본다.

**자동 게이트(2026-06-17):** 셋을 한 번에 도는 `npm run check`(= verify + smoke×4 + headless)와 **pre-commit 훅**(`hooks/pre-commit`, `core.hooksPath=hooks`)이 있다. 게임 코드(engine/data/*.mjs/*-catch.html/dex.html)가 스테이지되면 커밋 전 자동 실행돼 FAIL이면 차단한다(의존성 0 — npm/node만). 새 클론에선 `npm run prepare`(또는 `git config core.hooksPath hooks`)로 훅을 활성화. 우회는 `git commit --no-verify`.

```bash
# (1) 문법: <script> 추출 → node --check
python3 -c "import re;open('/tmp/c.js','w').write('\n'.join(re.findall(r'<script[^>]*>(.*?)</script>',open('FILE.html').read(),re.S)))" && node --check /tmp/c.js

# (2) 포켓몬 4게임 비중복 (불변 규칙): {id:N,name:'…} 정규식으로 추출 → 교집합 0 확인
#     ★ 규칙(2026-06-16): 야생 '첫 수집'은 진화 전(베이스) 형태 기준 + 야생 풀끼리 4게임 비중복(FAIL).
#       진화형(EVOLVE.to)이 타 게임의 야생/진화형과 겹치면(=같은 종이 두 게임 도감 등장) WARN.
#       위반자 = 진화형을 야생으로 잡는 게임 → 그 야생 엔트리를 다른 베이스 종으로 스왑.

# (3) 정합성 스모크: 콘텐츠 영역만 eval해 genQuestion/genXxx를 N천 회 실행하고 확인
#     - MC: 정답이 choices에 포함 / 보기 중복 없음 / 보기 ≥2개
#     - 입력형: 정답에 공백 없음(엔진이 \s 제거하므로)
#     - 모든 문항: text·hint·principle·solution 필드 완비
#     - steps(분할): 마지막 단계 answer == 문제 answer
#     - 서술형(write): model이 자기 조건(minLen·must·needObject·needEnding)을 100% 충족
```
스모크 추출 팁: 헬퍼(`const ri =`…`const fmtAns`)와 콘텐츠 블록(`const WORDS`/은행 ~ `// ════ 게임 상태`)만 떼어 node로 eval하면 DOM 없이 생성기를 검사할 수 있다. (eval 안의 `const`는 바깥에서 이름으로 못 읽으니, 검사 코드를 같은 파일에 이어 붙여 한 스코프로 실행.)

---

## 7. 콘텐츠 작성 원칙 (반복해서 부딪힌 함정)

- **객관식은 인덱스 방식**: `onclick="answerMC(this,${i})"` + `choices[i]`. 보기에 따옴표(`I'm`)·특수문자가 있어도 안전. (구버전 `data-val` 문자열 보간은 깨짐)
- **정답 보기 포함 + 혼동쌍 제외**: 오답 보기에 정답과 헷갈리는 쌍을 넣지 않는다. 예: 반대말에서 `작다/적다`, `얇다/얕다`는 같은 보기에 안 나오게 제외 그룹 처리.
- **입력 답은 단일 토큰**: 엔진이 입력을 `replace(/[\s,]/g,'')`로 공백 제거 후 비교한다. 여러 낱말 답(띄어쓰기·문장)은 **MC로** 낸다.
- **영어 파닉스는 '안전 단어'만**: 첫 글자=첫소리, 끝 글자=끝소리가 분명한 단어만(묵음 e: grape·cake / sh·ch: fish·watch / 첫소리 불일치: one·umbrella·eye 제외). `PHON_SAFE` 화이트리스트 사용.
- **AI 채점 = 로컬 서버 경로(구현됨, 2026-06-16) + 객관조건 폴백**: 집 PC의 로컬 `/grade`(`server.mjs`)가 키(env `ANTHROPIC_API_KEY`)를 쥐고 [4국03]+모범답안으로 서술형 실시간 채점. 모델 `claude-haiku-4-5`(env `GRADE_MODEL`로 교체, 예 `claude-opus-4-8`), 구조화 출력 `{pass,feedback}`, 의존성 0(내장 fetch). 국어 `resolveWrite`가 동일 origin `/grade` 호출 → pass면 성공+AI 피드백, 미흡이면 피드백+재제출. **서버 없거나 키 없음·타임아웃·오류면** `{fallback:true}` → 객관 조건(글자수·핵심어·종결·목적어) 자동 확인 + "이만하면 됐어" 자기확인 폴백 + 항상 모범 답안으로 무중단. 하트 차감 없음. (아이 글은 채점 위해 Anthropic API로 전송됨 — 키는 서버 보관, 브라우저 미노출.)
- **좌절 방지(엔진 제공)**: 첫 오답엔 정답 숨기고 1회 재시도(힌트)→풀이 공개, 하트 소진 시 재도전(HP 유지), 연속 2회 오답 시 자동 힌트.
- **가중 출제와 새 cat**: `weightedQuestion`은 두 번 뽑아 `game.stats[cat]` 정답률이 낮은 쪽을 우선한다. 새 유형이 일반 MC면 `resolveAnswer`가 stats를 기록해 자동 보정된다. 서술형(`write`)처럼 stats를 안 남기는 유형은 정답률 기본값 1로 취급돼 **약하게 억제**되니, "가끔 등장"이 목적이면 그대로 두고, 더 자주 내려면 `nextQuestion`에서 가중 전에 주입한다.
- **사실 정확성은 검수로 보증**: 맞춤법·속담·높임말·사회 사실은 추정 금지, 교사 에이전트 검수(§5-2)로 확정.

---

## 8. 장기 플레이 페이싱 (하루에 다 깨지 않게)

문제는 무한 생성되지만 **모을 거리(도감)가 유한**해 하루 컴플리트가 문제였다. 해결책(4게임 공통):
- **출석 스트릭 + 일일 미션**(정답 12개): `checkDaily`/`gainProgress`. 어제 했으면 +1, 건너뛰면 1로 리셋(최고 기록 보존).
- **이로치(shiny)**: 원작(2세대~) 기반. 단 확률은 후하게(1/28, 미션 완료한 날 1/14). `shiny/<id>.png` 스프라이트.
- **진화의 돌(🔮)**: **본편 스타일**(포켓몬 GO식 ‘별가루’ 아님). 정답마다 적립하되 **하루 미션 분량(최대 22)까지만** → 진화가 자연스럽게 여러 날에 분산(몰아치기 방지). 내부 변수명은 `dust`.
- 원작 고증 선호: 게임 요소는 가급적 원작/본편에 맞춘다(이로치=원작 OK, 진화 화폐=본편 ‘진화의 돌’로 정정한 이력).
