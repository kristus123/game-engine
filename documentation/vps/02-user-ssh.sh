#!/usr/bin/env bash
# Stage 2: create the app user, open the new SSH port, and harden SSH access.
set -Eeuo pipefail
: "${VPS_USER:?Run this through init.sh}"

# Keep the new port reachable before changing sshd's listening port.
ufw limit 23847/tcp

# Reuse an existing account, or create a locked-password account for SSH-key login.
if ! id -u "${VPS_USER}" >/dev/null 2>&1; then
  useradd --create-home --shell /bin/bash --groups sudo "${VPS_USER}"
  passwd --lock "${VPS_USER}"
else
  usermod --append --groups sudo "${VPS_USER}"
fi

VPS_HOME=$(getent passwd "${VPS_USER}" | cut -d: -f6)
install -d -o "${VPS_USER}" -g "${VPS_USER}" -m 700 "${VPS_HOME}/.ssh"
touch "${VPS_HOME}/.ssh/authorized_keys"

# Add the documented keys without removing any keys already on the server.
while IFS= read -r SSH_KEY; do
  grep -qxF "${SSH_KEY}" "${VPS_HOME}/.ssh/authorized_keys" || printf '%s\n' "${SSH_KEY}" >> "${VPS_HOME}/.ssh/authorized_keys"
done <<'AUTHORIZED_KEYS'
ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOERhQy7ruPDHtfITG7ia/4qrF4q7u3T8H6s89nh/qEe krispetter@gmail.com
ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIKPflnfPPJmsEJyV1Zo760mRKvQ4ckMjnRmAXk7SzSH2 mushfiquefarhannabir@gmail.com
AUTHORIZED_KEYS
chown "${VPS_USER}:${VPS_USER}" "${VPS_HOME}/.ssh/authorized_keys"
chmod 600 "${VPS_HOME}/.ssh/authorized_keys"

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
