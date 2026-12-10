# Deployment

| Part | Where | How |
|---|---|---|
| Frontend (`frontend/`) | Vercel — `ghumone.com`, `www.ghumone.com` | Vercel Git integration (Root Directory = `frontend`) |
| API (`backend/`) | Our Linux server — `api.ghumone.com` | GitHub Actions → SSH → PM2, see below |
| Database | PostgreSQL on the same server | Migrations run automatically on every API deploy |
| Media (images) | Cloudflare R2 bucket `ghumo-ne` — `assets.ghumone.com` | Uploaded by the API (admin panel); see [Media on Cloudflare R2](#media-on-cloudflare-r2) |

## How an API deploy works

```
git push main (backend/** changed)
  └─ GitHub Actions  .github/workflows/api.yml
       build on the runner (npm ci + nest build) → tar → scp to /tmp → backend/deploy/scripts/deploy.sh
         unpack → replace dist/, prisma/, deploy/, package*.json in /var/www/ghumo-ne/api
         → npm ci --omit=dev only if package-lock.json changed
         → prisma migrate deploy → pm2 reload → health check (fails the workflow if unhealthy)
```

Server layout (one flat folder):

```
/var/www/ghumo-ne/api/
├── .env              production secrets (create once, never in git, never touched by deploys)
├── dist/             compiled API (PM2 runs dist/main.js)
├── prisma/  deploy/  package.json  package-lock.json  prisma.config.ts
├── node_modules/     production dependencies
└── logs/             PM2 logs
```

There is no automatic rollback. If a deploy fails its health check, the workflow goes red and
prints the PM2 logs: fix and push again, or re-run the workflow on the last good commit
(see Operations).

Pushes that do not touch `backend/` do not deploy the API. Lint and tests are not part of the deploy
(to keep it fast): run them locally before pushing (see CONTRIBUTING.md).

---

## One-time server setup

The app runs as the **`ubuntu`** user: it owns `/var/www/ghumo-ne`, runs PM2 and receives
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
sudo mkdir -p /var/www/ghumo-ne
sudo chown -R ubuntu:ubuntu /var/www/ghumo-ne
mkdir -p /var/www/ghumo-ne/api/logs
nano /var/www/ghumo-ne/api/.env
chmod 600 /var/www/ghumo-ne/api/.env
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

STORAGE_DRIVER=r2
R2_ENDPOINT=https://<account-id>.r2.cloudflarestorage.com
R2_ACCESS_KEY_ID=<from the R2 API token>
R2_SECRET_ACCESS_KEY=<from the R2 API token>
R2_BUCKET=ghumo-ne
R2_PUBLIC_BASE_URL=https://assets.ghumone.com

FRONTEND_REVALIDATE_URL=https://www.ghumone.com/api/revalidate
FRONTEND_REVALIDATE_SECRET=<same value as REVALIDATE_SECRET on Vercel>

# Same value as INTERNAL_API_SECRET on Vercel: rate limits then apply per visitor, not per Vercel server
INTERNAL_API_SECRET=<openssl rand -hex 32>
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
cd /var/www/ghumo-ne/api
SEED_ADMIN_PHONE=98XXXXXXXX SEED_ADMIN_NAME="Owner" npm run db:seed:prod
curl https://api.ghumone.com/health/ready
```

Seeding is safe to repeat; it never overwrites existing trips or users.

---

## Operations

| Task | Command (on the server) |
|---|---|
| Status / logs | `pm2 status` · `pm2 logs ghumone-api` |
| Re-run a deploy | GitHub → Actions → Deploy API → Re-run jobs |
| Roll back | GitHub → Actions → open the last good **Deploy API** run → Re-run jobs (redeploys that commit), or `git revert` and push |
| Database backup | `pg_dump -Fc ghumo_northeast > ghumo_$(date +%F).dump` — schedule nightly with cron and copy off the server |

**Migrations are never rolled back.** Redeploying an older commit keeps the newer database schema,
so every migration must stay compatible with the previous release
(add columns/tables first, remove old ones in a later deploy). See `CONTRIBUTING.md`.

## Vercel (frontend) settings

- Root Directory: `frontend` · Framework: Next.js
- Environment variables: `NEXT_PUBLIC_SITE_URL=https://www.ghumone.com`,
  `NEXT_PUBLIC_API_URL=https://api.ghumone.com`, `NEXT_PUBLIC_ASSETS_URL=https://assets.ghumone.com`,
  `REVALIDATE_SECRET=<same as FRONTEND_REVALIDATE_SECRET>`,
  `INTERNAL_API_SECRET=<same as INTERNAL_API_SECRET in the API .env>` (server-only, never `NEXT_PUBLIC_`)
- Domains: `www.ghumone.com` (primary) and `ghumone.com` (redirects to www)

## Media on Cloudflare R2

Admin uploads go browser → Next.js Server Action → API → R2 (`PutObject`). The browser never talks
to R2 and no R2 credential leaves the API server. Objects are keyed `uploads/YYYY/MM/<uuid>.<ext>`,
stored with `Cache-Control: public, max-age=31536000, immutable`, and the database stores the full
public URL (`https://assets.ghumone.com/uploads/...`). Site photos we manage ourselves live under
`site/` and are referenced with `assetUrl()` (`frontend/lib/assets.ts`).

Local development uses `STORAGE_DRIVER=local` (disk + `UPLOADS_SERVE_STATIC=true`), so no Cloudflare
credentials are needed. To test R2 locally, use a separate dev bucket and token — never production keys.

### One-time Cloudflare setup

1. **R2 → `ghumo-ne` → Settings → Custom Domains → Connect domain** → `assets.ghumone.com`
   (the `ghumone.com` zone must be on Cloudflare). Keep the **r2.dev public URL disabled**: the bucket
   stays private apart from this read-only domain.
2. **R2 → Manage API tokens → Create API token**: permission **Object Read & Write**, applied to
   **specific bucket `ghumo-ne` only**. Copy the Access Key ID, Secret Access Key and the S3 endpoint
   (`https://<account-id>.r2.cloudflarestorage.com`) into the server `.env` (see step 3 above).
3. Upload the home-page hero photo in the bucket browser as **`site/hero.jpg`** (exact path, lowercase).
   The original file was removed from the repo; recover it with
   `git show 6e31047:frontend/public/hero.jpg > hero.jpg`, or upload any new landscape photo (≥1920px wide).

### Moving images from the old disk folder (once)

```bash
cd /var/www/ghumo-ne/api
UPLOADS_DIR=/var/www/ghumo-northeast/api/shared/uploads npm run storage:migrate-uploads -- --dry-run
UPLOADS_DIR=/var/www/ghumo-northeast/api/shared/uploads npm run storage:migrate-uploads
```

It copies every image to `uploads/<same path>` in R2 (skipping ones already there) and rewrites
`destinations.image_url` / `trip_images.url` from `https://api.ghumone.com/uploads/` to the R2 domain.
Safe to re-run.
