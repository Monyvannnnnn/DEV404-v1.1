<p align="center">
  <img src="./public/dev404-logo.svg" alt="DEV404 AI logo" width="420" />
</p>

<h1 align="center">DEV404 Frontend</h1>

<p align="center">
  Creative Code Lab for AI-assisted UI generation
</p>

## Frontend env setup

Copy `.env.example` to `.env` and fill in your public Supabase values.

These values are safe to expose in the browser:

- `VITE_SUPABASE_PROJECT_ID`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_URL`

## Run locally

```bash
npm install
npm run dev
```

From the project root, `npm run dev` also starts a local backend generate server automatically.

## Important deployment rule

Never call OpenAI, Gemini, Claude, or any paid AI API directly from the frontend with a secret key.
Always send the request from your frontend to your own backend or Edge Function first, then call the AI provider from there.

The backend function for this project now lives at `../backend/supabase/functions/generate-code/index.ts`.
