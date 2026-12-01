#!/usr/bin/env bash
# ============================================================
# Kasoti - one-shot Azure deployment
#
# Prereqs: Azure CLI (az login done), Node 18+, bash, openssl
# Usage:   ./azure/deploy.sh
# Override defaults with env vars, e.g.:
#   RESOURCE_GROUP=kasoti-rg LOCATION=centralindia ./azure/deploy.sh
#
# Secrets are generated on the first run and kept in
# azure/.secrets.env (git-ignored). Reused on later runs.
# ============================================================
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

RESOURCE_GROUP="${RESOURCE_GROUP:-kasoti-rg}"
LOCATION="${LOCATION:-centralindia}"
SWA_LOCATION="${SWA_LOCATION:-eastasia}"
IMAGE_TAG="${IMAGE_TAG:-$(git rev-parse --short HEAD 2>/dev/null || date +%s)}"
SECRETS_FILE="azure/.secrets.env"

echo "==> Registering resource providers (first run only takes a minute)"
for ns in Microsoft.App Microsoft.OperationalInsights Microsoft.ContainerRegistry \
          Microsoft.DBforPostgreSQL Microsoft.Storage Microsoft.Web; do
  az provider register --namespace "$ns" --only-show-errors >/dev/null
done

echo "==> Resource group: $RESOURCE_GROUP ($LOCATION)"
az group create -n "$RESOURCE_GROUP" -l "$LOCATION" --only-show-errors >/dev/null

# ---------- secrets ----------
if [[ ! -f "$SECRETS_FILE" ]]; then
  echo "==> Generating secrets into $SECRETS_FILE"
  SUFFIX="$(openssl rand -hex 3)"
  cat > "$SECRETS_FILE" <<EOF
ACR_NAME=kasotiacr${SUFFIX}
DB_PASSWORD=Kq$(openssl rand -hex 16)!
JWT_SECRET=$(openssl rand -base64 64 | tr -d '\n')
ADMIN_PASSWORD=Adm$(openssl rand -hex 8)!
EOF
fi
# shellcheck disable=SC1090
source "$SECRETS_FILE"

# ---------- registry + images ----------
echo "==> Container registry: $ACR_NAME"
az acr create -g "$RESOURCE_GROUP" -n "$ACR_NAME" --sku Basic --admin-enabled true \
  --only-show-errors >/dev/null

echo "==> Building backend image in Azure (tag $IMAGE_TAG)"
az acr build -r "$ACR_NAME" -t "kasoti-backend:$IMAGE_TAG" -t kasoti-backend:latest ./backend

echo "==> Building AI proctor image in Azure (tag $IMAGE_TAG) - this one takes a while"
az acr build -r "$ACR_NAME" -t "kasoti-ai:$IMAGE_TAG" -t kasoti-ai:latest ./ai-proctor

# ---------- infrastructure ----------
echo "==> Deploying infrastructure (Bicep) - ~10 min on first run"
OUTPUTS="$(az deployment group create -g "$RESOURCE_GROUP" \
  --template-file azure/main.bicep \
  --parameters acrName="$ACR_NAME" imageTag="$IMAGE_TAG" swaLocation="$SWA_LOCATION" \
               dbAdminPassword="$DB_PASSWORD" jwtSecret="$JWT_SECRET" adminPassword="$ADMIN_PASSWORD" \
  --query properties.outputs -o json)"

BACKEND_URL="$(echo "$OUTPUTS" | node -pe 'JSON.parse(require("fs").readFileSync(0)).backendUrl.value')"
FRONTEND_URL="$(echo "$OUTPUTS" | node -pe 'JSON.parse(require("fs").readFileSync(0)).frontendUrl.value')"
SWA_NAME="$(echo "$OUTPUTS" | node -pe 'JSON.parse(require("fs").readFileSync(0)).staticWebAppName.value')"

# ---------- frontend ----------
echo "==> Building frontend against $BACKEND_URL"
(
  cd frontend
  npm ci
  REACT_APP_API_URL="$BACKEND_URL" npm run build
)

SWA_TOKEN="$(az staticwebapp secrets list -n "$SWA_NAME" -g "$RESOURCE_GROUP" \
  --query properties.apiKey -o tsv)"

echo "==> Uploading frontend to Static Web Apps"
npx --yes @azure/static-web-apps-cli deploy ./frontend/build \
  --deployment-token "$SWA_TOKEN" --env production

cat <<EOF

============================================================
 Deployment complete
   Frontend : $FRONTEND_URL
   Backend  : $BACKEND_URL   (health: $BACKEND_URL/api/health)
   Swagger  : $BACKEND_URL/swagger-ui.html

   Admin login password is ADMIN_PASSWORD in $SECRETS_FILE
   Keep that file safe - it holds all production secrets.
============================================================
EOF
