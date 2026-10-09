# Lumenary Frontend

React/Vite приложение публичного сайта Lumenary. Контент поступает из backend API;
production build представляет собой статический каталог `dist`.

## Стек

- Node.js 22
- React 19, React Router
- TypeScript 5, Vite 6
- nginx в Docker-образе; Apache-compatible `.htaccess` для UNIX hosting

## Локальный запуск

```powershell
cd frontend
npm ci
npm run dev
```

Приложение доступно на <http://127.0.0.1:5173/>. По умолчанию API ожидается по
`/api/v1`. Для отдельного локального backend создайте `.env`:

```dotenv
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

После изменения `.env` перезапустите Vite.

## Команды

| Команда | Назначение |
| --- | --- |
| `npm run dev` | dev server на `127.0.0.1:5173` |
| `npm run lint` | проверка TypeScript без генерации файлов |
| `npm run build` | typecheck и production build в `dist` |
| `npm run preview` | локальная проверка собранного `dist` |

Проверка Docker-образа:

```powershell
docker build -t lumenary-frontend:test .
```

## Интеграция с backend

`VITE_API_BASE_URL` встраивается в приложение во время сборки. При размещении
frontend и backend на одном домене используйте `/api/v1`; при разных доменах
укажите полный HTTPS URL и добавьте домен frontend в backend CORS/CSRF settings.

Относительные media URL разрешаются относительно origin API. Видеокомпоненты
поддерживают загруженные и прямые MP4-файлы, а также embed URL YouTube и Vimeo,
которые возвращает backend.

## Production build

```powershell
npm ci
$env:VITE_API_BASE_URL="https://api.example.com/api/v1"
npm run build
```

На Apache содержимое `dist` загружается в document root; включённый `.htaccess`
направляет неизвестные React routes в `index.html`. Для другого веб-сервера нужен
эквивалентный SPA fallback.

Docker-образ использует nginx и `/api/v1`, поэтому рассчитан на reverse proxy, где
frontend и backend доступны на одном домене.

## CI/CD

`.github/workflows/release.yml` на push в `main` и при ручном запуске:

1. устанавливает зависимости и выполняет production build;
2. сохраняет `dist` как GitHub Actions artifact;
3. собирает Docker-образ с `VITE_API_BASE_URL=/api/v1`;
4. публикует образ в GHCR с тегами commit SHA и `main`.

Публикация использует встроенный `GITHUB_TOKEN`. VPS secrets и отдельный GHCR PAT
не требуются.

### UNIX hosting

Workflow `Deploy static frontend to UNIX hosting` запускается вручную и использует
GitHub Environment `production`. В нём должны быть secrets:

| Secret | Значение |
| --- | --- |
| `VITE_API_BASE_URL` | Production URL API, включая `/api/v1` |
| `UNIX_SSH_HOST` | SSH hostname |
| `UNIX_SSH_USER` | SSH user |
| `UNIX_SSH_KEY` | Приватный SSH key |
| `UNIX_DOCUMENT_ROOT` | Абсолютный путь document root |

Workflow проверяет наличие всех значений, собирает `dist` и копирует его по SCP.
Backend этим workflow не разворачивается.
