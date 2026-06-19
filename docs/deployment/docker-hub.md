# Docker Hub — CI image publishing

Images are built and pushed by **`.github/workflows/docker-hub.yml`** when you push to **`main`** / **`master`**, push a **`v*`** Git tag, or run the workflow manually (**Actions → Publish to Docker Hub → Run workflow**).

| Image | Name on Docker Hub |
|-------|--------------------|
| Backend (FastAPI) | **`<username>/inventory-backend`** |
| Frontend (Vite → nginx) | **`<username>/inventory-frontend`** |

Replace **`<username>`** with your Docker Hub user or organization name (same value as **`DOCKERHUB_USERNAME`** below).

## GitHub configuration — secrets

In the GitHub repo: **Settings → Secrets and variables → Actions → New repository secret**.

| Secret | Required | Description |
|--------|----------|-------------|
| **`DOCKERHUB_USERNAME`** | Yes | Docker Hub **username** or **organization** slug (the namespace for both images). |
| **`DOCKERHUB_TOKEN`** | Yes | Docker Hub **access token** (recommended) or account password. Create under [Docker Hub → Account Settings → Security → New Access Token](https://hub.docker.com/settings/security) with **Read, Write & Delete** (or at least permission to push images). |

**Notes**

- Do not commit tokens or passwords to the repository.
- Forks do not receive upstream secrets; pushes from forks will not publish to your Hub account unless you add secrets on the fork (usually avoided).

## GitHub configuration — variables (optional)

**Settings → Secrets and variables → Actions → Variables** (repository variables).

| Variable | Used by | Description |
|----------|---------|-------------|
| **`VITE_API_URL`** | Frontend image build | Public API **origin** only (e.g. `https://api.example.com`), **no trailing slash**. Inlined at **image build** time; change the variable and **re-run** the workflow (or push again) to rebuild. Leave unset to bake an **empty** base URL (same-origin `/api` only works if you terminate TLS and route `/api` to the backend yourself). |

## Tags produced

- **`latest`** — on pushes to **`main`** / **`master`**, and when you push a **`v*`** tag (e.g. `v1.2.3`).
- **`sha-<short>`** — short Git commit SHA for traceability.
- **`<git-tag>`** — when the workflow runs for a **`v*`** ref (e.g. `v1.2.3`).

## Local smoke test (optional)

```bash
docker build -f backend/Dockerfile -t inventory-backend:local ./backend
docker build -f frontend/Dockerfile -t inventory-frontend:local ./frontend
```

## Related

- **Workflow:** `.github/workflows/docker-hub.yml`
- **Backend image:** `backend/Dockerfile`
- **Frontend image:** `frontend/Dockerfile` (build arg **`VITE_API_URL`**)
- **Vercel:** `docs/deployment/vercel.md`
- **Render:** `docs/deployment/render.md`
