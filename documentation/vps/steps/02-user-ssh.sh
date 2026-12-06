#!/usr/bin/env bash

# Phase 2 stage: switch to key-only SSH on the new port after the user verified access.
set -euo pipefail

# Keep the new port reachable before changing sshd's listening port.
ufw limit 23847/tcp

# Install SSH hardening only after the allowed keys are in place; validate before reload.
cat > /etc/ssh/sshd_config.d/99-game-engine.conf <<'SSH_CONFIG'
Port 23847
PermitRootLogin no
PasswordAuthentication no
PubkeyAuthentication yes
AuthorizedKeysFile .ssh/authorized_keys
MaxAuthTries 3
MaxSessions 2
LoginGraceTime 60
ClientAliveInterval 300
ClientAliveCountMax 1
# Modern OpenSSH supports SSH protocol 2 only; the Protocol directive is obsolete.
SSH_CONFIG

sshd -t

if systemctl is-active --quiet ssh; then
  systemctl reload ssh
elif systemctl is-active --quiet sshd; then
  systemctl reload sshd
else
  echo "SSH service is not active; inspect sshd before continuing." >&2
  exit 1
fi
