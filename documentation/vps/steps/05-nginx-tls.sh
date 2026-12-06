#!/usr/bin/env bash

# Stage 5: configure nginx as a reverse proxy and request a TLS certificate.
set -euo pipefail

VPS_DOMAIN=${1:?Pass the VPS domain as the first argument.}
CERT_EMAIL=${2:?Pass the certificate email as the second argument.}

# Forward HTTP and WebSocket traffic to the Node backend on port 3000.
cat > /etc/nginx/sites-available/game-engine <<NGINX_SITE
server {
    listen 80;
    server_name ${VPS_DOMAIN};

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_buffering off;
        proxy_cache off;
        proxy_http_version 1.1;
        proxy_set_header Upgrade \$http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 3600s;
        proxy_send_timeout 3600s;
    }
}
NGINX_SITE

rm -f /etc/nginx/sites-enabled/default
ln -sfn /etc/nginx/sites-available/game-engine /etc/nginx/sites-enabled/game-engine

# Validate and start nginx before asking Let's Encrypt to verify the hostname.
nginx -t
systemctl enable --now nginx

# DNS must already point VPS_DOMAIN to this server for issuance to succeed.
certbot --nginx --non-interactive --agree-tos --email "${CERT_EMAIL}" --no-eff-email -d "${VPS_DOMAIN}"
certbot renew --dry-run
