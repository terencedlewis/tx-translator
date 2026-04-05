# TX Translator

TX Translator is a lightweight web app that converts raw Ethereum transaction data into plain-English explanations. Users can paste a transaction hash and quickly understand what happened without manually decoding JSON fields.

## Product Description

TX Translator is designed for non-technical users, support teams, and crypto-curious builders who need quick transaction clarity.

The product focuses on:
- Fast hash-to-summary translation
- Human-readable transaction context
- Key execution metrics in a clean interface
- Easy verification links and copy actions

It runs as a simple Node.js + Express backend with a static frontend and Etherscan API integration.

## Epic

### Epic: Human-Friendly Ethereum Transaction Understanding

Deliver a web experience where any user can paste an Ethereum transaction hash and immediately understand:
- Who sent the transaction
- Where it went
- What kind of action it was
- Whether it succeeded
- What it cost in gas
- When and where it was included on-chain

## Features

### Current Release Features

- Transaction hash input and validation
- Backend transaction fetch via Etherscan V2 proxy API
- Receipt fetch for status and gas metrics
- Human-readable summary sentence
- Structured results view with:
  - status chips
  - value, fee, gas, block, and time metrics
  - from/to address cards
  - copy address actions
  - address links to Etherscan
  - collapsible raw JSON view
- Dark mode visual theme
- Error handling for invalid hash and API failures
  
### Demo
<img width="841" height="900" alt="Screenshot 2026-04-05 at 6 38 15 PM" src="https://github.com/user-attachments/assets/81e022c3-883e-4709-8e8b-2818e2fbc55b" />

### Late Release Features (Deferred)

The following 4 improvements are deferred to a later release:

1. Theme toggle (light/dark switch)
2. Direct transaction link button to Etherscan
3. Token method selector detection (e.g., transfer/approve labeling)
4. Relative time display (for example, "5 minutes ago") alongside exact timestamp

## User Stories

### Core User Stories

1. As a user, I want to paste a transaction hash so that I can quickly inspect what happened.
2. As a user, I want a plain-English summary so that I can understand the transaction without reading raw blockchain fields.
3. As a user, I want to see sender, recipient, value, and status so that I can verify the transaction outcome.
4. As a user, I want to see gas used and estimated fee so that I can understand transaction cost.
5. As a user, I want to see block/time information so that I can confirm when it was finalized.
6. As a user, I want copy buttons for addresses so that I can reuse them in wallets or explorers.
7. As a user, I want access to raw JSON so that I can inspect low-level details when needed.

### Deferred User Stories (Late Release)

1. As a user, I want to toggle between light and dark themes so that I can choose my preferred viewing style.
2. As a user, I want a direct transaction explorer link so that I can quickly open the full transaction page.
3. As a user, I want common token function calls identified so that I can tell whether a transaction was transfer, approve, or swap-like behavior.
4. As a user, I want relative time text so that I can understand recency at a glance.

## Getting Started

1. Install dependencies:

```bash
npm install
```

2. Create a `.env` file in the project root:

```env
ETHERSCAN_API_KEY=YOUR_KEY_HERE
ETHERSCAN_CHAIN_ID=1
```

3. Start the server:

```bash
node index.js
```

4. Open the app:

- http://localhost:3000

## API Endpoints

- `GET /health` - service health status
- `GET /api` - basic service info
- `GET /tx/:hash` - translated transaction payload (`summary`, `tx`, `receipt`)
