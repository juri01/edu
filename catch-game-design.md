# 포켓몬 캐치 게임 설계 정본 (Catch Game Design)

> 대상: `*-catch.html` 4과목 (수학·사회·영어·국어)
> 성격: 문제를 풀어 포켓몬을 잡는 인터랙티브 탐험형 RPG. 외부 CDN 의존 없음.
> 배포: **로컬 우선(정적 파일 + 집 PC의 작은 로컬 서버). 2026-06-16 멀티파일 전환 완료.** 4게임(`*-catch.html`)은 공유 `engine.js` 한 벌 + 과목별 `data-*.js`를 `<script src>`로 로드 → **엔진 수정은 `engine.js` 한 곳**(더는 4중 인라인 동기화 불필요). CSS도 4게임 모두 공유 `engine.css`(`<link>`)를 로드 — **2026-06-17 social도 trio 구조로 재구축**되어 인라인 CSS를 폐지하고 engine.css를 공유한다(셸 인라인은 콘솔 프레임 등 과목 공통만). + 로컬 `/grade`(서술형 AI 채점)·`dashboard.html`(부모 학습현황)·`/backup`(진행 데이터 자동 백업). 서버 없으면/키 없으면 객관조건 폴백. AI 채점 활성화는 집 PC `ANTHROPIC_API_KEY`+`node server.mjs`(`HOST=0.0.0.0`이면 LAN). 참고: `legacy/extract.mjs`·`legacy/sync-ball.mjs`는 전환·동기화에 쓴 1회성 도구로 `legacy/`에 아카이브(전환 후 불필요, `legacy/README.md` 참고).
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
| 메가/테라/VMAX | `hasMegaStone` / `activateMega` / `endMega` / `raidAvailable` / `legendUnlocked` / `teraTypeName` | 3콤보 메가 진화, 레이드(`raidAvailable`은 `RAIDS[key]` 있을 때만), 테라스탈(`teraTypeName`=단원별 라벨), 전설 해금(`legendUnlocked(legendKey)` — tier 모델=전 지역, 단원 모델=그 **학기** 단원 VMAX 클리어 시, §1-3) |
| 진화·보상 | `gainProgress` / `evolvable` / `doEvolve` / `checkDaily` | EXP, 진화, 일일 보상 |
| **실물 보상 도장(과목별)** | `recordStamp` / `stampStore` / `stampDays` / `stampCount` / `rewardSlot` / `rewardMilestones` / `rewardGiven` / `rewardRoadmapLine` | 그 과목의 오늘의 미션 완료한 날만 그 과목 도장 1개(**과목별**·날짜 dedup → 4과목 다 하면 하루 4개). 전역 키 `edu:stamps={subs:{math,…}}`의 **과목 칸**(`SUBJECT`)에 적립. 부모가 대시보드에서 **과목별** 마일스톤(`edu:rewards[과목]`) 편집·지급. `gainProgress`의 미션 완료 지점에서 `recordStamp(SUBJECT)` 1회 |
| **파트너 포켓몬(외형만)** | `partnerId` / `nameOf` / `applyPartnerSprite` / `setPartner` | 도감 확대 보기(`renderZoom`)에서 잡은 포켓몬을 골라 '함께 모험'. 배틀 내 스프라이트(`showScreen('battleScreen')`)·트레이너 카드·브리핑/원리 노트에 반영. 저장 과목별 `STORE+'partner'`(기본 25). 뒷모습(`BACK_SPRITE`) 없으면 앞모습 좌우반전 폴백. **전투 수치·난이도·포획 무변(순수 외형)** |
| **소프트 키보드 플로팅 입력바** | 말미 IIFE(`focusin`/`focusout`→`body.kb-open` · `visualViewport`로 키보드 높이 산출) | 답 입력(서술형/숫자/분할) 포커스 시 **`.battle-panel`만** `position:fixed`로 키보드 바로 위에 띄움(질문+입력칸+확인). **게임 화면·포켓몬 그림은 손대지 않음**(접기·압축 없음). 실제 입력칸이 떠올라 제출 로직 무변경 |
| **급소(약점 정복)** | `isWeakCat` / `catLabel` / `weakCatsRanked` / `weakCatLabels` | 자주 틀리던 유형 첫시도 정답 → 포획률↑(`ballBonus`)+돌. 약점 상시 노출. resolveAnswer/social landHit이 판정 호출(§8) |
| **약점 공략(C)·공통 chrome** | `focusWeak` / `weakCatKeys` / `renderBattleActions` | 약점 유형 강제 출제(agency, `forceCat`). `renderBattleActions`=4과목 액션 바(힌트·도망+약점공략) 단일화 — nextQuestion 복붙 제거 |
| **간격 반복(Leitner)** | `updateReview` / `reviewPriority` / `reviewDueCount` / `reviewState` / `markReviewProgress` (+`dayNum`/`todayNum`) | 유형(`cat`)별 복습 박스(`game.review`). 첫 시도 정답=박스↑(간격↑ `[1,2,4,8,16]`일), 그 외=박스0(곧 복습). `weightedQuestion`이 due 유형을 우선 출제 → 틀린/약한 유형이 **여러 날에 걸쳐** 다시 나옴. **복습 미션**(`markReviewProgress`): 하루 시작 시 due 유형 수를 목표로 스냅샷(`checkDaily`), 다 풀면 진화의 돌 +5 |
| **단어 단위 간격 반복(WORD-SRS)** | `wordReviewState` / `updateWordReview` / `todayWordSet` / `markWordTested` / `wordReviewStageLabel` / `wordGrowthSummary` / `pickReviewWord` | 유형 Leitner를 **개별 단어**(`STORE+'wordrev'={en:{box,due,seen}}`)로 확장 — **영어 전용**(`WORDS` 없는 과목 자동 비활성). 단어 문제가 `word:en`을 실어 `resolveAnswer`가 단어 박스 갱신+오늘의 단어 진척, `pickReviewWord`로 약한 단어 우선 출제. **오늘의 단어**(`checkDaily`→`daily.dayWords`=복습 due+신규 5)·**양방향 플립카드 셀프 테스트**(`openWordTest`/`gradeWord`, data-english)·**부모 대시보드 단어 정착 카드**. 상세는 아래 §"장기 학습 장치" WORD-SRS 항목 |
| **유창성(자동화)** | `isFluencyCat` / `answerWasSlow` / `fluencyCue` (+`game.qShownAt`/`lastElapsed`) | 기초-연산 유형(data `FLUENCY_CATS`)은 **빠르고 정확**해야 박스 승급 — 느린 정답은 승급 보류(자동화될 때까지 더 자주). `weightedQuestion`이 출제 시각 기록, 답안 핸들러가 경과 측정. 무압박(타이머·페널티 없음, ⚡ 긍정 피드백만). 레이드 비적용 |
| **난이도 보정 리포트** | `tierStatsState` / `markTier` (+`game.currentQ._tier`) | tier 라벨이 실측 난이도와 맞는지 추적. `weightedQuestion`이 출제 tier(effective)를 문제에 `_tier`로 각인 → `markTier`가 **첫시도 정답률을 tier별 누적**(`game.tierStats`, 저장 키 `STORE+'tierStats'`). 레이드(_tier 없음)·재시도 제외. **부모 대시보드**가 '난이도별 정답률'을 보여주고 **역전(높은 tier가 낮은 tier보다 쉬움, 표본≥5·차≥15%p)** 시 라벨 점검 경고. trio=`resolveAnswer` 훅, social=자체 `resolve` 훅 1줄 + `prepQ`가 `_tier` 보존 |
| **트레이너 카드** | `renderTrainer` / `trainerRank` | 유형별 학습 리포트 (정답/시도 통계) |
| 도감 | `renderDex` / `dexTotal` / `showDexZoom`+`renderZoom` / `migrateDex` | 포획 도감. 셀 스프라이트 탭→큰 이미지 모달(body lazy 주입). **폼 성격별 표현 분리**: 이로치=소유한 변종이라 일반·이로치 **나란히**(`normalSet`/`shinySet`), 메가=상태 변신이라 **변신 토글**(⚡버튼→메가 폼 모핑·원복). 메가 데이터 `MEGA`(PokeAPI 공식, 게임 등장 22종, 베이스번호→스프라이트). **진화만 별도 도감번호, 이로치·메가·테라는 같은 종의 폼**(전국번호 안 늘림) |
| 저장 | `save` / `todayKey` / `ymdShift` | localStorage 진행 저장. 키 프리픽스만 data의 `STORE`에서 받음(`STORE + 'dex'` 등) |

