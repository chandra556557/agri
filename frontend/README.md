# QuantumShield Agri — Frontend

Enterprise-grade Vite + React + TypeScript + Tailwind UI for the FastAPI PQC backend.

## Stack

- React 18 + TypeScript
- Vite 5
- Tailwind CSS 3
- React Router 6
- lucide-react icons

## Getting started

```bash
# 1. install
cd frontend
npm install

# 2. start the FastAPI backend (separate terminal, from repo root)
pip install fastapi uvicorn pycryptodome
uvicorn api.main:app --reload --port 8000

# 3. start the dev server
npm run dev
# → http://localhost:5173
```

The Vite dev server proxies `/scan`, `/pqc/*`, and `/kp/*` to `http://localhost:8000`,
so the React app and FastAPI run side-by-side without CORS gymnastics.

## Pages

| Route        | Page         | Backend endpoints used               |
| ------------ | ------------ | ------------------------------------ |
| `/`          | Dashboard    | `GET /kp/audit`                      |
| `/scanner`   | Scanner      | `POST /scan`                         |
| `/pqc-lab`   | PQC Lab      | `GET /pqc/keygen`, `POST /pqc/encrypt`, `POST /pqc/decrypt` |
| `/signing`   | Signing      | `GET /pqc/sign/keygen`, `POST /pqc/sign`, `POST /pqc/verify` |
| `/audit`     | KP Audit     | `GET /kp/audit`                      |
| `/benchmark` | Benchmark    | `GET /pqc/benchmark`                 |

## Build

```bash
npm run build
# emits dist/ — serve via any static host or behind FastAPI's StaticFiles
```

## Layout

```
frontend/
  src/
    api/                # typed client + types
    components/
      layout/           # AppShell, Sidebar, TopBar
      ui/               # Button, Card, Input, RiskPill, StatCard, etc.
    lib/                # cn() helper
    pages/              # one file per route
    App.tsx             # router
    main.tsx            # entry
    index.css           # Tailwind + base styles
```
