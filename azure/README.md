# Deploying Kasoti to Azure

## Architecture

```
 Browser ──HTTPS──▶ Azure Static Web Apps        (React frontend, free tier)
    │
    └──HTTPS──▶ Container App: kasoti-backend   (Spring Boot, public)
                     │   │
                     │   ├──▶ Azure Database for PostgreSQL Flexible Server (SSL)
                     │   └──▶ Azure Files share "uploads" (proctoring images)
                     │
                     └──HTTPS (internal only)──▶ Container App: kasoti-ai (Flask + YOLO)

 Images are built in Azure Container Registry, so Docker is not needed locally.
```

## Rough monthly cost (pay-as-you-go)

| Resource | SKU | ≈ USD/month |
|---|---|---|
| Static Web Apps | Free | 0 |
| PostgreSQL Flexible | Burstable B1ms, 32 GB | 15–20 |
| Container App: backend | 1 vCPU / 2 GiB, always 1 replica | 35–45 |
| Container App: AI | 2 vCPU / 4 GiB, always 1 replica | 70–90 |
| Container Registry | Basic | 5 |
| Storage + Log Analytics | low usage | 1–5 |

To save money, set `minReplicas: 0` for `kasoti-ai` (and the backend) in `main.bicep`. Apps then scale to zero when idle, but the first request after a pause will be slow. Azure for Students gives $100 credit.

## First deployment

Prerequisites: [Azure CLI](https://learn.microsoft.com/cli/azure/install-azure-cli), Node 18+, Git Bash (on Windows).

```bash
az login
az account set --subscription "<your subscription>"

# from the repo root, in Git Bash
bash azure/deploy.sh
# optional overrides:
# RESOURCE_GROUP=kasoti-rg LOCATION=centralindia SWA_LOCATION=eastasia bash azure/deploy.sh
```

The script:
1. Creates the resource group and container registry.
2. Builds the backend and AI images in Azure (`az acr build`).
3. Deploys `main.bicep` (database, storage, Container Apps, Static Web App).
4. Builds the frontend against the new backend URL and uploads it.

Secrets (DB password, JWT secret, admin password) are generated once into
`azure/.secrets.env`. That file is git-ignored. **Back it up and never commit it.**

Log in with username **`admin`** and the `ADMIN_PASSWORD` from that file.

Running the script again is safe. It redeploys the current code with a new image tag.

### Email (password reset)

Password reset sends the reset token by email. Add your SMTP settings to
`azure/.secrets.env` and run `./azure/deploy.sh` again:

```bash
MAIL_HOST=smtp.sendgrid.net        # your provider's SMTP host
MAIL_PORT=587                      # STARTTLS
MAIL_USERNAME=apikey
MAIL_PASSWORD=<smtp password or API key>
MAIL_FROM=no-reply@yourdomain.com  # a sender your provider allows
```

`MAIL_PASSWORD` is stored as a Container Apps secret. Without `MAIL_HOST` the app
still runs, but reset emails are not sent and the backend logs a warning at startup.

## Continuous deployment (GitHub Actions)

`.github/workflows/azure-deploy.yml` redeploys only the parts that changed on every push to `main`.

1. Create a service principal scoped to the resource group:
   ```bash
   az ad sp create-for-rbac --name kasoti-github --role contributor \
     --scopes /subscriptions/<sub-id>/resourceGroups/kasoti-rg --sdk-auth
   ```
2. In GitHub → Settings → Secrets and variables → Actions:
   - **Secrets**
     - `AZURE_CREDENTIALS`: the JSON from step 1
     - `SWA_DEPLOYMENT_TOKEN`: `az staticwebapp secrets list -n kasoti-web -g kasoti-rg --query properties.apiKey -o tsv`
   - **Variables**
     - `AZURE_RESOURCE_GROUP`: `kasoti-rg`
     - `ACR_NAME`: from `azure/.secrets.env`
     - `BACKEND_URL`: the backend URL printed by `deploy.sh`

## Operations

```bash
# Live logs
az containerapp logs show -n kasoti-backend -g kasoti-rg --follow
az containerapp logs show -n kasoti-ai -g kasoti-rg --follow

# Connect to the database (add your IP first)
az postgres flexible-server firewall-rule create -g kasoti-rg -n <server> \
  --rule-name me --start-ip-address <your-ip> --end-ip-address <your-ip>

# Tear everything down
az group delete -n kasoti-rg
```

## Custom domain

- **Frontend:** in the Azure portal, open the Static Web App, then Custom domains.
- **Backend:** in the Azure portal, open the Container App, then Custom domains.
- **CORS:** redeploy with `extraCorsOrigins=https://your-domain.com` so the backend accepts requests from the new domain.