엔진계층 상수(과목 무관 — engine.js 단일 소스, 2026-06-17 추출 완료): `SPRITE` / `SHINY_SPRITE` / `DAILY_TARGET`(12) 와 `save()`. (전설 해금은 상수 `LEGEND_UNLOCK`에서 `legendUnlocked(legendKey)` 함수로 바뀜 — tier 모델은 전설 외 모든 지역, 단원 모델은 그 학기 단원 VMAX 클리어 조건. §1-3.) 이전엔 4개 `data-*.js`에 동일 복제돼 "엔진 한 곳 수정" 원칙을 부분 위반했으나, engine.js로 끌어올려 data는 저장 키 프리픽스 `const STORE`(예 `'pokemath-'`)만 정의한다. 값 변경은 이제 engine.js 한 곳. (`RANKS`·`CATS`는 과목 테마라 data 유지.)

**학습 루프도 engine.js로 통합(2026-06-17).** `answerMC`·`answerInput`·`resolveAnswer`·`renderSplitStep`·`answerSplit`(채점·유형 통계·오답 흐름·분할 스캐폴딩)는 math/eng/kor에 거의 동일 복제돼 있던 것을 engine.js 단일 소스로 끌어올렸다 — **앞으로 채점·오답·복습 메커니즘(예: 간격 반복) 개선은 engine.js 한 곳 + social 어댑터만 손대면 된다(4× → 1×).** 과목별 차이는 data 상수 둘로만 주입한다: `REVIEW_BTN`(오답 휴식 시 복습 버튼 라벨 — 수학 '스쿨'·영어 '단어장'·국어 '학습 노트')·`SPLIT_NUMERIC`(분할 입력칸 숫자 키패드 여부, 수학만 true). **`answerMC`는 인덱스 방식으로 통일**(math의 옛 `data-val` 문자열 보간을 §7 규칙대로 `data-i`+인덱스로 마이그레이션). `nextQuestion`은 과목별 문제 렌더러(서술형·독해·파닉스 등)라 **여전히 data가 정의**한다. **social은 보기-좁히기 흐름**이라 자체 `answer`/`resolve`/`answerSplit`로 오버라이드하며, engine판 학습 루프는 social에선 호출되지 않는다(단 `game.stats` 구조는 4과목 동일이라 통계 기반 개선은 social도 자동 커버). verify의 `KNOWN_DIVERGENT`에서 이 5개를 빼 trio 드리프트를 강제한다(`nextQuestion`·`startRaid`·`startSplit`만 정상 분기로 남김).

핵심 전투 규칙(엔진 고정값):
- **포켓몬 HP(= 잡기까지 맞힐 정답 수)**: `enemy.maxHp = area.hits`(일반 단원 2 · 전설 3 · 레이드 4단계). hits는 *난이도*가 아니라 *보상 1개당 학습량*(난이도는 문제 tier). **등급 텍스처(2026-06-22)**: 테라스탈 개체는 결정화된 특별 개체라 **HP +1**(`area.hits + (isTera?1:0)`) — 한 문제 더 풀어야 잡힘(이로치는 색만 다른 같은 개체라 HP 동일, 포획률만 −20%p). 등급 사다리: 일반 2 < 테라/전설 3 < 레이드 4.
- 데미지: 평상시 1, 메가 진화 중 2 (레이드는 단계 학습이라 항상 1).
- 메가 진화: 메가스톤(=VMAX 레이드 1회 클리어) 보유 + **숙달 콤보 3**(`game.masteryCombo`) 시 자동 발동. **숙달 콤보 = 적응 난이도로 완화되지 않은(명목 난도 이상) 문제를 연속 정답한 수** — `weightedQuestion`이 `_eased`(effective<nominal)를 각인하고 `resolveAnswer`/social `landHit`이 eased가 아닐 때만 증가(2026-06-23). 화면 `COMBO` 표시는 원래 `combo`(연출용) 그대로지만, **보상 게이트(메가·마스터볼)는 `masteryCombo`** — 쉬운 문제 farming/적응 완화로 보상을 거저 얻지 못하게. 마스터볼도 `masteryCombo≥5`.
- 오답: 하트 3개 소진 → 휴식(rest) → `retryBattle`로 재도전, 깎은 HP 유지.
- **몬스터볼 등급(전투 단위, 2026-06-16)**: 0HP 도달 시 **이번 전투 성적**으로 볼 결정(`pickBall`) — 하트3·무실수=하이퍼볼(95%), 하트2=슈퍼볼(80%), 하트1·재시도(`game.struggled`)=몬스터볼(60%), 무실수+콤보≥5=마스터볼(100%). 희귀(이로치·테라·레이드) −20%p(마스터볼 예외). 빗나가면(`breakOut`) **본편식 도망 판정**(`FLEE_ON_MISS` — 몬스터볼 55%·슈퍼볼 45%·하이퍼볼 30%, 마스터볼 0%): 일반 야생은 그 확률로 도망(`wildFled`→맵, 미수집 유지 → 나중에 다시 만남), 아니면 재투척+작은 pity(`game.ballBonus` +4%p). **귀한 개체(이로치·테라·레이드)는 절대 안 도망**(더 어렵게만, 결국 포획). 좋은 볼=잘 싸움→덜 도망. `goMap`이 전투 사이 `struggled`/`ballBonus` 리셋. 데이터 레이어 무수정(엔진이 `game.hearts`/`combo`만 읽음). **학습(문제 풀이)은 여전히 관대 — 도망은 포획에만 적용**(소모 속도 완화·수집 긴장감).

### 1-2. 과목별 데이터 (과목마다 새로 정의 — 게임의 차별점)

| 정의 | 내용 | 비고 |
|------|------|------|
| `AREAS` | 사냥터별 영역. **두 모델 공존(2026-06-22)**: ① **단원 모델**(수학·사회) `{semester, unit, name, bg, hits, lv, tier, diffMax, gen, pool}` — 지역=교과서 단원, `semester`로 2단 맵, `gen(diff)`가 단원 생성기(§1-3). ② **tier 모델**(영어·국어) `{name, bg, hits, lv, tier, pool}` — 지역=난이도(난이도 4 + 전설), `genQuestion(tier)`로 출제. 단원당/영역당 풀 8~12종, 포켓몬 4게임 비중복(진화 `to:` 포함). |
| `genQuestion(tier, roll)` | **과목별 문제 생성기**(tier 모델 + 호환·레이드용) | MC/입력형, `cat`(유형), `steps`(분할), 해설 포함. 단원 모델은 지역마다 `gen(diff)` 별도 |
| `EVOLVE` | 진화 체인 `{도감id:{to, name, cost}}` | 과목 캐릭터에 맞게 |
| `RAIDS` | 레이드 보스 `{영역key:{id, name}}` | 전설/준전설 포켓몬 |
| `TERA_TYPES` | 테라스탈 속성 = **과목 학습 영역** (예 수학 `{1:'기초 연산', ...}`) | 과목 커리큘럼 반영. **단원 모델(P2)**: diff의 의미가 단원마다 달라(큰 수 3=자릿값 ≠ 곱셈 3=몫·나머지) 과목이 `teraLabel(diff, areaKey)` 훅을 정의하면 engine `teraTypeName`이 그걸 우선 사용, 없으면 TERA_TYPES 폴백 |
| `TERA_CANDIDATES` | 영역별 출제 테라 속성 `{grass:[1,2], ...}` (단원 모델은 `{m41-num:[3,4], ...}`) | |
| `genRaidScenario` | 레이드 시나리오(다단계 문제) | |
| `STORE` | localStorage 저장 키 프리픽스 (예 `'pokemath-'`) | **4게임 서로 달라야 함**(진행 분리). engine.js의 `save`/로드가 사용. verify가 충돌 검사 |

