# Benchmarks

One Apple-silicon Mac (macOS 27, Python 3.11.18, numpy 2.4.6), 2026-12-24. **These are local measurements, not production latency.** Reproduce with `python -m tests.aniexplorer.benchmark` (add `--live path/to/.env` for the live part) in the backend.

## Matrix initialisation (once per process)
Read, hash check, unpickle, validate: p50 33.8 ms, p95 62.7 ms (15 runs). Matrix 8,990,720 bytes; file 9,624,117 bytes.

## Same workload, old vs new (all 17,560 titles, top 10, 200 queries)

| | p50 | p95 | Peak allocation per request |
| --- | --- | --- | --- |
| Original (rebuilds the matrix) | 5.90 ms | 9.37 ms | 9,693,240 B |
| Current | 3.57 ms | 6.51 ms | 720,924 B |

Identical top 10 for 200 of 200 queries.

## Current ranking on a catalog-sized set (2,082)
Not comparable with the original, which ranked everything.

| Operation | p50 | p95 |
| --- | --- | --- |
| Similar (12) | 0.51 ms | 1.19 ms |
| Fusion, 5 picks | 0.53 ms | 0.92 ms |
| Together 2 + 2 | 0.57 ms | 0.76 ms |
| Neighbours (6) | 0.43 ms | 0.70 ms |
| Deck, empty history | 0.40 ms | 0.56 ms |
| Deck, 300 entries | 0.74 ms | 1.08 ms |

## Whole requests, real MyAnimeList, local server

| | Time | MyAnimeList calls |
| --- | --- | --- |
| Original `/find_similar` (3 runs) | 2.19 s, 2.27 s, 1.20 s | 17 each |
| Current, first for a title | 388 ms | 1 |
| Current, repeated (cached) | 4–7 ms | 0 |
| Catalog build, once per process | 5.7 s | 6 |
| Search, uncached then cached | 382 ms, then 2 ms | 1, then 0 |
| Warm similar / fusion / together / neighbours / deck (25 each) | p50 3–5 ms, p95 6–10 ms | 0 |

The two `/find_similar` versions do not return the same list: the current one ranks the catalog. MyAnimeList timings vary between runs; an earlier run of the original measured up to 6.7 s. Server memory under load was not measured.
