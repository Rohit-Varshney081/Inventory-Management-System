# Deploy IMS frontend (Vite + React) to Vercel

The UI lives under **`frontend/`**. Point Vercel at that directory so `package.json`, `vite.config.js`, and **`vercel.json`** are at the project root Vercel sees.

## Environment variables

Set these in the Vercel project: **Settings → Environment Variables**.

| Name | Environments | Value | Notes |
|------|----------------|-------|--------|
| **`VITE_API_URL`** | Production, Preview, Development | Your API **origin** only, no path suffix | Example: `https://ims-backend.onrender.com`. **No trailing slash.** Must match what the browser can call (HTTPS in production). |
| *(optional)* **`VITE_*`** | As needed | — | Only variables prefixed with **`VITE_`** are exposed to client code. |

**Important:** `VITE_API_URL` is **baked in at build time**. Changing it in Vercel requires a **new deployment** (rebuild).

**Local dev:** use `frontend/.env` / `.env.local` (see `frontend/.env.example`). Leave `VITE_API_URL` empty to use the Vite dev proxy to `http://127.0.0.1:8000` for `/api` (see `vite.config.js`).

## Backend CORS

Your FastAPI **`CORS_ORIGINS`** must include every Vercel origin the browser uses, for example:

- Production: `https://your-app.vercel.app`
- Preview: `https://your-app-git-branch-team.vercel.app` (pattern varies)

You can add multiple origins separated by commas (same as local `CORS_ORIGINS`).

## Deployment steps

1. **Push** the repo to GitHub/GitLab/Bitbucket (Vercel connects to the same remote).
2. In [Vercel](https://vercel.com): **Add New… → Project** → import the repository.
3. **Configure project**
   - **Root Directory:** `frontend` (monorepo).
   - **Framework Preset:** Vite (auto-detected when root is `frontend`).
   - **Build Command:** `npm run build` (default; **`vercel.json`** also sets `installCommand` / `buildCommand` for consistency).
   - **Output Directory:** `dist` (Vite default; mirrored in **`frontend/vercel.json`**).
4. Add **`VITE_API_URL`** for **Production** (and **Preview** if previews should hit a real API).
5. **Deploy**. After the first success, open the `.vercel.app` URL and exercise login flows / API calls.
6. **Custom domain** (optional): Project → Settings → Domains; add your DNS records as instructed.

### Repo layout reference

```text
IMS/
  frontend/
    vercel.json    ← Vercel reads this when Root Directory = frontend
    package.json
    vite.config.js
    ...
```

## `vercel.json` (summary)

Located at **`frontend/vercel.json`**:

- **`framework`:** `vite`
- **`rewrites`:** SPA fallback so React Router paths (e.g. `/orders`) resolve to **`index.html`** (static files such as **`/assets/*`** are still served first).
- **`headers`:** Long cache for **`/assets/*`** (Vite-hashed bundles).

## Troubleshooting

### Blank page or 404 on refresh for `/products`, `/orders`, etc.

- Ensure **`vercel.json`** `rewrites` are present and the project **Root Directory** is **`frontend`** (so Vercel actually uses that `vercel.json`).
- Confirm **Output Directory** is **`dist`** after `npm run build`.

### API calls fail / Network error / CORS in the browser

- **`VITE_API_URL`** must be the full API origin (e.g. `https://api.example.com`). Empty string means the browser calls **same origin** as the SPA—only works if you add a **separate** reverse proxy or server route for `/api`; this repo expects a **separate backend** by default.
- Update backend **`CORS_ORIGINS`** to include your exact Vercel URL (`https` vs `http`, no trailing slash).
- Remember: env changes to **`VITE_*`** need a **redeploy** to take effect.

### `npm ci` fails on Vercel (lockfile out of sync)

- Commit **`frontend/package-lock.json`** after local `npm install`.
- **`installCommand`** in `vercel.json` is `npm ci`; switch to `npm install` only if you intentionally drop lockfile discipline (not recommended).

### Wrong API in Preview deployments

- Set **`VITE_API_URL`** separately for **Preview** (e.g. staging API) vs **Production** in Vercel env settings.

### Build OOM or slow

- Vercel Hobby has memory limits; large bundles (e.g. charts) may need **code splitting** or a higher plan.

## Related

- **Render / API:** `docs/deployment/render.md`
- **Local API URL:** `frontend/.env.example`
