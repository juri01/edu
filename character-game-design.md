# 캐릭터 테마 및 게임성 요소 설계 가이드

> 초등 4학년 수학 학습지 시리즈를 위한 캐릭터/게이미피케이션 설계 문서
> 기반 분석: `math-4-1-unit1-large-numbers.html` (포켓몬 테마)

---

## 1. 기존 디자인 패턴 분석

### 현재 구현된 요소 (1단원 기준)
| 요소 | 구현 방식 | 평가 |
|------|-----------|------|
| 캐릭터 | PokeAPI 공식 아트워크 이미지 (피카츄, 이브이 등) | 시각적 매력 높음 |
| 스토리 | `.story-box` — 게임 대화창 스타일로 캐릭터가 말풍선으로 개념 설명 | 몰입감 있음 |
| 경험치바 | `.exp-bar` — HP바 스타일, 문제 정답 수에 비례 (0~10 EXP) | 단순하지만 효과적 |
| 난이도 | 4단계 뱃지 (기본/실력/최상위/창의) | 차별화 명확 |
| 보상 | 점수별 포켓몬 등급 (이상해씨 → 피카츄 → 레쿠쟈 → 뮤츠) | 재도전 동기 부여 |
| 전설 문제 | `.legendary` 카드 — 무지개 그라데이션 테두리 + 글로우 애니메이션 | 특별감 연출 |
| UI | 게임 대화창 프레임, 몬스터볼 장식, 별 배경, 풀밭 바디 | 완성도 높은 테마 |
| 프린트 | 미지원 | 개선 필요 |

### CSS 변수 체계
```
--pika-yellow, --fire-red, --water-blue, --grass-green (속성 컬러)
--pokeball, --game-dark, --game-blue (UI 프레임 컬러)
```

### JavaScript 구조
- `answers{}` 객체로 정답/해설 관리
- `selectOption()` / `checkInput()` → `checkAnswer()` → 피드백 표시
- `gradeAll()` → `updateExp()` → 점수 패널 + 보상 포켓몬 표시
- `resetAll()` — 전체 초기화

---

## 2. 캐릭터 테마 전략

### 2-1. 포켓몬 테마 확장 (추천 — 1순위)

포켓몬은 초등학생 사이에서 여전히 높은 인기를 유지하고 있으며, 기존 구현의 완성도가 높으므로 이를 확장하는 것이 가장 효율적이다.

#### 단원별 포켓몬 매칭

