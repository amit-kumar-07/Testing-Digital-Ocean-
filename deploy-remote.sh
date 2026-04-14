#!/bin/bash
set -e
echo "=== Quick Cut Deployment Script ==="

# Step 1: Clone repo
echo "[1/5] Cloning repository..."
cd /root
if [ -d "Quick-Cut" ]; then
  echo "  Repo already exists, pulling latest..."
  cd Quick-Cut && git fetch origin && git checkout main && git pull origin main
else
  git clone -b main https://github.com/iamrahul823/Quick-Cut.git
  cd Quick-Cut
fi
echo "  Done. Files:"
ls -la

# Step 2: Create production env
echo ""
echo "[2/5] Creating .env.production..."
JWT_ACCESS=$(openssl rand -base64 48)
JWT_REFRESH=$(openssl rand -base64 48)
PG_PASS=$(openssl rand -base64 24)

cat > .env.production << ENVEOF
POSTGRES_USER=quickcuts
POSTGRES_PASSWORD=${PG_PASS}
POSTGRES_DB=quickcuts
JWT_ACCESS_SECRET=${JWT_ACCESS}
JWT_REFRESH_SECRET=${JWT_REFRESH}
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d
OTP_LENGTH=6
OTP_EXPIRY_MINUTES=5
API_PORT=3000
API_PREFIX=api/v1
NODE_ENV=production
THROTTLE_TTL=60
THROTTLE_LIMIT=30

# Firebase Admin — base64-encoded service account JSON
# Generate at: Firebase Console → Project Settings → Service Accounts → Generate new private key
# Then: base64 -w0 firebase-service-account.json
FIREBASE_SERVICE_ACCOUNT=
ENVEOF
echo "  .env.production created with generated secrets"

# Step 3: Configure nginx with server IP
echo ""
echo "[3/5] Configuring Nginx..."
SERVER_IP=$(curl -s ifconfig.me)
sed -i "s/YOUR_DOMAIN_OR_IP/${SERVER_IP}/g" nginx/default.conf
echo "  Nginx configured for IP: ${SERVER_IP}"

# Step 4: Build and start
echo ""
echo "[4/5] Building and starting containers (this takes 3-5 minutes)..."
docker compose -f docker-compose.prod.yml up -d --build 2>&1

# Step 5: Wait for API to be ready
echo ""
echo "[5/5] Waiting for API to start..."
for i in $(seq 1 30); do
  if curl -s http://localhost:3000/api/v1/salons > /dev/null 2>&1; then
    echo "  API is running!"
    break
  fi
  echo "  Waiting... ($i/30)"
  sleep 5
done

echo ""
echo "=== Deployment Complete ==="
echo "  API:    http://${SERVER_IP}/api/v1"
echo "  Socket: ws://${SERVER_IP}/queue"
echo ""
docker ps --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
