# Deployment guide

The site is on Vercel (<https://ani-explorer.vercel.app/>) and runs the code on `main`. The code described here has not
been deployed.

The API is part of the ModelStrata backend. Release it first; the new web app needs its endpoints.

1. **Server** (ModelStrata deployment): set `MAL_CLIENT_ID`, and add `https://ani-explorer.vercel.app` to
   `FRONTEND_URLS` (comma separated, no trailing slash) or the browser will be refused. Optional:
   `ANIEXPLORER_CATALOG_PAGES` (1 to 10, default 6). `ANIEXPLORER_ENABLED` must not be `0`.
2. **Check** `GET /aniexplorer/status` until the catalog is `ready`.
3. **Web app**: in Vercel, with `frontend/` as the root directory, set `VITE_API_BASE_URL` to the server address followed
   by `/aniexplorer`, then deploy. Without that variable the build makes no requests and says so.
4. **Smoke test** all five modes, then one title search with punctuation.

**Rollback:** redeploy the previous backend commit and web app build. There is no database change.

**Hosting limits:** a small or sleeping instance adds wake-up time on top of the catalog build. Memory for the model is
about 9 MB plus the catalog. Local timings are not production latency.
