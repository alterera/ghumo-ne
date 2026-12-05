# Deployment

| Part | Where | How |
|---|---|---|
| Frontend (`frontend/`) | Vercel — `ghumone.com`, `www.ghumone.com` | Vercel Git integration (Root Directory = `frontend`) |
| API (`backend/`) | Our Linux server — `api.ghumone.com` | GitHub Actions → SSH → PM2, see below |
| Database | PostgreSQL on the same server | Migrations run automatically on every API deploy |

## How an API deploy works

```
git push main (backend/** changed)
  └─ GitHub Actions  .github/workflows/api.yml
       build on the runner (npm ci + nest build) → tar → scp → backend/deploy/scripts/release.sh
         unpack to releases/<time>-<sha> → reuse node_modules if package-lock is unchanged (else npm ci)
         → prisma migrate deploy → switch `current` symlink → pm2 reload → health check
         → (roll back the code on failure)
```

Server layout:

```
/var/www/ghumo-northeast/api/
├── current -> releases/20261205101500-a1b2c3d   live code (PM2 runs from here)
├── releases/                                      last 5 releases
├── incoming/                                      uploaded archives (temporary)
└── shared/
    ├── .env                                       production secrets (create once, never in git)
    ├── uploads/                                   admin-uploaded images, served by Nginx
    └── logs/                                      PM2 logs
```

Pushes that do not touch `backend/` do not deploy the API. Lint and tests are not part of the deploy
(to keep it fast): run them locally before pushing (see CONTRIBUTING.md).

---

## One-time server setup

The app runs as the **`ubuntu`** user: it owns `/var/www/ghumo-northeast`, runs PM2 and receives
deploys over SSH. Run the commands below as `ubuntu` (use `sudo` only where shown).

### 1. Runtime

```bash
node -v            # v24.x on the server (v22.12+ is the minimum); nvm or NodeSource both work
npm install -g pm2
pm2 startup        # run the sudo command it prints, so the ubuntu user's PM2 restarts on reboot
```

### 2. Database

```bash
sudo -u postgres psql
```
```sql
CREATE USER ghumone WITH PASSWORD '<strong-password>';
CREATE DATABASE ghumo_northeast OWNER ghumone;
\q
```

The API connects via `localhost`; PostgreSQL does not need to accept remote connections.
If port 5432 is open to the internet today, restrict it with `pg_hba.conf` / the firewall.

### 3. Folders and production `.env`

```bash
sudo mkdir -p /var/www/ghumo-northeast
sudo chown -R ubuntu:ubuntu /var/www/ghumo-northeast
mkdir -p /var/www/ghumo-northeast/api/{releases,incoming,shared/uploads,shared/logs}
nano /var/www/ghumo-northeast/api/shared/.env
chmod 600 /var/www/ghumo-northeast/api/shared/.env
```

Start from `backend/.env.example` and set at least:

```dotenv
NODE_ENV=production
PORT=4000
LOG_LEVEL=info
API_PUBLIC_URL=https://api.ghumone.com
CORS_ORIGINS=https://ghumone.com,https://www.ghumone.com
SWAGGER_ENABLED=false

DATABASE_URL=postgresql://ghumone:<password>@localhost:5432/ghumo_northeast

JWT_ACCESS_SECRET=<openssl rand -hex 32>
OTP_HASH_SECRET=<openssl rand -hex 32>

WHATSAPP_ENABLED=true
WHATSAPP_API_BASE_URL=https://api.alterera.net/api/v1
WHATSAPP_API_KEY=<INTERNAL_API_KEY of api.alterera.net>
WHATSAPP_OTP_TEMPLATE_NAME=otp_verification
WHATSAPP_TEMPLATE_LANGUAGE=en

UPLOADS_DIR=/var/www/ghumo-northeast/api/shared/uploads
UPLOADS_PUBLIC_URL=https://api.ghumone.com/uploads
UPLOADS_SERVE_STATIC=false

FRONTEND_REVALIDATE_URL=https://www.ghumone.com/api/revalidate
FRONTEND_REVALIDATE_SECRET=<same value as REVALIDATE_SECRET on Vercel>
```

### 4. Nginx + TLS

DNS: an `A` record `api.ghumone.com → <server IP>`.

```bash
# the file is in the repo at backend/deploy/nginx/api.ghumone.com.conf (copy it to the server first)
sudo cp api.ghumone.com.conf /etc/nginx/sites-available/api.ghumone.com
sudo ln -s /etc/nginx/sites-available/api.ghumone.com /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
sudo certbot --nginx -d api.ghumone.com     # adds HTTPS + redirect, renews automatically
```

Nginx (`www-data`) must be able to read `shared/uploads`; the default `755` folder permissions are enough.

### 5. Deploy key for GitHub Actions

On your own computer (not the server):

```bash
ssh-keygen -t ed25519 -C "github-actions-ghumone-api" -f ghumone_api_deploy -N ""
ssh-copy-id -i ghumone_api_deploy.pub ubuntu@<server-ip>     # or append to /home/ubuntu/.ssh/authorized_keys
```

### 6. GitHub secrets

Repository → **Settings → Secrets and variables → Actions → Repository secrets**:

| Secret | Value |
|---|---|
| `VPS_HOST` | server IP or hostname |
| `VPS_USER` | `ubuntu` |
| `VPS_SSH_KEY` | full contents of the private key `ghumone_api_deploy` |
| `VPS_PORT` | optional, defaults to 22 |

### 7. First deploy and seed

Push to `main` (or **Actions → Deploy API → Run workflow**). After the first successful deploy:

```bash
cd /var/www/ghumo-northeast/api/current
SEED_ADMIN_PHONE=98XXXXXXXX SEED_ADMIN_NAME="Owner" npm run db:seed:prod
curl https://api.ghumone.com/health/ready
```

Seeding is safe to repeat; it never overwrites existing trips or users.

---

## Operations

| Task | Command (on the server) |
|---|---|
| Status / logs | `pm2 status` · `pm2 logs ghumone-api` |
| Manual rollback | `ln -sfn /var/www/ghumo-northeast/api/releases/<older> /var/www/ghumo-northeast/api/current && pm2 reload ghumone-api` |
| Re-run a deploy | GitHub → Actions → Deploy API → Re-run jobs |
| Database backup | `pg_dump -Fc ghumo_northeast > ghumo_$(date +%F).dump` — schedule nightly with cron and copy off the server |

**Migrations are never rolled back automatically.** A failed health check restores the previous
code, so every migration must stay compatible with the previous release
(add columns/tables first, remove old ones in a later deploy). See `CONTRIBUTING.md`.

## Vercel (frontend) settings

- Root Directory: `frontend` · Framework: Next.js
- Environment variables: `NEXT_PUBLIC_SITE_URL=https://www.ghumone.com`,
  `NEXT_PUBLIC_API_URL=https://api.ghumone.com`, `REVALIDATE_SECRET=<same as FRONTEND_REVALIDATE_SECRET>`
- Domains: `www.ghumone.com` (primary) and `ghumone.com` (redirects to www)
