# Shar Mal frontend

React, TypeScript and Vite frontend for Shar Mal. See the [root README](../README.md) for the full feature list, setup, environment variables, API reference, demo accounts, testing and deployment instructions.

```bash
# From the repository root, start the in-memory browsing/account demo:
npm ci --prefix backend
npm ci --prefix frontend
npm run dev

# Or run only Vite against an already running backend:
npm run dev --prefix frontend
npm run build --prefix frontend
```

Configure `API_URL` in `frontend/.env.local` for the local proxy. Production uses the API rewrite in `vercel.json`. Persistent support tickets and rental uploads require the database-backed backend. Google, Gemini and recovery email also require backend provider configuration.
