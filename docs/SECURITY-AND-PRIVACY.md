# Security and privacy

## Secrets
- `MAL_CLIENT_ID` is read from the server's environment and sent only to MyAnimeList, in a header. It is never logged, returned, or part of the browser build.
- `.env` files are ignored by git; `.env.example` files hold placeholders.
- **If a client id has ever been committed to any public repository, including in old history, rotate it.** Removing it in a later commit does not revoke it.

## Input and resources
- Request bodies are strict (unknown fields rejected, except on the original endpoint) and bounded: 5 picks, 5 favourites per person, 500 history entries, 30 results, 12 neighbours, search text 64 characters.
- Validation errors do not echo input.
- Caches are in memory and bounded (catalog: 6 pages; extra titles: 2,000; searches: 200 for 10 minutes).
- Only the committed model file with its expected hash is unpickled.
- Rate limiting comes from the shared application.

## Browser
- Titles and synopses are rendered as text, never as HTML. External links use `noopener noreferrer`. Fonts are self-hosted.
- The page talks to its API and loads images from `cdn.myanimelist.net` (which therefore sees the visitor's IP address).

## Privacy
No accounts, cookies or analytics. Picks and swipe history are in `localStorage`. A request carries only the ids, weights or search text it needs; the AniExplorer code stores none of it. The shared application logs requests (method, path, status, duration), and the web server's access log and the HTTP client's log can include search text.

## Adult content
Titles with the Hentai or Erotica genre, an `nsfw` flag other than "white", a rating of R+ or Rx, or missing classification are never recommended. This relies on MyAnimeList's labels.

## Third-party data
Metadata and images come from the MyAnimeList API at run time and are not stored on disk or committed. Use is subject to MyAnimeList's API terms; confirm them before any commercial use.

## Dependencies
`npm audit`, including development tools, reported no vulnerabilities on 27 December 2026.
