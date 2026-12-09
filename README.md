# Drass

<p align="center">
  <img src="assets/drass-readme.svg" alt="Drass stock lending and borrowing prototype with an illustrative market chart" width="100%" />
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-UI-61DAFB?logo=react&logoColor=20232A" alt="React" />
  <img src="https://img.shields.io/badge/Vite-Dev%20server-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Lucide-Icons-F06B5D?logo=lucide&logoColor=white" alt="Lucide icons" />
</p>

Drass is a frontend prototype for a Stock Lending and Borrowing (SLBM) experience. It demonstrates how investors could explore lending demand, compare indicative rental rates, and manage lending or borrowing activity through an exchange-style terminal.

> **Prototype notice:** This repository contains a user-interface demo, not a live brokerage or exchange integration. Authentication, account activation, orders, portfolio positions, and market activity are simulated in the browser. Do not use the displayed data or calculations to make investment decisions.

## Features

- Product overview with lender and borrower explanations, an SLBM return calculator, and FAQs.
- Exchange-style terminal with watchlists, live-demand and market-watch tables, offer and borrow flows, a rental portfolio, and order views.
- Search and filtering, light and dark themes, and responsive navigation.
- Sample market and portfolio data, with optional spot quote refresh support for a separately implemented API.

## Run locally

### Requirements

- Node.js 20.19+ or 22.12+.
- npm.

### Setup

```sh
npm install
npm run dev
```

Open the local URL printed by Vite in your terminal.

## Demo behavior and data

The landing page's login and account-opening forms accept an email address to enter the demo terminal; they do not verify identity or create an account. The email is kept in `sessionStorage`, and the selected theme is kept in `localStorage`.

Watchlists, demand, market-watch rows, holdings, and past orders are defined as sample data in [`exchangeData.js`](./exchangeData.js). New orders, portfolio updates, recalls, and cancellations update in-memory React state and are not persisted to a server.

The terminal requests spot quotes from:

```text
GET /api/live-quotes?symbols=SYMBOL1,SYMBOL2
```

For live quote state, the response is expected to be JSON in this shape:

```json
{
  "ok": true,
  "updatedAt": "2026-12-09T10:30:00Z",
  "quotes": {
    "^NSEI": { "ltp": 25935.35, "change": 14.15, "pct": 0.05 }
  }
}
```

No API server or Vite proxy for this endpoint is included. When the request is unavailable or the response is not successful, the interface uses its bundled sample quotes. The sample values are illustrative and may be stale.

## Project structure

- `src.jsx` - landing page, navigation, calculator, theme, and demo sign-in flow.
- `ExchangePage.jsx` - exchange terminal and simulated trading workflows.
- `exchangeData.js` - sample market, watchlist, portfolio, and order data.
- `style.css` - application styles and theme definitions.
- `index.html` - document shell and page metadata.
- `vite.config.js` - Vite development server configuration.

## Technology

React, Vite, and Lucide icons.

## Disclaimer

Drass is presented as an interface prototype. It does not place or route orders, provide verified market data, or establish a brokerage, depository, or exchange account. SLBM availability, eligibility, charges, settlement, and regulatory requirements depend on the applicable broker, exchange, clearing corporation, and current rules. Verify all details with the relevant regulated provider before acting.