# Test report

Run on 27 December 2026 on the code of this release. Tests show the code behaves as specified; they say nothing about
recommendation quality.

| Suite | Result | Data |
| --- | --- | --- |
| Web app, `npm test` (Vitest) | 54 passed | API **mocked** |
| Web app, `npm run lint` | no problems | |
| Production build | succeeds | |
| Browser checks (Chromium, desktop and phone sizes, including reduced motion) | all passed | a local server with **live** MyAnimeList |
| Server, `pytest tests/aniexplorer` in ModelStrata | passed as part of its 308 | MyAnimeList **mocked**; one ranking check uses the real weights |

The browser check scripts are in the release archive, not in this repository.

## Covered

Model validation; deterministic ties; Fusion sums, weight scaling and order invariance, zero and invalid weights; group
symmetry, both strategies, identical and opposite tastes; graph duplicates, cycles, limits, reset and late responses;
swipe skip and dislike, double actions, replay with a seed, exhaustion, damaged storage; special characters, caching,
timeouts, partial and total upstream failure, adult filtering, missing client id, start-up with and without it.

## Not verified

Real touch devices, screen readers, Safari and Firefox, the hosted deployment, load or concurrency, long-running cache
refresh against the live API.