포켓몬 스프라이트는 PokeAPI 공식 아트워크 URL을 도감 id로 참조한다.

### 1-3. 지역 모델 — 단원 모델(수학·사회) vs tier 모델(영어·국어) 〔2026-06-22 확정, `plan-unit-regions.md`〕

원래 4게임 모두 "지역=난이도 tier(5영역)"였으나, 교과서 단원에 깔끔히 매핑되는 **수학·사회는 "지역=단원"**으로 재편했다(영어·국어는 영역/기능 기반이라 tier 모델 유지; 영어는 2026-06-23부터 아래 **배지 루트**로 재표현). 엔진은 **이중 모드**(+영어 배지 루트)로 굴린다.

- **2단 맵**: 지역에 `semester`('4-1'/'4-2')가 있으면 `updateMapUI`→`renderUnitMap`이 **학기 탭 → 그 학기 단원 카드**를 동적 렌더(`selectSemester` 전환). 없으면 기존 하드코딩 맵.
- **출제 디스패치**: `weightedQuestion`이 `AREAS[area].gen`이 있으면 그 **단원 생성기 `gen(diff)`**로, 없으면 공통 `genQuestion(tier)`로 출제. 단원 생성기는 `diff 1~diffMax`의 **단원 내 적응 난이도**(`effectiveTier`가 ±조정, `diffMax`로 클램프). 수학=12단원(4-1 6 + 4-2 6), 사회=6단원(`genTopic(주제, diff)`로 기존 BANK/GEN 주제별 재사용 + 4-2 신규).
- **난이도 통계**: `markTier`가 단원 지역에선 '단원명 난이도'로 키잉(난이도 의미가 단원마다 다름) → 대시보드가 **단원별 정답률**로 묶어 표시. tier 모델은 숫자 tier 키 유지.
- **테라 라벨**: 단원마다 diff 의미가 달라(큰 수 3=자릿값 ≠ 곱셈 3=몫·나머지) 과목이 `teraLabel(diff, areaKey)`를 정의하면 engine `teraTypeName`이 우선 사용, 없으면 `TERA_TYPES[diff]` 폴백.
- **엔드게임(학기별)**: **단원별 VMAX 레이드** — 단원 도감(8종)을 다 모으면 `RAIDS[단원key]` 보스 출현, `startRaid`가 `area.gen`으로 4단계 종합. 클리어 시 `vmaxCleared`+메가스톤. **학기별 전설** — `legend:true`+`semester` 전설 영역이 그 **학기 단원 VMAX를 다 깨면** 해금(`legendUnlocked(legendKey)`가 학기로 필터, tier 모델은 semester 없어 전 지역=기존과 동일). 전설 출제는 `genSemesterMix(sem,diff)`로 그 학기 단원 종합.
- **구조 불변(headless 골든 가드)**: 새 단원 추가 시 흔한 배선 누락을 자동 검출 — 모든 지역에 `gen`·`diffMax`(semester 지역)·`BRIEFINGS`·`TERA_CANDIDATES`(+난이도 범위) 배선, 모든 `RAIDS` 키가 실제 지역.
- **CATS 커버리지(smoke 가드, 2026-06-29, 4A1)**: 생성기가 내는 모든 `cat`이 트레이너 카드 카탈로그 `CATS`에 등록됐는지 검사(미등록 시 약점 라벨이 raw 키로 노출·학습리포트 누락). 직접 등록(math: `cat`=키) 또는 **topic 접두**(`'-'` 앞, social: `topicOf`로 매핑)가 `CATS`에 있으면 커버. 신설 cat(예 `movePoint`)을 CATS에 안 올리는 회귀를 FAIL로 봉쇄.
- **배지 루트(BADGE_ROUTE, 2026-06-23 영어 파일럿) — 단원으로 나누기 힘든 스킬 과목의 제3 맵 모드.** 수학·사회는 교과서 단원으로 재편했지만 영어·국어는 *누적되는 역량(스킬)*이라 단원이 어색하다 → 평평한 지역 카드를 **'연결된 여정 루트 + 영역별 숙달 배지'**로 보여준다. `updateMapUI`가 `typeof BADGE_ROUTE` 가드로 분기(semester 검사보다 먼저) → `renderBadgeRoute`가 `#unitMap`에 동적 렌더(영어 HTML은 정적 지역 카드를 제거하고 `#unitMap`만 둠). **핵심 원칙 = 소프트 진행**: 모든 노드 입장 가능(엔진 약점-우선 SRS를 해치지 않게 **하드 잠금 금지**), 화살표(`route-next`)=추천 순서·배지=숙달 *목표*만 표시. **숙달 신호**: 영어는 영역↔tier(1:1)라 `areaBadgeState`가 `tierStats[tier]` 첫시도 정답률으로 판정(정착🥇=정답률≥0.8·표본≥8 / 배우는중🌱=표본>0 / 아직⚪), 정답률 떨어지면 배지 해제(farming 불가·자기조절). 전설은 종합 보스라 VMAX 클리어를 배지로. **신규 콘텐츠·저장 키 0**(기존 `tierStats`·`vmaxCleared` 재사용), 보상·전투 루프 무영향. 영어 전용(`BADGE_ROUTE` 플래그)이라 수학·사회·국어 무변(파리티: 플래그+`typeof` 가드). 효과 좋으면 국어로 확장. headless ×7건, verify `ENGINE_FUNCS`(`areaBadgeState`·`renderBadgeRoute`) 등록.

> ⚠️ 단원 모델은 게임마다 지역 수가 달라(수학 12+2전설, 사회 6+2전설, 영어/국어 5) verify의 "4게임 5영역 균일" 가정이 깨진다 — 비중복·파리티·스모크는 지역 키를 동적으로 다룬다.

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
| **급소(약점 정복 → 포획률↑+돌)** | ✅ `isWeakCat`/`weakCatLabels` | ✅ | ✅ | ✅ (`answer`/`landHit` 어댑터) |
| **실물 보상 도장(과목별)** | ✅ `recordStamp(SUBJECT)` | ✅ | ✅ | ✅ |
| **파트너 포켓몬(외형만)** | ✅ `setPartner`/`applyPartnerSprite` | ✅ | ✅ | ✅ |
| **소프트 키보드 뷰포트(`kb-open`)** | ✅ | ✅ | ✅ | ✅ |
| 게임 간 이동 링크(타 3종) | ✅ | ✅ | ✅ | ✅ |

> **과목 고유 콘텐츠(패리티 아님 — 그 과목만):** korean = 독해(`genReading`)·서술형 논술(`genWrite`/`resolveWrite`)·**독해 보스(`readBoss`)**, english = 알파벳(`genAlphabet`)·파닉스(`genPhonics`). 이들은 해당 과목 교육과정 공백을 메우려 추가한 것으로 4게임 동기화 대상이 아니다. 공통 엔진 기능과 혼동하지 말 것.

