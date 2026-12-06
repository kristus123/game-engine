#!/usr/bin/env bash

# Stage 6: register the backend and automatic redeployment as systemd services.
set -euo pipefail

# The login shell loads the Node.js version installed by nvm for this user.
cat > /etc/systemd/system/game-engine.service <<SERVICE
[Unit]
Description=game-engine backend
After=network.target

[Service]
Type=simple
User=kristian
WorkingDirectory=/home/kristian/game-engine
ExecStart=/bin/bash -lc 'source "\$HOME/.nvm/nvm.sh" && nvm use default && exec node start.js PRODUCTION'
Restart=always
RestartSec=5
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
SERVICE

# The redeploy script needs permission to restart only the backend service.
cat > /etc/systemd/system/game-engine-auto-redeploy-if-changes.service <<SERVICE
[Unit]
Description=auto redeploy if changes
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=kristian
WorkingDirectory=/home/kristian/game-engine
ExecStart=/home/kristian/game-engine/prod/redeploy_if_changes.sh
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
SERVICE

# Validate the restricted sudo rule before activating either service.
cat > /etc/sudoers.d/game-engine-redeploy <<SUDOERS
kristian ALL=(root) NOPASSWD: /usr/bin/systemctl restart game-engine.service
SUDOERS

chmod 440 /etc/sudoers.d/game-engine-redeploy
visudo -cf /etc/sudoers.d/game-engine-redeploy

systemctl daemon-reload
systemctl enable --now game-engine.service
systemctl enable --now game-engine-auto-redeploy-if-changes.service
systemctl restart game-engine.service
