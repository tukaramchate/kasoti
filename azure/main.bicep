// ============================================================
// Kasoti - Azure infrastructure
//
//   Frontend  -> Azure Static Web Apps (Free)
//   Backend   -> Azure Container Apps (public HTTPS)
//   AI proctor-> Azure Container Apps (internal only)
//   Database  -> Azure Database for PostgreSQL Flexible Server
//   Uploads   -> Azure Files share mounted into the backend
//   Images    -> Azure Container Registry (created by deploy.sh)
// ============================================================

@description('Region for most resources')
param location string = resourceGroup().location

@description('Static Web Apps is only offered in a few regions')
@allowed([ 'westus2', 'centralus', 'eastus2', 'westeurope', 'eastasia' ])
param swaLocation string = 'eastasia'

@description('Short prefix used in every resource name')
param prefix string = 'kasoti'

@description('Name of the existing Azure Container Registry')
param acrName string

@description('Image tag to deploy')
param imageTag string = 'latest'

@description('Max AI proctor replicas. Each replica (2 vCPU, 2 gunicorn workers) serves roughly 10-30 students sending a frame every 5s. Confirm with a load test.')
param aiMaxReplicas int = 5

@description('PostgreSQL admin user name')
param dbAdminUser string = 'kasotiadmin'

@secure()
@description('PostgreSQL admin password')
param dbAdminPassword string

@secure()
@description('Base64 JWT signing secret (>= 64 bytes)')
param jwtSecret string

@secure()
@description('Password for the seeded admin account')
param adminPassword string

@description('Extra CORS origins (comma separated), e.g. a custom domain')
param extraCorsOrigins string = ''

// ---------- Email (password reset). Leave mailHost empty to disable email. ----------
@description('SMTP host, e.g. smtp.sendgrid.net, smtp.gmail.com. Empty = no emails are sent.')
param mailHost string = ''

@description('SMTP port (587 = STARTTLS)')
param mailPort string = '587'

@description('SMTP user name')
param mailUsername string = ''

@secure()
@description('SMTP password or API key')
param mailPassword string = ''

@description('Sender address for emails, e.g. no-reply@yourdomain.com')
param mailFrom string = ''

var mailEnabled = !empty(mailHost)
var mailSecrets = mailEnabled && !empty(mailPassword) ? [
  { name: 'mail-password', value: mailPassword }
] : []
var mailEnv = mailEnabled ? concat([
  { name: 'SPRING_MAIL_HOST', value: mailHost }
  { name: 'SPRING_MAIL_PORT', value: mailPort }
  { name: 'SPRING_MAIL_USERNAME', value: mailUsername }
  { name: 'MAIL_FROM', value: mailFrom }
], empty(mailPassword) ? [] : [
  { name: 'SPRING_MAIL_PASSWORD', secretRef: 'mail-password' }
]) : []

var suffix = uniqueString(resourceGroup().id)
var dbName = 'quiz-app'

// ---------- Registry (existing) ----------
resource acr 'Microsoft.ContainerRegistry/registries@2023-07-01' existing = {
  name: acrName
}

// ---------- Logs ----------
resource logs 'Microsoft.OperationalInsights/workspaces@2022-10-01' = {
  name: '${prefix}-logs'
  location: location
  properties: {
    sku: { name: 'PerGB2018' }
    retentionInDays: 30
  }
}

// ---------- PostgreSQL ----------
resource pg 'Microsoft.DBforPostgreSQL/flexibleServers@2022-12-01' = {
  name: '${prefix}-pg-${suffix}'
  location: location
  sku: {
    name: 'Standard_B1ms'
    tier: 'Burstable'
  }
  properties: {
    version: '15'
    administratorLogin: dbAdminUser
    administratorLoginPassword: dbAdminPassword
    storage: { storageSizeGB: 32 }
    backup: {
      backupRetentionDays: 7
      geoRedundantBackup: 'Disabled'
    }
    highAvailability: { mode: 'Disabled' }
  }
}

resource pgDb 'Microsoft.DBforPostgreSQL/flexibleServers/databases@2022-12-01' = {
  parent: pg
  name: dbName
  properties: {
    charset: 'UTF8'
    collation: 'en_US.utf8'
  }
}

// Allow connections from Azure services (Container Apps outbound IPs)
resource pgFirewall 'Microsoft.DBforPostgreSQL/flexibleServers/firewallRules@2022-12-01' = {
  parent: pg
  name: 'AllowAzureServices'
  properties: {
    startIpAddress: '0.0.0.0'
    endIpAddress: '0.0.0.0'
  }
}

// ---------- Storage for proctoring images ----------
resource storage 'Microsoft.Storage/storageAccounts@2023-01-01' = {
  name: take('${prefix}st${suffix}', 24)
  location: location
  sku: { name: 'Standard_LRS' }
  kind: 'StorageV2'
  properties: {
    minimumTlsVersion: 'TLS1_2'
    allowBlobPublicAccess: false
  }
}

resource fileService 'Microsoft.Storage/storageAccounts/fileServices@2023-01-01' = {
  parent: storage
  name: 'default'
}

resource share 'Microsoft.Storage/storageAccounts/fileServices/shares@2023-01-01' = {
  parent: fileService
  name: 'uploads'
  properties: { shareQuota: 10 }
}

// ---------- Container Apps environment ----------
resource env 'Microsoft.App/managedEnvironments@2023-05-01' = {
  name: '${prefix}-env'
  location: location
  properties: {
    appLogsConfiguration: {
      destination: 'log-analytics'
      logAnalyticsConfiguration: {
        customerId: logs.properties.customerId
        sharedKey: logs.listKeys().primarySharedKey
      }
    }
  }
}

