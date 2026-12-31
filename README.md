# daily-news-compared

A news page that ranks the day's main stories and compares how mainstream, state-funded and alternative outlets cover them. It opens on the UK, with filters for local areas and world regions.

## View it

https://mazkk123.github.io/daily-news-compared/

To run it on your own computer:

    python3 -m http.server 8000

Then open http://localhost:8000. Opening `index.html` directly won't load the news.

## How it stays up to date

- **Daily edition:** Claude writes the ranked stories, summaries and comparisons each morning.
- **Live headlines:** the `Live headlines` workflow collects new headlines every 30 minutes and saves them to the `live` branch. It needs no keys. Each run keeps going for about five hours, because GitHub often starts scheduled runs late, so there can still be gaps between runs. GitHub pauses the schedule after 60 days without a commit.
- **Refresh button:** loads the newest headlines and checks social trends on Bluesky, Mastodon and Hacker News. The page also checks every five minutes while it is open.

Live headlines are not checked, ranked or summarised.

## Photo scan

The camera button reads the printed words in a photo and finds matching stories and live headlines. It runs in the browser with [Tesseract.js](https://github.com/naptha/tesseract.js), so the photo is never uploaded. A photo with no readable words finds nothing.

## What's here

- `index.html`: the page
- `data/`: one JSON file per daily edition, and `index.json`, which lists the dates
- `.github/workflows/live.yml`: the live headline collector
- `ocr/`: Tesseract.js and its English language data, which read text in photos (Apache 2.0 and MIT licences)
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

`media.mjs` adds YouTube videos and, for private use, pictures. `public.mjs` copies finished editions here without outlets' photographs.

Google News limits rapid requests, so avoid running steps 1 and 4 repeatedly.

## Read with care

Claude writes the summaries, mostly from headlines and short extracts. Headlines and linked articles belong to their publishers.
