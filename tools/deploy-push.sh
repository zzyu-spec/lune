#!/usr/bin/env bash
# lune 알림 서버 올리기 (Google Cloud Shell에서 혜준 님 계정으로 실행)
# - 하루결 알림 서버(pushApi)에 이미 있는 VAPID 공개키·연락 주소·실행 계정을 그대로 가져다 써요.
# - 비밀 키는 Secret Manager의 WEB_PUSH_PRIVATE_KEY를 그대로 써요. 새로 만들거나 화면에 보여 주지 않아요.
# - 새로 생기는 것: 함수 lunePushApi, luneSendScheduledPush(1분마다 도는 예약 작업 1개). 하루결 함수는 건드리지 않아요.
set -euo pipefail
PROJECT=harugyeol-e7866
REGION=asia-northeast3
cd "$(dirname "$0")/.."

echo "▶ 프로젝트: $PROJECT"
gcloud config set project "$PROJECT" >/dev/null

if ! gcloud auth application-default print-access-token >/dev/null 2>&1; then
  echo "Google 확인이 한 번 필요해요. 아래 안내대로 이 Cloud Shell 안에서만 끝내 주세요. 나오는 코드는 채팅에 보내지 마세요."
  gcloud auth application-default login --no-launch-browser
fi

echo "▶ 하루결 알림 서버 설정 읽기"
ENV_JSON=$(gcloud functions describe pushApi --region "$REGION" --format=json)
read_env() { python3 -c "import json,sys;d=json.load(sys.stdin);print((d.get('serviceConfig',{}).get('environmentVariables',{}) or {}).get('$1',''))" <<<"$ENV_JSON"; }
PUB=$(read_env WEB_PUSH_PUBLIC_KEY)
SUBJ=$(read_env WEB_PUSH_SUBJECT)
SA=$(python3 -c "import json,sys;d=json.load(sys.stdin);print(d.get('serviceConfig',{}).get('serviceAccountEmail',''))" <<<"$ENV_JSON")
if [ -z "$PUB" ] || [ -z "$SUBJ" ] || [ -z "$SA" ]; then echo "하루결 알림 서버 설정을 찾지 못해서 멈췄어요."; exit 1; fi
printf 'WEB_PUSH_PUBLIC_KEY=%s\nWEB_PUSH_SUBJECT=%s\nPUSH_RUNTIME_SERVICE_ACCOUNT=%s\n' "$PUB" "$SUBJ" "$SA" > "functions/.env.$PROJECT"
echo "  공개키·실행 계정 확인 완료"

echo "▶ 준비물 설치"
npm ci --prefix functions --ignore-scripts --no-audit --no-fund >/dev/null
npm --prefix functions run check >/dev/null
npm --prefix functions test >/dev/null
echo "  검사 통과"

echo "▶ 함수 올리는 중 (몇 분 걸려요)"
set +e
XDG_CONFIG_HOME="$(mktemp -d)" npx --yes firebase-tools@15.35.0 deploy --only functions:lune --project "$PROJECT" --non-interactive
CODE=$?
set -e
if [ "$CODE" != 0 ]; then echo "  (배포 명령이 $CODE 로 끝났어요. 함수가 올라갔는지 아래에서 확인해요.)"; fi

echo "▶ 확인"
if curl -fsS "https://$REGION-$PROJECT.cloudfunctions.net/lunePushApi/health" | grep -q '"app":"lune"'; then
  gcloud scheduler jobs list --location "$REGION" --format="value(name,state)" | grep -i lune || true
  echo "LUNE_PUSH_DEPLOYED"
else
  echo "아직 lune 알림 서버가 응답하지 않아요. 위의 오류 문구를 보내 주세요."; exit 1
fi
