# Lumenary Frontend

Frontend - это видимая часть сайта в браузере. Он забирает данные из backend API и показывает главную, проекты, аренду и контакты.

Локальный адрес frontend:

- http://127.0.0.1:5173/

## Что установить один раз

1. Node.js LTS: https://nodejs.org/
2. Git: https://git-scm.com/downloads

После установки Node.js закройте и заново откройте PowerShell.

## Первый запуск

Сначала запустите backend по инструкции из `backend/README.md`.

Потом откройте PowerShell и выполните:

```powershell
cd D:\work\Lumenary-web\frontend
npm install
npm run dev
```

Откройте сайт в браузере:

```text
http://127.0.0.1:5173/
```

## Обычный запуск

Если `npm install` уже выполнялся раньше:

```powershell
cd D:\work\Lumenary-web\frontend
npm run dev
```

## Backend API

По умолчанию frontend ждёт backend здесь:

```text
http://127.0.0.1:8000/api/v1
```

Если backend запущен на другом адресе, создайте файл `.env` в папке `frontend` и добавьте в него:

```text
VITE_API_BASE_URL=http://127.0.0.1:8000/api/v1
```

For a standalone frontend repository, the production Docker image is built from
the `frontend` directory itself:

```powershell
docker build -t lumenary-frontend:test .
```

После изменения `.env` остановите `npm run dev` сочетанием `Ctrl+C` и запустите снова.

## Проверка перед передачей

```powershell
npm run build
```

Если команда завершилась без красных ошибок, frontend собирается корректно.

## Если что-то не работает

- Если страница открылась, но данные не загрузились, проверьте backend: http://127.0.0.1:8000/api/docs/
- Если PowerShell не видит `npm`, переустановите Node.js LTS и откройте PowerShell заново.
- Если порт `5173` занят, запустите временно так: `npm run dev -- --port 5174`.
- Если после правок ничего не меняется, обновите страницу браузера сочетанием `Ctrl+F5`.

## Production

Docker-образ по умолчанию обращается к API по `/api/v1`, поэтому frontend и
backend можно публиковать на одном домене через Caddy. Push в ветку `main`
собирает образ, публикует его в GHCR и обновляет VPS. Нужны GitHub secrets:
`VITE_API_BASE_URL`, `VPS_HOST`, `VPS_USER`, `VPS_SSH_KEY`, `VPS_APP_DIR`,
`APP_DOMAIN`, `GHCR_USERNAME` и `GHCR_TOKEN`.

Для обычного UNIX hosting workflow `Deploy static frontend to UNIX hosting`
можно запустить вручную после добавления `UNIX_SSH_HOST`, `UNIX_SSH_USER`,
`UNIX_SSH_KEY` и `UNIX_DOCUMENT_ROOT`. Он загружает только готовую папку
`dist`; backend требует отдельной поддержки Python/WSGI со стороны хостинга.
Файл `dist/.htaccess` уже содержит rewrite для прямого открытия React-маршрутов
в Apache; на другом веб-сервере потребуется эквивалентный fallback на `index.html`.
