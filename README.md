# Realm Wrapped

[![CI](https://github.com/wookja-0/realm-wrapped/actions/workflows/release.yml/badge.svg?branch=main)](https://github.com/wookja-0/realm-wrapped/actions/workflows/release.yml)
[![onyx-1: live](https://img.shields.io/badge/onyx--1-live-2EA043.svg)](https://onyx.testnets.gno.land/r/nym-realmwrapped001/wrapped/v2)
[![realm tests: 13 unit · 4 golden](https://img.shields.io/badge/realm%20tests-13%20unit%20%C2%B7%204%20golden-6E56F0.svg)](#tests)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

**Your gno.land Mainnet Season 1, unwrapped, then signed on chain.**

Paste a `g1…` address and get a recap of the season: when you arrived, the realms you called, your
swaps and gas, a season persona, achievements, and cards to share. Then sign the **season yearbook**,
a realm on the Onyx testnet that checks your persona and achievements against a Merkle root of every
recap, so other realms can read them back.

**[Open the app](https://realmwrapped.wookjin.cloud)** ·
**[The yearbook on gnoweb](https://onyx.testnets.gno.land/r/nym-realmwrapped001/wrapped/v2)** ·
**Demo video (coming)** ·
[Check it on chain](#check-it-on-chain) ·
[Security model](#security-model)

![A recap: the season persona Realm Hopper with its pixel badge, its rank among Realm Hoppers, and the first headline cards](docs/screenshots/recap.png)

Built for the [Gnome Tavern](https://dorahacks.io/hackathon/gnome-tavern) hackathon. The yearbook realm,
the Merkle claims and the signing flow were built during the program; the recap site existed
before it ([what was built when](#built-during-gnome-tavern)).

## Contents

- [From a recap to a signature](#from-a-recap-to-a-signature)
- [Check it on chain](#check-it-on-chain)
- [What it is](#what-it-is)
- [How it works](#how-it-works)
- [The yearbook realm](#the-yearbook-realm)
- [Deployments](#deployments)
- [Security model](#security-model)
- [Tests](#tests)
- [The recap](#the-recap)
- [Privacy](#privacy)
- [Built during Gnome Tavern](#built-during-gnome-tavern)
- [Run it yourself](#run-it-yourself)

## From a recap to a signature

The first two steps need no wallet; the whole path takes a few minutes.

1. **[A shared recap](https://realmwrapped.wookjin.cloud/s1/s/eev8shll133d)**: a real Season 1 recap,
   as a share link shows it (no address in it). Press **Play your story** for the full-screen version.
2. **[The yearbook on gnoweb](https://onyx.testnets.gno.land/r/nym-realmwrapped001/wrapped/v2)**: every
   season and its signers per persona, rendered by the realm itself.
3. **Sign the demo season** with any [Adena](https://adena.app) address, no Season 1 activity needed:
   1. Get test GNOT from the [faucet](https://faucet.gno.land) (signing costs about 0.5 GNOT, mostly a
      storage deposit; see [Costs](#costs)).
   2. On the [home page](https://realmwrapped.wookjin.cloud), scroll to **Try signing the yearbook**,
      leave a line and press **Sign the demo with Adena**. Adena switches to Onyx for the transaction.
   3. The card turns to **Signed the demo yearbook.** with a link to your line on gnoweb.
4. **With Season 1 activity**, paste your address (or **Connect Adena**) on the home page. Your recap
   ends with **Sign the Season 1 yearbook**: the same flow, with your persona and achievements proven
   against the season's root.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/yearbook.png" alt="The Season 1 yearbook card on a recap: the persona to sign with, a line to leave, and Sign with Adena"></td>
    <td width="50%"><img src="docs/screenshots/gnoweb.png" alt="The realm's season page on gnoweb: the season's status, its signer count, and signers per persona"></td>
  </tr>
</table>

## Check it on chain

| What we say | Where to see it |
|---|---|
| The yearbook runs on Onyx | [gnoweb](https://onyx.testnets.gno.land/r/nym-realmwrapped001/wrapped/v2): the **Source** tab is [`gno/r/wrapped/v2`](gno/r/wrapped/v2). |
| The package passed the chain's automated package checks | [gpas](https://gpas.onyx.testnets.gno.land/?path=gno.land/r/nym-realmwrapped001/wrapped/v2) lists it as `passed`. |
| Nobody can sign with another address's recap | The realm builds the leaf from the caller's address ([`Sign`](gno/r/wrapped/v2/wrapped.gno)); `TestSignRejectsAnotherAddressesProof` replays one address's proof from another. |
| The recap numbers come from mainnet | The batch reads `gnoland-1` through the public [tx-indexer](https://github.com/gnolang/tx-indexer); every day on a recap's calendar links its transactions on [Gnoscan](https://gnoscan.io). |
| Your proof is the one in the root | `GET /api/claim/s1/<address>` on the site returns your leaf, index and proof; [`batch/claim.go`](batch/claim.go) builds them with the same tree `crypto/merkle` verifies. |
| Activity so far | The first Season 1 signature is the author's personal wallet. Every other signature is someone trying it. |

## What it is

Two parts, one off chain and one on chain.

- **The recap** (off chain): a Go batch follows `gnoland-1` live and builds a recap per address: a
  persona out of nine, eleven achievements with their rarity, ranks, a calendar, realms and GnoSwap
  activity. A Next.js site shows it, in five languages, with share links that never carry the address.
- **The yearbook** (on chain): a realm where each address signs its own season. The persona and
  achievements it signs with are proven against a Merkle root of every recap, posted once per season.
  A signature is public and readable by other realms: `PersonaOf(season, addr)` and
  `HasAchievement(season, addr, id)` let a realm greet Day One Explorers or gate a quest on Citizen.

Season recaps are usually a picture you post and forget. Here the season ends up as state on chain, signed
by the people in it.

## How it works

```mermaid
flowchart LR
  chain[(gnoland-1)] --> indexer[tx-indexer] --> batch
  batch -->|recap JSON| api --> web[web: Next.js]
  batch -->|claim: Merkle root + proofs| api
  admin([admin]) -->|SetRoot| realm[[yearbook realm<br/>onyx-1]]
  web -->|leaf + proof| adena([Adena]) -->|Sign| realm
  realm -->|Render| gnoweb
  realm -->|PersonaOf · HasAchievement| other[[other realms]]
```

1. The batch builds every address's recap from mainnet, then `wrapped claim` snapshots the season into
   a Merkle tree: one leaf per address, `season|address|persona|ids` (achievement ids sorted and
   comma-joined), in Tendermint's simple Merkle tree, the one Gno's `crypto/merkle` verifies.
2. The admin posts the root with `SetRoot`. Season 1's root covers 5,507 addresses, data as of 2026-12-10.
3. On the recap, **Sign with Adena** fetches the address's leaf and proof and sends `Sign` with them.
   The realm rebuilds the leaf from the **caller's** address and verifies it against the root.
4. Adena doesn't always answer once it has switched networks for a transaction, so the site also polls
   the chain and shows the signature as soon as the realm has it.

```mermaid
sequenceDiagram
  participant U as You (Adena)
  participant W as Realm Wrapped
  participant R as yearbook realm
  W->>W: GET /api/claim/s1/<you>
  W->>U: Sign(s1, persona, ids, index, total, proof, line)
  U->>R: signed transaction on onyx-1
  R->>R: leaf = s1|caller|persona|ids, verify against root
  R-->>W: PersonaOf(s1, you) = persona
```

## The yearbook realm

`gno.land/r/nym-realmwrapped001/wrapped/v2`, source in [`gno/r/wrapped/v2`](gno/r/wrapped/v2) (about
430 lines, tests apart).

| Function | Who may call | What it does |
|---|---|---|
| `Sign(season, persona, ids, index, total, proof, line)` | anyone, for their own address | Verifies the caller's leaf against the season's root and records the persona, achievements and line. Signing again replaces the line. |
| `SignDemo(line)` | anyone | Signs the open `demo` season as `visitor`, with no proof. |
| `PersonaOf(season, addr)` · `HasAchievement(season, addr, id)` | anyone, other realms too | Read a signature. |
| `Signers(season, persona)` | anyone | Signers with a persona, or the whole season with `""`. O(1). |
| `SetRoot(season, root, dataAsOf, final)` | admin | Posts or replaces a season's root; a final season can't change. |
| `Hide(season, addr)` | admin | Hides a line. The signature, persona and achievements stay. |
| `SetAdmin(addr)` · `Admin()` | admin · anyone | Hands on or reads the admin role. |

| gnoweb page | Shows |
|---|---|
| [`:`](https://onyx.testnets.gno.land/r/nym-realmwrapped001/wrapped/v2) | Every season with its signer count |
| [`:s1`](https://onyx.testnets.gno.land/r/nym-realmwrapped001/wrapped/v2:s1) | The season's status and signers per persona |
| `:s1/<persona>?page=N` | That persona's signers, achievements and lines, 50 a page |
| `:s1/<address>` | One signature: persona, achievements, block, line |

**Limits.** A line is at most 140 characters and renders as escaped plain text. Season ids are
lowercase letters, digits and dashes, up to 32. Lists are paged 50 at a time; every count is kept,
never walked. Every call refuses coins: nothing here takes any.

### Costs

Measured on onyx-1 on 2026-12-10. Storage costs 100 ugnot a byte; `GNOT` = 1,000,000 ugnot.

| Action | Gas used | Storage | Paid |
|---|---:|---:|---|
| Deploy v2 | 37,660,338 | | |
| `SetRoot` (a new season) | 5,108,405 | 4,900 bytes | 0.49 GNOT deposit |
| `Sign`, Season 1 | 11,752,003 | 4,849 bytes | 0.48 GNOT deposit, 0.013 GNOT fee |
| `SignDemo` | 5,315,078 | 4,884 bytes | 0.49 GNOT deposit, 0.006 GNOT fee |

The storage deposit is held while the signature is on chain.

### Check the root

The realm can't read mainnet, so a season's root is the admin's word until you check it. Every root
names the mainnet block its data runs to ([`Root`](gno/r/wrapped/v3/wrapped.gno), the season's page and
the `RootPosted` event), and anyone can rebuild it from mainnet up to that block:

```sh
docker compose build batch
docker compose run --rm batch root <block>   # a quarter of an hour: it reads the season off the public indexer
```

It prints the root, the date and the shares to compare with the ones on chain. It uses a directory of
its own, so it doesn't touch a running site's data.

## Deployments

All on `onyx-1`, in the namespace `nym-realmwrapped001`, registered with
[`r/sys/namereg/v0`](https://onyx.testnets.gno.land/r/sys/namereg/v0).

| Version | Path | Height | Tx | |
|---|---|---:|---|---|
| **v2** | [`…/wrapped/v2`](https://onyx.testnets.gno.land/r/nym-realmwrapped001/wrapped/v2) | 1755141 | `mZAqsazHZoPpQNXFcv2p3H3SoEnoJ7n4iAgbuIY7xLo=` | Live. The site signs here. Season 1 root posted at 1755156 (`lg9zzIlWy2eTuNMv3iZUCZvPjgvNUeNrYPq2y+X6MQs=`). |
| v1 | [`…/wrapped`](https://onyx.testnets.gno.land/r/nym-realmwrapped001/wrapped) | 1754155 | `usUjYCRjbWp+Osq9tZdvxzXoNXkF1usR/r2IQGvQe2o=` | Superseded: counted by walking every signer and kept coins sent by mistake. Read-only from here on. |

v2 keeps v1's calls and leaf, so the Season 1 root carried over unchanged.

## Security model

| Attack | Why it fails |
|---|---|
| Signing with someone else's recap | The leaf is built from `cur.Previous().Address()`; a proof only verifies for the address in its leaf. |
| Claiming a better persona or more achievements | They are part of the leaf; any change breaks the proof. |
| Coins sent by mistake getting stuck | Every call panics when coins are attached, so the transaction reverts and the coins stay with the sender. |
| Markdown or HTML injection in a line | Lines render through `p/nt/markdown/sanitize`: escaped inline text in tables and on the signature page. |
| A page too big to render | Persona lists are paged 50 at a time; counts are kept as tree sizes, never computed by walking. |
| Rewriting a finished season | `SetRoot` refuses a season marked final. |

**What the admin can do:** post or replace the root of a season that isn't final, hide a line, and hand
the role on. **What it can't:** sign for anyone, change a signature's persona or achievements, or touch
coins (the realm holds none).

**What you trust.** The realm can't read mainnet, so the root is built off chain from public data by the
batch in this repo, and posted by the admin. You can check your own leaf and proof against the on-chain
root, and the batch is open source, but rebuilding the whole root takes the same data cut-off.

**What it doesn't do (yet).**

- The `demo` season is open by design: anyone can sign it from as many addresses as they like, each
  paying its own storage deposit.
- A realm can call `Sign` or `SignDemo`; it then signs as itself (its own address), never as a user.
- The admin is a single key.
- Season 1's root is a snapshot of 2026-12-10. Activity after it counts once a new root is posted.
- The recap is mainnet data; the yearbook is on the Onyx testnet, which may be reset.

## Tests

| Part | Tests |
|---|---|
| Yearbook realm v2 | 13 unit tests and 4 golden filetests (demo signing and its page, admin-only roots, refused coins, paging), on gno master and v1.8.1 |
| Yearbook realm v1 | 9 unit tests |
| batch (Go) | 25, including the Merkle tree against the realm's test vectors |
| api (Go) | 9 |
| web | 127 Vitest and 98 Playwright end-to-end tests, including signing with a stubbed Adena, a testnet that doesn't answer, and a phone-sized layout |

CI runs all of it on every pull request, the realms against gno master.

```sh
cd gno && gno test -v ./r/wrapped/v2 && gno lint ./r/wrapped/v2
cd batch && go test ./...
cd web && npm test && npm run e2e
```

## The recap

- **Season persona**: one of nine, picked by rules checked in order, with the reason in your own
  numbers. The pixel badge flips to show your rank among the same persona.
- **Achievements**: eleven, from Early Arrival to Citizen (a governance vote) and Token Gardener
  (GnoSwap liquidity, staking or delegation), each with its rarity. The rest wait as silhouettes with
  their rule, and while the season is live, **Next up** shows how close you are.
- **Your season in numbers**: arrival day and order, transactions, a calendar with your longest streak
  (each day links to Gnoscan), your hours in your own time zone, your top realms and your place among
  each one's callers, swaps, positions and votes.
- **Story mode**: the recap as full-screen cards, ending with a certificate once the season is over.
- **Sharing**: a post for X and Discord, a 1200×630 preview card, a 1080×1920 image and a 1080×1350
  trading card. **Compare** puts two share links side by side.
- **Around the season**: `/personas` and `/personas/<id>`, `/season` for the whole chain, and up to five
  wallets added up on one page.
- **Five languages** (English, Korean, Japanese, Chinese, Spanish), light and dark, and a Table view for
  every chart.

The rules are in [`batch/build.go`](batch/build.go) and [`batch/achievements.go`](batch/achievements.go).

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/home.png" alt="The home page: the season's live address and transaction counts, paste an address or connect Adena, with pixel badges floating around Unwrapped"></td>
    <td width="50%"><img src="docs/screenshots/share.png" alt="Share your Wrapped: the trading card, buttons to share or save, the preview card for X and Discord, and Compare"></td>
  </tr>
</table>

![The Season 1 set on the home page: nine trading cards, one per persona, fanned out, each with the season's real numbers](docs/screenshots/season-set.png)

<p align="center">
  <img src="docs/screenshots/story-arrival.png" width="220" alt="Story mode on a phone: arrived on mainnet on day 22">
  <img src="docs/screenshots/story-achievements.png" width="220" alt="Story mode: the achievements unlocked">
  <img src="docs/screenshots/story-persona.png" width="220" alt="Story mode: the season persona, Realm Hopper">
</p>

## Privacy

The site sets no cookies and loads no third-party scripts. Visits are counted on the server as per-day
totals only; no IP address, wallet address or user agent is stored (`api/stats.go`).

All data is public on-chain data, and share links still never carry the address:

- Each address gets a random share ID (`/s1/s/<id>`), not derived from the address.
- Behind a share link the recap is redacted: no address in any form, no transaction hash, no exact
  arrival order, no hour-by-hour pattern, and realm paths that contain the address are masked.
- Persona pages show aggregates only, leave bots out, and hide anything counted over fewer than five
  addresses.

Exact stats are still derived from public data, so a determined person could match a shared recap
against the chain. Share links prevent casual exposure; they don't make a recap anonymous.

Signing the yearbook is different: a signature is public by design, with your address, persona,
achievements and line.

## Built during Gnome Tavern

The recap site started on 2026-10-20 as a Mainnet Season 1 recap and took the name Realm Wrapped for
the hackathon. The git history has every step.

| When | What |
|---|---|
| Before 2026-11-23 | The recap: the live batch, the api, the site, personas, achievements, share links and story mode |
| 2026-12-04 – 12-07 | Its own host, collectible cards with rarity foils, per-day visit totals |
| 2026-12-10 | **The yearbook realm** and its namespace, **Merkle claims** from the batch, **signing with Adena** from the recap, the open **demo season**, a full redesign, Japanese, Chinese and Spanish, and a CDN |
| 2026-12-10 – | **Realm v2** (refused coins, paged signers, golden filetests), CI for the realms against gno master |

## Run it yourself

Requires Docker.

```sh
cp .env.example .env                          # optional: every setting has a default
docker compose up -d --build ingest api web   # live batch, api on :8080, web on :3000
docker compose logs -f ingest                 # follow the chain
```

Open http://localhost:3000. The first start fetches the whole season from the indexer (about 180 range
queries, a few minutes, ~20 MB); after that only new blocks. Back up `data/share-ids.json`: share links
depend on it.

To deploy your own yearbook, build a claim snapshot and post its root:

```sh
docker compose stop ingest && docker compose run --rm batch claim   # data/out/s1/claim/root.json
docker compose start ingest
gnokey maketx addpkg -pkgdir ./gno/r/wrapped/v2 -pkgpath gno.land/r/<namespace>/wrapped/v2 \
  -gas-fee 1000000ugnot -gas-wanted 100000000 -broadcast -chainid onyx-1 \
  -remote https://rpc.onyx.testnets.gno.land:443 <key>
gnokey maketx call -pkgpath gno.land/r/<namespace>/wrapped/v2 -func SetRoot \
  -args s1 -args <root> -args <date> -args false \
  -gas-fee 1000000ugnot -gas-wanted 10000000 -broadcast -chainid onyx-1 \
  -remote https://rpc.onyx.testnets.gno.land:443 <key>
```

Then point the site at it with `NEXT_PUBLIC_YEARBOOK_REALM_PATH`.

<details>
<summary>How the batch follows the chain</summary>

```
                 ┌──────────── HTTP catch-up ────────────┐
tx-indexer ──────┤                                        ├──▶ batch (ingest) ──▶ data/out ──▶ api ──▶ web ──▶ browser
 (gnoland-1)     └──── GraphQL WebSocket subscription ────┘
```

- **batch** (Go) catches up with range queries, then follows new blocks over the tx-indexer's GraphQL
  subscriptions. It applies a block once all of its transactions have arrived, rewrites changed
  per-address JSON every couple of seconds, and refills any gap with range queries. Users never hit
  the indexer.
- Every range is checked against its blocks' tx counts before it's cached. On start, and when a check
  every 10 minutes finds the cache's tx count differing from the chain's `total_txs`, the batch
  verifies every cached chunk and fetches again the ones that don't add up.
- **api** (Go) serves the batch output read-only. **web** (Next.js) reads only the api.

One-off commands: `docker compose run --rm batch stats` (distributions, read-only), `build` (rebuild
from the cache), `verify` (check the cache against the chain) and `claim` (a yearbook snapshot). `fetch`,
`verify`, `build` and `all` take a lock on the data directory, so they refuse to run while `ingest` is up.

</details>

<details>
<summary>Configuration</summary>

`docker compose` reads [`.env`](.env.example). Outside compose, each service reads its own environment.

**batch**

| Env | Default | |
| --- | --- | --- |
| `INDEXER_URL` | `https://indexer.gno.land/graphql/query` | tx-indexer GraphQL endpoint (`gnoland-1`) |
| `INDEXER_WS_URL` | `INDEXER_URL` with `https`→`wss` | GraphQL WebSocket endpoint |
| `CHUNK_BLOCKS` | `10000` | blocks per range query |
| `REQUEST_DELAY` | `3s` | minimum gap between range queries |
| `DATA_DIR` | `../data` | raw cache, share IDs and output |

**api**

| Env | Default | |
| --- | --- | --- |
| `DATA_DIR` | `../data/out` | batch output |
| `LISTEN_ADDR` | `:8080` | |
| `STATS_FILE` | (memory only) | where the per-day visit totals are saved |
| `GEOIP_DB` | (no countries) | country database in MaxMind format; the image ships DB-IP's IP to Country Lite |

Endpoints: `GET /v1/{season}/{address}`, `/v1/{season}/share/{id}`, `/v1/{season}/personas`,
`/v1/{season}/season`, `/v1/{season}/{address}/days/{date}`, `/v1/{season}/claim/{address}`,
`/v1/{season}`, `/healthz`.

**web**

| Env | |
| --- | --- |
| `WRAPPED_API_URL` | api base URL (default `http://localhost:8080`) |
| `NEXT_PUBLIC_SHARE_BASE_URL` | public origin for share links and `og:image` (build time) |
| `NEXT_PUBLIC_YEARBOOK_REALM_PATH` | the yearbook realm (default `gno.land/r/nym-realmwrapped001/wrapped/v2`) |
| `WRAPPED_FIXTURES`, `NEXT_PUBLIC_WRAPPED_FIXTURES` | `1` serves the design fixtures (`?fixture=full`) for development and tests |

</details>

### Repository layout

```
batch/      Go: indexer → raw cache → per-address recaps, and the yearbook's Merkle claims
api/        Go: read-only HTTP API over the batch output
web/        Next.js: the recap, share pages, preview cards, and signing with Adena
gno/r/      the yearbook realm: wrapped (v1, superseded) and wrapped/v2
deploy/     Caddy, compose and the release script for the host
```

## License

[MIT](LICENSE). Third-party assets keep their own licenses: fonts ([Archivo](https://fonts.google.com/specimen/Archivo),
[JetBrains Mono](https://www.jetbrains.com/lp/mono/), [Silkscreen](https://fonts.google.com/specimen/Silkscreen),
SIL OFL), the Adena icon and Gnoscan mark ([onbloc](https://github.com/onbloc), GPL-3.0), the GnoSwap mark
([gnoswap-labs](https://github.com/gnoswap-labs/gnoswap-interface), GPL-3.0), the gno.land mark
([gnolang/gno](https://github.com/gnolang/gno), GNO Network GPL), and X, Discord and GitHub icons
([Simple Icons](https://simpleicons.org), CC0). Country data: DB-IP's IP to Country Lite (CC BY 4.0).
