# API

All paths are under `/aniexplorer`. JSON in and out. `anime` objects use MyAnimeList field names (`id`, `title`, `main_picture.medium/large`, `alternative_titles`, `mean`, `rank`, `popularity`, `media_type`, `genres[{id,name}]`, `rating`, `num_episodes`, `start_season`, `status`, `synopsis` trimmed to 700 characters).

| Method and path | Input | Output |
| --- | --- | --- |
| GET, HEAD `/` | | `{message}` |
| GET `/status` | | `{model:{ready,titles,dimensions}, catalog:{state,size,partial,coverage_of_model,stats,…}}`; also starts the catalog load |
| GET `/popular` | `limit` 1–30 | `{results:[anime], candidates}` |
| GET `/search` | `q` 3–64 characters used | `{results:[{anime,in_model}]}` |
| GET `/anime/{id}` | | `{anime,in_model}` |
| GET `/similar/{id}` | `limit` 1–30 (12) | `{anime, results:[{anime,similarity}], candidates}` |
| POST `/find_similar` | `{anime_name, media_type}` | `{anime_searched:{anime_details,similarity}, similar_animes:[10 × {anime_details,similarity}], media_type_matched}` |
| POST `/fusion` | `{picks:[{anime_id,weight}] (2–5), limit}` | `{results:[{anime_id,score,contributions:[{anime_id,weight,similarity,contribution}],anime}], candidates}` |
| POST `/together` | `{first:[1–5 ids], second:[1–5 ids], strategy:"average"｜"minimum", influence 0–1, limit}` | `{strategy,influence,profile_similarity,far_apart,results:[{anime_id,score,score_a,score_b,anime}],candidates}` |
| GET `/neighbors/{id}` | `k` 1–12 (6) | `{anime, neighbors:[{anime,similarity}]}` |
| POST `/discover` | `{liked,disliked,skipped (ids), seed}` | `{card:{anime_id,reason,preference_similarity,dislike_penalty,closest_liked,anime}｜null, exhausted, remaining, ignored_ids}` |

Ranked responses carry `Server-Timing: metadata;dur=…, ranking;dur=…`.

## Errors

`{"detail": …}` with 404 (not in the model, or no such title), 422 (invalid input; a list of `{loc,msg}` that never echoes the input, or a sentence), 502 (MyAnimeList failed), 503 (not configured, catalog loading with `Retry-After`, MyAnimeList rate limit, or model unavailable). The shared application may also answer 429.

## Compatibility with the previous `/find_similar`

Same path, request and top-level response shape. Changed: results come from the catalog (popular, non-adult), not all titles; a title that is not in the model returns 404 instead of another title's results; `anime_details` no longer includes `pictures`, `background`, `my_list_status`, `start_date` or `end_date`; `media_type_matched` is new.
