FROM node:22-alpine AS build

WORKDIR /app/frontend

COPY package*.json ./
RUN npm ci

COPY . .

ARG VITE_API_BASE_URL=/api/v1
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build

FROM nginx:1.27-alpine

ENV NGINX_ENVSUBST_FILTER="^(SITE_HOST|AWS_STORAGE_BUCKET_NAME)$"

COPY nginx/http.conf.template /etc/nginx/source-templates/http.conf.template
COPY nginx/https.conf.template /etc/nginx/source-templates/https.conf.template
COPY nginx/15-select-config.sh /docker-entrypoint.d/15-select-config.sh
COPY --from=build /app/frontend/dist /usr/share/nginx/html
RUN chmod +x /docker-entrypoint.d/15-select-config.sh

EXPOSE 80 443
