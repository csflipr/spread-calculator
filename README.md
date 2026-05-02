# cs2-spread

Fee-aware cross-marketplace arbitrage math for CS2 skins. Zero dependencies, ESM, ~80 lines.

```bash
npm install cs2-spread
```

## Usage

```js
import { findArbitrage } from "cs2-spread";

const prices = {
  skinport: { min_price: 42.30 },
  steam:    { min_price: 58.00 },
  csfloat:  { min_price: 41.00 },
};

const opp = findArbitrage("AK-47 | Redline (Field-Tested)", prices);

console.log(opp);
// {
//   market_hash_name: "AK-47 | Redline (Field-Tested)",
//   buy_market: "skinport",
//   buy_price: 42.30,
//   sell_market: "steam",
//   sell_price_listed: 58.00,
//   sell_proceeds: 49.30,
//   profit_usd: 7.00,
//   profit_pct: 16.55,
// }
```

`findArbitrage(marketHashName, prices, options?)` walks every (buy, sell) pair across the supplied marketplaces, applies seller and buyer fees plus a configurable safety margin, and returns the **most profitable** route - or `null` if no pair clears the thresholds.

## Fee model (April 2026)

| Marketplace    | Seller fee | Buyer fee |
|----------------|-----------:|----------:|
| Steam Market   | 15.0%      | 0.0%      |
| Skinport       |  8.0%      | 0.0%      |
| CSFloat        |  2.0%      | 0.0%      |
| DMarket        |  5.0%      | 2.5%      |
| Buff163        |  2.5%      | 0.0%      |

Override or extend via `options.markets`:

```js
findArbitrage("X", prices, {
  markets: {
    steam:    { name: "Steam",    seller_fee: 0.15, buyer_fee: 0 },
    skinport: { name: "Skinport", seller_fee: 0.06, buyer_fee: 0 }, // €1k+ tier
  },
});
```

## Math

```
buy_total      = listed_buy  × (1 + buyer_fee)
sell_proceeds  = listed_sell × (1 - seller_fee) × (1 - safety_margin)
profit         = sell_proceeds - buy_total
```

A pair must clear **all** of:
- `profit_usd ≥ minProfitUsd` (default `3.0`)
- `profit_pct ≥ minProfitPct` (default `5.0`)
- `profit_pct ≤ maxProfitPct` (default `80.0` - caps stale-listing artifacts)

## Options

| Option            | Default | Meaning                                                     |
|-------------------|--------:|-------------------------------------------------------------|
| `minProfitUsd`    | `3.0`   | Minimum absolute profit in dollars                          |
| `minProfitPct`    | `5.0`   | Minimum ROI in percent                                      |
| `maxProfitPct`    | `80.0`  | Reject anything above (almost always a stale/sniped listing)|
| `safetyMarginPct` | `2.0`   | Haircut on sell proceeds for slippage                       |
| `markets`         | built-in| Per-market fee table (override or replace)                  |

## Why it exists

Hand-rolling fee math across five marketplaces - each with seller and buyer fees, regional surcharges, and outlier listings - is tedious and error-prone. This module is the math piece extracted from a working scanner.

It does **not** scrape any marketplace, fetch any prices, or know anything about HTTP. You feed it numbers, it gives you the best route.

## License

MIT.
