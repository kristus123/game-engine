#!/usr/bin/env bash
# Stage 4: install Node.js for the app user, then clone and install the project.
set -Eeuo pipefail
: "${VPS_USER:?Run this through init.sh}"
: "${APP_DIR:?Run this through init.sh}"

# Install nvm and the current Node.js release in the app user's home directory.
runuser -u "${VPS_USER}" -- bash -lc 'curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash'
runuser -u "${VPS_USER}" -- bash -lc 'source "$HOME/.nvm/nvm.sh" && nvm install node && nvm alias default node'

# Keep an existing checkout; otherwise create it from the public GitHub repository.
if [[ ! -d ${APP_DIR}/.git ]]; then
  runuser -u "${VPS_USER}" -- git clone https://github.com/kristus123/game-engine.git "${APP_DIR}"
fi

# Install production and development dependencies required by the production build.
runuser -u "${VPS_USER}" -- bash -lc "cd '${APP_DIR}' && npm install"
