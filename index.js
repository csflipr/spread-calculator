export const MARKETS = {
  steam:    { name: "Steam Market", seller_fee: 0.15,  buyer_fee: 0.0   },
  skinport: { name: "Skinport",     seller_fee: 0.08,  buyer_fee: 0.0   },
  csfloat:  { name: "CSFloat",      seller_fee: 0.02,  buyer_fee: 0.0   },
  dmarket:  { name: "DMarket",      seller_fee: 0.05,  buyer_fee: 0.025 },
  buff163:  { name: "Buff163",      seller_fee: 0.025, buyer_fee: 0.0   },
};

const DEFAULTS = {
  minProfitUsd: 3.0,
  minProfitPct: 5.0,
  maxProfitPct: 80.0,
  safetyMarginPct: 2.0,
  markets: MARKETS,
};

export function buyCost(price, marketKey, opts = {}) {
  const m = (opts.markets ?? DEFAULTS.markets)[marketKey];
  if (!m) throw new Error(`unknown market: ${marketKey}`);
  return price * (1 + m.buyer_fee);
}

export function sellProceeds(price, marketKey, opts = {}) {
  const m = (opts.markets ?? DEFAULTS.markets)[marketKey];
  if (!m) throw new Error(`unknown market: ${marketKey}`);
  return price * (1 - m.seller_fee);
}

export function findArbitrage(marketHashName, prices, options = {}) {
  const opts = { ...DEFAULTS, ...options };
  const minPrices = {};
  for (const [mkt, data] of Object.entries(prices)) {
    if (!opts.markets[mkt]) continue;
    const price = data?.min_price ?? data?.lowest_price;
    if (typeof price === "number" && price > 0) minPrices[mkt] = price;
  }
  const keys = Object.keys(minPrices);
  if (keys.length < 2) return null;

  let best = null;
  for (const buyMkt of keys) {
    for (const sellMkt of keys) {
      if (buyMkt === sellMkt) continue;
      const cost = buyCost(minPrices[buyMkt], buyMkt, opts);
      let proceeds = sellProceeds(minPrices[sellMkt], sellMkt, opts);
      proceeds *= 1 - opts.safetyMarginPct / 100;
      const profit = proceeds - cost;
      if (cost <= 0) continue;
      const pct = (profit / cost) * 100;

      if (profit < opts.minProfitUsd)  continue;
      if (pct    < opts.minProfitPct)  continue;
      if (pct    > opts.maxProfitPct)  continue;

      if (best === null || profit > best.profit_usd) {
        best = {
          market_hash_name: marketHashName,
          buy_market: buyMkt,
          buy_price: round2(cost),
          sell_market: sellMkt,
          sell_price_listed: round2(minPrices[sellMkt]),
          sell_proceeds: round2(proceeds),
          profit_usd: round2(profit),
          profit_pct: round2(pct),
        };
      }
    }
  }
  return best;
}

function round2(n) { return Math.round(n * 100) / 100; }
