#!/bin/bash
# 부팅 자동 실행 해제. 서버를 내리고 LaunchAgent 등록을 제거한다.
set -euo pipefail

LABEL="com.edu.catch-server"
PLIST="$HOME/Library/LaunchAgents/$LABEL.plist"
DOMAIN="gui/$(id -u)"

launchctl bootout "$DOMAIN/$LABEL" 2>/dev/null || true
rm -f "$PLIST"
echo "✅ 해제 완료: $LABEL ($PLIST 제거)"
