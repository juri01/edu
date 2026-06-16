---
name: make-catch-game
description: 포켓몬 캐치 게임(탐험형 RPG, *-catch.html)을 새 과목으로 만들거나, 엔진 기능을 4개 게임에 일괄 이식한다. 사용자가 "OO 과목 캐치 게임 만들어줘", "캐치 게임에 OO 기능 추가/이식" 등을 요청할 때 사용.
---

# 캐치 게임 제작·유지보수 절차

기준 정본은 레포 루트 `catch-game-design.md`다. 작업 전 반드시 읽는다.
기준 템플릿은 가장 완성도 높은 `pokemon-math-catch.html`이다.

## A. 새 과목 게임 추가

### 1. 정본 확인
`catch-game-design.md`의 2계층 아키텍처(§1)를 읽는다. **공유 엔진은 그대로 두고 과목별 데이터만 교체**하는 것이 원칙이다.

### 2. 기준 템플릿 복제
`pokemon-math-catch.html`을 복제해 `<과목영문>-4-catch.html`로 만든다 (예: `science-4-catch.html`). 제목·헤더 문구를 과목에 맞게 바꾼다.

### 3. 과목별 데이터 교체 (§1-2)
다음만 새로 정의한다. 엔진 함수는 건드리지 않는다.
- `AREAS` — 5개 사냥터(`{name, bg, hits, lv, tier, pool}`), tier 1→5
- `genQuestion(tier, roll)` — **과목 문제 생성기** (핵심). 객관식/입력형, `cat`(유형 통계용), `steps`(분할 공격용 단계), 해설 포함
- `EVOLVE` / `RAIDS` / `TERA_TYPES`(=과목 학습 영역) / `TERA_CANDIDATES` / `genRaidScenario`
- 문제 내용은 해당 학년 교육과정에 맞춘다. 수학 외 과목도 `curriculum-analysis.md` 형식의 근거를 두는 것이 좋다.

### 4. 게임 간 이동 링크 갱신 (4×3 유지)
- 신규 파일에 기존 게임 3개로의 링크를 넣는다.
- 기존 게임 **전부**에 신규 파일로의 링크를 추가한다. (math·social·english·korean 모두)

### 5. 검증 (§B-3과 동일)

## B. 엔진 기능 추가·이식 (4개 동기화)

엔진 기능(전투·오답 흐름·분할 공격·트레이너 카드·메가/테라/VMAX 등)을 바꿀 때는 **한 게임만 고치고 끝내면 안 된다.**

### 1. 변경
기준 템플릿(`pokemon-math-catch.html`)에 먼저 구현한다.

### 2. 4개 동기화
나머지 게임에 동일 반영. `catch-game-design.md` §1-1 함수표를 기준으로, 누락 여부는 기억이 아니라 확인한다:
```
for f in pokemon-math-catch social-4-1-catch english-4-catch korean-4-catch; do
  echo -n "$f: "; grep -c "<함수명 또는 키워드>" $f.html; done
```
모든 파일에서 0이 아닌지(혹은 기대 횟수와 같은지) 확인한다.

> 주의: `social-4-1-catch.html`은 구버전 템플릿이라 일부 엔진 기능(분할 공격·오답 흐름·트레이너 카드)이 빠져 있다(`catch-game-design.md` 알려진 부채 참조). 이식 시 구조 차이를 감안한다.

### 3. 검증
- 브라우저로 각 게임을 열어 전투→채점→오답 재시도→분할 공격→포획→트레이너 카드 흐름을 확인한다.
- localStorage 저장/복원이 동작하는지 확인한다.
- 패리티 체크리스트(`catch-game-design.md` §3) 표를 실제 상태로 갱신한다.

## 완료 후
엔진 기준값이나 메커니즘을 바꿨으면 `catch-game-design.md`를 먼저 갱신해 정본을 유지한다. 커밋 메시지는 한국어로 작성한다.
