# SolPocket — Your 1-minute Solana companion

A mobile-first consumer app for people who hold a little Solana and don't want a trading terminal. SolPocket answers, in plain English: *what happened today, what am I saving toward, and did my price arrive?* — then lets you peek at any wallet read-only and share a friendly daily card.

Built during the CoinGecko × Superteam **Long Tail** hackathon for the **Consumer Apps** track. It is a distinct project from our AI Agents and Analytics entries.

## Features

- **Today at a glance** — one friendly sentence summarising SOL and the day's best/softest Solana-ecosystem coins.
- **Price cards + pocket list** — searchable Solana-ecosystem coins with 24h moves; star coins into a watchlist kept in `localStorage`.
- **Save a little, often** — a DCA/savings planner (amount, frequency, months) with plain-English scenarios. Clearly labelled as a sketch, not financial advice.
- **Price alerts** — local above/below thresholds checked against the latest prices on open/refresh.
- **Peek at any wallet** — read-only SOL + token balances for any Solana address via public RPC. No wallet connection, no signing, no keys.
- **Share card** — generates a 1080×1080 PNG daily card (canvas) plus a copyable caption.
- 5-minute price cache; if the API is unreachable the app falls back to cached prices, then to clearly-labelled demo data. The badge always says which mode you're in.

## Screenshots

![Today at a glance and price cards](screenshots/1-today-prices.png)
![Savings planner and price alerts](screenshots/2-save-alerts.png)
![Wallet peek and share card](screenshots/3-wallet-share.png)

*Screenshots use labelled demo data.*

## Setup

No build step and no dependencies — it's static HTML/CSS/JS.

```bash
git clone <this-repo>
cd solpocket
python3 -m http.server 8000
# open http://localhost:8000
```

Or deploy the folder to any static host (e.g. GitHub Pages). Live demo: <DEMO_URL_PLACEHOLDER>

## How Coingecko API is used

CoinGecko data is the core of the product — every price, move, glance sentence, savings calculation, alert check and share card derives from it.

- `GET /api/v3/coins/markets?vs_currency=usd&category=solana-ecosystem&order=market_cap_desc&per_page=30&price_change_percentage=24h` on the public API: top Solana-ecosystem coins with price, 24h change, market cap and icons.
- Responses are cached in `localStorage` for 5 minutes to respect rate limits; failures degrade to cache, then to explicitly-labelled demo data.
- Users may optionally paste their own free CoinGecko **demo** key in the app; it is stored only in their browser's `localStorage` and sent only to CoinGecko as `x-cg-demo-api-key`. No API key of ours is embedded in the frontend, repo, or submission.
- Attribution: "Data by Coingecko API" appears in the header badge, price section, share card and footer wherever data is shown.

## How Solana is used

- **Read-only wallet peek** against Solana mainnet public RPC (`api.mainnet-beta.solana.com`): `getBalance` for SOL and `getTokenAccountsByOwner` (jsonParsed) for both the classic Token program and Token-2022, listing the largest token balances and valuing SOL with the CoinGecko price.
- Address format is validated client-side; nothing is ever connected, signed, or sent. The app never asks for a private key or seed phrase.
- The whole product is Solana-native: the coin universe is CoinGecko's `solana-ecosystem` category.

## Configuration

See `.env.example`. The static app needs no environment variables; the optional demo key is entered in-app by each user.

## Honest limitations

- Alerts are checked when the app is opened/refreshed (no push server) — by design for a no-backend consumer tool.
- The savings planner assumes a flat price; scenarios are illustrative.
- Public API rate limits can trigger cached/demo mode; the UI always labels the mode.

## AI disclosure

AI coding tools assisted development of this project during the hackathon. All code, logic and copy are in this repository and were reviewed and tested locally (syntax check, logic self-tests, local HTTP checks).
