# Backend (Express + TypeScript)

## Folder structure

- `src/config` - environment and MySQL configuration
- `src/routes` - route definitions
- `src/controllers` - request handlers
- `src/services` - business logic
- `src/middlewares` - shared middleware handlers
- `src/index.ts` - server bootstrap
- `src/app.ts` - app setup (cors, rate limit, json parser, routes)

## Setup

1. Copy `.env.example` to `.env`
2. Fill in your MySQL credentials
3. Run:

```bash
npm install
npm run dev
```

## Starter endpoints

- `GET /` basic backend info
- `GET /api` API welcome payload
- `GET /api/health` health check
