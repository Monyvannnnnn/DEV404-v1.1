# DEV404

This project is now split into two top-level folders:

- `frontend/`: Vite + React app
- `backend/`: Supabase configuration and Edge Functions

## Structure

```text
.
├── frontend
│   ├── src
│   ├── public
│   ├── package.json
│   └── ...
└── backend
    └── supabase
        ├── config.toml
        └── functions
```

## Run locally

```bash
npm run dev
```

This starts:

- the frontend on `http://localhost:8080`
- the local generate backend on `http://127.0.0.1:54321/functions/v1/generate-code`

## Run pieces separately

```bash
npm run dev:frontend
npm run dev:backend
```

See `frontend/README.md` for frontend setup and `backend/README.md` for backend secrets and deployment.
