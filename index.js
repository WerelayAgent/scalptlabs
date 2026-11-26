'use strict';
const quotes = document.getElementById('landingQuotes'), statusLine = document.getElementById('tickerStatus');
let tickerPending = false;

const FALLBACK_SPOT = {
  BTCUSDT: { precio: 60544.33, cambio_24h_pct: 2.27 },
  ETHUSDT: { precio: 1686.70, cambio_24h_pct: 1.63 },
  SOLUSDT: { precio: 70.71, cambio_24h_pct: 2.67 },
  BNBUSDT: { precio: 555.87, cambio_24h_pct: 2.41 },
  XRPUSDT: { precio: 0.95, cambio_24h_pct: 3.44 },
};

async function fetchPublicBinanceSpot() {
  const symbols = encodeURIComponent(JSON.stringify(['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT']));
  const res = await fetch('https://api.binance.com/api/v3/ticker/24hr?symbols=' + symbols, { cache: 'no-store' });
  if (!res.ok) throw new Error('binance_http_' + res.status);
  const rows = await res.json();
  const map = {};
  for (const r of rows) {
    const p = Number(r.lastPrice), ch = Number(r.priceChangePercent);
    if (Number.isFinite(p)) map[r.symbol] = { precio: p, cambio_24h_pct: Number.isFinite(ch) ? ch : 0 };
  }
  return map;
}

async function updateTicker() {
  if (tickerPending || document.hidden) return;
  tickerPending = true;
  try {
    let spot = null, ts = new Date().toISOString().replace('T', ' ');
    try {
      const s = await ScraptClient.snapshot();
      if (s && s.spot24h && Object.keys(s.spot24h).length) {
        spot = s.spot24h;
        ts = s.ts ? s.ts.replace('T', ' ') : ts;
      }
    } catch {}
    if (!spot) {
      try { spot = await fetchPublicBinanceSpot(); } catch { spot = FALLBACK_SPOT; }
    }
    const entries = Object.entries(spot).filter(([, v]) => Number.isFinite(v.precio));
    if (entries.length && window.ScraptTicker) {
      ScraptTicker.update(entries);
      statusLine.textContent = 'Live feed · ' + ts.slice(0, 19) + ' UTC';
    }
  } finally {
    tickerPending = false;
  }
}

async function tick() { await updateTicker(); setTimeout(tick, 15000); }
tick();
document.addEventListener('visibilitychange', () => { if (!document.hidden) updateTicker(); });
const navLinks = document.querySelectorAll('nav a[href^="#"]');
window.addEventListener('hashchange', () => {
  for (const link of navLinks) {
    if (link.hash === location.hash) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
});
