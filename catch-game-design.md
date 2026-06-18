# 포켓몬 캐치 게임 설계 정본 (Catch Game Design)

> 대상: `*-catch.html` 4과목 (수학·사회·영어·국어)
> 성격: 문제를 풀어 포켓몬을 잡는 인터랙티브 탐험형 RPG. 외부 CDN 의존 없음.
> 배포: **로컬 우선(정적 파일 + 집 PC의 작은 로컬 서버). 2026-06-16 멀티파일 전환 완료.** 4게임(`*-catch.html`)은 공유 `engine.js` 한 벌 + 과목별 `data-*.js`를 `<script src>`로 로드 → **엔진 수정은 `engine.js` 한 곳**(더는 4중 인라인 동기화 불필요). CSS도 4게임 모두 공유 `engine.css`(`<link>`)를 로드 — **2026-06-17 social도 trio 구조로 재구축**되어 인라인 CSS를 폐지하고 engine.css를 공유한다(셸 인라인은 콘솔 프레임 등 과목 공통만). + 로컬 `/grade`(서술형 AI 채점)·`dashboard.html`(부모 학습현황). 서버 없으면/키 없으면 객관조건 폴백. AI 채점 활성화는 집 PC `ANTHROPIC_API_KEY`+`node server.mjs`(`HOST=0.0.0.0`이면 LAN). 참고: `legacy/extract.mjs`·`legacy/sync-ball.mjs`는 전환·동기화에 쓴 1회성 도구로 `legacy/`에 아카이브(전환 후 불필요, `legacy/README.md` 참고).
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
| 출제 | `nextQuestion` / `weightedQuestion` / `showHintLine` (+`effectiveTier`/`pushRecent`) | 후보 3개 중 **복습 due > 약한 유형** 우선 + **최근 성적으로 명목 티어 ±1**(`effectiveTier`, 일반 야생만), 힌트 표시 |
| 채점 | `answerMC` / `answerInput` / `resolveAnswer` | 객관식·주관식 채점, 콤보·통계 누적, 데미지 |
| **오답 흐름** | `retryBattle` | 하트 소진 후 재시도 — 깎은 HP는 유지 |
| **분할 공격(B)** | `startSplit` / `renderSplitStep` / `showSplitHint` / `answerSplit` | 한 문제를 단계별 스캐폴딩으로 분해 |
| **원리 카드(C)** | `showPrincipleCard` | 함정 오답 교정용 개념 카드 |
| 포획 | `readyCatch` / `pickBall` / `throwBall` / `breakOut` / `wildFled` / `catchSuccess` / `flee` | 볼 등급별 확률 포획, 빗나감 시 본편식 도망(`wildFled`)·재투척, 도감 등록 |
| 메가/테라/VMAX | `hasMegaStone` / `activateMega` / `endMega` / `raidAvailable` / `legendUnlocked` | 3콤보 메가 진화, 레이드, 테라스탈, 전설 해금(전설 외 모든 지역 VMAX 클리어 시) |
| 진화·보상 | `gainProgress` / `evolvable` / `doEvolve` / `checkDaily` | EXP, 진화, 일일 보상 |
| **간격 반복(Leitner)** | `updateReview` / `reviewPriority` / `reviewDueCount` / `reviewState` / `markReviewProgress` (+`dayNum`/`todayNum`) | 유형(`cat`)별 복습 박스(`game.review`). 첫 시도 정답=박스↑(간격↑ `[1,2,4,8,16]`일), 그 외=박스0(곧 복습). `weightedQuestion`이 due 유형을 우선 출제 → 틀린/약한 유형이 **여러 날에 걸쳐** 다시 나옴. **복습 미션**(`markReviewProgress`): 하루 시작 시 due 유형 수를 목표로 스냅샷(`checkDaily`), 다 풀면 진화의 돌 +5 |
| **유창성(자동화)** | `isFluencyCat` / `answerWasSlow` / `fluencyCue` (+`game.qShownAt`/`lastElapsed`) | 기초-연산 유형(data `FLUENCY_CATS`)은 **빠르고 정확**해야 박스 승급 — 느린 정답은 승급 보류(자동화될 때까지 더 자주). `weightedQuestion`이 출제 시각 기록, 답안 핸들러가 경과 측정. 무압박(타이머·페널티 없음, ⚡ 긍정 피드백만). 레이드 비적용 |
| **난이도 보정 리포트** | `tierStatsState` / `markTier` (+`game.currentQ._tier`) | tier 라벨이 실측 난이도와 맞는지 추적. `weightedQuestion`이 출제 tier(effective)를 문제에 `_tier`로 각인 → `markTier`가 **첫시도 정답률을 tier별 누적**(`game.tierStats`, 저장 키 `STORE+'tierStats'`). 레이드(_tier 없음)·재시도 제외. **부모 대시보드**가 '난이도별 정답률'을 보여주고 **역전(높은 tier가 낮은 tier보다 쉬움, 표본≥5·차≥15%p)** 시 라벨 점검 경고. trio=`resolveAnswer` 훅, social=자체 `resolve` 훅 1줄 + `prepQ`가 `_tier` 보존 |
| **트레이너 카드** | `renderTrainer` / `trainerRank` | 유형별 학습 리포트 (정답/시도 통계) |
| 도감 | `renderDex` / `dexTotal` / `showDexZoom`+`renderZoom` / `migrateDex` | 포획 도감. 셀 스프라이트 탭→큰 이미지 모달(body lazy 주입). **폼 성격별 표현 분리**: 이로치=소유한 변종이라 일반·이로치 **나란히**(`normalSet`/`shinySet`), 메가=상태 변신이라 **변신 토글**(⚡버튼→메가 폼 모핑·원복). 메가 데이터 `MEGA`(PokeAPI 공식, 게임 등장 22종, 베이스번호→스프라이트). **진화만 별도 도감번호, 이로치·메가·테라는 같은 종의 폼**(전국번호 안 늘림) |
| 저장 | `save` / `todayKey` / `ymdShift` | localStorage 진행 저장. 키 프리픽스만 data의 `STORE`에서 받음(`STORE + 'dex'` 등) |