> **독해 보스(READBOSS, 2026-06-25) — 긴 읽기·논술을 RPG 한 줄기로(korean 전용).** 국어의 핵심 목적(긴 글 독해 + 자기 생각 쓰기, [4국02]·[4국03])을 짧은 단답 전투가 못 메워, **"보스 1마리 = 지문 1편"** 특별 조우를 추가했다. VMAX 레이드 스캐폴드를 본떠 `game.enemy.readBoss` + `game.readSteps`(= 독해 MC N개 + **서술형 마무리 일격** 1개, maxHp=N+1)로 구성 — 지문은 각 단계 `text`에 `passageHtml`로 구워 전투 내내 보이고, 마지막 HP는 **서술형 한 편**(`resolveWrite`, 지문연동 `STORY[].write`)으로 깎아 포획한다. 트리거는 `readBossAvailable(key)`(tier≥4, 확률), 시작은 `startReadBoss(key)`(둘 다 data-korean.js). **포획 보상은 일반 야생과 동일**(raid가 아니므로 메가스톤 미지급·VMAX 라벨 없음).
> - **엔진 변경(공유 engine.js, 데이터 게이트라 타 3게임 무영향):** ① `enterArea`/`confirmBriefing`에 `readBossAvailable`→`startReadBoss` 디스패치 훅(`typeof ... === 'function'` 가드, 미정의 게임은 no-op). ② `resolveAnswer`의 masteryCombo 증가·dmg 2배·메가 발동을 `!game.enemy.readBoss`로 억제 — **메가 더블데미지로 독해 단계를 건너뛰지 않게**(단계당 정확히 HP-1). 그 외 포획/통계 경로는 무수정.
> - **분할 공격(steps) 미사용:** steps는 '한 문제 비계'라 의미가 어긋나 전용 `readSteps` 큐를 쓴다. 독해 MC는 `cat:'lit'`로 트레이너 카드·대시보드(문학)에 집계, 마무리 일격은 `cat:'write'`.
> - **검증:** `readBoss`는 `genQuestion` 경로 밖이라 smoke가 자동 커버 안 함 → `genReadBossSteps`의 MC 유효성·write `model`의 자기조건(must·minLen·needEnding) 충족을 별도 확인. 타 3게임은 `readBossAvailable` 미정의로 회귀 없음(verify/headless 통과로 확인).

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
- **영어 파닉스는 '안전 단어'만**: 첫 글자=첫소리, 끝 글자=끝소리가 분명한 단어만(묵음 e: grape·cake / sh·ch: fish·watch / 첫소리 불일치: one·umbrella·eye 제외). `PHON_SAFE` 화이트리스트 사용. **'첫 글자=첫 소리' 단정은 파닉스 문항뿐 아니라 vocab·spell·listen 힌트/원리에서도 `PHON_SAFE` 단어에만 노출**(2026-06-26, B1) — 그 밖 단어(one→/w/·eye→/aɪ/)엔 "그림과 묶어 외우자"·"첫 글자는 'X'야!" 식 글자/의미 안내로 대체(틀린 파닉스 오개념 차단). verify 가드: 비안전 단어 힌트에 `'X' 소리` 패턴 출현 시 WARN.
- **한글 조사 자동 일치(josa 불변식, 2026-06-29, 4M1)**: 명사 변수에 조사를 붙일 땐 받침에 따라 형태가 갈리므로(`모양→을`·`소리→를`·`곰→은`·`도서관→은`) **하드코딩 금지 → `josa(w,'을/를'|'은/는'|'이/가')`** 헬퍼로 선택한다(받침 있으면 앞 형태). 헬퍼는 4개 `data-*.js`에 각 1벌(smoke 샌드박스가 data 슬라이스만 eval해 공유 불가 — 기존 `hasJong`/`ga` 중복 패턴과 동일). **개별 고침이 아니라 클래스 종결**: verify '검사 8(josa)'가 `${멤버접근·인덱스·한글리터럴}` 바로 뒤의 맨 단일 조사를 **FAIL**로 막아(숫자 bare-id·함수호출·이중형 `을(를)`은 비대상 — 오탐 0) 회귀를 봉쇄, smoke 하니스의 josa 단위테스트(6케이스 ×4과목)가 헬퍼 정확성을 지킨다.
- **힌트 누출 금지(smoke 가드, 2026-06-29, 4M2)**: 힌트는 정답을 주지 않는다 — ① **MC 힌트의 '첫글자+글자수'**(`'a'로 시작하는 4글자`)는 보기 소거로 정답 특정 → **입력형(spell)에만** 허용(MC는 의미/그림/파닉스 단서). ② **힌트가 정답 토큰을 그대로 호명**(숫자=계산 단서·write=서술 제외, MC는 *다른 보기는 미언급*하고 정답만 호명할 때만 — 의성어·의태어 동시언급 같은 보기 나열은 정상)하면 노출. smoke가 2000샘플로 두 패턴을 **FAIL**(4게임 공통) → 누출 class 종결, 과거 cat별 누출 가드(스펠·알파벳·노래·각분류 등)를 일반화. 적발·교정: 영어 vocab MC 첫글자+글자수→그림 단서(4B6), 수학 각분류/회전동치(t=180 자기동치 제거)/삼각형분류 힌트의 정답어 자기언급 제거.
- **AI 채점 = 로컬 서버 경로(구현됨, 2026-06-16) + 객관조건 폴백**: 집 PC의 로컬 `/grade`(`server.mjs`)가 키(env `ANTHROPIC_API_KEY`)를 쥐고 [4국03]+모범답안으로 서술형 실시간 채점. 모델 `claude-haiku-4-5`(env `GRADE_MODEL`로 교체, 예 `claude-opus-4-8`), 구조화 출력 `{pass,feedback}`, 의존성 0(내장 fetch). 국어 `resolveWrite`가 동일 origin `/grade` 호출 → pass면 성공+AI 피드백, 미흡이면 피드백+재제출. **서버 없거나 키 없음·타임아웃·오류면** `{fallback:true}` → 객관 조건(글자수·핵심어·종결·목적어) 자동 확인 + "이만하면 됐어" 자기확인 폴백 + 항상 모범 답안으로 무중단. 하트 차감 없음. (아이 글은 채점 위해 Anthropic API로 전송됨 — 키는 서버 보관, 브라우저 미노출.)
- **좌절 방지(엔진 제공)**: 첫 오답엔 정답 숨기고 **같은 유형 변형 1회 재시도**(힌트 동반)→풀이 공개, 하트 소진 시 재도전(HP 유지), 연속 2회 오답 시 자동 힌트.
- **변형 재시도(2026-06-18, 제안A = desirable difficulty)**: 첫 오답 재시도를 *같은 문제 그대로*가 아니라 **같은 유형(cat)의 새 변형**(새 숫자/보기)으로 낸다 — 같은 MC를 다시 보여주면 오답 보기가 표시돼 소거법으로 풀려 인출이 약해지기 때문. 엔진 `resolveAnswer` firstMiss가 `game.forceCat`(1회성)을 세팅 → `weightedQuestion`이 같은 cat을 우선 출제(24샘플, 못 찾으면 `reviewPriority` 폴백 — 폴백도 그 cat을 선호). 정답은 여전히 미공개+힌트 동반(좌절 방지 유지), 또 틀리면 2차 오답 경로(정답·원리 공개). **trio 전용**(social의 first-miss는 '보기 좁히기'라 동일-문제 게임화 이슈가 없음). 측정: 전 티어 변형 같은-cat 적중 100%.
- **자기설명 프롬프트(2026-06-18 파일럿 → 2026-06-23 4과목 확장)**: 정답 직후 가끔(~20%) `💡 왜 이게 답일까? 머릿속으로 설명해 봐!` **한 줄만** 띄워 self-explanation을 유도. **강제·보상·페이즈 변화 없음**(전투 루프 무중단·테스트 무영향)인 가장 가벼운 형태 — `selfExplainCue()`(engine)가 과목 데이터 플래그 `SELF_EXPLAIN`을 `typeof` 가드로 읽어 발화(현재 문항에 `principle`이 있을 때만). math 파일럿이 안정적이라 **2026-06-23 social·english·korean에도 `SELF_EXPLAIN=true` 추가**(PILOT-EXPAND) — 메시지가 과목 무관 일반형이라 신규 콘텐츠 0·엔진 변경 0. **확장 경로(미구현)**: 효과가 좋으면 강제 2지선다(이 문제의 핵심 원리 고르기, +보상)로 키울 수 있으나 — 오답 추론 보기 콘텐츠 작업과 전투 리듬·테스트 영향이 커 별도 결정 필요. 파일럿은 그 침습 없이 메타인지 습관만 먼저 심는다.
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
- **환영 인사(2026-06-18 파일럿 → 2026-06-23 4과목 확장) — 회피 대응 ②(정서적 진입)**: 회피의 핵심은 *여는 순간*이 싫다는 것 → 그 순간을 **모아 온 친구들의 환영**으로 덮는다. `goMap`이 **세션 첫 진입 1회**(`game.greeted` 런타임 플래그, 영속 안 함 — 전투 후 복귀엔 반복 안 함)만 `welcomeGreeting()` 토스트를 띄움: 모은 친구 3마리 스프라이트 + 대표 이름 + `친구 N마리가 반겨요!`(0마리면 '첫 친구 만나러 가 볼까?' 초대). **무압박**(보상·페널티·페이즈 변화 없음, 토스트 1회만 — 전투 리듬 무영향). 과목 플래그 `GREET_FRIENDS`(`typeof` 가드). math 파일럿이 안정적이라 **2026-06-23 social·english·korean에도 `GREET_FRIENDS=true` 추가**(PILOT-EXPAND) — 스프라이트·문구가 과목 무관이라 신규 콘텐츠 0·엔진 변경 0. 수학뿐 아니라 모든 과목의 *여는 순간*을 따뜻하게. 적응 난이도(완화된 시작)와 짝 — 하나는 시작을 **쉽게**, 이건 시작을 **따뜻하게**. 모을수록 환영이 풍성해지는 긍정 루프. **확장 경로(미구현)**: 효과 좋으면 타이틀 화면에 친구들이 손 흔드는 환영 카드(애니메이션)로.
- **세션 요약 리포트(SESS-SUMMARY, 2026-06-23) — 메타인지 + 성취감의 닫는 순간.** 환영 인사가 *여는 순간*을 따뜻하게 했다면, 이건 *멈추는 순간*에 "오늘 한 만큼"을 비춰 성취감·자기점검을 남긴다. 런타임 세션 카운터(`game.session` — 영속 안 함, `game.greeted`처럼 save 대상 아님): **푼 문제 수**(`resolveAnswer` 정답)·**복습 횟수**(`updateReview`의 due 유형 첫시도 정답)·**약점 돌파**(급소 조건과 동일)·**함께한 친구 수**(`catchSuccess`). `goMap` 전투 복귀 시 **직전 노출 이후 푼 문제가 3개 이상 쌓였을 때만 1회**(`maybeSessionSummary`, `shownAt` 비교 → 과노출 방지) `📋 오늘 한 만큼!` 토스트. **빈 항목(0)은 줄 생략** — 0복습/0친구를 과장 안 함. **무압박**(보상·페널티·페이즈 변화 없음, 토스트만 — 전투 리듬·기존 테스트 무영향). 환영 인사와 **상호배타**(첫 진입=환영 / 이후 복귀=요약, `goMap`의 `greeted` 분기). 엔진 단일 소스(`sessionState`/`sessionSummary`/`maybeSessionSummary`), 신규 콘텐츠 0. headless 단위테스트 4과목 ×9건.
- **복습 정착도 시각화(REVIEW-VIZ, 2026-06-23) — 숨은 Leitner 박스를 '성장'으로 보여 자기조절학습.** 간격 반복(SRS) 박스는 출제 우선순위를 정하지만 아이·부모에겐 안 보였다 → 박스(0~4)를 **성장 단계**로 가시화: 🌱 새싹(box 0~1, 아직 약함·자주 복습) / 🌿 자라는 중(box 2~3) / 🌳 정착(box 4, 튼튼). **맵 배너**(`updateMapUI`): 기존 복습 미션 줄 아래 `🌳 복습 정착도: 🌱 N · 🌿 M · 🌳 K` 한 줄(0인 단계 생략, 기록 없으면 미표시) — `reviewGrowthSummary`/`reviewBoxStage`(engine 단일 소스). **부모 대시보드**(`dashboard.html`): 유형별 '박스 번호 + 다음 복습일 + 단계 칩' 표(`reviewVizBlock`) — 같은 박스→단계 매핑을 독립 보유(대시보드는 standalone이라 engine import 불가, 매핑 동기 유지). 신규 콘텐츠 0(기존 `game.review` 상태 표시만), 보상·페이즈 변화 없음. 복습 미션·급소·망각곡선과 같은 데이터를 다른 각도로 비춤. headless 단위테스트 4과목 ×8건.
- **단어 단위 간격 반복(WORD-SRS, 2026-06-25) — 유형 Leitner를 '개별 단어'로 확장(영어 단어 장기 암기).** 기존 SRS는 유형(`cat`: vocab·spell·listen…)별 정착도만 추적해 *어떤 단어*를 모르는지 몰랐고, 단어장은 발음만 듣는 읽기 전용이라 '스스로 확인'이 없었다 → **단어별 박스**(`STORE+'wordrev' = {en:{box,due,seen}}`)를 추가. 같은 Leitner 규칙(`REVIEW_INTERVALS[1,2,4,8,16]`·박스→`REVIEW_STAGES`)을 재사용하되 키를 단어로. **범용 엔진 계층**이지만 소비처는 `WORDS`를 가진 **영어 전용**(다른 과목은 `.word` 없는 문제·`WORDS` 없음으로 자동 비활성 — typeof 가드). 함수(engine 단일 소스): `wordReviewState`/`updateWordReview`/`todayWordSet`/`markWordTested`/`wordReviewStageLabel`/`wordGrowthSummary`/`pickReviewWord`. **① 전투 피드**: `genQuestion`의 단어 문제(vocab·spell·listen)가 `word:w.en`을 실어 `resolveAnswer`가 `updateWordReview`(첫시도 정답=박스↑·그 외=박스0)+`markWordTested` 호출. 단어 선택은 `pickReviewWord`로 **약한/복습 due 단어 우선**(70%, 나머지 무작위) → 안 외워진 단어가 더 자주. **② 오늘의 단어(꾸준함)**: `checkDaily`가 새 날에 `todayWordSet`(복습 due 전부 + 신규 5, '복습 위주')을 `daily.dayWords`로 스냅샷, `wordTested`로 진척. 다 채우면 `markWordTested`가 돌 +5. 맵 배너 `📒 오늘의 단어 N/M`. **③ 셀프 테스트(확인) + 소프트 자동 진입**: 단어장 오버레이의 `openWordTest(auto)` → **뜻↔영어 양방향 플립카드**(짝수=뜻→영어 떠올리기·홀수=영어→뜻, 타이핑 없음 — 4학년 부담↓). 뒤집으면 발음 재생, `😎 알았어/😅 헷갈려` 자기채점이 `updateWordReview`에 직결(`gradeWord`). 단어장 각 행에 정착 단계 배지(`wordReviewStageLabel`)+상단 정착 현황(`wordGrowthSummary`). **소프트 자동 진입**(`maybeAutoWordCheck`, `goMap`): 옵트인 버튼만 두면 '꾸준히'가 아이 의지에 달려 약함 → **세션 첫 맵 진입에 점검을 자동으로 띄우되 '나중에 할래'로 건너뛸 수 있게**(강제 아님 — 무압박·이탈 방지 기조와 일치, 완전 강제는 게임 회피 위험이라 기각). 세션당 1회(`game.wordChecked` 런타임 플래그), 오늘 완료(`wordMissionDone`)·오늘의 단어 없음이면 건너뜀. **UI**: 플립카드는 단어 길이와 무관하게 **고정 높이(172px)** 라 카드 전환 시 화면이 들썩이지 않음(긴 단어는 박스 안에서 처리). **④ 부모 대시보드**: `wordrev`를 읽어 `🌳정착/🌿중/🌱약함` 카운트 + 약한 단어 목록 + 오늘의 단어 진척(영어 카드 전용, 독립 박스→단계 매핑). 저장 키 `STORE+'wordrev'`+daily 필드(`dayWords`/`wordTested`/`wordMissionDone`) 추가 → `/backup` 자동 포함. headless 단위테스트(todayWordSet·승급/리셋/캡·미션 완료·중복방지·요약) 통과, verify 스모크는 `pickReviewWord`의 `typeof game` 가드로 무영향.
- **변형 재시도 극복(RETRY-VARIANT, 2026-06-23) — 오답을 '극복'으로 닫아 무낙인 마무리.** trio(math/eng/kor)는 첫 오답 시 `forceCat`로 같은 유형의 **변형 문제**(새 숫자·보기)를 1회 재출제해 원리를 다시 인출시킨다(소거법 방지). 이 변형을 맞히면 그동안 **성공 격려 메시지가 없어** 재시도 루프가 "닫히지" 않았다 → `overcomeMessage()`(engine)가 `retryUsed`(변형 재시도)일 때만 `💪 <유형>를 다시 풀어 극복했어!`를 붙인다. **보상 없음**(급소·유창성·자기설명 큐는 모두 `!retryUsed` 게이트라 재시도엔 미발화 — 연습량 보존, 보상-학습 재정렬 기조 유지). **패리티**: social은 5지선다라 변형 대신 **보기 좁히기**(`startSplit` 오버라이드, KNOWN_DIVERGENT)로 재시도하고 성공 시 `🔍 차근차근 잘 풀었어!`로 이미 격려 → 이번 변경으로 trio도 동등하게 재시도 성공을 격려(메커니즘은 의도적 분기, 격려는 통일). 레이드(단계 학습)는 변형 재시도 개념 밖이라 제외. headless 단위테스트 4과목 ×3건.
- **그리움 신호(LONGING, 2026-06-23) — '안 오면 도망' 대신 '되돌릴 수 있는 그리움'(처벌 아닌 당김).** 복귀 동기를 손실회피로 넣자는 제안(친구가 도망=영구 손실)은 **무낙인 기조·스트릭 1일 용서와 정면 충돌**하고 *여는 순간=죄책감*으로 회피를 키울 위험이 커 기각 → **영구 손실 0의 그리움**으로 번안. `checkDaily`가 **2일 이상 비웠으면**(어제·하루 결석 아님 = missed ≥2일, `prev` 있을 때만) 런타임 플래그 `game.longing={days,recovered}`(영속 안 함). **표시**: `welcomeGreeting`이 그리움 인사로 — `🥺 보고 싶었어! …친구 N마리가 며칠 동안 너를 기다렸어 — 오늘 한 판 풀어 주면 다시 신나할 거야! 😊`(스프라이트 재사용, 갭 없으면 기존 환영). **회복**: 복귀 후 **세션 첫 정답**에 `longingRecoveryToast()`가 `🎉 친구들이 다시 신났어!`를 1회(`recovered` 플래그) — 즉시·완전 회복, 잃는 것 없음. 첫 플레이·어제 출석·하루 결석(스트릭 용서)은 그리움 아님. 보상·페널티·페이즈 변화 없음. 환영 인사·내일 예고·스트릭 용서와 한 결의 *긍정 당김*. 표현은 메시지만(v1, 스프라이트 시각표시는 추후). **파리티 보강**: social은 자체 채점 경로(`landHit`)라 `sessionState().solved`/`weakImproved` 누적·회복 토스트가 빠져 있었음 → 추가(engine `resolveAnswer`와 동등). 이로써 **세션 요약(SESS-SUMMARY)도 social에서 비로소 정상 발화**(이전엔 solved 미누적으로 임계 미달이라 안 뜸). headless 단위테스트 4과목(+social 파리티 2건).
- **동기 절벽 대응(2026-06-23) — 장기 리텐션의 세 구멍 메우기.** 위 장치들이 *콘텐츠 소모*를 늦췄다면, 이건 *돌아올 이유*를 보강한다(엔진 단일 소스, 4게임 자동). ① **스트릭 1일 용서**(`checkDaily`): 어제 했으면 +1, **하루만 결석하면 스트릭 유지**(`forgiven` 플래그, 증가는 안 함), 2일 이상 결석해야 1로 리셋 — 아픈 날·주말 한 번에 오래 쌓은 출석이 증발해 이탈하던 문제 완화(맵 배너 `🛡️ 하루 쉬었지만 출석은 그대로`). ② **내일 예고**(`tomorrowTeaser`): 미션 완료 토스트·배너에 내일의 변동 보상(이로치·테라 출현)을 구체적으로 예고해 기대감(anticipation)을 만든다. 결정적(`todayNum` 회전)이라 테스트 가능, 도감이 다 차면 '반짝이 헌트' 유인으로 전환. ③ **수집 이정표 + 엔드게임**(`catchMilestone`): 도감(10·25·50·100·150)·이로치(5·15·30·50)가 처음 그 수에 닿는 순간 **1회 축하 +돌 5**. Set 크기는 새 포획에만 늘어 **교차 순간이 유일** → 영속 '발화 여부' 키 없이 1회만 발화. 도감 80%↑면 배너가 **반짝이 도감(`shinySet.size/총`)을 새 목표**로 제시해 "도감 다 모은 뒤 할 것 없음"의 콘텐츠 절벽을 완화. (verify `ENGINE_FUNCS`에 `tomorrowTeaser`·`catchMilestone` 등록, headless 단위테스트 8건.)
- **보상-학습 재정렬(2026-06-23) — 보상이 '운·속도·쉬움'이 아니라 '학습'에 묶이게.** ① **숙달 콤보**(위 §1): 메가·마스터볼이 *완화된 쉬운 문제 연타*로 열리던 누수를 막아 명목 난도 정복에만 보상. ② **무낙인**: 오답으로 콤보가 끊길 때 뜨던 `메가 진화가 풀렸다...` **상실 메시지 제거**(trio `resolveAnswer`·social `resolve`) — 엔진 전반의 "실수는 두뇌가 자라는 소리" 무낙인 기조와 충돌하던 한 줄. 메가는 조용히 해제. ③ **분할 막다른 길 해소**(`splitComplete`/`answerSplit`): 가장 많이 스캐폴딩된 분할 단계가 계속 틀리면 *같은 힌트만 무한 반복*되어 유일하게 영구히 갇히던 곳 → **한 단계 2회 막히면 그 단계 답을 보여주고 다음 단계로 진행**(`game.splitTries`, 끝까지 풀면 동일 보상). headless 단위테스트 5건.
- **실물 보상 도장(STAMP, 2026-06-23) — 게임 안 동기를 집 안 실물 보상과 잇기.** 위 장치들이 게임 내부 보상이라면, 이건 부모가 정한 **실물 보상**(간식·장난감 등)을 학습에 건다. **단위는 출석이 아니라 '오늘의 미션(정답 `DAILY_TARGET`=12개) 완료한 날'** — 그냥 켜기만 한 날은 안 쌓이게 해 "열심히 풀면"을 담는다. **과목별 1개**(2026-06-23 전환): 그 과목의 미션을 끝내면 그 과목 도장 1개, 같은 과목 같은 날 두 번째는 추가 없음(`recordStamp(SUBJECT)`이 과목 칸 안에서 `todayKey` dedup) — **4과목을 다 하면 하루 4개**(이전 '하루 통합 1개'는 다과목을 오히려 억제해 폐기). 전역 키 `edu:stamps`를 `{subs:{math:[YMD,…],social,english,korean}, days:[…legacy…]}`로 확장, 각 게임은 `data-*.js`의 `SUBJECT`로 자기 칸을 가리킨다. **마이그레이션**: 구 `{days:[…]}`는 로드 시(`stampStore`) 4과목 각각에 복제 시드 → 아이가 이미 받은 도장 보존(과목 독립이라 합산 중복 아님). `save()`(13키 프리픽스)가 아니라 `recordStamp` 전용 경로(headless 13키 단언 보존). 누적 도장이 **과목별 마일스톤**(`edu:rewards[과목]`, 기본 10·25·50, 부모 편집 가능)에 닿으면 보상 차례. **아이용**: 맵 배너에 `rewardRoadmapLine` 한 줄(`🎁 실물 보상까지 도장 N개` / 도달·미지급이면 `받을 차례! 부모님께 보여줘`) — 기대감(anticipation). **부모용**(`dashboard.html`): `🎁 실물 보상` 카드 — **4과목 섹션**(과목 헤더+그 과목 누적 도장) + **과목별 보상 목록 편집**(도장 수·내용, `edu:rewards[과목].list`) + **지급 알림**(도달·미지급 마일스톤에 `[지급 완료]` 버튼 → `given`에 기록해 중복 지급 방지, 지급 취소도 가능). 적립은 게임만, 대시보드는 표시·편집·지급만. 두 전역 키 모두 `collectData`가 모든 키를 수집하므로 `/backup` 자동 저장에 포함. 보상·페널티·페이즈 변화 없음(전투 루프 무영향). engine 단일 소스(4게임 자동 — `gainProgress`는 social도 공유). **아이용 전용 도장판**: 4게임 맵 하단 `🎟️ 도장판` 버튼(`goStamps`) → `stampScreen`에 `renderStampBoard`가 **진짜 도장판 비주얼**(동그란 칸에 빨간 인장 ★이 찍힘 — 빈 칸=점선 동그라미, 보상 칸=🎁, **오늘 받은 도장은 `stampPop`으로 '쾅' 찍히는 연출**, CSS는 innerHTML 내 `<style>`로 외부 의존 0)·다음 보상까지·보상 목록(✅받음/🎁받을 차례/🔒잠금)을 읽기 전용으로 보여줌(편집 불가 — 편집·지급은 부모만). **부모 대시보드 잠금**: 보상 목록 편집·지급(redeem)을 아이가 못 만지게 `server.mjs`가 `DASH_PASSWORD` 설정 시 `/dashboard.html`에 Basic 인증(미설정 시 기존대로 공개, 게임·`/grade`·`/backup` 무영향). LAN 노출(`HOST=0.0.0.0`) 시 특히 권장. **과목별 전환(2026-06-23)**: 위 §1-3 도장 행 참조 — 도장·보상을 과목 칸으로 분리해 다과목 학습을 유도(이전 '하루 통합 1개'는 폐기). headless 단위테스트(도장판 렌더+과목별 분리 포함), verify `ENGINE_FUNCS` 등록.
- **파트너 포켓몬(2026-06-23) — '내가 잡은 애로 모험'(자기표현·애착).** 도감은 수집 트로피였지만 아이는 *고른 포켓몬과 함께 풀고 싶어* 한다 → 도감 확대 보기(`renderZoom`)에 `🤝 이 포켓몬과 함께하기`(이미 파트너면 `⭐ 지금 내 파트너` 배지). `setPartner(id)`가 과목별 `STORE+'partner'`(기본 25 피카츄)에 저장하고 즉시 외형 갱신: **배틀 내 스프라이트**(`showScreen('battleScreen')` 공통 진입점에서 `applyPartnerSprite` — 야생·레이드 통일), **트레이너 카드**(`renderTrainer`), **브리핑 제목/이미지**(`#briefTitle`/`#briefPartnerImg`), **원리 노트**(`showPrincipleCard`)가 모두 파트너 이름·그림으로. 이름은 `nameOf(id)`(풀·레이드·진화명 스캔, 25=피카츄 폴백) — `dex-names.js` 추가 로드 없이 `AREAS`에서 해결. 뒷모습 스프라이트(`BACK_SPRITE`)가 없는 세대는 `onerror`로 앞모습 + `.player-sprite.mirror`(좌우반전) 폴백. **순수 외형** — 전투 수치·난이도·포획·밸런스 무변(`game.enemy`만 전투 주체, 파트너는 표현). HTML 4파일은 트레이너/브리핑 이미지·브리핑 제목에 id만 부여(`#playerSprite`는 기존 id 재사용). headless 단위테스트(기본 25·저장 반영·`nameOf`).
- **소프트 키보드 플로팅 입력바(2026-06-23) — 아이패드 가로 입력 UX.** 서술형/숫자/분할 답 입력에 포커스하면 iOS Safari가 키보드를 띄우며 화면을 위로 밀어 입력칸이 가려지던 문제 → 엔진 말미 IIFE가 `focusin`(배틀 패널 입력칸)에 `body.kb-open`을 켜고, **`.battle-panel`만** `position:fixed`로 **키보드 바로 위**에 띄운다(좌·폭은 `#battleScreen` rect와 정렬, `bottom`=키보드 높이=`innerHeight − visualViewport.height − offsetTop`; iOS는 키보드가 layout viewport를 안 줄이고 visualViewport만 줄이므로 이 높이차가 실질 키). **게임 화면·포켓몬 그림은 손대지 않음 — 접기·압축 없음**(초기 압축안은 사용자 피드백으로 폐기). 실제 입력칸·확인 버튼이 그대로 떠올라 **제출 로직 무변경**(프록시 불필요). **배경 밀림 방지(핵심)**: iOS는 가려진 입력칸을 보이려고 문서 전체를 위로 스크롤(=화면 밀림) → 키보드 열린 동안 `body`를 `position:fixed; top:0`으로 잠가(`lockBody`/`unlockBody`) 게임 화면이 제자리에 머물게 한다. 서술 대사(`.battle-dialog`)만 숨겨 바를 컴팩트하게, 길면 바 안에서 스크롤(`maxHeight 62%`). `focusout` 120ms 후(입력칸 간 이동 깜빡임 방지)·키보드 높이 0이면(데스크톱) 해제. viewport 메타에 `viewport-fit=cover, interactive-widget=resizes-content` + body `100dvh` 폴백. **순수 레이아웃**(전투·채점 무영향), 4 HTML 메타 + `engine.css`(`kb-open` 바 스타일) + 엔진 IIFE. visualViewport 미지원/키보드 없음이면 플로팅 안 하고 기존 동작(헤드리스/smoke 가드로 무영향).
- **급소(약점 정복, 2026-06-23) — 내용·학습이력을 허구에 반영(intrinsic integration).** `enemy.maxHp`가 *correctness*를 허구에 묶었다면, 이건 *어떤 영역을 내가 잘 못하는가*를 묶는다. **자주 틀리던(약한) 유형을 첫 시도에 맞히면 급소** → **포획률↑**(`game.ballBonus += 0.12`, pickBall이 읽는 pity 변수 재사용)+**돌 +1**(`!daily.done` 캡 존중)+`💥 급소!` 연출. 약점=`isWeakCat`(만성 정답률<0.6·표본≥3 **또는** 복습 due·박스 낮음 — `reviewPriority`와 같은 신호). **보상이 데미지가 아닌 이유**: +1 데미지는 일반 HP=2를 원샷해 페이싱을 깨고, 더 본질적으로 *약점 영역의 전투를 빨리 끝내 그 영역 연습량을 줄이는*(교육 역행) 문제 → 포획률·돌은 전투 길이·연습량 무손상. **첫시도만**(trio=`!retryUsed`·social=`!assisted`), **레이드 제외**. **판정은 stats 반영 전**(약점 극복 순간 발화). **자기조절**: 정답률 오르면 약점 해제→급소 소멸(마스터 farming 불가). **상시 노출(A)**: 맵 배너 `💥 급소 찬스: <약점 상위 2~3>`(`weakCatLabels`)로 가시화 — 숨은 RNG가 아니라 "약점을 노린다"는 인지. `weightedQuestion`이 약점을 우선 출제하므로 급소 찬스가 약점에 자연 집중(복습 미션·Leitner와 시너지). engine 단일 소스(`isWeakCat`/`catLabel`/`weakCatLabels`)+social `answer`/`landHit` 어댑터. 설계·결정 이력: `plan-type-effective.md`.
  - **약점 공략(TE-C, agency, 2026-06-23)**: 전투 중 **"💥 약점 공략" 버튼**(`focusWeak`)으로 약점 유형을 골라 *다음 출제를 그 유형으로 강제*(`forceCat` 재사용, 무제한) → 맞히면 급소. agency+표적 연습(메타인지). **단일 소스 실현**: 4과목 `nextQuestion`이 복붙하던 액션 바(힌트·도망)를 engine `renderBattleActions(extra)`로 추출 → 약점공략 버튼이 전투 중 engine 한 곳에 산다(기존 중복 제거 + 스펙대로 in-battle). `weakCatKeys`가 강제 키 선정, `forceCat` 매칭을 `q.cat===force || q.cat.split('-')[0]===force`로 일반화(trio 정확·social topic 접두). korean write는 `renderBattleActions('제출 버튼')`로 선행 버튼 유지.