resource envStorage 'Microsoft.App/managedEnvironments/storages@2023-05-01' = {
  parent: env
  name: 'uploads'
  properties: {
    azureFile: {
      accountName: storage.name
      accountKey: storage.listKeys().keys[0].value
      shareName: share.name
      accessMode: 'ReadWrite'
    }
  }
}

var registryConfig = [
  {
    server: acr.properties.loginServer
    username: acr.listCredentials().username
    passwordSecretRef: 'acr-password'
  }
]

// ---------- AI proctor (internal) ----------
resource aiApp 'Microsoft.App/containerApps@2023-05-01' = {
  name: '${prefix}-ai'
  location: location
  properties: {
    managedEnvironmentId: env.id
    configuration: {
      ingress: {
        external: false
        targetPort: 5000
        transport: 'auto'
      }
      secrets: [
        { name: 'acr-password', value: acr.listCredentials().passwords[0].value }
      ]
      registries: registryConfig
    }
    template: {
      containers: [
        {
          name: 'ai-proctor'
          image: '${acr.properties.loginServer}/kasoti-ai:${imageTag}'
          resources: { cpu: json('2.0'), memory: '4Gi' }
          env: [
            // One sync worker per vCPU: inference is CPU-bound
            { name: 'GUNICORN_WORKERS', value: '2' }
          ]
          probes: [
            {
              type: 'Startup'
              httpGet: { path: '/health', port: 5000 }
              initialDelaySeconds: 10
              periodSeconds: 5
              failureThreshold: 24
            }
            {
              type: 'Readiness'
              httpGet: { path: '/health', port: 5000 }
              periodSeconds: 15
            }
            {
              type: 'Liveness'
              httpGet: { path: '/health', port: 5000 }
              initialDelaySeconds: 30
              periodSeconds: 30
            }
          ]
        }
      ]
      scale: {
        minReplicas: 1
        maxReplicas: aiMaxReplicas
        rules: [
          {
            // Default HTTP rule is 10 concurrent requests per replica, far more than
            // 2 workers can process. Scale out before requests queue up.
            name: 'http-concurrency'
            http: { metadata: { concurrentRequests: '4' } }
          }
        ]
      }
    }
  }
}

// ---------- Frontend (Static Web App) ----------
resource swa 'Microsoft.Web/staticSites@2022-09-01' = {
  name: '${prefix}-web'
  location: swaLocation
  sku: { name: 'Free', tier: 'Free' }
  properties: {}
}

var corsOrigins = empty(extraCorsOrigins)
  ? 'https://${swa.properties.defaultHostname}'
  : 'https://${swa.properties.defaultHostname},${extraCorsOrigins}'

// ---------- Backend (public) ----------
resource backendApp 'Microsoft.App/containerApps@2023-05-01' = {
  name: '${prefix}-backend'
  location: location
  dependsOn: [ envStorage, pgDb, pgFirewall ]
  properties: {
    managedEnvironmentId: env.id
    configuration: {
      ingress: {
        external: true
        targetPort: 8080
        transport: 'auto'
        allowInsecure: false
      }
      secrets: concat([
        { name: 'acr-password', value: acr.listCredentials().passwords[0].value }
        { name: 'db-password', value: dbAdminPassword }
        { name: 'jwt-secret', value: jwtSecret }
        { name: 'admin-password', value: adminPassword }
      ], mailSecrets)
      registries: registryConfig
    }
    template: {
      containers: [
        {
          name: 'backend'
          image: '${acr.properties.loginServer}/kasoti-backend:${imageTag}'
          resources: { cpu: json('1.0'), memory: '2Gi' }
          env: concat([
            { name: 'SPRING_PROFILES_ACTIVE', value: 'prod' }
            { name: 'SERVER_PORT', value: '8080' }
            { name: 'DB_URL', value: 'jdbc:postgresql://${pg.properties.fullyQualifiedDomainName}:5432/${dbName}?sslmode=require' }
            { name: 'DB_USER', value: dbAdminUser }
            { name: 'DB_PASSWORD', secretRef: 'db-password' }
            { name: 'JWT_SECRET', secretRef: 'jwt-secret' }
            { name: 'ADMIN_PASSWORD', secretRef: 'admin-password' }
            { name: 'PROCTOR_AI_URL', value: 'https://${aiApp.properties.configuration.ingress.fqdn}' }
            { name: 'CORS_ALLOWED_ORIGINS', value: corsOrigins }
            { name: 'FILE_UPLOAD_DIR', value: '/app/uploads/proctoring' }
          ], mailEnv)
          volumeMounts: [
            { volumeName: 'uploads', mountPath: '/app/uploads' }
          ]
          probes: [
            {
              type: 'Startup'
              httpGet: { path: '/api/health', port: 8080 }
              initialDelaySeconds: 20
              periodSeconds: 10
              failureThreshold: 30
            }
            {
              type: 'Readiness'
              httpGet: { path: '/api/health', port: 8080 }
              periodSeconds: 15
            }
            {
              type: 'Liveness'
              httpGet: { path: '/api/health', port: 8080 }
              periodSeconds: 30
            }
          ]
        }
      ]
      volumes: [
        { name: 'uploads', storageType: 'AzureFile', storageName: envStorage.name }
      ]
      scale: { minReplicas: 1, maxReplicas: 3 }
    }
  }
}

output backendUrl string = 'https://${backendApp.properties.configuration.ingress.fqdn}'
output frontendUrl string = 'https://${swa.properties.defaultHostname}'
output staticWebAppName string = swa.name
output postgresHost string = pg.properties.fullyQualifiedDomainName
