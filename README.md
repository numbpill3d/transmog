# Transmog

**Explore the history of a website, one homepage at a time.** Enter a domain, pick two years, and see how its design, branding, technology, and links changed. Transmog pairs archived screenshots with evidence from the HTML behind them.

[Quick start](#quick-start) · [Example comparison](#example-comparison) · [Research notes](#research-notes) · [Development](#development)

![Transmog homepage with a pixel-art computer, domain search and featured Apple, Google and YouTube timelines](docs/home.png)

## Quick start

You'll need Python 3.10 or newer and a browser. The app uses the Python standard library and vanilla JavaScript. No API key, database, or build step is required.

```sh
git clone https://github.com/numbpill3d/transmog.git
cd transmog
python3 server.py
```

Open [localhost:8080](http://localhost:8080). If the port is busy, run `PORT=9000 python3 server.py` and open [localhost:9000](http://localhost:9000).

Start with a **featured timeline** for Apple, Google, or YouTube. These examples include saved screenshots and analysis, so you can explore them offline. Enter a domain in the search bar to query [Arquivo.pt](https://arquivo.pt/) live.

## Example comparison

Open **apple.com** under Featured timelines, choose **2015**, then set **Compare with** to **2010**. The MacBook Air gives way to the iPhone 6s. Below the screenshots, the link comparison shows which products disappeared from homepage navigation and which paths appeared for the first time in this pair.

![Apple homepage captures from December 2010 and November 2015 with branding, technology and link comparisons](docs/compare.png)

- **Inspect a design.** Scroll inside each preview, open a screenshot at full size, or follow **Open archive** to the preserved page.
- **Trace branding.** Compare document titles and color codes found in each capture’s HTML.
- **Check technology clues.** See which markup, libraries, and analytics markers appeared or disappeared.
- **Follow lost pages and new links.** Open missing paths against the earlier archive date and new paths against the later one.
- **Explore related sites.** Select an outbound domain to search its history.
- **Keep the evidence.** Choose **Download JSON** to save the timeline, source URLs, selected analyses, and differences. The report references images by URL. It does not embed them.

## Research notes

Transmog samples homepages, so a gap in the timeline says little about whether a site was online. For a citation, use the exact capture timestamp and archive link in the report.

| Signal | How to interpret it |
| --- | --- |
| Timeline | Up to 100 records per three-year window starting in 1996. The first successful record returned for each year is retained. |
| Screenshots | Archived assets can be missing. A screenshot reflects the archive replay and may differ from the original rendering. |
| Technology | HTML markers are clues. A missing marker alone cannot establish when a library was removed. |
| Colors | Up to eight distinct six-digit hex codes in the HTML. External stylesheets and image pixels are excluded. |
| Links | Up to 500 internal paths and 100 external hosts per capture. Queries and fragments are ignored. A missing link does not establish deletion. |

Live search sends the hostname to Arquivo.pt. The server retrieves archived HTML without running its scripts. The browser requests live screenshots directly from the archive. Successful lookups are cached in memory until eviction or restart.

## Development

| File | Purpose |
| --- | --- |
| [server.py](server.py) | HTTP server, archive sampling, legacy text decoding, HTML analysis |
| [public/app.js](public/app.js) | Timeline selection, comparisons, and JSON reports |
| [public/scene.js](public/scene.js) | Responsive pixel-art landscape drawn on canvas |
| [public/examples.json](public/examples.json) | Saved capture timestamps, original URLs, and analysis |

Run the offline unit tests with `python3 -m unittest -v`.

The optional browser test checks comparison selection, exported differences, and mobile layout. It also regenerates both README screenshots in `docs/`. Run these commands in a virtual environment.

```sh
python3 -m pip install playwright
python3 -m playwright install chromium
python3 check_ui.py
```

The included development server listens on all interfaces. Use it on a trusted network. Before public hosting, add rate limiting and a production HTTP server, and review archive usage and redistribution terms.

## Credits

Capture data and screenshots come from [Arquivo.pt](https://arquivo.pt/). Saved WebP previews are named by capture timestamp. Each original URL is recorded in the example data. Website designs and trademarks belong to their respective owners.