- 원작 고증 선호: 게임 요소는 가급적 원작/본편에 맞춘다(이로치=원작 OK, 진화 화폐=본편 ‘진화의 돌’로 정정한 이력).
- **데이터 백업(2026-06-18) — 몇 달 누적한 진행을 캐시 삭제 한 번에 잃지 않게.** 모든 기록은 origin localStorage에만 있어 취약하다. `dashboard.html`에 백업 섹션 추가: **① 내려받기**(전 키를 `edu-backup-YYYY-MM-DD.json`으로 파일 다운로드 — 서버 없이도 항상 동작, 의존성 0) **② 파일에서 복원**(업로드→localStorage 덮어쓰기, 확인 후) **③ 서버 백업에서 복원**(`GET /backup` 최신본 원클릭). **서버 자동 백업**: 대시보드가 열릴 때 `POST /backup`으로 덤프를 보내면 `server.mjs`가 집 PC `backups/backup-YYYY-MM-DD.json`(일자별, 과거일 보존)에 저장 — 캐시 삭제와 무관하게 디스크에 남음. **안전장치**: 게임 데이터(프리픽스 키)가 없으면 자동 백업 보류(빈 브라우저가 좋은 백업을 덮어쓰는 사고 방지), 서버는 빈 데이터 POST 거부. `backups/`는 아이 데이터라 `.gitignore`. 서버 꺼져 있으면 자동 백업만 꺼지고 내려받기/파일복원은 그대로.

