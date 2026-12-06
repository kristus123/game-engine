#!/usr/bin/env bash
# Run remotely as root from the local init.sh script.
set -euo pipefail

if [[ ${EUID} -ne 0 ]]; then
  echo "The remote bootstrap must run as root." >&2
  exit 1
fi

echo "Installing base packages..."
SCRIPT_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
bash "${SCRIPT_DIR}/01-packages.sh"

if ! id -u kristian >/dev/null 2>&1; then
  useradd --create-home --shell /bin/bash --groups sudo kristian
  passwd --lock kristian
else
  usermod --append --groups sudo kristian
fi
install -d -o kristian -g kristian -m 700 /home/kristian/.ssh

# Only the existing, explicitly approved public keys may log in as this user.
cat > /home/kristian/.ssh/authorized_keys <<'AUTHORIZED_KEYS'
ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOERhQy7ruPDHtfITG7ia/4qrF4q7u3T8H6s89nh/qEe krispetter@gmail.com
ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIKPflnfPPJmsEJyV1Zo760mRKvQ4ckMjnRmAXk7SzSH2 mushfiquefarhannabir@gmail.com
AUTHORIZED_KEYS

chown kristian:kristian /home/kristian/.ssh/authorized_keys
chmod 600 /home/kristian/.ssh/authorized_keys

APP_REPO=/home/kristian/game-engine

if [[ -d ${APP_REPO}/.git ]]; then
  echo "Repository already exists at ${APP_REPO}; keeping the existing checkout."
elif [[ -e ${APP_REPO} ]]; then
  echo "${APP_REPO} exists but is not a Git checkout; refusing to overwrite it." >&2
  exit 1
else
  runuser -u kristian -- git clone \
    https://github.com/kristus123/game-engine.git \
    "${APP_REPO}"
fi

echo "Repository is ready at ${APP_REPO}."
echo "User and repository bootstrapped."