엔진계층 상수(과목 무관 — engine.js 단일 소스, 2026-06-17 추출 완료): `SPRITE` / `SHINY_SPRITE` / `DAILY_TARGET`(12) 와 `save()`. (전설 해금은 상수 `LEGEND_UNLOCK`에서 `legendUnlocked()` 함수로 바뀜 — 전설 외 모든 지역 VMAX 클리어 조건.) 이전엔 4개 `data-*.js`에 동일 복제돼 "엔진 한 곳 수정" 원칙을 부분 위반했으나, engine.js로 끌어올려 data는 저장 키 프리픽스 `const STORE`(예 `'pokemath-'`)만 정의한다. 값 변경은 이제 engine.js 한 곳. (`RANKS`·`CATS`는 과목 테마라 data 유지.)

**학습 루프도 engine.js로 통합(2026-06-17).** `answerMC`·`answerInput`·`resolveAnswer`·`renderSplitStep`·`answerSplit`(채점·유형 통계·오답 흐름·분할 스캐폴딩)는 math/eng/kor에 거의 동일 복제돼 있던 것을 engine.js 단일 소스로 끌어올렸다 — **앞으로 채점·오답·복습 메커니즘(예: 간격 반복) 개선은 engine.js 한 곳 + social 어댑터만 손대면 된다(4× → 1×).** 과목별 차이는 data 상수 둘로만 주입한다: `REVIEW_BTN`(오답 휴식 시 복습 버튼 라벨 — 수학 '스쿨'·영어 '단어장'·국어 '학습 노트')·`SPLIT_NUMERIC`(분할 입력칸 숫자 키패드 여부, 수학만 true). **`answerMC`는 인덱스 방식으로 통일**(math의 옛 `data-val` 문자열 보간을 §7 규칙대로 `data-i`+인덱스로 마이그레이션). `nextQuestion`은 과목별 문제 렌더러(서술형·독해·파닉스 등)라 **여전히 data가 정의**한다. **social은 보기-좁히기 흐름**이라 자체 `answer`/`resolve`/`answerSplit`로 오버라이드하며, engine판 학습 루프는 social에선 호출되지 않는다(단 `game.stats` 구조는 4과목 동일이라 통계 기반 개선은 social도 자동 커버). verify의 `KNOWN_DIVERGENT`에서 이 5개를 빼 trio 드리프트를 강제한다(`nextQuestion`·`startRaid`·`startSplit`만 정상 분기로 남김).