---

## 9. 문항 적정성 루브릭 (2026-06-18)

> **왜 이 절이 있나:** 그동안 "문제가 적정한가"의 기준이 스모크 코드·§5 프로세스·§7 원칙·교육과정 문서에 **흩어져** 있었다. 정확성·구조는 자동 집행됐지만 난이도 목표·가독성·보기 품질·해설 유효성은 **기준이 암묵적이거나 없었다.** 이 절이 그 단일 정본이다 — **"한 문항이 적정하다 = 아래 9개 차원을 모두 충족한다."**
>
> **상태 표기:** ✅집행=자동 게이트(verify/headless)로 강제 · 🧑검수=교사 에이전트가 이 루브릭을 체크리스트로 판정(§5-2) · 📊추세=대시보드가 실측으로 모니터 · ⬜공백=아직 검사 없음(후속).
> **임계값 표기:** 〔확정〕=현재 적용 중 · 〔제안〕=초안, 최종 수치 확정 필요.

| # | 차원 | 적정 기준 (측정 가능 임계 포함) | 집행 |
|---|------|------------------------------|------|
| 1 | **정답 정확성** | 답 = 텍스트 산술의 독립 재계산값. 해설·원리의 모든 완전식이 참. 〔확정〕 | ✅ `chkAns`/`chkEq` |
| 2 | **구조 무결성** | MC 보기 ≥2·중복 없음·정답 포함, 입력형 답은 단일 토큰(공백 없음), 모든 필드(text·hint·principle·solution) 완비, 분할 마지막 단계 answer=문제 answer. 〔확정〕 | ✅ 스모크 |
| 3 | **사실 정확성(비산술)** | 맞춤법·속담·높임말·사회 사실에 오류 0. 추정 금지. 〔확정: "오류 없음"〕 | 🧑검수 + `factcheck.json` 신선도 |
| 4 | **교육과정 정합성** | 각 유형이 공식 성취기준(`[4수/국/사/영]`)에 매핑되고, 표방 단원 범위를 빈칸 없이 커버. 〔확정〕 | 🧑 `curriculum-analysis` 매핑 + 감사(§5-4) |
| 5 | **난이도 적정성** | tier별 **첫시도 정답률이 목표 band 안**, 그리고 tier 오름차순으로 **단조 비증가(역전 금지)**. band 이탈이 지속(표본 ≥10)이면 부적정. 〔확정 2026-06-18 — §9-1〕 | 📊 `tierStats`/대시보드(역전 ✅, **band 이탈 ✅** 2026-06-23 — `BAND`/`bandFlag` 표본≥10, tier·단원 diff 공용) |
| 6 | **오답 보기 품질** | 정답 1개만·동치 보기 금지, **혼동쌍 금지 목록**(작다/적다, 얇다/얕다 등) 같은 세트 배제, **소거법 차단**(자릿수·단위가 명백히 틀린 터무니없는 보기 금지 — 모든 오답은 그럴듯한 오개념 기반), 정답이 문제/지문에 노출 안 됨. 〔확정〕 | ✅ 중복·정답포함·노출 + **숫자형 배율-소거(≈10배)** `chkMag` + 🧑검수(혼동쌍·비숫자 소거) |
| 7 | **학년 어휘·가독성** | 한 문장 ≤ 45자(권장)·60자(상한)〔확정 2026-06-18〕, 4학년 밖 어휘·한자어·추상어 회피, 독해 지문은 학년 권장 길이. | ✅ **문장 길이(>60자) `chkLong`**(genQuestion·steps·genReading·genWrite·social) + 🧑검수(어휘 수준) |
| 8 | **모호성(정답 유일성)** | 정답이 유일하고 방어 가능한 다른 답이 없음. 〔확정〕 | ✅ MC 부분 + 🧑검수(동치) + 서술형 채점기·골든셋 |
| 9 | **힌트·해설의 교육적 유효성** | 힌트는 정답을 그대로 주지 않고 다음 단계로 안내, `principle`은 그 유형의 핵심 개념을 오개념 없이 설명. 〔확정〕 | `chkEq`(등식) + 🧑검수(도움 여부·개념 정확성) |

