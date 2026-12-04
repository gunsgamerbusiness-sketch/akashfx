/* ===== Season data =====
   Season 1: real daily returns from the user's Exness copy-trading record
   (strategy/copytrading_2026/season0_returns.json). Daily profit was withdrawn each day,
   so the daily % is measured on the ~$500 base; "growth" = compounded (no-withdrawal) curve.
   CONFIRM: start date (first trading day). Weekends are skipped automatically. */
window.AFX_DATA = {
  /* ===== Season 2 · Project Crown: UPDATE "nowPct" with the real total return (%) =====
     The hero card bar, the "now" labels, the popup and the season card all read it. */
  season2: {
    name: "Project Crown",
    start: "2026-12-02",
    goalPct: 1000,
    nowPct: 0.51,             // ⚠️ real current return in % (e.g. 12.5); 0 until you send it
  },
  season1: {
    start: "2026-01-23",      // real Day 1 (Fri), verified against the Exness summary: Jan 23 – Feb 12 bars = days 1–15, net $566.94
    base: 500,                // $ base for daily $ profit (daily profit withdrawn)
    goalPct: 1000,            // Project Nova target: 0% -> 1000% (rules: daily max risk 20%, overall drawdown 40%)
    ddLimit: 40,              // overall drawdown limit in %
    // cumulative simple % (sum of daily %), from the record
    simple: [2.05,10.49,11.19,11.69,19.84,18.49,32.41,39.91,46.29,65.61,85.62,94.91,106.92,106.32,113.18,118.8,125.92,141.32,143.75,168.65,176.93,179.95,180.59,187.58,200.37,210.73,194.83,206.25,211.63,216.85,218.57,224.93,232.26,225.03,195.58,190.48],
    // compounded % as shown by the broker (growth if nothing was withdrawn)
    comp:   [2.0,10.7,11.4,12.0,21.1,19.5,36.1,46.3,55.7,85.7,122.9,143.6,172.9,171.2,189.8,206.1,227.9,278.4,287.6,384.1,424.2,440.1,443.5,481.5,555.9,623.8,508.7,578.3,614.8,652.1,665.0,713.7,773.3,710.2,471.6,442.4],
  },
};

/* derived numbers (shared by index + season pages) */
(function () {
  const s = window.AFX_DATA.season1;
  const days = s.simple.map((v, i) => {
    const pct = +(v - (i ? s.simple[i - 1] : 0)).toFixed(2);
    return { n: i + 1, pct, usd: +(pct * s.base / 100).toFixed(2), comp: s.comp[i] };
  });
  // trading dates (Mon–Fri)
  const d = new Date(s.start + "T00:00:00");
  days.forEach(day => {
    while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1);
    day.date = new Date(d);
    d.setDate(d.getDate() + 1);
  });
  // max drawdown on the compounded equity
  let peak = 1, mdd = 0;
  days.forEach(x => { const eq = 1 + x.comp / 100; peak = Math.max(peak, eq); mdd = Math.min(mdd, eq / peak - 1); });
  const green = days.filter(x => x.pct > 0).length;
  s.days = days;
  s.stats = {
    days: days.length,
    green,
    winRate: Math.round(green / days.length * 100),
    totalComp: s.comp[s.comp.length - 1],
    peakComp: Math.max(...s.comp),
    simpleTotal: s.simple[s.simple.length - 1],
    maxDD: +(mdd * 100).toFixed(1),
    bestDay: Math.max(...days.map(x => x.pct)),
    worstDay: Math.min(...days.map(x => x.pct)),
  };
})();
