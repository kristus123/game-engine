#!/usr/bin/env bash

# Stage 3: configure UFW for SSH, web traffic, and mediasoup media ports.
set -euo pipefail

# The restricted SSH rule was added before sshd switched ports in stage 2.
ufw default deny incoming
ufw default allow outgoing
ufw allow 80/tcp
ufw allow 443/tcp
ufw allow 40000:49999/udp
ufw allow 40000:49999/tcp

ufw --force enable
