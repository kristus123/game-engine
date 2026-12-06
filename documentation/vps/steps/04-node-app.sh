#!/usr/bin/env bash

# Stage 4: install Node.js and project dependencies.
set -euo pipefail

if [[ ! -r /home/kristian/game-engine/Secrets.js ]]; then
  echo "Missing Secrets.js in /home/kristian/game-engine; copy the local ignored file before setup." >&2
  exit 1
fi

# Install nvm in the app user's home directory. Node.js is installed below so
# the production setup only selects an LTS release.
cd /home/kristian/game-engine
if command -v runuser >/dev/null 2>&1; then
  RUNUSER=$(command -v runuser)
elif [[ -x /usr/sbin/runuser ]]; then
  RUNUSER=/usr/sbin/runuser
elif [[ -x /sbin/runuser ]]; then
  RUNUSER=/sbin/runuser
else
  echo "runuser is required to install Node.js as kristian." >&2
  exit 1
fi
"${RUNUSER}" -u kristian -- bash -lc 'curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash && source "$HOME/.nvm/nvm.sh"'

# 00-bootstrap.sh already cloned the repository.
"${RUNUSER}" -u kristian -- bash -lc 'source "$HOME/.nvm/nvm.sh" && nvm install --lts && nvm alias default "$(nvm current)" && nvm use default && cd /home/kristian/game-engine && npm install'
