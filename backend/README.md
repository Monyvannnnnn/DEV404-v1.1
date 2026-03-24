# DEV404 Backend

This folder contains the Supabase backend for DEV404.

## Local development

Copy `.env.example` to `.env` and set `GEMINI_API_KEY`.

Run the local backend server:

```bash
node ./local-generate-server.mjs
```

The local endpoint is:

```text
http://127.0.0.1:54321/functions/v1/generate-code
```

## Keeping API keys hidden in production

The React frontend only uses public `VITE_` variables.
Private AI keys stay on the server in the Supabase Edge Function at `supabase/functions/generate-code/index.ts`.

## What must stay secret

Do not put private provider keys in any `VITE_` variable.

Keep secrets like `GEMINI_API_KEY` only in Supabase secrets:

```bash
supabase secrets set GEMINI_API_KEY=your_secret_key
```

Then deploy the function:

```bash
supabase functions deploy generate-code
```
