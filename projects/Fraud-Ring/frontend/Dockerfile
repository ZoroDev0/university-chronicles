# syntax=docker/dockerfile:1.7
# Multi-stage production Dockerfile for FRAUD / RING Angular 21 Workstation (Railway-ready)

FROM node:24-alpine AS builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm install --no-audit --no-fund

COPY angular.json tsconfig.json tsconfig.app.json ./
COPY public ./public
COPY src ./src

RUN npm run build

FROM nginx:1.27-alpine AS runtime

# Remove default site config and install envsubst template
RUN rm -f /etc/nginx/conf.d/default.conf
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=builder /app/dist/fraud-ring-web/browser /usr/share/nginx/html

# Default env vars (Railway injects PORT automatically; set BACKEND_URL in Railway service variables)
ENV PORT=8080
ENV BACKEND_URL=http://backend.railway.internal:8080
ENV NGINX_ENVSUBST_FILTER="^(PORT|BACKEND_URL)$"

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/" >/dev/null || exit 1
