# Known limitations

- Recommendation quality is unmeasured; the model's training run cannot be fully traced.
- No titles newer than the training data. Coverage was 2,082 of 17,560 model titles; only the 3,000 most popular are considered.
- Sequels and spin-offs cluster and can fill a list or a graph.
- Ratings reflect who rated, so popularity bias is likely.
- The catalog is per process and in memory: after a restart or sleep the first request waits several seconds, longer if the host has to wake.
- Search depends on MyAnimeList; if it is down, search fails (already cached results still work).
- Swipe and Fusion parameters are hand-picked. Histories are capped at 500.
- Saved data is per browser and per device.
- The first swipe-deck call after a start was about 70–100 ms; later calls under 1 ms locally. The cause was not profiled.
- The repository has no licence file, and the source of the training data licence is unknown.
- Not tested: real touch devices, screen readers, Safari, Firefox, production hosting, concurrent load.
