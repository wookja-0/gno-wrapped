# Gno Wrapped

[![Release](https://github.com/wookja-0/gno-wrapped/actions/workflows/release.yml/badge.svg?branch=main)](https://github.com/wookja-0/gno-wrapped/actions/workflows/release.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Live](https://img.shields.io/badge/live-gnowrapped.wookjin.cloud-FF8A3D.svg)](https://gnowrapped.wookjin.cloud)

**Your Mainnet Season 1 on [gno.land](https://gno.land), unwrapped.**

Paste a `g1…` address (or connect [Adena](https://adena.app)) and get a recap of the season:
when you arrived, the realms you called, your swaps and gas, a season persona, achievements,
and a share card for X and Discord. It follows the chain live, so new activity shows up within seconds.

> [!NOTE]
> Gno Wrapped is an independent community project, not an official gno.land product.
> It reads only public on-chain data.

![Demo: the home page's deck of sample cards dealing the next one, a recap's badge tilting, an epic achievement's foil, and the trading card held up close and turned over](docs/demo.gif)

## Key Features

### Your recap

- **Season persona**: one of nine, picked by rules checked in order, with the reason in your own
  numbers. The badge tilts with a pixel foil and flips to show your rank among the same persona.
- **Achievements**: eleven to collect, from Early Arrival to Citizen (a GovDAO or GnoSwap governance vote),
  Regular (30 active days), Flawless (20+ transactions, none failed) and Token Gardener (GnoSwap liquidity,
  staking or GNS delegation). Each shows how rare it is (Legendary for 1% of addresses or fewer, then Epic,
  Rare, Common), and rare and up shine with their rarity's pixel foil; the rest wait as grey silhouettes
  with their rule, and while the season is live,
  Next up shows how close you are (e.g. 77 of 100 transactions).
- **Your season in numbers**: arrival day and order, a timeline, transactions, percentile and success rate;
  a calendar with your longest streak (click a day for its transactions, linked to [Gnoscan](https://gnoscan.io));
  your transactions by hour in your own time zone (Early Bird, Afternoon or Evening Regular, Night Owl).
- **Realms, GnoSwap and governance**: your top realms and your place among each one's callers
  (#37 of 1,204, by first call); swaps by week, your favorite pair, positions, fees and rewards;
  votes, proposals and GNS delegations. Builders also see how many addresses called each realm they deployed.
- **Story mode**: the recap as full-screen cards (`?story` on a recap link). Once the season is over,
  it ends with a certificate to share or save.
- **Since your last visit**: what changed since you last opened your recap, kept in your browser only.

### Sharing

- A post for X and Discord, a 1200×630 preview card, a 1080×1920 image and a 1080×1350 trading card,
  all with your achievement icons. Share links never carry your address ([Privacy](#privacy)).
- **Your card**: the trading card leads the share section, framed in your persona's rarity (gold, violet,
  silver-blue or plain) with a set mark. Tap it to hold it up close: it turns over to its back and, on a
  phone, follows the phone's tilt. A shared recap shows the card too.
- **Compare**: two share links side by side, with neither address shown.

### Around the season

- **Home page**: connect Adena or paste an address, next to the season's live numbers and a deck of sample
  cards, one per persona, dealt one after another (arrows, a swipe or the dots move it by hand).
- **Persona pages**: `/personas` lists the nine with their rules; `/personas/<id>` shows how the addresses
  with that persona spent the season (median transactions and active days, busiest time of day, top realms,
  achievements, how the ranking spreads). From the list, it opens over it.
- **Season page**: `/season`, the same recap for the whole chain.
- **Several wallets**: up to five of your addresses added up on one page (`/s1/wallets/<a>,<b>`).
- **Live, then final**: a countdown to the season's end; after it, recaps are marked final.
- **English and Korean**, switched in the top bar. Every chart has a Table view and reads out the day
  under the pointer or the arrow keys.

The persona and achievement rules are in [`batch/build.go`](batch/build.go) and
[`batch/achievements.go`](batch/achievements.go).

## Screenshots

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/intro.png" alt="The home page: connect Adena or paste an address, live season stats, and a deck of sample cards, one per persona"></td>
    <td width="50%"><img src="docs/screenshots/recap.png" alt="A recap: persona, rank, headline stats and the start of the achievement collection"></td>
  </tr>
  <tr>
    <td width="50%"><img src="docs/screenshots/collection.png" alt="The achievement collection: earned ones in colour with their rarity, an epic one lit by its pixel foil, the rest as grey silhouettes with their rule"></td>
    <td width="50%"><img src="docs/screenshots/persona-detail.png" alt="A persona opened from the list: its rule, rarity and how the addresses with it spent the season"></td>
  </tr>
</table>

<table>
  <tr>
    <td width="69%"><img src="docs/screenshots/share-card.png" alt="Share card shown on X and Discord, with the achievement icons"></td>
    <td width="31%"><img src="docs/screenshots/trading-card.png" alt="The 1080x1350 trading card: a frame in the persona's rarity, the badge in a window of rays and stars, three numbers, the achievements and an S1 · EPIC mark"></td>
  </tr>
</table>

<p align="center">
  <img src="docs/screenshots/story-arrival.png" width="220" alt="Story mode on a phone: the mainnet day you arrived">
  <img src="docs/screenshots/story-achievements.png" width="220" alt="Story mode: the achievements you unlocked">
  <img src="docs/screenshots/story-persona.png" width="220" alt="Story mode: the season persona">
</p>

## Getting Started

Requires Docker.

```sh
cp .env.example .env                          # optional: every setting has a default
docker compose up -d --build ingest api web   # live batch, api on :8080, web on :3000
docker compose logs -f ingest                 # follow the chain
```

Open http://localhost:3000. The first start fetches the whole season from the indexer
(about 180 range queries, a few minutes, ~20 MB); after that only new blocks.

Set `SHARE_BASE_URL` in `.env` to the public origin used in share links and preview cards, then
rebuild the web image (`docker compose up -d --build web`).

Back up `data/share-ids.json`: share links depend on it, and it can't be regenerated.

### One-off batch commands

```sh
docker compose run --rm batch stats    # distributions for tuning persona and bot rules (read-only)
docker compose stop ingest && docker compose run --rm batch build   # rebuild data/out from the cache
docker compose stop ingest && docker compose run --rm batch verify  # check the cache against the chain, repair, rebuild
```

`fetch`, `verify`, `build` and `all` take a lock on the data directory, so they refuse to run while
`ingest` is up. (`ingest` verifies the cache itself on every start.)

## How it works

```
                 ┌──────────── HTTP catch-up ────────────┐
tx-indexer ──────┤                                        ├──▶ batch (ingest) ──▶ data/out ──▶ api ──▶ web ──▶ browser
 (gnoland-1)     └──── GraphQL WebSocket subscription ────┘
```

- **batch** (Go) catches up with range queries, then follows new blocks over the
  [tx-indexer](https://github.com/gnolang/tx-indexer)'s GraphQL subscriptions. It applies a block once
  all of its transactions have arrived, rewrites changed per-address JSON every couple of seconds, and
  refills any gap (dropped connection, incomplete block) with range queries. Users never hit the indexer.
- Every range is checked against its blocks' tx counts before it's cached (an incomplete answer is
  retried, never stored). On start, and when a check every 10 minutes finds the cache's tx count
  differing from the chain's `total_txs`, the batch verifies every cached chunk and fetches again the
  ones that don't add up.
- When the chain passes the season's last day, recaps are marked final and dated that day; earlier
  seasons' output stays in `data/out/<season>/`.
- **api** (Go) serves the batch output read-only and reloads a file when the batch rewrites it.
- **web** (Next.js) renders the recap, `/personas`, `/season`, share links and the preview card, reading only the api.

The indexer has no address index: any filter other than block height or transaction hash scans every
transaction. The batch only ever queries by height range.

## Privacy

The site's `/privacy` page tells visitors the same in plain words, in English and Korean. It sets no
cookies and loads no third-party scripts; the browser talks only to the site itself.

Visits are counted on the server as per-day totals only (`api/stats.go`):
pages, the referring site, phone or computer, browser language, country (DB-IP's IP to Country Lite,
CC BY 4.0, [db-ip.com](https://db-ip.com)) and a few buttons (share, save, Adena, story). A visitor is
recognized within one day by a hash salted with a random value that lives in memory for that day; no IP
address, wallet address or user agent is stored. The totals are kept in a file on the server.

All data is public on-chain data. Share links still never carry the address:

- Each address gets a random share ID (`/s1/s/<id>`). IDs are random, not derived from the address,
  so the code being public doesn't let anyone map an ID back to an address.
- Behind a share link the batch serves a redacted recap: no address in any form (the short
  `g1xxxx…xxxx` form alone identifies an address), no transaction hash, no exact arrival order,
  and realm paths that contain the address are masked. There is no Clock (an hour-by-hour pattern gives
  away a time zone), no Next up, and no place among a realm's callers (only how many callers it has).
- The several-wallets page has no share link; its own link lists the addresses, like a recap's. The calendar shows only active days per week
  (a day-by-day pattern can be matched against the chain) and has no day list (transaction hashes lead
  to the address), and Realm Pioneer doesn't say which realms.
  The share card and image never show the address either.
- A persona rank shows on the owner's recap and in what they choose to share (the share link, the post
  and the cards). There is no public leaderboard.
- Persona pages show aggregates only. Bots are left out, and so is anything counted over fewer than
  5 addresses (a realm, an achievement, a bucket of the ranking), so a small persona can't single
  anyone out.

Exact stats are still derived from public data, so a determined person could match a shared recap
against the chain. Share links prevent casual exposure; they don't make a recap anonymous.

## Configuration

<details>
<summary>Environment variables for the batch, api and web, and the api's endpoints</summary>

`docker compose` reads [`.env`](.env.example). Outside compose, each service reads its own environment:

**batch**

| Env | Default | |
| --- | --- | --- |
| `INDEXER_URL` | `https://indexer.gno.land/graphql/query` | tx-indexer GraphQL endpoint (`gnoland-1`) |
| `INDEXER_WS_URL` | `INDEXER_URL` with `https`→`wss` | GraphQL WebSocket endpoint (graphql-transport-ws) |
| `CHUNK_BLOCKS` | `10000` | blocks per range query |
| `REQUEST_DELAY` | `3s` | minimum gap between range queries |
| `DATA_DIR` | `../data` | raw cache, share IDs and output |

Any public tx-indexer for `gnoland-1` works: the batch only asks for fields in the upstream schema.

**api**

| Env | Default | |
| --- | --- | --- |
| `DATA_DIR` | `../data/out` | batch output |
| `LISTEN_ADDR` | `:8080` | |
| `STATS_FILE` | (memory only) | where the per-day visit totals are saved (`/data/stats/stats.json` in compose) |
| `GEOIP_DB` | (no countries) | country database in MaxMind format; the image ships DB-IP's IP to Country Lite |

Endpoints: `GET /v1/{season}/{address}`, `/v1/{season}/share/{id}`, `/v1/{season}/personas`,
`/v1/{season}/season`, `/v1/{season}/{address}/days/{date}`, `/v1/{season}`, `/healthz`. Logs one line per request (`docker compose logs -f api`).
Visit counting (`api/stats.go`): `POST /internal/hit` from the web's proxy and `POST /internal/event`
from its `/api/e`. Caddy proxies only the web, so `/internal` is reachable only on the Docker network,
and it isn't logged.

**web**

| Env | |
| --- | --- |
| `WRAPPED_API_URL` | api base URL (default `http://localhost:8080`; `http://api:8080` in compose) |
| `NEXT_PUBLIC_SHARE_BASE_URL` | public origin for share links and `og:image` (build time) |
| `WRAPPED_FIXTURES`, `NEXT_PUBLIC_WRAPPED_FIXTURES` | `1` serves the design fixtures (`?fixture=whale`) for development and tests |

Launch placeholders (share origin, hashtag, file names) are in [`web/src/lib/config.ts`](web/src/lib/config.ts).

</details>

## Development

```
batch/          Go: indexer → raw cache → per-address JSON (live or one-off)
api/            Go: read-only HTTP API over the batch output
web/            Next.js: recap, /personas, share pages, preview card
data/           local output (git-ignored)
```

```sh
# Go (batch/ and api/)
gofmt -l . && go vet ./... && go test ./...

# web/
npm ci
npm test              # display rules, fixtures, and every address in data/out if present
npm run typecheck && npm run lint
npm run e2e           # Playwright with system Chrome; starts the api and a dev server
docker compose --profile dev up web-dev   # dev server with hot reload on :3001
```

With `WRAPPED_FIXTURES=1`, `http://localhost:3001/s1/g1wrappedsampleqqqqqqqqqqqqqqqqqqqqqqqqq?fixture=full`
renders a full recap without any indexer data.

## Contributing & Support

- Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request.
- Found a bug or have an idea? Open an [issue](https://github.com/wookja-0/gno-wrapped/issues).

## License

[MIT](LICENSE). Third-party assets listed under Credits keep their own licenses.

## Credits

- Fonts: [Archivo](https://fonts.google.com/specimen/Archivo), [JetBrains Mono](https://www.jetbrains.com/lp/mono/),
  [Silkscreen](https://fonts.google.com/specimen/Silkscreen) (SIL Open Font License), via Fontsource.
- Adena icon from [onbloc/adena-wallet](https://github.com/onbloc/adena-wallet), Gnoscan mark from
  [onbloc/gnoscan](https://github.com/onbloc/gnoscan), GnoSwap mark from
  [gnoswap-labs/gnoswap-interface](https://github.com/gnoswap-labs/gnoswap-interface) (all GPL-3.0).
- Favicon and gno.land mark from [gnolang/gno](https://github.com/gnolang/gno) (GNO Network General Public License).
- X, Discord and GitHub icons from [Simple Icons](https://simpleicons.org) (CC0).
- Data from the [gno.land](https://gno.land) tx-indexer; explorer links to [Gnoscan](https://gnoscan.io).
