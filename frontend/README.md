# Shar Mal frontend

Mobile-first web app built from the Figma file (React, TypeScript, Vite).

## Run

```bash
npm install
npm run dev
```

Open http://localhost:5173.

## Backend

`/api` is forwarded to `http://localhost:5055`. To change it, copy `.env.example`
to `.env` and edit `API_URL`. Run the backend with `PORT=5055` and
`SHOW_SAMPLE_LISTINGS=true`. If it can't be reached, the app shows sample listings.

## Not working yet

Sign in and sign up (the backend has no accounts). Burmese covers the main
labels only.
