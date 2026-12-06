#!/usr/bin/env bash
# Run locally to bootstrap a fresh VPS.
set -euo pipefail

SCRIPT_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
REMOTE_DIR=/tmp/game-engine-vps-setup
VPS_DOMAIN=krispetter.duckdns.org
CERT_EMAIL=krispetter@gmail.com
RESUME_DIR=/tmp/game-engine-vps-resume
SSH_IDENTITY_FILE=${VPS_SSH_IDENTITY_FILE:-${HOME}/.ssh/id_ed25519}
SSH_PUBLIC_KEY_FILE=${VPS_SSH_PUBLIC_KEY_FILE:-${SSH_IDENTITY_FILE}.pub}

if [[ ! -r ${SSH_IDENTITY_FILE} || ! -r ${SSH_PUBLIC_KEY_FILE} ]]; then
  echo "A readable SSH private key and matching .pub file are required." >&2
  echo "Set VPS_SSH_IDENTITY_FILE and VPS_SSH_PUBLIC_KEY_FILE if they are elsewhere." >&2
  exit 1
fi
if ! ssh-keygen -l -f "${SSH_PUBLIC_KEY_FILE}" >/dev/null 2>&1; then
  echo "Invalid SSH public key: ${SSH_PUBLIC_KEY_FILE}" >&2
  exit 1
fi
MODE=${1:-setup}
if [[ ${MODE} == --resume ]]; then
  VPS_HOST=${2:-}
elif [[ ${MODE} == setup ]]; then
  VPS_HOST=
else
  echo "Usage: bash init.sh [--resume [VPS_HOST]]" >&2
  exit 1
fi

if [[ -z ${VPS_HOST} ]]; then
  read -r -p "VPS IP address or hostname: " VPS_HOST
fi
if [[ ! ${VPS_HOST} =~ ^[A-Za-z0-9.-]+$ ]]; then
  echo "Invalid VPS hostname." >&2
  exit 1
fi

verify_remote() {
  ssh -F /dev/null -p 23847 -i "${SSH_IDENTITY_FILE}" -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes "kristian@${VPS_HOST}" "bash -s -- '${VPS_DOMAIN}'" <<'VERIFY'
set -euo pipefail
VPS_DOMAIN=$1

for SERVICE in nginx game-engine.service game-engine-auto-redeploy-if-changes.service; do
  systemctl is-active --quiet "${SERVICE}"
done

RESPONSE=
for ATTEMPT in {1..60}; do
  RESPONSE=$(curl --fail --silent --max-time 5 \
    --resolve "${VPS_DOMAIN}:443:127.0.0.1" \
    --request POST \
    --header 'Content-Type: application/json' \
    --data '{}' \
    "https://${VPS_DOMAIN}/ping" 2>/dev/null || true)
  if [[ ${RESPONSE} == *'"ready":true'* ]]; then
    printf 'HTTPS /ping: %s\n' "${RESPONSE}"
    exit 0
  fi
  sleep 1
done

echo "The backend did not become ready through HTTPS /ping." >&2
exit 1
VERIFY
}

if [[ ${MODE} == --resume ]]; then
  echo "Uploading the current setup scripts to ${VPS_HOST}..."
  ssh -F /dev/null -p 23847 -i "${SSH_IDENTITY_FILE}" -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes "kristian@${VPS_HOST}" "mkdir -p '${RESUME_DIR}'"
  scp -F /dev/null -P 23847 -i "${SSH_IDENTITY_FILE}" -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -r "${SCRIPT_DIR}/steps" "kristian@${VPS_HOST}:${RESUME_DIR}/"

  echo "Resuming root setup through the verified kristian key login..."
  ssh -tt -F /dev/null -p 23847 -i "${SSH_IDENTITY_FILE}" -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes "kristian@${VPS_HOST}" "su --login --command='bash ${RESUME_DIR}/steps/07-resume-after-ssh-lockdown.sh ${VPS_DOMAIN} ${CERT_EMAIL}'"

  echo "Verifying the services through key-based SSH..."
  verify_remote
  ssh -F /dev/null -p 23847 -i "${SSH_IDENTITY_FILE}" -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes "kristian@${VPS_HOST}" "rm -rf -- '${RESUME_DIR}'"
  echo "Setup resumed successfully."
  echo "Remember to add Secrets.js to /home/kristian/game-engine before running npm run dev."
  exit 0
fi

if ! command -v sshpass >/dev/null 2>&1; then
  echo "sshpass is missing on this PC; install it locally to continue." >&2
  echo "Debian, Ubuntu, or WSL: sudo apt update && sudo apt install sshpass" >&2
  echo "macOS with Homebrew: brew install sshpass" >&2
  echo "Then rerun init.sh. Set VPS_ROOT_PASSWORD to skip the one-time password prompt." >&2
  exit 1
fi

# Temporary sudo password for kristian; SSH password authentication remains disabled.
KRISTIAN_PASSWORD=mk
ROOT_PASSWORD=${VPS_ROOT_PASSWORD:-}
unset VPS_ROOT_PASSWORD
if [[ -z ${ROOT_PASSWORD} ]]; then
  read -r -s -p "Root SSH password (entered once): " ROOT_PASSWORD
  printf '\n'
fi
if [[ -z ${ROOT_PASSWORD} ]]; then
  echo "A root SSH password is required." >&2
  exit 1
