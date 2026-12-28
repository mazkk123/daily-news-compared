# daily-news-compared

A news page that ranks the day's main stories and compares how mainstream, state-funded and alternative outlets cover them. It opens on the UK, with filters for local areas and world regions.

## View it

The page is static. Serve the folder with any web server, for example:

    python3 -m http.server 8000

Then open http://localhost:8000. Opening `index.html` directly won't load the news.

To host it free, turn on GitHub Pages: Settings, Pages, Deploy from a branch, `main`, `/ (root)`.

The Refresh button uses Claude's web search, so it only works when the page is opened in Claude.

## What's here

- `index.html`: the page
- `data/`: one JSON file per daily edition, and `index.json`, which lists the dates
- `feed/`: the Node scripts and files that build an edition

## Build an edition

Needs Node 18 or later. Run from `feed/`:

1. `node feeds.mjs > out.json` collects headlines and social trends.
2. `node show.mjs out.json` prints them to read.
3. Edit `picks.json` to choose the stories.
4. `node gather.mjs out.json picks.json > found.json` finds each story across outlets.
5. Edit `editorial.json` to write the summaries and comparisons.
6. `node build.mjs editorial.json found.json YYYY-MM-DD > ../data/YYYY-MM-DD.json` builds the edition.
7. Add the date to the start of `data/index.json`.

Google News limits rapid requests, so avoid running steps 1 and 4 repeatedly.

## Read with care

Claude writes the summaries, mostly from headlines and short extracts. Headlines and linked articles belong to their publishers.