핵심 전투 규칙(엔진 고정값):
- 데미지: 평상시 1, 메가 진화 중 2 (레이드는 단계 학습이라 항상 1).
- 메가 진화: 메가스톤(=VMAX 레이드 1회 클리어) 보유 + 3콤보 시 자동 발동.
- 오답: 하트 3개 소진 → 휴식(rest) → `retryBattle`로 재도전, 깎은 HP 유지.
- **몬스터볼 등급(전투 단위, 2026-06-16)**: 0HP 도달 시 **이번 전투 성적**으로 볼 결정(`pickBall`) — 하트3·무실수=하이퍼볼(95%), 하트2=슈퍼볼(80%), 하트1·재시도(`game.struggled`)=몬스터볼(60%), 무실수+콤보≥5=마스터볼(100%). 희귀(이로치·테라·레이드) −20%p(마스터볼 예외). 빗나가면(`breakOut`) **본편식 도망 판정**(`FLEE_ON_MISS` — 몬스터볼 55%·슈퍼볼 45%·하이퍼볼 30%, 마스터볼 0%): 일반 야생은 그 확률로 도망(`wildFled`→맵, 미수집 유지 → 나중에 다시 만남), 아니면 재투척+작은 pity(`game.ballBonus` +4%p). **귀한 개체(이로치·테라·레이드)는 절대 안 도망**(더 어렵게만, 결국 포획). 좋은 볼=잘 싸움→덜 도망. `goMap`이 전투 사이 `struggled`/`ballBonus` 리셋. 데이터 레이어 무수정(엔진이 `game.hearts`/`combo`만 읽음). **학습(문제 풀이)은 여전히 관대 — 도망은 포획에만 적용**(소모 속도 완화·수집 긴장감).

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

- 누적 포획 수로 상위 사냥터가 해금되고, **레전드 영역은 전설 외 4개 지역의 VMAX 레이드를 모두 클리어**해야 열린다(엔드게임 보상 — `legendUnlocked`). 잠금 카드엔 진행도(N/4) 표시.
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
| **전설 해금(4지역 VMAX 클리어 → 레전드 영역)** | ✅ | ✅ | ✅ | ✅ (레지기가스) |
| **몬스터볼 등급별 포획(전투 단위)** | ✅ `pickBall`/`breakOut` | ✅ | ✅ | ✅ |
| 게임 간 이동 링크(타 3종) | ✅ | ✅ | ✅ | ✅ |

> **과목 고유 콘텐츠(패리티 아님 — 그 과목만):** korean = 독해(`genReading`)·서술형 논술(`genWrite`/`resolveWrite`), english = 알파벳(`genAlphabet`)·파닉스(`genPhonics`). 이들은 해당 과목 교육과정 공백을 메우려 추가한 것으로 4게임 동기화 대상이 아니다. 공통 엔진 기능과 혼동하지 말 것.

> **과목별 분할 공격 형태 차이:** math/english/korean은 문제에 `steps` 데이터를 두고 *계산·풀이 단계*를 차례로 푼다. social은 개념 5지선다라 단계 데이터가 없어, 같은 스캐폴딩 취지를 **보기 좁히기(5→3지선다, `startSplit`/`answerSplit`)**로 번안했다. 새 과목을 만들 때 문제 유형이 단계 분해가 안 되면 이 보기-좁히기 방식을 따른다.
>
> **이력(상세):** social 패리티 백포트·엔진 정합(C3, 2026-06-16)·trio 재구축(2026-06-17)의 경위는 [CHANGELOG-catch.md](CHANGELOG-catch.md)로 분리했다. **현재 상태(정본):** social은 위 보기-좁히기 분할·`social41-` 저장키·난이도 5-tier 영역을 쓰며, 교육과정 매핑이 단원→난이도로 재편돼 **약화된 것은 수용된 트레이드오프**([4사05/06/08]은 tier 전반에 분산 커버).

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

**검수 신선도 추적(2026-06-18) — 검수를 재현·추적 가능하게.** 검수는 일회성이라 "고친 뒤 다시 검수했는지"가 추적이 안 됐다. 이제 `verify.mjs`가 과목별 **콘텐츠 영역**(data-`<key>`.js 시작 ~ '게임 상태' 마커, 엔진 제외) 해시를 `factcheck.json`에 검수일과 함께 박제한다. 콘텐츠가 검수 이후 바뀌면 **WARN("콘텐츠가 검수(날짜) 이후 변경됨 — 재검수 후 --bless")** 로 떠 재검수를 상기시킨다(WARN이라 커밋은 안 막음 — 사람 판단). **검수 완료 후 `node verify.mjs --bless`** 로 현재 상태를 검수됨으로 갱신(검수자·메모는 `factcheck.json`에서 직접 편집). 해시는 콘텐츠 영역 통째(과목 단위 — 작은 수정도 그 과목 재검수 권고)라 보수적이다. 더 세밀한 단위(은행별)는 필요 시 후속.