fi

clear_root_password() {
  ROOT_PASSWORD=
  KRISTIAN_PASSWORD=
  unset ROOT_PASSWORD VPS_ROOT_PASSWORD KRISTIAN_PASSWORD
}
trap clear_root_password EXIT

root_ssh() {
  SSHPASS=${ROOT_PASSWORD} sshpass -e ssh -F /dev/null \
    -o PreferredAuthentications=password,keyboard-interactive \
    -o PubkeyAuthentication=no \
    -o StrictHostKeyChecking=accept-new \
    "$@"
}

root_scp() {
  SSHPASS=${ROOT_PASSWORD} sshpass -e scp -F /dev/null \
    -o PreferredAuthentications=password,keyboard-interactive \
    -o PubkeyAuthentication=no \
    -o StrictHostKeyChecking=accept-new \
    "$@"
}

echo "Checking that ${VPS_DOMAIN} points to this Debian/Ubuntu VPS..."
root_ssh "root@${VPS_HOST}" "bash -s -- '${VPS_HOST}' '${VPS_DOMAIN}'" <<'PREFLIGHT'
set -euo pipefail
TARGET_HOST=$1
VPS_DOMAIN=$2
. /etc/os-release
case ${ID} in
  debian|ubuntu) ;;
  *) echo "Unsupported VPS operating system: ${ID:-unknown}. Debian or Ubuntu is required." >&2; exit 1 ;;
esac
mapfile -t TARGET_IPS < <(getent ahostsv4 "${TARGET_HOST}" | awk '{print $1}' | sort -u)
mapfile -t DOMAIN_IPS < <(getent ahostsv4 "${VPS_DOMAIN}" | awk '{print $1}' | sort -u)
if ((${#DOMAIN_IPS[@]} == 0)); then
  echo "${VPS_DOMAIN} does not currently resolve to an IPv4 address." >&2
  exit 1
fi
for TARGET_IP in "${TARGET_IPS[@]}"; do
  for DOMAIN_IP in "${DOMAIN_IPS[@]}"; do
    if [[ ${TARGET_IP} == "${DOMAIN_IP}" ]]; then
      echo "OS: ${PRETTY_NAME}; ${VPS_DOMAIN} resolves to this VPS (${TARGET_IP})."
      exit 0
    fi
  done
done
echo "${VPS_DOMAIN} does not resolve to this VPS. VPS: ${TARGET_IPS[*]:-unresolved}; domain: ${DOMAIN_IPS[*]}" >&2
exit 1
PREFLIGHT

echo "Copying setup scripts to root@${VPS_HOST}..."
root_ssh "root@${VPS_HOST}" "mkdir -p '${REMOTE_DIR}'"
root_scp -r "${SCRIPT_DIR}/steps" "root@${VPS_HOST}:${REMOTE_DIR}/"

echo "Bootstrapping the VPS as root..."
root_ssh "root@${VPS_HOST}" "chmod -R a+rX '${REMOTE_DIR}' && bash '${REMOTE_DIR}/steps/00-bootstrap.sh'"

echo "Adding this machine's SSH key for kristian..."
root_scp "${SSH_PUBLIC_KEY_FILE}" "root@${VPS_HOST}:${REMOTE_DIR}/client.pub"
root_ssh "root@${VPS_HOST}" "grep -qxF -f '${REMOTE_DIR}/client.pub' /home/kristian/.ssh/authorized_keys || cat '${REMOTE_DIR}/client.pub' >> /home/kristian/.ssh/authorized_keys; chown kristian:kristian /home/kristian/.ssh/authorized_keys; chmod 600 /home/kristian/.ssh/authorized_keys"

echo "Checking key-based SSH access as kristian..."
ssh -F /dev/null -i "${SSH_IDENTITY_FILE}" -o IdentitiesOnly=yes -o BatchMode=yes -o PreferredAuthentications=publickey -o PasswordAuthentication=no "kristian@${VPS_HOST}" true

echo "Configuring the app and server as root..."

echo "Setting the temporary sudo password for kristian after SSH password login is disabled..."
root_ssh "root@${VPS_HOST}" "bash -s -- '${REMOTE_DIR}/steps' '${VPS_DOMAIN}' '${CERT_EMAIL}' '${REMOTE_DIR}'" <<REMOTE
set -euo pipefail
STEP_DIR=\$1
VPS_DOMAIN=\$2
CERT_EMAIL=\$3
SETUP_DIR=\$4

bash "\${STEP_DIR}/04-node-app.sh"
bash "\${STEP_DIR}/05-nginx-tls.sh" "\${VPS_DOMAIN}" "\${CERT_EMAIL}"
bash "\${STEP_DIR}/06-systemd.sh"
bash "\${STEP_DIR}/02-user-ssh.sh"
printf '%s\n' 'kristian:${KRISTIAN_PASSWORD}' | chpasswd
bash "\${STEP_DIR}/03-ufw.sh"
rm -rf -- "\${SETUP_DIR}"
REMOTE

clear_root_password

echo "Verifying the services through key-based SSH..."
verify_remote
echo "Setup complete. Reconnect with: ssh -p 23847 kristian@${VPS_HOST}"
echo "Remember to add Secrets.js to /home/kristian/game-engine before running npm run dev."
