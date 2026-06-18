---
name: engine-feature
description: 캐치 게임 4종에 공통 적용되는 엔진 기능(채점·오답 흐름·보상·페이싱·학습 메커니즘 등)을 engine.js 단일 소스에 추가/수정한다. "엔진에 OO 추가/개선", "캐치 게임 공통 기능", 전투·채점·복습·보상 메커니즘 변경을 요청할 때 사용. (새 과목 게임 생성·과목 콘텐츠는 make-catch-game.)
---

# 공유 엔진 기능 추가·수정 절차

정본은 레포 루트 **`catch-game-design.md`**다. 작업 전 §1(2계층)·§3(패리티)·§7(콘텐츠 원칙)을 읽는다.

> **단일 소스 원칙(2026-06-16~17 전환 완료):** 전투·채점·오답·보상·도감·저장·학습 메커니즘은 모두 `engine.js` 한 곳. 4게임이 `<script src="engine.js">`로 공유 → **엔진 수정은 engine.js 한 곳, 더는 4× 동기화 안 함.** 과목 차이는 data 상수/플래그로만 주입. (이 스킬이 존재하는 이유 = 예전 4파일 반복 제거.)

## 핵심 분기: trio vs social
- **math·english·korean(trio)**: 학습 루프(`resolveAnswer`/`answerMC`/`answerInput`/`renderSplitStep`/`answerSplit`)·출제(`nextQuestion`→`weightedQuestion`)를 engine 공통으로 사용.
- **social**: 보기-좁히기 흐름이라 자체 `answer`/`resolve`/`bumpStat`/`answerSplit`로 일부 오버라이드. 단 `weightedQuestion`·`updateReview`·`checkDaily`·`save`·`updateMapUI` 같은 공통 choke point는 함께 사용. `game.stats`·`game.review` 등 상태 구조는 4과목 동일.
- → **공통 choke point에 얹는 기능은 social 자동 적용.** social 자체 경로(answer/resolve/bumpStat)에만 해당하면 **social에 훅 1줄**(어댑터) 추가.

## 절차

### 1. 훅 지점 찾기
- engine.js에서 공통 choke point grep: `resolveAnswer`(채점 직후)·`weightedQuestion`(출제)·`updateMapUI`(맵 배너)·`save`/`checkDaily`(저장·일일)·`renderTrainer`(리포트).
- social이 그 경로를 공유하는지 확인: `grep -n "function answer\|function resolve\|bumpStat\|weightedQuestion" data-social.js`. 공유 안 하면 social 훅 1줄 위치 정함.

### 2. engine.js 구현 (단일 소스)
- 로직은 engine.js에. 과목 차이는 **data 상수/플래그 + `typeof` 가드**(`typeof FLAG !== 'undefined' && FLAG`) — 플래그 없는 과목 자동 비활성(예 `REVIEW_BTN`·`SPLIT_NUMERIC`·`SELF_EXPLAIN`).
- 날짜 비교는 **'일 번호'(`todayNum`/`dayNum`) 정수** — `todayKey`는 비패딩 문자열이라 대소 비교 불가.
- 영속 상태 추가 시 `save()`에 `STORE+'키'` 추가 + 로드는 **지연 로드 함수**(`reviewState` 패턴) — 로드 전 `save()`가 빈 값으로 덮어쓰지 않게.

### 3. headless 단위테스트 추가 (`headless.mjs`)
- 새 `try{...}catch` 블록으로 동작 검증. `ctx.<함수>` / `G()`(=game) / `sb`(Math·localStorage) 사용.
- **과목 게이팅은 `key`로**(예 `if (key==='math')`). ⚠️ **`cfg.key`는 undefined — 함정!** (`cfg`엔 prefix/opts/mcFn/split만.)
- **결정적으로** 짠다(랜덤 의존 단언 금지). 랜덤 분기는 결정 로직을 헬퍼로 빼서 그 헬퍼를 검사.
- save 키를 추가했으면 headless "N키" 단언 숫자도 갱신.

### 4. verify 등록 (`verify.mjs`)
- engine.js에 새 함수를 추가했으면 **`ENGINE_FUNCS` 배열에 등록**(빠뜨리기 쉬움 — 파리티 메시지 "엔진 함수 N개"가 늘어야 정상).
- 의도적으로 과목마다 본문이 다른 함수만 `KNOWN_DIVERGENT`. 공통이어야 할 함수는 넣지 말 것(드리프트가 잡히게).

### 5. 게이트 (그린 필수)
`npm run check` → **verify FAIL 0·WARN 0**, smoke 4×2000, headless 전부 PASS. 리팩터면 변경 전 베이스라인 PASS 수를 적어 동작 동일을 증명. pre-commit 훅도 동일 게이트.

### 6. 정본 갱신 (`catch-game-design.md`)
§1-1 표에 함수/역할, 해당되면 §3(패리티)·§7(콘텐츠 원칙)·§8(페이싱)에 항목 추가. **결정을 바꿨으면 문서를 먼저 갱신**(드리프트 방지).

### 7. 커밋 (한국어)
제목=무엇을 왜, 본문=구현·검증 요약. 끝에 `Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>`. pre-commit 게이트 통과해야 커밋됨.

## 흔한 함정 (실제로 부딪힌 것)
- `cfg.key` 없음 → 과목 게이팅은 `key`.
- engine 새 함수 verify `ENGINE_FUNCS` 등록 누락 → 파리티가 못 봄.
- `todayKey` 문자열 대소 비교 버그 → `todayNum` 정수.
- 지연 로드 없이 영속 상태 추가 → 로드 전 save가 덮어씀.
- social 잊음 → 공통 choke point면 자동, 자체 경로면 훅 1줄.
- 과목 고유 기능(파일럿 등)은 `typeof FLAG` 가드로 한 과목만 켜고 나머지 자동 비활성.
