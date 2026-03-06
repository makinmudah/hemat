#!/usr/bin/env bash
set -euo pipefail

DEPLOY_DIR="/var/www/hemat"
REPO_URL="https://github.com/makinmudah/hemat.git"  # Update with actual repo URL
DOMAIN="hemat.makinmudah.com"

GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

log()  { echo -e "${GREEN}[deploy]${NC} $1"; }
warn() { echo -e "${YELLOW}[warn]${NC} $1"; }
err()  { echo -e "${RED}[error]${NC} $1"; }

# ── Health check with retries ─────────────────────────────────────────────
health_check() {
    local retries=5
    local wait=2
    for i in $(seq 1 $retries); do
        if curl -sf http://127.0.0.1:3000/health > /dev/null 2>&1; then
            log "Health check passed!"
            return 0
        fi
        warn "Health check attempt $i/$retries failed, waiting ${wait}s..."
        sleep $wait
    done
    err "Health check failed after $retries attempts!"
    err "Check logs: sudo journalctl -u hemat-api -n 50"
    exit 1
}

# ── First-time setup ──────────────────────────────────────────────────────
setup() {
    log "Running first-time setup..."

    # Check prerequisites
    local missing=()
    command -v nginx   >/dev/null 2>&1 || missing+=("nginx")
    command -v certbot >/dev/null 2>&1 || missing+=("certbot")
    command -v node    >/dev/null 2>&1 || missing+=("nodejs")
    command -v git     >/dev/null 2>&1 || missing+=("git")

    if [ ${#missing[@]} -gt 0 ]; then
        err "Missing prerequisites: ${missing[*]}"
        echo "Install with: sudo apt install ${missing[*]}"
        exit 1
    fi

    # Check Node version
    NODE_MAJOR=$(node -v | cut -d. -f1 | tr -d 'v')
    if [ "$NODE_MAJOR" -lt 22 ]; then
        err "Node.js v22+ required (found $(node -v))"
        exit 1
    fi

    log "Prerequisites OK: nginx, certbot, node $(node -v), git"

    # Clone repo
    if [ ! -d "$DEPLOY_DIR" ]; then
        log "Cloning repository to $DEPLOY_DIR..."
        sudo mkdir -p "$DEPLOY_DIR"
        sudo chown "$(whoami):$(whoami)" "$DEPLOY_DIR"
        git clone "$REPO_URL" "$DEPLOY_DIR"
    else
        warn "$DEPLOY_DIR already exists, skipping clone"
    fi

    # Copy env template
    if [ ! -f "$DEPLOY_DIR/hemat-api/.env" ]; then
        log "Copying env template..."
        cp "$DEPLOY_DIR/deploy/env.production.template" "$DEPLOY_DIR/hemat-api/.env"
        chmod 600 "$DEPLOY_DIR/hemat-api/.env"
        warn "IMPORTANT: Edit $DEPLOY_DIR/hemat-api/.env with your production values!"
        warn "Press Enter when done editing..."
        read -r
    else
        warn ".env already exists, skipping copy"
    fi

    # Install nginx config
    log "Installing nginx site config..."
    sudo cp "$DEPLOY_DIR/deploy/nginx/$DOMAIN.conf" "/etc/nginx/sites-available/$DOMAIN.conf"
    sudo ln -sf "/etc/nginx/sites-available/$DOMAIN.conf" "/etc/nginx/sites-enabled/$DOMAIN.conf"
    sudo nginx -t
    sudo systemctl reload nginx

    # Run certbot
    log "Running certbot for SSL..."
    sudo certbot --nginx -d "$DOMAIN"

    # Install systemd service
    log "Installing systemd service..."
    sudo cp "$DEPLOY_DIR/deploy/systemd/hemat-api.service" /etc/systemd/system/
    sudo systemctl daemon-reload
    sudo systemctl enable hemat-api

    log "Setup complete! Running deploy..."
    deploy
}

# ── Regular deploy ────────────────────────────────────────────────────────
deploy() {
    log "Deploying hemat..."

    cd "$DEPLOY_DIR"

    # Pull latest (fast-forward only to avoid merge conflicts)
    log "Pulling latest code..."
    git pull --ff-only

    # Build frontend
    log "Building frontend..."
    cd hemat
    npm ci
    npx vite build
    cd ..

    # Install all API dependencies (including dev for sequelize-cli)
    log "Installing API dependencies..."
    cd hemat-api
    npm ci

    # Run migrations using local sequelize-cli
    log "Running database migrations..."
    ./node_modules/.bin/sequelize db:migrate

    # Prune dev dependencies for production
    log "Pruning dev dependencies..."
    npm prune --omit=dev

    cd ..

    # Restart API
    log "Restarting hemat-api service..."
    sudo systemctl restart hemat-api

    # Verify with retries
    health_check

    echo ""
    log "========================================="
    log "  Deployment complete!"
    log "  https://$DOMAIN"
    log "========================================="
    echo ""
    log "Service status:"
    sudo systemctl status hemat-api --no-pager -l | head -5
}

# ── Entry point ───────────────────────────────────────────────────────────
case "${1:-}" in
    --setup)
        setup
        ;;
    *)
        deploy
        ;;
esac
