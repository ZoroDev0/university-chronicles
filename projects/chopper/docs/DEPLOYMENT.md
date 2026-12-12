# Hosting CHOPPER so anyone can use it

Three options, from a temporary demo link to a permanent public site.

| Option | Best for | Cost | Setup time | Public URL |
|---|---|---|---|---|
| **A. Quick tunnel from your laptop** | Class demo or viva, sharing for a few hours | Free | about 2 minutes | `https://<random>.trycloudflare.com` |
| **B. Cloud server with a domain (recommended)** | A permanent site anyone can open | A small VM | about 30 minutes | `https://chopper.yourdomain.com` |
| **C. Cloud server without a domain** | A permanent site without buying a domain | A small VM | about 20 minutes | `http://<server-ip>` |

> CHOPPER is an educational project. Keep the medical disclaimer visible, never collect real patient data, and keep prediction history on its default "no raw inputs" setting.

---

## A. Quick public link from your laptop (Cloudflare Quick Tunnel)

This needs no account, no domain and no open ports. The link stops working when you close the terminal or the laptop sleeps.

1. Start the stack as usual:
   ```bash
   docker compose up -d
   ```
2. Install `cloudflared` once:
   * Windows: `winget install Cloudflare.cloudflared`
   * macOS: `brew install cloudflared`
3. Open a tunnel to the web app:
   ```bash
   cloudflared tunnel --url http://localhost:8081
   ```
4. Copy the `https://….trycloudflare.com` address it prints and share it. Visitors get the full app over HTTPS, including predictions, SHAP and the Gemini explanation. All API calls go through the same nginx entry point, so nothing else needs to be exposed.

---

## B. Permanent deployment on a cloud server with HTTPS (recommended)

### 1. What you need

* A Linux VM from any provider (AWS Lightsail/EC2, Azure, Google Cloud, DigitalOcean, Hetzner, …) with **2 vCPU, 4 GB RAM and 20 GB disk**, running Ubuntu 24.04 LTS. The four containers use about 2.5 GB RAM at rest.
* A domain or sub-domain, such as `chopper.example.com`, whose **DNS A record** points to the VM's public IP.
* The firewall or security group must allow **TCP 22** (SSH), **TCP 80**, **TCP 443** and **UDP 443**. Nothing else needs to be open.
* The project in a Git repository (for example a private GitHub repo) so you can clone it on the server.

### 2. Install Docker on the server

```bash
ssh ubuntu@<server-ip>
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker $USER && newgrp docker
docker compose version          # must print v2.24+ (the prod overlay uses "!reset")
```

### 3. Get the code and configure secrets

```bash
git clone <your-repo-url> chopper && cd chopper
cp .env.example .env
nano .env
```

Fill in at least these values:

```dotenv
CHOPPER_DOMAIN=chopper.example.com     # or :80 for option C
ADMIN_PASSWORD=<long random password>   # protects /api/admin/*
DB_PASSWORD=<long random password>
AI_PROVIDER=gemini                       # or none to use the built-in explanation only
GEMINI_API_KEY=<your Gemini API key>
GEMINI_MODEL=gemini-3.1-flash-lite,gemini-3.6-flash,gemini-3.5-flash
```

The trained artifacts, results, graphs and the Pima dataset are already in `ml-service/`. Nothing is trained on the server.

### 4. Start the production stack

```bash
docker compose -f docker-compose.yml -f deploy/docker-compose.prod.yml up -d --build
docker compose -f docker-compose.yml -f deploy/docker-compose.prod.yml ps
```

* The first build takes about 5–10 minutes. It downloads the Python, Maven and npm dependencies.
* Caddy obtains a Let's Encrypt certificate automatically on the first request. Open `https://chopper.example.com`.
* Only Caddy is published (ports 80/443). PostgreSQL, the ML service and the Spring Boot API are reachable only inside the Docker network.

### 5. Verify

```bash
curl -s https://chopper.example.com/api/system/status
curl -s https://chopper.example.com/api/insights/ai/status
```

Both should report `UP` and the configured AI provider. Then run one prediction in the browser and open the **AI explanation & habits** tab.

### 6. Operate

| Task | Command |
|---|---|
| Logs | `docker compose -f docker-compose.yml -f deploy/docker-compose.prod.yml logs -f backend` |
| Update to a new version | `git pull && docker compose -f docker-compose.yml -f deploy/docker-compose.prod.yml up -d --build` |
| Back up the database | `docker compose exec postgres pg_dump -U chopper chopper > backup_$(date +%F).sql` |
| Re-sync the model catalog | `curl -u admin:$ADMIN_PASSWORD -X POST https://chopper.example.com/api/admin/sync` |
| Stop everything | `docker compose -f docker-compose.yml -f deploy/docker-compose.prod.yml down` (data is kept in volumes) |

---

## C. Cloud server without a domain

Follow option B, but set `CHOPPER_DOMAIN=:80` in `.env`. Caddy then serves plain HTTP on `http://<server-ip>`. There is no HTTPS, so treat it as a demo, and note that browsers only offer "Install app" (PWA) on HTTPS.

---

## Security checklist before sharing the link

- [ ] `ADMIN_PASSWORD` and `DB_PASSWORD` changed from their defaults.
- [ ] `.env` stays on the server only. It is git-ignored; never commit API keys.
- [ ] A Gemini key with a usage quota or budget alert set in Google AI Studio. CHOPPER already limits each client to `AI_REQUESTS_PER_MINUTE` (default 10).
- [ ] `PREDICTION_STORE_INPUTS=false` (default), so raw health inputs are not stored.
- [ ] The disclaimer is visible on every page (built in).
- [ ] VM firewall allows only 22/80/443.

## Troubleshooting

| Symptom | Fix |
|---|---|
| Caddy cannot obtain a certificate | Check that the DNS A record points to the VM and that ports 80/443 are open, then `docker compose logs caddy` |
| AI tab says "built-in explanation" | Check `GEMINI_API_KEY` and `/api/insights/ai/status`. The backend tries every model in `GEMINI_MODEL` in turn; Docker hosts without IPv6 routing are handled by `-Djava.net.preferIPv4Stack=true` |
| Frontend build fails at `npm ci` | The server's network blocked npm; re-run the build. The image only needs npm at build time |
| `!reset` not supported | Upgrade Docker Compose to v2.24 or newer |
