import test from "node:test";
import assert from "node:assert/strict";
import { findArbitrage, buyCost, sellProceeds, MARKETS } from "./index.js";

test("Steam takes 15% from sellers", () => {
  assert.equal(sellProceeds(100, "steam"), 85.0);
});

test("Skinport takes 8%", () => {
  assert.equal(sellProceeds(100, "skinport"), 92.0);
});

test("CSFloat takes only 2%", () => {
  assert.equal(sellProceeds(100, "csfloat"), 98.0);
});

test("DMarket charges buyers 2.5%", () => {
  assert.ok(Math.abs(buyCost(100, "dmarket") - 102.5) < 1e-9);
});

test("equal prices = no arbitrage", () => {
  const prices = { steam: { min_price: 50 }, skinport: { min_price: 50 } };
  assert.equal(findArbitrage("AK | Redline (FT)", prices), null);
});

test("Skinport → Steam catches the classic spread", () => {
  const prices = { skinport: { min_price: 42.30 }, steam: { min_price: 58.00 } };
  const r = findArbitrage("AK | Redline (FT)", prices);
  assert.ok(r);
  assert.equal(r.buy_market,  "skinport");
  assert.equal(r.sell_market, "steam");
  assert.ok(r.profit_usd > 0);
});

test("absurd ROI is rejected as stale-listing artifact", () => {
  const prices = { skinport: { min_price: 5 }, steam: { min_price: 100 } };
  assert.equal(findArbitrage("Bogus | Skin", prices), null);
});

test("min profit threshold filters tiny spreads", () => {
  const prices = { skinport: { min_price: 10 }, steam: { min_price: 11 } };
  assert.equal(findArbitrage("Tiny | Skin", prices), null);
});

test("custom market list", () => {
  const onlySteam = { steam: MARKETS.steam };
  const prices = { steam: { min_price: 50 }, skinport: { min_price: 30 } };
  assert.equal(findArbitrage("X", prices, { markets: onlySteam }), null);
});