---

## 6. 검증 레시피 (자동 — 브라우저 확인 전에 필수)

브라우저 수동 확인만으로는 부족하다. 커밋 전에 **`node verify.mjs`** 를 돌린다 — 아래 (1)(2)(3) + localStorage 프리픽스 분리·4×3 링크·엔진 함수 드리프트까지 코드화돼 있다. **FAIL=불변규칙 위반(커밋 차단), WARN=사람 검토, SKIP=자동검사 불가.** 그린 베이스라인(FAIL 0)이 현재 동작이며, 리팩터링 전/후로 돌려 동작 동일을 증명한다. 원리는 아래 레시피:

또한 **`node headless.mjs`** 로 4과목 **전투 플레이 회귀**를 돌린다(인자 없으면 4과목 전부, `node headless.mjs social`로 한 과목). 최소 DOM 셸 + 즉시 타이머로 인카운터→정답연타→포획, 오답 게이팅(trio=재시도/social=보기좁히기), 레이드, 전설 해금, 볼 등급, **save 라운드트립(STORE 프리픽스)** 을 구동해 throw·미정의 참조·저장 회귀를 잡는다. 엔진 공통 흐름은 일반화하고 답안 입력 방식(math=값/eng·kor·social=인덱스)만 과목 어댑터로 분리했다 — verify가 구조, headless가 동작을 본다.

