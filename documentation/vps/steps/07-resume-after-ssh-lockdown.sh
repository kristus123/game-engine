#!/usr/bin/env bash
# Resume application setup when SSH hardening already ran but provisioning stopped.
set -euo pipefail

VPS_DOMAIN=${1:?Pass the VPS domain as the first argument.}
CERT_EMAIL=${2:?Pass the certificate email as the second argument.}
SCRIPT_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)

bash "${SCRIPT_DIR}/04-node-app.sh"
bash "${SCRIPT_DIR}/05-nginx-tls.sh" "${VPS_DOMAIN}" "${CERT_EMAIL}"
bash "${SCRIPT_DIR}/06-systemd.sh"
bash "${SCRIPT_DIR}/02-user-ssh.sh"
bash "${SCRIPT_DIR}/03-ufw.sh"

for SERVICE in nginx game-engine.service game-engine-auto-redeploy-if-changes.service; do
  systemctl is-active --quiet "${SERVICE}"
done

curl --fail --silent --show-error --resolve "${VPS_DOMAIN}:443:127.0.0.1" \
  --request POST \
  --header 'Content-Type: application/json' \
  --data '{}' \
  "https://${VPS_DOMAIN}/ping" | grep -q '"ready":true'

echo "Resumed VPS setup; services and HTTPS /ping are ready."
