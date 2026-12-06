#!/usr/bin/env bash
# Stage 1: update Debian/Ubuntu and install the server packages used below.
set -Eeuo pipefail

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get upgrade -y
apt-get install -y \
  ca-certificates \
  certbot \
  curl \
  ffmpeg \
  git \
  htop \
  nginx \
  openssh-server \
  python3-certbot-nginx \
  ufw