**자동 게이트(2026-06-17):** 셋을 한 번에 도는 `npm run check`(= verify + smoke×4 + headless)와 **pre-commit 훅**(`hooks/pre-commit`, `core.hooksPath=hooks`)이 있다. 게임 코드(engine/data/*.mjs/*-catch.html/dex.html)가 스테이지되면 커밋 전 자동 실행돼 FAIL이면 차단한다(의존성 0 — npm/node만). 새 클론에선 `npm run prepare`(또는 `git config core.hooksPath hooks`)로 훅을 활성화. 우회는 `git commit --no-verify`.

**서술형 채점 골든셋(2026-06-18, opt-in):** `node grade-golden.mjs`(= `npm run grade-golden`)는 국어 서술형 `/grade`(claude-haiku) 채점의 일관·정확성을 명확한 합격/미흡 예시 8건에 박힌 기대 판정(expect)과 대조한다 — **`GRADE_MODEL` 교체·프롬프트 수정 시 채점 품질 회귀 안전망.** 라이브 LLM이라 비결정적·키 필요 → **`npm run check`/pre-commit 게이트에는 넣지 않는다.** `node server.mjs`(키 포함)를 먼저 띄우고 수동 실행. 서버 미실행/키 없음(폴백)이면 무해하게 SKIP(exit 0), 기대와 불일치가 있으면 exit 1.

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
#     - 정답 정확성 오라클(2026-06-18): 생성기/은행의 답을 '믿지 않고' 텍스트의 산술을 독립 재계산해 대조.
#         · chkAns: 'NUM op NUM = ?' 문제는 answer 필드를 재계산 대조(보기·steps 없는 입력형도 커버)
#         · chkEq : 모든 필드(text·hint·solution·principle·steps·traps)의 완전식 'NUM op NUM = NUM'을 전부 재계산
#                   → 해설/원리의 틀린 등식(아이에게 오개념 학습)까지 잡음. 기존 검사 사각지대.
#         · 오탐 0 지향: 완전식만 검사, ÷는 정수일 때만(나머지식 '··· '는 스킵). 4과목×2000회 오탐 0 확인.
#         · ⚠️ 함정: 스모크 harness가 템플릿 리터럴이라 정규식 백슬래시는 이중(\\d·\\s·\\?). 단일이면 무음 no-op.
#     - ⚠️ roll은 분수로(=(n%37)/37): genQuestion이 roll<0.4 식으로 0~1 비교 → 정수로 넘기면
#         각 tier의 첫·마지막 분기만 실행되고 중간 확률분기는 한 번도 검증 안 됨(2026-06-18 수정).
```
스모크 추출 팁: 헬퍼(`const ri =`…`const fmtAns`)와 콘텐츠 블록(`const WORDS`/은행 ~ `// ════ 게임 상태`)만 떼어 node로 eval하면 DOM 없이 생성기를 검사할 수 있다. (eval 안의 `const`는 바깥에서 이름으로 못 읽으니, 검사 코드를 같은 파일에 이어 붙여 한 스코프로 실행.)

---

## 7. 콘텐츠 작성 원칙 (반복해서 부딪힌 함정)

- **객관식은 인덱스 방식**: `onclick="answerMC(this,${i})"` + `choices[i]`. 보기에 따옴표(`I'm`)·특수문자가 있어도 안전. (구버전 `data-val` 문자열 보간은 깨짐)
- **정답 보기 포함 + 혼동쌍 제외**: 오답 보기에 정답과 헷갈리는 쌍을 넣지 않는다. 예: 반대말에서 `작다/적다`, `얇다/얕다`는 같은 보기에 안 나오게 제외 그룹 처리.
- **입력 답은 단일 토큰**: 엔진이 입력을 `replace(/[\s,]/g,'')`로 공백 제거 후 비교한다. 여러 낱말 답(띄어쓰기·문장)은 **MC로** 낸다.
- **영어 파닉스는 '안전 단어'만**: 첫 글자=첫소리, 끝 글자=끝소리가 분명한 단어만(묵음 e: grape·cake / sh·ch: fish·watch / 첫소리 불일치: one·umbrella·eye 제외). `PHON_SAFE` 화이트리스트 사용.
- **AI 채점 = 로컬 서버 경로(구현됨, 2026-06-16) + 객관조건 폴백**: 집 PC의 로컬 `/grade`(`server.mjs`)가 키(env `ANTHROPIC_API_KEY`)를 쥐고 [4국03]+모범답안으로 서술형 실시간 채점. 모델 `claude-haiku-4-5`(env `GRADE_MODEL`로 교체, 예 `claude-opus-4-8`), 구조화 출력 `{pass,feedback}`, 의존성 0(내장 fetch). 국어 `resolveWrite`가 동일 origin `/grade` 호출 → pass면 성공+AI 피드백, 미흡이면 피드백+재제출. **서버 없거나 키 없음·타임아웃·오류면** `{fallback:true}` → 객관 조건(글자수·핵심어·종결·목적어) 자동 확인 + "이만하면 됐어" 자기확인 폴백 + 항상 모범 답안으로 무중단. 하트 차감 없음. (아이 글은 채점 위해 Anthropic API로 전송됨 — 키는 서버 보관, 브라우저 미노출.)
- **좌절 방지(엔진 제공)**: 첫 오답엔 정답 숨기고 **같은 유형 변형 1회 재시도**(힌트 동반)→풀이 공개, 하트 소진 시 재도전(HP 유지), 연속 2회 오답 시 자동 힌트.
- **변형 재시도(2026-06-18, 제안A = desirable difficulty)**: 첫 오답 재시도를 *같은 문제 그대로*가 아니라 **같은 유형(cat)의 새 변형**(새 숫자/보기)으로 낸다 — 같은 MC를 다시 보여주면 오답 보기가 표시돼 소거법으로 풀려 인출이 약해지기 때문. 엔진 `resolveAnswer` firstMiss가 `game.forceCat`(1회성)을 세팅 → `weightedQuestion`이 같은 cat을 우선 출제(24샘플, 못 찾으면 `reviewPriority` 폴백 — 폴백도 그 cat을 선호). 정답은 여전히 미공개+힌트 동반(좌절 방지 유지), 또 틀리면 2차 오답 경로(정답·원리 공개). **trio 전용**(social의 first-miss는 '보기 좁히기'라 동일-문제 게임화 이슈가 없음). 측정: 전 티어 변형 같은-cat 적중 100%.
- **자기설명 프롬프트(파일럿, 2026-06-18, 제안C = 메타인지)**: 정답 직후 가끔(~20%) `💡 왜 이게 답일까? 머릿속으로 설명해 봐!` **한 줄만** 띄워 self-explanation을 유도. **강제·보상·페이즈 변화 없음**(전투 루프 무중단·테스트 무영향)인 가장 가벼운 형태 — `selfExplainCue()`(engine)가 과목 데이터 플래그 `SELF_EXPLAIN`을 `typeof` 가드로 읽어 **현재 math만** 활성(플래그 없는 과목은 자동 비활성). **확장 경로(미구현)**: 효과가 좋으면 강제 2지선다(이 문제의 핵심 원리 고르기, +보상)로 키울 수 있으나 — 오답 추론 보기 콘텐츠 작업과 전투 리듬·테스트 영향이 커 별도 결정 필요. 파일럿은 그 침습 없이 메타인지 습관만 먼저 심는다.
- **유창성/자동화(2026-06-18) — 숙달의 종착점 ①**: 정답률만으로는 "느리지만 맞음"과 "자동화됨"을 구분 못 한다. 기초-연산 유형(data `FLUENCY_CATS` — math는 `multBasic`·`divBasic` 등 단일 단계)은 **빠르고 정확**해야 간격 반복 박스를 승급하고, 느린 정답(`FLUENCY_MS`=8초 초과)은 **승급 보류**해 자동화될 때까지 더 자주 출제. 측정: `weightedQuestion`이 출제 시각(`game.qShownAt`), 답안 핸들러가 경과(`game.lastElapsed`) 기록 → `answerWasSlow()`. **무압박**: 화면 타이머·하트 차감·페널티 없음(적응 난이도처럼 무음), 빠른 정답엔 `⚡ 빠르고 정확!` 긍정 피드백만. 다단계 유형(`multAdv`/`divAdv`/`inverse`/`word`/`angle`)·레이드는 느린 게 정상이라 **비대상**. 과목 플래그라 `FLUENCY_CATS` 없는 과목은 자동 비활성(현재 math). (전이/깊이 = 종착점 ②는 콘텐츠 투자라 별도 트랙.)
- **가중 출제와 새 cat**: `weightedQuestion`은 두 번 뽑아 `game.stats[cat]` 정답률이 낮은 쪽을 우선한다. 새 유형이 일반 MC면 `resolveAnswer`가 stats를 기록해 자동 보정된다. 서술형(`write`)처럼 stats를 안 남기는 유형은 정답률 기본값 1로 취급돼 **약하게 억제**되니, "가끔 등장"이 목적이면 그대로 두고, 더 자주 내려면 `nextQuestion`에서 가중 전에 주입한다.
- **사실 정확성은 검수로 보증**: 맞춤법·속담·높임말·사회 사실은 추정 금지, 교사 에이전트 검수(§5-2)로 확정.

---

## 8. 장기 플레이 페이싱 (하루에 다 깨지 않게)

문제는 무한 생성되지만 **모을 거리(도감)가 유한**해 하루 컴플리트가 문제였다. 해결책(4게임 공통):
- **출석 스트릭 + 일일 미션**(정답 12개): `checkDaily`/`gainProgress`. 어제 했으면 +1, 건너뛰면 1로 리셋(최고 기록 보존).
- **이로치(shiny)**: 원작(2세대~) 기반. 단 확률은 후하게(1/28, 미션 완료한 날 1/14). `shiny/<id>.png` 스프라이트. 이로치는 `shinySet`, 일반 색은 `normalSet`로 따로 추적 → **도감 확대 보기에서 둘 다 모으면 일반·이로치 나란히** 표시(컬렉션 보너스). **이로치만 잡아도 도감 등록·완성은 충족**(둘 중 하나면 그 칸 완료). 기존 저장본은 `migrateDex`가 1회 백필.
- **진화의 돌(🔮)**: **본편 스타일**(포켓몬 GO식 ‘별가루’ 아님). 정답마다 적립하되 **하루 미션 분량(최대 22)까지만** → 진화가 자연스럽게 여러 날에 분산(몰아치기 방지). 내부 변수명은 `dust`.
- **본편식 도망(`FLEE_ON_MISS`/`wildFled`)**: 전투를 이겨도 **포획은 보장 아님** — 볼이 빗나가면 일반 야생은 볼 등급별 확률로 도망(못 잡고 다시 만나야 함). 한 전투=한 마리 보장을 깨 **수집(=콘텐츠 소모) 속도를 늦춘다.** 단 **학습은 무관**(문제 풀이 좌절 방지 그대로), **귀한 개체는 안 도망**(좌절 방지). 잘 싸워 좋은 볼을 얻을수록 덜 도망 → 실력 보상.
- **간격 반복(Leitner, 2026-06-17)**: 위 장치들이 *수집*을 여러 날로 분산했다면, 이건 *학습(복습)*을 분산한다. 유형(`cat`)별 복습 박스(`game.review[cat]={box,due,seen}`)를 두고 — 첫 시도 정답이면 박스↑(다음 복습 간격 `[1,2,4,8,16]`일로 연장), 틀리거나 힌트·재시도를 쓰면 박스0(다음 날 복습). `weightedQuestion`이 후보 3개 중 **복습 due 유형을 우선**(그 위에 약한 유형 가산) 출제하므로, 틀린 개념이 며칠 뒤 새 변형으로 다시 등장한다. 맵 배너에 `🔁 복습할 유형 N개` 표시. **engine.js 단일 소스**(trio=`resolveAnswer`, social=`answer()`에서 `updateReview` 1줄씩 훅 — social도 `weightedQuestion`을 쓰므로 출제 편향은 자동). 저장 키 `STORE+'review'` 추가(과목당 11키). `game.stats`(정답률)는 안 닳지만 `game.review`가 망각 곡선을 추적해 보완한다.
- **복습 미션(2026-06-17, 제안2 = 진단→처방 연결)**: 간격 반복이 *무엇을* 복습할지 정한다면, 이건 그걸 **하루 목표+보상**으로 만들어 자기주도 없이 약점을 다시 풀게 한다. `checkDaily`가 새 날에 '오늘 복습 예정(due)' 유형 수를 `game.daily.reviewGoal`로 스냅샷(당일엔 풀수록 줄기만 함). `updateReview`에서 due였던 유형을 풀면 `markReviewProgress`가 `reviewDone++`, 다 채우면 1회 보상(돌 +5). 맵 배너 `🔁 오늘의 복습 N/M`, 트레이너 카드 조언에도 due 안내. **신규 유형(첫 등장)은 복습 아님**(`wasDue`는 기존 엔트리에만). 12개 정답(볼륨·출석)과 복습 미션(약점·숙달)은 **상호보완 2개 목표**. 전부 engine.js(social도 `weightedQuestion`·`updateReview`·`checkDaily` 공통 경로라 자동). **부모 대시보드(`dashboard.html`)** 도 `review`를 읽어 카드에 **'오늘 복습 필요 영역(🔁)'** 과 정답률 행의 🔁 마킹을 표시 — 부모가 오프라인으로 보충할 거리를 제공(엔진·게이트 무관, 대시보드 단독 수정). social은 `review`가 raw cat이라 대시보드가 `topic` 접두어로 라벨 폴백(`labels[k] || labels[k.split('-')[0]]`).
- **적응 난이도(2026-06-18, 제안3 = 학습자 기준 난이도)**: 난이도가 *지역(지형)*에 고정이라 잘하는 아이는 지루하고 버거운 아이는 두들겨 맞던 문제를 보완. 최근 `RECENT_WINDOW`(6)문제의 첫 시도 정답률로 **명목 티어를 ±1 미세 조정**(`effectiveTier`): 정답률 ≥0.85→+1(도전), ≤0.4→−1(완화), 그 사이는 유지. **area 티어 범위 `[1, maxTier]`로 클램프**하므로 genQuestion에 **새 티어 값이 안 생긴다**(verify 스모크가 tier 1–5 전부 검증 — 안전). `weightedQuestion`(유일 출제 choke point)에서 적용 → 4게임 자동. 단 **테라(유형 고정)·레이드(단계 학습)는 명목 유지**. `game.recent`는 **세션 간 유지**(2026-06-18, `recentState` 지연 로드 + 저장 키 `STORE+'recent'`): 어제 버거워한 아이는 **새 세션도 낮은 tier에서 시작**한다 — 적응 완화가 *6문제 풀기 전에 그만두던* 아이(특히 수학 회피)에게 한 번도 작동 못 하던 문제를 해결. 잘하면 답안이 쌓이며 6문제 안에 다시 올라간다(자기교정). **무음 조정**(아이에게 "더 어려워졌다" 불안을 주지 않음). 첫 시도 성적은 `updateReview`(공통 choke point)에서 `pushRecent`로 기록 — trio·social 모두 자동.
- 원작 고증 선호: 게임 요소는 가급적 원작/본편에 맞춘다(이로치=원작 OK, 진화 화폐=본편 ‘진화의 돌’로 정정한 이력).
