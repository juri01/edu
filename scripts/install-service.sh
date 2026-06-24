#!/bin/bash
# 맥미니에서 한 번 실행 → 부팅하면 캐치 게임 서버가 자동으로 뜨고, 죽으면 재시작된다.
# (macOS LaunchAgent 등록. 로그인 시점에 시작 — 맥미니는 자동 로그인이면 부팅과 동일.)
#
# 사용:  ./scripts/install-service.sh
# 해제:  ./scripts/uninstall-service.sh
set -euo pipefail

LABEL="com.edu.catch-server"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ROOT_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
LOG_DIR="$ROOT_DIR/logs"

# node 경로 고정 (launchd 는 로그인 셸 PATH 를 못 받으므로 절대경로 필요)
NODE_BIN="$(command -v node || true)"
[ -z "$NODE_BIN" ] && for c in /opt/homebrew/bin/node /usr/local/bin/node; do [ -x "$c" ] && NODE_BIN="$c" && break; done
if [ -z "$NODE_BIN" ]; then echo "node 를 찾을 수 없습니다. brew install node 후 다시 실행하세요." >&2; exit 1; fi
NODE_DIR="$(dirname "$NODE_BIN")"

mkdir -p "$LOG_DIR" "$HOME/Library/LaunchAgents"

cat > "$PLIST" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>             <string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>$ROOT_DIR/scripts/start.sh</string>
  </array>
  <key>WorkingDirectory</key>  <string>$ROOT_DIR</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>NODE_BIN</key>        <string>$NODE_BIN</string>
    <key>PATH</key>           <string>$NODE_DIR:/usr/bin:/bin:/usr/sbin:/sbin</string>
  </dict>
  <key>RunAtLoad</key>         <true/>
  <key>KeepAlive</key>        <true/>
  <key>StandardOutPath</key>  <string>$LOG_DIR/server.log</string>
  <key>StandardErrorPath</key><string>$LOG_DIR/server.log</string>
</dict>
</plist>
PLIST

# 이미 떠 있으면 내리고 다시 올린다 (멱등).
DOMAIN="gui/$(id -u)"
launchctl bootout "$DOMAIN/$LABEL" 2>/dev/null || true
launchctl bootstrap "$DOMAIN" "$PLIST"
launchctl enable "$DOMAIN/$LABEL"
launchctl kickstart -k "$DOMAIN/$LABEL"

echo "✅ 등록 완료: $LABEL"
echo "   plist : $PLIST"
echo "   로그  : $LOG_DIR/server.log"
echo "   상태  : launchctl print $DOMAIN/$LABEL | head"
echo
IP="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo '맥미니IP')"
echo "📱 다른 기기 접속:  http://$IP:${PORT:-8080}/"
