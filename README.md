# AniExplorer

Find anime through what viewers' ratings have in common: 128 numbers per title, ranked by cosine similarity.

Live site: <https://ani-explorer.vercel.app/> (deployed from `main`)

![AniExplorer home page: a wall of posters behind the words "Start with one title" and a search box](docs/media/home.webp)

![Animation: search for a title, see its neighbours, blend two in Fusion, walk the Universe graph, match two people and swipe](docs/media/workflow.gif)

## Five ways to discover

| Mode | What it does |
| --- | --- |
| **Single-anime recommendations** | The titles nearest to one anime |
| **Anime Fusion** | A weighted blend of two to five favourites, showing each pick's part of every score |
| **Watch Together** | Two people on one screen; rank by weighted average or by the lower of the two scores |
| **Anime Universe** | A similarity graph you expand title by title, with a list view for the keyboard |
| **Swipe to Discover** | Like, pass or skip, and your choices re-rank the next card |

No accounts. Picks and swipe history stay in your browser.

| | |
| --- | --- |
| ![One title with its details and actions](docs/media/similar.webp) | ![Universe graph of neighbouring titles with the selected one described at the side](docs/media/universe.webp) |
| ![Watch Together ranking with each person's score on a line](docs/media/together.webp) | |

## How recommendations work

Each title the model knows is a vector learned by collaborative filtering from viewers' ratings. The server compares
vectors with cosine similarity, over popular, non-adult titles listed by MyAnimeList, and keeps no record of you.
Details: [recommendation engine](docs/RECOMMENDATION-ENGINE.md) and [model provenance](docs/MODEL-PROVENANCE.md).

```
Browser (React, static)  →  /aniexplorer on a shared FastAPI server  →  MyAnimeList API
```

The server code lives in the [ModelStrata repository](https://github.com/ro-rok/ModelStrata/tree/main/automl-ai-backend/app/addons/aniexplorer).
AniExplorer is a separate product: it shares that server only so that one is hosted instead of two.

## Built with

React 18, Vite, Vitest · FastAPI, NumPy · MyAnimeList API

## Run it

With Node 22:

```bash
cd frontend && npm ci && npm run dev
```

The app expects the API at `http://localhost:8000/aniexplorer`; set `VITE_API_BASE_URL` to use another. To run the API,
follow the [ModelStrata setup](https://github.com/ro-rok/ModelStrata#run-it) with `MAL_CLIENT_ID` from the
[MyAnimeList API](https://myanimelist.net/apiconfig) in the server's environment. Never put it in this repository or in a
`VITE_` variable.

```bash
cd frontend && npm test && npm run lint && npm run build
```

## Limitations and catalog coverage

- Recommendations come from popular, non-adult titles that the model knows: **2,082 of 17,560** titles when measured in
  December 2026.
- Titles newer than the training data are not in the model.
- Recommendation quality has not been measured, and a similarity score is not a chance that you will like something.
- The model file came with the original project; how it was trained cannot be fully traced.

Full list: [known limitations](docs/KNOWN-LIMITATIONS.md).

## Documents

[Architecture](docs/ARCHITECTURE.md) · [Recommendation engine](docs/RECOMMENDATION-ENGINE.md) ·
[Model provenance](docs/MODEL-PROVENANCE.md) · [Discovery modes](docs/DISCOVERY-MODES.md) · [API](docs/API-CONTRACTS.md) ·
[Benchmarks](docs/BENCHMARK-RESULTS.md) · [Test report](docs/TEST-REPORT.md) ·
[Security and privacy](docs/SECURITY-AND-PRIVACY.md) · [Deployment](docs/DEPLOYMENT-GUIDE.md) ·
[Limitations](docs/KNOWN-LIMITATIONS.md)

## Credits and licence

The original project and its trained weights are by
[orangeappleak](https://github.com/orangeappleak/anime_recommender) with later contributors in this repository's history.
Titles and images are served by MyAnimeList. The repository has no licence file, so no right to redistribute the code,
weights or data is implied. The first version's server files remain in the git history.