### 9-1. 난이도 목표 band 〔확정 2026-06-18〕
"바람직한 어려움": 너무 쉬우면 지루, 너무 어려우면 좌절. tier별 **첫시도 정답률** 목표 구간:
> **단원 모델(2026-06-22)**: 여기서 'tier'는 **단원 내 난이도(diff 1~diffMax)**로 읽는다 — 대시보드는 tier가 아니라 **단원별** 정답률로 묶어 보여주고, band 이탈·역전 판정은 단원 안에서 적용한다(난이도 의미가 단원마다 달라 단원 간 직접 비교는 안 함).

| tier | 성격 | 목표 첫시도 정답률 | 이탈 해석 |
|:--:|------|:--:|------|
| 1 | 기본 ⭐ (기초 자동화) | **≥ 85%** | 미만 지속 = 기초가 안 잡힘/너무 어려움 |
| 2 | ⭐⭐ | 75–90% | |
| 3 | 실력 ⭐⭐ | 65–85% | |
| 4 | 문장제 | 55–80% | |
| 5 | 최상위 ⭐⭐⭐ | **45–75%** | 75% 초과 = 너무 쉬움 / 45% 미만 = 좌절 구간 |

- **단조 비증가**: tier가 오를수록 정답률은 같거나 낮아야 한다(높은 tier가 더 쉬우면 라벨 오류 — 대시보드가 ≥15%p 역전을 이미 감지).
- **절대 floor**: 어떤 tier도 지속적으로 band 하한 아래면(특히 적응 완화 후에도) **콘텐츠가 너무 어려움** → 난이도/스캐폴딩 손질. (역전 감지만으로는 "전 tier 일괄 과난이"를 못 잡으니 band가 필요.)
- 적응 난이도(`effectiveTier`)는 *학습자별* 보정이고, 이 band는 *콘텐츠 자체*의 적정성 판정이다 — 둘은 별개.

