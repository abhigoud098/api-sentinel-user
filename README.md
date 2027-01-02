# API Sentinel — Frontend (`api-sentinel-user`)

Web frontend for **API Sentinel**, an API monitoring app for managing monitors, viewing check results and incidents, running AI-assisted incident analysis, configuring email alerts, and updating account settings.

> All scheduled checks, incident detection/recovery, alert emails, and AI analysis run on the NestJS backend (`api-sentinel-server`). This app only reads and displays results.

## Tech Stack

- **Framework:** React 19, TypeScript, Vite 7
- **Routing:** React Router 7
- **Styling & Icons:** Tailwind CSS 4, Lucide React
- **Server & Client State:** TanStack Query 5, Zustand
- **Forms & HTTP:** React Hook Form, Axios (fetch adapter, `httpOnly` cookie sessions)
- **Testing & Docs:** Vitest, Testing Library, Storybook

## Prerequisites

- Node.js 18+ and npm
- Running `api-sentinel-server` backend (with CORS / `APP_WEB_URL` matching your frontend origin, e.g. `http://localhost:5173`)

## Setup

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file from `example.env`:

   ```bash
   cp example.env .env
   ```

3. Set `VITE_API_URL` to your backend API base URL (must be an absolute HTTP/HTTPS URL with the API prefix included only once):

   ```env
   VITE_API_URL=http://localhost:9001/api/v1
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start Vite dev server with HMR |
| `npm run build` | Type-check (`tsc -b`) and build for production into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run ESLint across the repository |
| `npm run test` | Run Vitest (`npx vitest run` for a single CI run) |
| `npm run storybook` | Start Storybook on port 6006 |
| `npm run build-storybook` | Build Storybook static output |

## Main Pages & Features

- **Public & Auth:** Landing (`/`), Login (`/login`), Signup with email verification code (`/signup`), Forgot Password (`/forgot-password`), System Health (`/status`)
- **Dashboard (`/dashboard`):** Summary cards, uptime/response charts, monitors overview, and recent incidents
- **Monitoring (`/monitors`, `/monitors/new`, `/monitors/:id`, `/monitors/:id/edit`):** Create, edit, pause/resume, delete, inspect monitor analytics, and browse check history
- **Incidents (`/incidents`, `/incidents/:id`):** Track open/resolved incidents, failure events, and timelines
- **AI Agent (`/agents`):** Newest-first incident list (8 per page) with on-demand `POST /incidents/:id/analyze`, status badges (`Analyzed`, `Analyzing`, `Not analyzed`, `Failed`), auto-polling while `PENDING`, and `409`/`429`/`503` handling
- **Alerts (`/notifications`):** Manage global email alert settings (`GET`/`PATCH /alert-settings`) and per-monitor `alertsEnabled` toggles; notification timing controls are currently disabled ("Coming soon")
- **Settings (`/settings`):**
  - **Profile:** Edit `firstname`, `lastname`, and `country` via `GET`/`PATCH /users/me` (email is read-only)
  - **Change password:** Update password via `POST /users/me/change-password` with inline backend validation errors *(note: Google-only accounts without a local password currently receive HTTP 500 from this endpoint)*
  - **Preferences:** Time zone, date format, and default monitoring interval — saved in this browser via Zustand persistence (`sentinel-preferences`)

## Project Structure

```text
src/
├── api/          # Axios request wrapper, contracts, and endpoint modules
├── components/   # Reusable Base and Monitoring UI components
├── config/       # Environment validation (VITE_API_URL)
├── constants/    # Routes, navigation items, and monitor constants
├── context/      # Auth context
├── hooks/        # Auth, monitor, and incident TanStack Query hooks
├── interface/    # Shared TypeScript interfaces
├── layout/       # Auth, Dashboard, and Setting layouts
├── lib/          # Axios instance (cookie sessions + single-flight 401 refresh), QueryClient & queryKeys
├── pages/        # Auth, Public, and Private feature pages + tests
├── stores/       # Session, monitor UI, and browser preferences stores
└── utils/        # Error normalization, formatters, and incident helpers
```

## Authentication & Sessions

- Browser requests to the API origin automatically include `credentials: 'include'` and the `X-Sentinel-Session: cookie` header (except `/health` and `/ready`).
- Concurrent `401` responses trigger a single-flight `POST /auth/refresh` before retrying; if refresh fails with `401`, the session is cleared.
- Admin accounts are routed to `/users` and `/profile`; standard users cannot access `/users`.

## Notes

- Run `npx vitest run`, `npm run lint`, and `npm run build` before opening a PR.
- Production builds require `VITE_API_URL` at build time and SPA fallback routing for client-side paths.
