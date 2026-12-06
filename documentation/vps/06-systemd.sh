#!/usr/bin/env bash
# Stage 6: register the backend and automatic redeployment as systemd services.
set -Eeuo pipefail
: "${VPS_USER:?Run this through init.sh}"
: "${APP_DIR:?Run this through init.sh}"

# The login shell loads the Node.js version installed by nvm for this user.
cat > /etc/systemd/system/game-engine.service <<SERVICE
[Unit]
Description=game-engine backend
After=network.target

[Service]
Type=simple
User=${VPS_USER}
WorkingDirectory=${APP_DIR}
ExecStart=/bin/bash -lc 'source "\$HOME/.nvm/nvm.sh" && exec node start.js PRODUCTION'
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
User=${VPS_USER}
WorkingDirectory=${APP_DIR}
ExecStart=${APP_DIR}/prod/redeploy_if_changes.sh
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
SERVICE

# Validate the restricted sudo rule before activating either service.
install -d -m 755 /etc/sudoers.d
cat > /etc/sudoers.d/game-engine-redeploy <<SUDOERS
${VPS_USER} ALL=(root) NOPASSWD: /usr/bin/systemctl restart game-engine.service
SUDOERS
chmod 440 /etc/sudoers.d/game-engine-redeploy
visudo -cf /etc/sudoers.d/game-engine-redeploy

systemctl daemon-reload
systemctl enable --now game-engine.service
systemctl enable --now game-engine-auto-redeploy-if-changes.service
