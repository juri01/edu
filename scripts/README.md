# 맥미니 부팅 자동 실행 설정

집 맥미니에서 캐치 게임 로컬 서버를 부팅과 함께 자동으로 띄운다. (개발은 다른 맥에서, 운영은 맥미니에서.)

## 맥미니에서 1회 설정

```bash
cd <저장소 경로>          # 예: ~/edu
cp .env.example .env       # API 키 등 입력 (ANTHROPIC_API_KEY=...)
nano .env                  # 또는 편집기로 키 채우기

./scripts/install-service.sh
```

끝. 이제 맥미니를 켜면(로그인 시점) 서버가 자동으로 뜨고, 죽으면 재시작된다.
LAN 노출(`0.0.0.0:8080`)이라 같은 와이파이의 아이패드/폰에서 `http://맥미니IP:8080/` 으로 접속.

> 자동 로그인이 꺼져 있으면 로그인해야 시작된다. `시스템 설정 → 사용자 및 그룹 → 자동 로그인`을 켜두면 부팅=시작.

## 운영 명령

```bash
./scripts/start.sh                       # 수동으로 직접 실행 (자동화 없이 테스트용)
tail -f logs/server.log                  # 로그 보기
launchctl print gui/$(id -u)/com.edu.catch-server | head   # 상태 확인
launchctl kickstart -k gui/$(id -u)/com.edu.catch-server   # 재시작
./scripts/uninstall-service.sh           # 자동 실행 해제
```

## 코드 업데이트 후

`git pull` 받은 뒤 재시작:

```bash
launchctl kickstart -k gui/$(id -u)/com.edu.catch-server
```

## 참고

- `.env` 와 `logs/` 는 `.gitignore` 에 있어 커밋되지 않는다 (API 키는 맥미니에만).
- 보안: LAN 노출이므로 `.env` 에 `DASH_PASSWORD` 설정을 권장 (부모 대시보드 잠금).
- node 가 `/opt/homebrew/bin`(Apple Silicon) 또는 `/usr/local/bin`(Intel)에 없으면
  `install-service.sh` 가 못 찾는다 → `brew install node` 후 다시 실행.
