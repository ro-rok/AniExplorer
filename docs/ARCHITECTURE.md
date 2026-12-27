# Architecture

AniExplorer is a static React app and a small API. The API is an add-on inside the
[ModelStrata backend](https://github.com/ro-rok/ModelStrata/tree/main/automl-ai-backend/app/addons/aniexplorer), a separate product it shares a server with.

```
Browser (React, static files)
  │  JSON over HTTPS; only anime ids, weights and search text are sent
  ▼
Shared FastAPI backend ── /aniexplorer router (validation, errors, timing)
  └─ app/addons/aniexplorer
       routes.py    the /aniexplorer endpoints
       engine.py    load and validate embeddings; cosine; deterministic top-k
       ranking.py   weighted blend, two-person strategies
       graph.py     neighbours
       feedback.py  swipe deck policy
       catalog.py   bounded in-memory catalog of recommendable titles
       mal.py       MyAnimeList client (timeout, one retry, typed errors)
       policy.py    which titles may be shown
       schemas.py   bounded request bodies
       service.py   wiring; loads once per process
          │
          ▼
     MyAnimeList API v2 (read only)
```

## Decisions

- **Numpy, no vector database.** 17,560 × 128 float32 is 9 MB; exact search takes a few milliseconds.
- **Matrix built once.** The original handler rebuilt a 9 MB array on every request.
- **Candidates are a separate, smaller set.** The model knows ids only. Popular titles are fetched from MyAnimeList's ranking (6 pages of 500), filtered, and intersected with the model. No per-result detail calls afterwards.
- **Catalog lifecycle.** Built in the background on first use; fresh for 12 h; stale data served while refreshing, up to 24 h; a partial build is marked and retried after 5 min; a 30 s pause follows a failure. A request waits at most 20 s, then gets 503 "loading" and the browser retries.
- **The server keeps no user state.** The swipe history and graph live in the browser.
- **Isolation from the rest of the backend.** The add-on imports nothing from the other application except its request limits and error format, loads its model on first use, and can be switched off with `ANIEXPLORER_ENABLED=0`. A missing model file or client id disables these endpoints; the application still starts.
- **Hash routing** in the browser, so any static host works without rewrite rules.

## Web app

`frontend/src/` holds `pages/` (one file per screen), `components/`, `hooks/` (the state of each mode), `motion/`,
`api/` (request client) and `styles/`.