| 단원 | 주제 | 대표 포켓몬 | 테마 컬러 | 서사 |
|------|------|------------|-----------|------|
| 1단원 | 큰 수 | 피카츄 (#25) + 이브이 (#133) | 노랑/갈색 | "숫자 세계의 탐험 — 만, 억, 조의 영역을 발견하라!" |
| 2단원 | 각도 | 루카리오 (#448) + 압솔 (#359) | 파랑/검정 | "각도 도장의 비밀 — 격투 기술의 각도를 맞춰라!" |
| 3단원 | 곱셈과 나눗셈 | 망나뇽 (#149) + 미뇽 (#147) | 주황/파랑 | "곱셈 포탈로 진화 — 숫자를 곱해 새로운 차원으로!" |
| 4단원 | 평면도형의 이동 | 메타몽 (#132) + 뮤 (#151) | 분홍/보라 | "변신 대작전 — 도형을 밀고 뒤집고 돌려라!" |
| 5단원 | 막대그래프 | 잠만보 (#143) + 뮤츠 (#150) | 초록/보라 | "포켓몬 연구소 — 데이터를 모아 도감을 완성하라!" |
| 6단원 | 규칙 찾기 | 레쿠쟈 (#384) + 칠색조 (#250) | 무지개 | "전설의 패턴 — 규칙을 풀어 전설 포켓몬을 만나라!" |

#### 스토리라인 구조 (단원 공통)
```
도입: 캐릭터가 문제 상황을 제시 (예: "이 문을 열려면 큰 수를 읽어야 해!")
  ↓
개념 학습: 캐릭터가 대화창으로 설명 + 시각 자료
  ↓
연습: "야생 포켓몬이 나타났다!" → 기본 문제
  ↓
도전: "체육관 리더 도전!" → 응용 문제
  ↓
보스전: "전설의 포켓몬 등장!" → 최상위/창의 문제
  ↓
보상: 점수에 따른 포켓몬 획득 + 경험치 바 진행
```

### 2-2. 대안 캐릭터 옵션

IP 저작권 이슈나 학부모 선호도에 따라 대안 테마도 고려할 수 있다.

#### 마인크래프트 테마
- **적합 단원**: 평면도형의 이동 (블록 조합), 곱셈과 나눗셈 (자원 계산)
- **비주얼**: 픽셀아트 스타일, 흙/돌/다이아몬드 블록 UI
- **서사**: "마을을 건설하려면 수학으로 자원을 계산해야 한다!"
- **장점**: 성별 불문 인기, 건설/제작 서사가 수학과 자연스럽게 연결
- **UI 특징**: 인벤토리 슬롯 형태의 문제 카드, 크래프팅 테이블 형태의 풀이 공간

#### 브롤스타즈 테마
- **적합 단원**: 각도 (공격 각도), 막대그래프 (승률 통계)
- **비주얼**: 만화 스타일, 네온 색상
- **서사**: "브롤러의 능력치를 수학으로 분석하라!"
- **장점**: 경쟁 요소가 도전 동기 부여에 효과적
- **UI 특징**: 트로피 진행바, 브롤러 카드 스타일 문제 카드

#### 오리지널 캐릭터 (저작권 프리)
- **장점**: 저작권 문제 없음, 자유로운 확장
- **구성**: 수학 요정/마법사 4인조 (덧셈이, 곱셈이, 도형이, 통계씨)
- **단점**: 기존 IP 대비 아이들의 초기 관심도가 낮을 수 있음
- **보완**: 아이가 직접 캐릭터 이름/색상을 커스텀할 수 있는 기능 추가

### 2-3. 테마 선택 가이드

| 기준 | 포켓몬 | 마인크래프트 | 브롤스타즈 | 오리지널 |
|------|--------|-------------|-----------|----------|
| 아이들 인기도 | 상 | 상 | 상 | 중 |
| 교육 연결성 | 상 (진화=성장) | 상 (건설=계산) | 중 | 상 |
| 성별 편향 | 낮음 | 낮음 | 다소 있음 | 낮음 |
| 저작권 리스크 | 있음 (비상업적 교육용은 관행적 허용) | 있음 | 있음 | 없음 |
| 이미지 확보 | PokeAPI로 쉬움 | 직접 제작 필요 | 직접 제작 필요 | 직접 제작 필요 |
| 구현 난이도 | 낮음 (기존 코드 활용) | 중간 | 중간 | 높음 |

---

## 3. 게임성 요소 설계

### 3-1. 포인트/경험치 시스템

#### 현재 (개선 전)
- 단순 정답 수 카운트 (0~10 EXP), 바 표시만 있음

#### 개선안: 차등 XP 시스템

```
기본 문제 정답:   +10 XP
실력 문제 정답:   +20 XP
최상위 문제 정답: +30 XP
창의 문제 정답:   +40 XP
----
힌트 미사용 보너스: +5 XP (문제당)
첫 시도 정답 보너스: +10 XP
전 문제 정답 보너스: +50 XP
```

#### 경험치 바 개선
```
현재: [████████░░] 7/10 EXP (단순 바)

개선안:
[Lv.3 피카츄] [████████░░░] 180/250 XP
              "다음 레벨까지 70 XP!"
```

### 3-2. 레벨업/진화 시스템

단원 내에서 문제를 풀수록 캐릭터가 성장한다.

#### 포켓몬 진화 연동
```
Lv.1 (0~49 XP):    피츄 (미진화)     — "이제 막 시작!"
Lv.2 (50~149 XP):  피카츄 (1차 진화) — "점점 강해지고 있어!"
Lv.3 (150~249 XP): 라이츄 (2차 진화) — "거의 마스터야!"
Lv.4 (250+ XP):    피카츄(왕관)      — "수학 마스터 달성!"
```

#### 진화 연출 (CSS 애니메이션)
```css
@keyframes evolve {
  0%   { transform: scale(1); filter: brightness(1); }
  30%  { transform: scale(1.3); filter: brightness(3) saturate(0); }
  60%  { transform: scale(0.8); filter: brightness(2); }
  100% { transform: scale(1.1); filter: brightness(1); }
}
/* 진화 시 배경에 빛 파티클 효과 추가 */
@keyframes sparkle {
  0%, 100% { opacity: 0; transform: translateY(0) scale(0); }
  50% { opacity: 1; transform: translateY(-30px) scale(1); }
}
```

### 3-3. 뱃지/보상 시스템

| 뱃지 이름 | 조건 | 아이콘 아이디어 |
|-----------|------|----------------|
| 첫 걸음 뱃지 | 첫 문제 정답 | 몬스터볼 |
| 연속 3콤보 | 3문제 연속 정답 | 슈퍼볼 |
| 연속 5콤보 | 5문제 연속 정답 | 하이퍼볼 |
| 퍼펙트 마스터 | 전 문제 정답 | 마스터볼 |
| 힌트 불필요 | 힌트 없이 전 문제 정답 | 별 |
| 스피드 러너 | 3분 이내 전 문제 정답 | 번개 |
| 재도전 용사 | 틀린 후 다시 풀어 정답 | 방패 |
| 창의왕 | 창의 문제 정답 | 왕관 |

#### 뱃지 표시 UI
```
채점 결과 패널 하단에 획득 뱃지 표시:
[🏅첫 걸음] [🏅3콤보] [🔒5콤보] [🔒퍼펙트]
 (획득)      (획득)    (미획득)   (미획득)
```

### 3-4. 보스 배틀 구조

최상위/창의 문제를 보스전으로 연출한다.

#### 보스전 흐름
```
1. 보스 등장 연출
   - 화면 약간 어두워짐 + 경고 텍스트: "강한 야생 포켓몬이 나타났다!"
   - 보스 캐릭터 이미지 등장 (크게, 그림자 효과)

2. 배틀 UI
   ┌─────────────────────────────────┐
   │  [보스 HP바]  Lv.50 뮤츠        │
   │                    (보스 이미지)  │
   │                                  │
   │  (내 캐릭터 이미지)              │
   │  [내 HP바]  Lv.3 피카츄          │
   │                                  │
   │  ┌─ 기술 선택 ──────────────┐   │
   │  │ [정답 입력]  [힌트 사용]  │   │
   │  └──────────────────────────┘   │
   └─────────────────────────────────┘

3. 정답 시: "효과는 굉장했다!" + 보스 HP 감소 애니메이션
4. 오답 시: "효과가 별로인 듯하다..." + 재시도 유도
5. 클리어 시: "보스를 물리쳤다!" + 특별 보상
```

#### CSS 보스전 연출
```css
/* 보스 등장 배경 효과 */
.boss-battle-overlay {
  position: fixed; inset: 0;
  background: rgba(0,0,0,0.7);
  animation: bossFlash 0.5s ease-out;
  z-index: 1000;
}
@keyframes bossFlash {
  0% { background: rgba(255,255,255,0.8); }
  100% { background: rgba(0,0,0,0.7); }
}

/* 보스 HP바 (빨간색 감소) */
.boss-hp-bar {
  background: linear-gradient(180deg, #ff4444, #cc0000);
  transition: width 1s ease;
}
```

### 3-5. 미니게임 휴식 구간

학습 중간에 짧은 인터랙티브 휴식을 제공한다.

| 미니게임 | 삽입 위치 | 설명 | 학습 연관 |
|----------|-----------|------|-----------|
| 숫자 카드 뒤집기 | 개념 학습 후 | 같은 수를 찾는 매칭 게임 | 수 읽기 연습 |
| 자릿수 퍼즐 | 연습 문제 전 | 드래그로 숫자를 올바른 자릿값에 배치 | 자릿값 이해 |
| 포켓몬 먹이 주기 | 보스전 전 | 계산 결과가 맞는 열매를 선택 | 계산 복습 |

---

## 4. 인터랙티브 UI/UX

### 4-1. CSS 애니메이션 아이디어

#### 정답 시 축하 효과
```css
/* 정답 카드에 별 파티클 터지는 효과 */
@keyframes correctBurst {
  0% { transform: scale(0.95); }
  50% { transform: scale(1.02); }
  100% { transform: scale(1); }
}
.quiz-card.answered-correct {
  animation: correctBurst 0.4s ease;
}

/* 정답 시 화면 상단에서 별이 떨어지는 효과 (CSS only) */
.confetti-star {
  position: fixed;
  top: -20px;
  animation: fall 1.5s ease-in forwards;
  font-size: 1.5rem;
  pointer-events: none;
  z-index: 9999;
}
@keyframes fall {
  to { top: 100vh; opacity: 0; transform: rotate(720deg); }
}
```

#### 레벨업 연출
```css
/* 경험치 바가 꽉 찼을 때 레벨업 */
@keyframes levelUp {
  0% { box-shadow: 0 0 0 rgba(255,203,5,0); }
  50% { box-shadow: 0 0 40px rgba(255,203,5,0.8); }
  100% { box-shadow: 0 0 0 rgba(255,203,5,0); }
}
.level-up-flash {
  animation: levelUp 1s ease-out;
}

/* 레벨업 텍스트 */
@keyframes levelUpText {
  0% { transform: scale(0) rotate(-10deg); opacity: 0; }
  60% { transform: scale(1.3) rotate(5deg); opacity: 1; }
  100% { transform: scale(1) rotate(0deg); opacity: 1; }
}
```

#### 오답 시 효과 (부드럽게 — 좌절감 최소화)
```css
/* 살짝 흔들림 (가볍게) */
@keyframes gentleShake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-4px); }
  75% { transform: translateX(4px); }
}
.quiz-card.answered-wrong {
  animation: gentleShake 0.3s ease;
  /* 빨간색이 아닌 주황색 계열로 부드럽게 */
}
```

### 4-2. 사운드 효과 제안

Web Audio API 또는 짧은 오디오 파일로 구현 가능하다.

| 이벤트 | 사운드 | 구현 방식 |
|--------|--------|-----------|
| 정답 | "띠링~" 상승 음계 | `AudioContext` oscillator — 주파수 상승 (C5→E5→G5) |
| 오답 | "뚜뚜" 짧은 저음 | `AudioContext` oscillator — 낮은 주파수 2회 |
| 레벨업 | "빠밤빠밤~" 팡파레 | 짧은 mp3 파일 또는 복합 oscillator |
| 보스 등장 | 긴장감 있는 낮은 음 | 저주파 드론 0.5초 |
| 전 문제 정답 | 축하 팡파레 | 포켓몬 레벨업 스타일 상승 음계 |

#### 사운드 토글 버튼 필수
```html
<button class="sound-toggle" onclick="toggleSound()">
  소리 ON/OFF
</button>
```
기본값은 OFF로 설정 — 수업 중 사용 시 방해되지 않도록 한다.

### 4-3. 반응형 디자인 고려

#### 현재 구현 상태
- `@media (max-width: 600px)` 브레이크포인트 1개만 존재
- 퀴즈 옵션 그리드가 모바일에서 1열로 전환됨

#### 개선안: 3단계 반응형

```css
/* 태블릿 (768px~1024px) — 주 사용 환경 */
@media (min-width: 601px) and (max-width: 1024px) {
  .container { max-width: 100%; padding: 20px 24px; }
  .quiz-options { grid-template-columns: 1fr 1fr; }
  .poke-sprite { width: 72px; height: 72px; }
  /* 터치 타겟 최소 44px 보장 */
  .quiz-option { min-height: 48px; }
  .btn { min-height: 48px; padding: 12px 24px; }
}

/* 모바일 (≤600px) */
@media (max-width: 600px) {
  .quiz-options { grid-template-columns: 1fr; }
  .boss-battle-overlay { /* 세로 레이아웃으로 전환 */ }
}

/* PC (≥1025px) */
@media (min-width: 1025px) {
  .container { max-width: 920px; }
  /* 호버 효과 활성화 */
  .quiz-option:hover { transform: translateY(-2px); }
}
```

#### 터치 최적화
- 모든 인터랙티브 요소 최소 터치 영역: 44x44px (Apple HIG 기준)
- 스와이프 제스처로 섹션 간 이동 지원 고려
- 긴 누르기(long press)로 힌트 표시

### 4-4. 프린트 모드 지원

```css
@media print {
  /* 불필요 요소 숨김 */
  .nav, .progress-track, .header .pokeball-bg,
  .header::before, .header::after,
  .btn, .hint-btn, .feedback, .score-panel,
  .sound-toggle, .footer { display: none !important; }

  /* 배경 단순화 */
  body { background: white !important; color: black !important; }
  .header { background: white !important; color: black !important;
            padding: 20px; border-bottom: 2px solid #333; }
  .header h1 { color: black !important; text-shadow: none !important; }
  .section, .quiz-section { border: 1px solid #999; box-shadow: none;
                            break-inside: avoid; page-break-inside: avoid; }

  /* 퀴즈 입력란을 빈 줄로 표시 */
  .quiz-input { border: none; border-bottom: 1px solid #333;
                background: transparent; width: 150px; }
  .quiz-option { border: 1px solid #ccc; }

  /* 이미지 최소화 */
  .poke-sprite { width: 40px; height: 40px; }
  .poke-sprite-lg { width: 60px; height: 60px; }

  /* 페이지 구분 */
  .quiz-section { page-break-before: always; }

  /* 이름/날짜 기입란 추가 */
  .header::after {
    content: "이름: ____________  날짜: ____년 ____월 ____일";
    display: block !important;
    text-align: right; font-size: 14px; margin-top: 10px;
    color: black; background: none; height: auto; border-radius: 0;
    position: static; width: auto;
  }
}
```

프린트 버튼 추가:
```html
<button class="btn" onclick="window.print()" style="...">
  프린트하기
</button>
```

---

## 5. 동기부여 장치

### 5-1. 자발적 학습 유도 전략

#### 선택의 자유 부여
- **난이도 선택**: "어떤 포켓몬과 배틀할래?" → 쉬운/보통/어려운 문제 선택
- **순서 자유**: 반드시 1번부터 풀지 않아도 됨, 원하는 문제부터 도전 가능
- **보상 미리보기**: "10문제 다 맞추면 뮤츠를 만날 수 있어!" → 목표 시각화

#### 호기심 자극
- 전설 문제에 자물쇠 아이콘: "기본 문제 5개를 풀면 잠금 해제!"
- 숨겨진 보너스 문제: "비밀 문제를 발견했다!" (DOM에 숨겨뒀다가 조건 충족 시 표시)

#### 진행 시각화
```
[섹션 1 ✓] → [섹션 2 ✓] → [섹션 3 ...] → [보스전 🔒]
  완료!        완료!        진행 중         5문제 후 해제
```

### 5-2. 오답 시 좌절감 최소화 방안

#### 언어 톤 설계
| 상황 | 사용하지 않는 표현 | 사용하는 표현 |
|------|-------------------|--------------|
| 오답 | "틀렸습니다", "오답" | "아쉬워요! 다시 해볼까?" |
| 연속 오답 | "또 틀렸네요" | "힌트를 보면 도움이 될 거야!" |
| 낮은 점수 | "많이 틀렸어요" | "이만큼 맞췄어! 다시 도전하면 더 잘할 수 있어!" |

#### 즉각적 힌트 제공
- 오답 1회: 해설 표시 + "다시 풀어볼래?" 버튼
- 오답 2회: 관련 개념 섹션으로 이동 링크 제공
- 오답 3회: 정답과 풀이 과정을 단계별로 보여주기

#### 시각 효과 톤 다운
- 오답 시 빨간색 대신 **주황색/노랑** 계열 사용
- 흔들림 애니메이션은 가볍고 짧게 (0.3초 이내)
- 오답 피드백 박스에도 캐릭터가 응원하는 이미지 포함

#### 부분 점수 인정
```
"정답은 32,504,120인데, 32,504,000이라고 썼네!
 앞부분은 완벽했어! 마지막 세 자리만 다시 확인해볼까?"
```

### 5-3. 재도전 유도 메커니즘

#### 즉시 재도전
- "다시 풀기" 버튼을 눈에 잘 띄게 배치
- 재도전 시 문제 순서 셔플 옵션 (같은 문제지만 신선한 느낌)

#### 성장 기록 표시
```
1차 시도: 6/10 (피카츄 획득)
2차 시도: 8/10 (레쿠쟈 획득!)  ← "2문제나 더 맞혔어!"
3차 시도: ???
```
- localStorage에 최고 점수 저장
- 이전 기록 대비 향상도를 강조

#### 틀린 문제만 다시 풀기
```javascript
function retryWrong() {
  // 틀린 문제만 모아서 재출제
  // "이번엔 틀렸던 4문제만 다시 도전!"
}
```

#### 단원 간 연결 보상
```
"1단원 마스터 달성! 2단원에서 보너스 XP를 받을 수 있어!"
(localStorage로 단원 간 진행 상태 공유)
```

---

## 6. 구현 우선순위

### Phase 1 — 즉시 적용 (기존 코드 개선)
1. 프린트 모드 CSS 추가
2. 차등 XP 시스템 (`answers` 객체에 `xp` 필드 추가)
3. 오답 피드백 언어 톤 개선
4. 정답/오답 애니메이션 강화

### Phase 2 — 단기 적용 (새 기능)
1. 뱃지 시스템 (JS 로직 + CSS)
2. 레벨업/진화 시스템 (이미지 교체 + 애니메이션)
3. localStorage 기반 최고 점수/진행 기록
4. 힌트 사용 여부에 따른 보너스 XP

### Phase 3 — 중기 적용 (고급 기능)
1. 보스 배틀 UI (최상위 문제 연출)
2. 사운드 효과 (Web Audio API)
3. 미니게임 휴식 구간
4. 틀린 문제만 재도전 기능

### Phase 4 — 장기 적용 (확장)
1. 단원 간 진행 연결 시스템
2. 대안 캐릭터 테마 (마인크래프트/브롤스타즈) 스킨 전환
3. 캐릭터 커스터마이징

---

## 7. 기술 구현 참고사항

### 기존 코드와의 호환성
- CSS 변수 시스템(`--pika-yellow` 등)을 유지하되, 테마별로 변수만 교체하면 전체 스킨이 바뀌도록 설계
- `answers{}` 객체에 `difficulty`, `xp`, `bossFlag` 등의 필드를 추가하여 게임성 로직 연동
- 외부 라이브러리 없이 순수 HTML/CSS/JS로 구현 (학교 환경 고려)

### 이미지 소스
- 포켓몬: PokeAPI sprites (`raw.githubusercontent.com/PokeAPI/sprites/...`)
- 커스텀 아이콘: SVG 인라인으로 직접 제작 (기존 파일에서 이미 사용 중)
- 뱃지/보상: CSS-only 또는 SVG 인라인

### 데이터 저장
- `localStorage`로 학습 진행 상태, 최고 점수, 획득 뱃지 저장
- key 네이밍: `math4-unit{N}-{field}` (예: `math4-unit1-highscore`, `math4-unit1-badges`)
