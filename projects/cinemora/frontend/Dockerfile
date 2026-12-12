# ---- Build stage -------------------------------------------------------------------------------------------
FROM node:24-alpine AS build
WORKDIR /src
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY . .
RUN npx ng build --configuration production

# ---- Runtime stage: nginx serves the SPA and proxies the API ----------------------------------------------
FROM nginx:1.27-alpine
ENV BACKEND_URL=http://backend:8080 \
    PORT=80
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /src/dist/frontend/browser /usr/share/nginx/html
EXPOSE 80
ENTRYPOINT ["/bin/sh", "-c"]
CMD ["ns=$(awk '/^nameserver/{print $2; exit}' /etc/resolv.conf); case \"$ns\" in *:*) ns=\"[$ns]\";; esac; export NGINX_RESOLVER=\"${NGINX_RESOLVER:-${ns:-127.0.0.11}}\"; envsubst '${BACKEND_URL} ${NGINX_RESOLVER} ${PORT}' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf && exec nginx -g 'daemon off;'"]
