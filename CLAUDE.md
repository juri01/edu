# 초등 교재 제작 프로젝트 (edu)

초등 4학년용 교재 제작 프로젝트. **학습지**는 의존성 없는 단일 HTML(정적·인쇄형) 유지. **캐치 게임**은 외부 CDN 의존 없는 정적 파일 + 집 PC의 작은 **로컬 서버**(로컬 우선) — 공유 `engine.js`+과목별 `data-*.js` 멀티파일 전환 완료(2026-06-16), 서술형 AI 채점·부모 학습 대시보드 (→ 공통 규칙).
두 개의 제품 라인이 있다.

| 라인 | 파일 | 형태 | 설계 문서 / 스킬 |
|------|------|------|------------------|
| **학습지** | `math-4-1-unitN-*.html` | 정적·인쇄형, 15문제, 8섹션 흐름 | 아래 4개 문서 / `/make-worksheet` |
| **캐치 게임** | `*-catch.html` | 인터랙티브 탐험형 RPG | `catch-game-design.md` / `/make-catch-game` |

## 학습지 라인 설계 문서

| 문서 | 역할 |
|------|------|
| `curriculum-analysis.md` | 2022 개정 교육과정 단원별 성취기준·학습목표 분석 |
| `problem-sets.md` | 단원별 문제 은행 (난이도 4단계, 힌트·오답 패턴 포함) |
| `character-game-design.md` | 포켓몬 테마·게이미피케이션 설계 (CSS 변수, JS 구조) |
| `worksheet-blueprint.md` | 학습지 구성 청사진 — 8섹션 흐름, 15문제, 난이도 곡선 |

새 단원 학습지를 만들 때는 `/make-worksheet` 스킬을 사용한다.

## 캐치 게임 라인 (catch 시리즈)

문제를 풀어 포켓몬을 잡는 탐험형 게임. 현재 4과목:
`pokemon-math-catch.html`(수학) · `social-4-1-catch.html`(사회) · `english-4-catch.html`(영어) · `korean-4-catch.html`(국어).

- 4개 게임은 **공유 엔진 + 과목별 데이터** 구조로 같은 템플릿에서 파생됐다. 구조·메커니즘·기능 패리티 기준은 `catch-game-design.md`가 정본이다.
- 한 게임의 엔진(전투·오답 흐름·분할 공격·트레이너 카드 등)을 고치면 **나머지 게임에도 같은 수정이 필요한지 반드시 확인**한다. 메모리가 아니라 `catch-game-design.md`의 패리티 체크리스트로 판단한다.
- 4개 게임은 서로를 가리키는 게임 간 이동 링크(4×3)로 연결돼 있다. 새 과목을 추가하면 모든 게임의 링크를 갱신한다.
- 새 과목 게임 추가나 기능 이식은 `/make-catch-game` 스킬을 사용한다.
- **과목 생애주기**(생성 → 교육과정 검증 → 사실 검수 → 감사 → 보강)와 자동 검증 레시피·콘텐츠 원칙·페이싱은 `catch-game-design.md` §5~§8에 정리돼 있다.
- 각 게임의 문제는 **공식 2022 개정 성취기준에 매핑·검증**돼 있다: `curriculum-analysis.md`(수학), `curriculum-analysis-korean.md`·`-english.md`·`-social.md`(각 과목, 성취기준 원문은 공식 PDF에서 직접 추출).

## 공통 규칙

- **학습지 라인**: 외부 의존성 없는 단일 HTML 파일 (CSS/JS 인라인, 이미지 URL만 예외) — 정적·인쇄형 유지.
- **캐치 게임 라인(로컬 우선 아키텍처 — 2026-06-16 전환 완료)**: 외부 CDN 의존 없는 정적 파일을 집 PC의 작은 **로컬 서버**(`server.mjs`)로 서빙. 4게임(`*-catch.html`)은 공유 `engine.js` 한 벌 + 과목별 `data-*.js`를 `<script src>`로 로드 → **엔진 수정은 `engine.js` 한 곳**(4중복 제거 완료, 더는 인라인 동기화 불필요). 키를 쥔 로컬 `/grade`로 서술형 실시간 AI 채점(모델 `claude-haiku-4-5`, env `GRADE_MODEL`), 동일 origin `dashboard.html`로 부모 학습현황. API 키·아이 글은 집 PC에 머묾. AI 채점 활성화는 `ANTHROPIC_API_KEY`+`node server.mjs`(없으면 객관조건 폴백으로 무중단). 회귀 안전망 `verify.mjs`는 멀티파일(engine.js+data-*.js) 대응. (정본: `catch-game-design.md`)
- 캐릭터 이미지는 PokeAPI 공식 아트워크 URL 사용.
- 난이도 비율: 기본 ⭐ / 실력 ⭐⭐ / 최상위 ⭐⭐⭐ / 창의 🌟.
- 커밋 메시지는 한국어로 작성한다.
- 설계 문서와 달라진 결정을 내렸으면 해당 문서를 먼저 갱신해 항상 최신 정본이 되게 한다.
