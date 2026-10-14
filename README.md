# Lumenary Frontend

React/Vite приложение и nginx gateway production-стека Lumenary.

## Стек

- Node.js 22
- React 19, React Router
- TypeScript 5, Vite 6
- nginx 1.27

## Локальный запуск

```powershell
npm ci
npm run dev
```

По умолчанию API доступен по `/api/v1`. Для отдельного локального backend:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

## Команды

| Команда | Назначение |
| --- | --- |
| `npm run dev` | Vite dev server |
| `npm run lint` | TypeScript check |
| `npm run build` | production build в `dist` |
| `npm run preview` | просмотр собранного приложения |

## Production image

```powershell
docker build -t lumenary-frontend:test .
```

Образ собирает React с `VITE_API_BASE_URL=/api/v1`. Runtime nginx:

- раздаёт React и SPA routes;
- проксирует API, Wagtail, static и documents в backend;
- проксирует `/media` в RustFS;
- принимает загрузки до 5 GB;
- обслуживает `/healthz`;
- выбирает HTTP или HTTPS конфигурацию по `ENABLE_HTTPS`.

Runtime variables:

| Переменная | Назначение |
| --- | --- |
| `SITE_HOST` | IP или домен в `server_name` |
| `ENABLE_HTTPS` | выбор HTTP/HTTPS шаблона |
| `AWS_STORAGE_BUCKET_NAME` | bucket для маршрута `/media` |

Сертификаты монтируются в `/etc/letsencrypt`, а ACME webroot — в
`/var/www/certbot`. Получением и продлением сертификатов управляют host scripts
из backend-репозитория.

## API и видео

Относительные media URL разрешаются относительно origin API. Поддерживаются
загруженные и прямые MP4-файлы, а также YouTube и Vimeo embed URL, возвращаемые
backend.

## CI/CD

Push в `main`:

1. выполняет TypeScript check и production build;
2. сохраняет `dist` как artifact;
3. собирает Docker-образ;
4. публикует теги commit SHA и `main` в GHCR.

Frontend не подключается к VPS самостоятельно. Общий стек и команда обновления
находятся в backend-репозитории.
