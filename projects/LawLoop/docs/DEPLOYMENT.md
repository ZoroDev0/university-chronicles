# Deployment

- Local development (Windows PowerShell): [LOCAL_SETUP.md](LOCAL_SETUP.md)
- Railway: [RAILWAY_DEPLOYMENT.md](RAILWAY_DEPLOYMENT.md)
- Docker Compose (full stack locally): put `SECRET_KEY` in the root `.env`, then run `docker compose up --build`. Open http://localhost:3000. The web container proxies `/api/*` to `http://api:8000`.

The web app uses no `NEXT_PUBLIC_API_URL`. The browser talks only to Next.js, which forwards `/api/*` to `API_INTERNAL_URL`, a server-side value fixed at build time.
