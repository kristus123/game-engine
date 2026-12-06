#!/usr/bin/env bash
# Stage 3: allow the configured SSH port, web traffic, and mediasoup media ports.
set -Eeuo pipefail

# The restricted SSH rule was added before sshd switched ports in stage 2.
ufw default deny incoming
ufw default allow outgoing
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 40000:49999/udp
ufw allow 40000:49999/tcp

# Remove the old port-22 rules left by an earlier run of this setup.
ufw delete allow OpenSSH || true
ufw delete limit OpenSSH || true
ufw --force enable
