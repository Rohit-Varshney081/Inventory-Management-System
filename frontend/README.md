# IMS Frontend (Vite + React)

Production-oriented SPA: **React Router**, **Axios**, **MUI**, **React Hook Form**.

## Scripts

- `npm run dev` — Vite dev server (proxies `/api` to backend in `vite.config.js`)
- `npm run build` — production bundle
- `npm run preview` — serve `dist/`

## Source layout (Phase 8)

```text
src/
├── components/     # Shared UI (e.g. PageHeader)
├── hooks/          # Reusable hooks (e.g. useDocumentTitle)
├── layouts/        # App shell (MainLayout + drawer)
├── pages/          # Route-level screens
├── routes/         # Route tree + nav config (keep in sync)
├── services/       # API client (Axios instance + endpoints)
├── theme/          # MUI theme
├── utils/          # Helpers (error parsing)
├── App.jsx         # Mounts route tree
└── main.jsx        # Entry (ThemeProvider, Router)
```

## Env

- `VITE_API_URL` — optional; leave empty in dev to use Vite proxy for `/api`.

## Note on Inventory UI

Phase 8 lists **Dashboard, Products, Customers, Orders** only. The **Inventory** page was removed from navigation and routes; inventory APIs remain available for tooling or a future screen.
