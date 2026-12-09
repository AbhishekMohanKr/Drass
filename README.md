<p align="center">
  <img src="assets/drass-readme.svg" alt="Drass, a stock lending and borrowing prototype, with an illustrative market chart" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-UI-61DAFB?logo=react&logoColor=20232A" alt="React" />
  <img src="https://img.shields.io/badge/Vite-Dev%20server-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Lucide-Icons-F06B5D?logo=lucide&logoColor=white" alt="Lucide icons" />
</p>

# Drass

Drass is a frontend prototype exploring Stock Lending and Borrowing (SLBM). It pairs a product overview for lenders and borrowers with an exchange-style terminal for browsing indicative demand, comparing rental rates, and exploring order and portfolio workflows.

**Live demo:** [drass-ashy.vercel.app](https://drass-ashy.vercel.app)

> [!IMPORTANT]
> **Demo only.** This project does not connect to a broker, exchange, depository, or clearing corporation. Sign-in, account activation, orders, portfolio changes, and market activity are simulated. Market values and calculations are illustrative, not investment advice.

## Explore

- **Overview:** SLBM explanations, a rental-return calculator, and frequently asked questions.
- **Terminal:** Watchlists, live-demand and market-watch screens, make-offer and borrow flows, rental portfolio, order book, and past orders.
- **Interaction:** Search and filtering, light and dark themes, responsive navigation, and simulated order actions.
- **Market data:** Bundled sample quotes by default, with a hook for an optional live-quote API.

## Get started

### Requirements

- Node.js 20.19+ or 22.12+.
- npm.

### Install and run

```sh
npm install
npm run dev
```

Open the local address printed by Vite. The repository currently defines a development-server script only; it does not define build, test, or lint scripts.

## Demo data and state

The landing page accepts an email address to enter the terminal. This is a demo gate, not authentication: the email is stored in `sessionStorage` and is not verified. The theme preference is stored in `localStorage`.

Sample watchlists, market rows, eligible holdings, and past orders live in [`exchangeData.js`](./exchangeData.js). Orders, cancellations, recalls, and portfolio updates are held in React state and are not saved to a backend; refreshing the page resets the simulated activity.

## Optional quote API

The terminal requests spot quotes from `GET /api/live-quotes`, passing a comma-separated, URL-encoded `symbols` query parameter. A successful response should look like this:

```json
{
  "ok": true,
  "updatedAt": "2026-12-09T10:30:00Z",
  "quotes": {
    "^NSEI": { "ltp": 25935.35, "change": 14.15, "pct": 0.05 }
  }
}
```

The app refreshes quotes every 30 seconds and also provides a manual refresh action. This repository does not include the API server or configure a Vite proxy for it. If the endpoint is unavailable or returns an unsuccessful response, the UI falls back to bundled sample quotes.

## Project map

| File | Purpose |
| --- | --- |
| [`src.jsx`](./src.jsx) | Overview page, calculator, theme, navigation, and demo sign-in |
| [`ExchangePage.jsx`](./ExchangePage.jsx) | Exchange terminal and simulated workflows |
| [`exchangeData.js`](./exchangeData.js) | Sample quotes, watchlists, holdings, and orders |
| [`style.css`](./style.css) | Layout, responsive styles, and themes |
| [`index.html`](./index.html) | HTML shell, page metadata, and favicon |
| [`vite.config.js`](./vite.config.js) | Vite development-server configuration |
| [`assets/drass-readme.svg`](./assets/drass-readme.svg) | README cover illustration |

## Stack

React · Vite · Lucide React

## Important note

This prototype does not place or route real orders, provide verified market data, or open a financial account. SLBM eligibility, rates, charges, settlement, and regulatory requirements depend on the relevant regulated provider and current rules. Verify all details with that provider before taking action.