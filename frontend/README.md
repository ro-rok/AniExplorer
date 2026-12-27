# AniExplorer interface

React 18 and Vite. See the [project README](../README.md) and [docs](../docs/).

| Path | Holds |
| --- | --- |
| `src/pages` | One screen per mode; `film/` is the home page, `about/` is How it works |
| `src/components` | Search, posters, graph, page frame and states |
| `src/hooks` | What each mode asks the server and keeps |
| `src/motion`, `src/styles` | Transitions and stylesheets |
| `src/api` | HTTP client, request hook (latest-wins, retry while the catalog loads) |
| `src/state` | Browser storage, Fusion weights, graph model, swipe session |

```bash
npm ci
```

```bash
npm run dev
```

The app expects the backend at `http://localhost:8000/aniexplorer`. To use another address set `VITE_API_BASE_URL`.

```bash
npm test && npm run lint && npm run build
```
