#!/usr/bin/env bash

# VPS provisioning runbook
# ========================
# Run from a fresh Debian/Ubuntu VPS as root:
#   bash init.sh
#
# VPS provider control panel: https://nerdvm.racknerd.com/login.php
# Before starting, point the chosen hostname at this server. The SSH stage
# installs the public keys listed in 02-user-ssh.sh before disabling passwords.
# You need the matching private key on your client machine to log in.
# SSH listens on port 23847 after setup; connect with: ssh -p 23847 USER@HOST
# Each numbered script is one stage of this runbook and can be reviewed below.
set -Eeuo pipefail

if [[ ${EUID} -ne 0 ]]; then
  echo "Run this script as root (for example: sudo bash init.sh)." >&2
  exit 1
fi

SCRIPT_DIR=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)

# Collect the server-specific values once; every stage receives them as env vars.
read -r -p "Linux user [kristian]: " VPS_USER
VPS_USER=${VPS_USER:-kristian}
read -r -p "Public hostname [krispetter.duckdns.org]: " VPS_DOMAIN
VPS_DOMAIN=${VPS_DOMAIN:-krispetter.duckdns.org}
read -r -p "Let's Encrypt email [krispetter@gmail.com]: " CERT_EMAIL
CERT_EMAIL=${CERT_EMAIL:-krispetter@gmail.com}

if [[ ! ${VPS_USER} =~ ^[a-z_][a-z0-9_-]*[$]?$ ]]; then
  echo "Invalid Linux username: ${VPS_USER}" >&2
  exit 1
fi
if [[ ! ${VPS_DOMAIN} =~ ^[A-Za-z0-9.-]+$ ]]; then
  echo "Invalid hostname: ${VPS_DOMAIN}" >&2
  exit 1
fi
if [[ ! ${CERT_EMAIL} =~ ^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$ ]]; then
  echo "Invalid email address: ${CERT_EMAIL}" >&2
  exit 1
fi

echo
echo "Provisioning user=${VPS_USER}, hostname=${VPS_DOMAIN}, certificate email=${CERT_EMAIL}."
echo "Stages: packages → user and SSH → firewall → app → nginx and TLS → systemd."
read -r -p "Continue? [y/N] " CONFIRM
if [[ ! ${CONFIRM} =~ ^[Yy]$ ]]; then
  echo "Cancelled."
  exit 0
fi

VPS_HOME=$(getent passwd "${VPS_USER}" | cut -d: -f6 || true)
VPS_HOME=${VPS_HOME:-/home/${VPS_USER}}
APP_DIR="${VPS_HOME}/game-engine"
export VPS_USER VPS_DOMAIN CERT_EMAIL VPS_HOME APP_DIR

# Execute the stages in order. A failure stops the runbook at that stage.
for stage in \
  01-packages.sh \
  02-user-ssh.sh \
  03-firewall.sh \
  04-node-app.sh \
  05-nginx-tls.sh \
  06-systemd.sh
do
  printf '\n--- %s ---\n' "${stage}"
  bash "${SCRIPT_DIR}/${stage}"
done

echo
echo "Setup complete. Check: systemctl status game-engine game-engine-auto-redeploy-if-changes nginx"
echo "The DNS A/AAAA record for ${VPS_DOMAIN} must point to this server for HTTPS to work."
