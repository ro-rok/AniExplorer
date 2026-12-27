# Recommendation engine

## Vectors

`id_weights.pkl` maps a MyAnimeList id to a 128-value unit vector. At start-up the file's SHA-256 is checked (`65c2e9dc4e45d753059f98d663d93eee362e66252fd592a45dc558b78f3598e3`) before unpickling, then: two-dimensional, ids positive and unique, all values finite, every norm within 0.001 of 1. Because the vectors are unit length, a dot product is the cosine.

## Ordering

Scores are compared to 6 decimal places, highest first, then lower anime id (Watch Together "minimum" breaks ties by the mean of the two scores first). The same request on the same catalog gives the same list.

## Single title

`score(x) = cos(v, x)`, excluding the title itself. On the full set of 17,560 titles this returns the same top 10 as the original code for 200 of 200 sampled queries. The live app ranks the smaller catalog, so its lists differ from the old ones.

## Fusion

`score(x) = Σ wᵢ · cos(vᵢ, x)`, with 2–5 picks, weights finite and ≥ 0, normalised to sum to 1; an all-zero set and duplicate picks are rejected. Picks are excluded from results. Each term `wᵢ · cos(vᵢ, x)` is returned; the terms add up to the score and can be negative. No genre information is used, and no genre explanation is generated.

## Watch Together

Each person's profile is the mean of their 1–5 pick vectors, rescaled to unit length. Without rescaling, someone with varied picks would have a shorter vector, lower scores everywhere, and would dominate the "minimum" strategy.

- **average:** `α·a + (1−α)·b`, α is person A's influence.
- **minimum:** `min(a, b)`. It stops a title winning on one person's taste alone. It does not guarantee either person will like it, and α is ignored.

Both people's picks are excluded. If the two profiles have cosine below 0.2 the response says they are far apart; 0.2 is a fixed heuristic.

## Swipe deck

Stateless: the browser sends liked, disliked, skipped and a seed (at most 500 titles, no repeats across lists).

- With likes: profile = normalised mean of liked vectors; `score = cos(profile, x) − 0.5 · max(0, max cos(disliked, x))`.
- Skip removes the title and is otherwise ignored; it is not negative evidence.
- Exploration: every 4th card (25 %) is drawn, with the seed, from the 20 titles least similar to anything seen, within the 800 most popular.
- Without likes: a 40-card opening deck spread by farthest-point sampling over the 300 most popular candidates, then popularity.

All numbers here were chosen by hand. Nothing was tuned or evaluated, and the model is never updated: this is feedback-driven ranking, not online learning.

## Neighbours (Universe)

The k (1–12, default 6) closest recommendable titles. The browser builds the graph: at most 40 titles, 3 steps from the start, one edge per pair.
