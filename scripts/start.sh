#!/bin/bash
# 캐치 게임 로컬 서버 런처 — 어디서 실행하든 저장소 위치를 스스로 찾는다.
# 수동 실행( ./scripts/start.sh )과 launchd 부팅 자동 실행에서 함께 쓴다.
#
# 환경변수는 저장소 루트의 .env 파일에서 읽는다(없어도 동작 — AI 채점은 폴백).
# .env 예시는 .env.example 참고. ANTHROPIC_API_KEY 가 있으면 서술형 AI 채점 활성.
set -euo pipefail

# 이 스크립트가 있는 곳 기준으로 저장소 루트 계산 (scripts/ 의 부모)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$ROOT_DIR"

# .env 로드 (있으면). set -a 로 export 자동, 주석/빈 줄은 무시.
if [ -f "$ROOT_DIR/.env" ]; then
  set -a
  # shellcheck disable=SC1091
  . "$ROOT_DIR/.env"
  set +a
fi

# 기본값: 같은 와이파이의 아이패드/폰에서 접속 가능하도록 LAN 노출.
export HOST="${HOST:-0.0.0.0}"
export PORT="${PORT:-8080}"

# node 경로: PATH 에 없을 수 있는 launchd 환경 대비.
NODE_BIN="${NODE_BIN:-$(command -v node || true)}"
if [ -z "$NODE_BIN" ]; then
  for cand in /opt/homebrew/bin/node /usr/local/bin/node; do
    [ -x "$cand" ] && NODE_BIN="$cand" && break
  done
fi
if [ -z "$NODE_BIN" ]; then
  echo "node 를 찾을 수 없습니다. NODE_BIN 환경변수로 경로를 지정하세요." >&2
  exit 1
fi

exec "$NODE_BIN" "$ROOT_DIR/server.mjs"