### 9-2. 판정 절차 (이 루브릭을 §5 생애주기에 연결)
1. **자동 게이트**(`npm run check`): 차원 1·2·8(부분)·9(등식)을 매 커밋 강제.
2. **교사 에이전트 검수**(§5-2): 차원 3·6·7·8(동치)·9를 **"실제 오류만"이 아니라 이 루브릭 9개 항목을 충족하는가**로 판정. 검수 후 `node verify.mjs --bless`.
3. **대시보드 모니터**(누적 데이터): 차원 5의 band 이탈·역전을 실측으로 추적 → 이탈 시 콘텐츠 보강(§5-5).
4. 임계 변경(band·문장 길이·혼동쌍 목록)은 이 절을 **먼저** 갱신해 정본 유지.

> **자동화 현황:** ⑦문장 길이(`chkLong`, >60자 WARN)·⑥숫자형 배율-소거(`chkMag`, ≈10배 WARN)는 스모크에 코드화됨(2026-06-18, WARN이라 커밋은 안 막고 검토 유도). ⑤**band 이탈은 대시보드가 자동 플래그**(2026-06-23, `bandFlag` 표본≥10 — 역전+band 이탈 둘 다 실측 모니터). **남은 공백:** ⑥비숫자 보기의 소거·혼동쌍(의미 판단이라 🧑검수), ⑦어휘 수준(🧑검수). 자동화 못 하는 항목은 🧑검수가 이 루브릭으로 메운다.
