# Transmog

Explore historical website designs and compare archived homepages by year.

Run with Python 3.10+ using `python server.py`, then visit http://localhost:8080.
Set PORT to change the port. Run `python -m unittest` for offline tests.
No API key or packages required. The Python server is for local development.

## Sources and limits

- Search sends the hostname to Arquivo.pt's versionHistory API. Each three-year window from 1996 through 2028 contributes up to 100 records. The first successful homepage per year in response order is kept. Successful lookups are cached in memory until eviction or restart.
- The browser loads live screenshots from Arquivo.pt. The server parses archived HTML without executing scripts. Replay availability, language, missing assets and redirects can affect results.
- Titles and inline six-digit hex colors provide branding clues. Technology markers are heuristic. Lost pages are paths linked from the preceding sample but absent from this one. Related sites are outbound hostnames. Analysis retains up to 500 paths and 100 domains per capture.
- Featured examples pair saved metadata with reduced-size WebP previews of [Arquivo.pt](https://arquivo.pt) screenshots. Each filename is the capture timestamp. The corresponding original URL is in public/examples.json. Source links follow https://arquivo.pt/wayback/{timestamp}/{originalURL}. Third-party designs and marks belong to their respective owners.
- Before public hosting, add rate limiting and a production HTTP server, and review archive usage and redistribution terms.
