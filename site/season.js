(function () {
  const S = window.AFX_DATA.season1;
  const D = S.days, st = S.stats;
  // daily % taken from the broker's compounded curve, so day, week, month and total all match what the broker showed
  D.forEach((d, i) => { d.pct = ((1 + S.comp[i] / 100) / (1 + (i ? S.comp[i - 1] : 0) / 100) - 1) * 100; });
  const NS = 'http://www.w3.org/2000/svg';
  const fmtDate = d => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const sign = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2).replace(/\.00$/, '');
  const pct = v => sign(v) + '%';
  const usd = v => (v > 0 ? '+' : v < 0 ? '−' : '') + '$' + Math.abs(v).toFixed(2);
  const cls = v => (v > 0 ? 'pos' : v < 0 ? 'neg' : '');

  // ---------- KPIs ----------
  const put = (k, v) => { const el = document.querySelector(`[data-k="${k}"]`); if (el) el.textContent = v; };
  put('total', '+' + st.totalComp.toFixed(1) + '%');
  // win rate by trades (Exness statement): winning closed trades / all closed trades, like every project page
  const T = window.S1_TRADES || [], tWin = T.filter(r => r[7] > 0).length, tRate = T.length ? tWin / T.length * 100 : st.winRate;
  put('win', (Math.round(tRate * 10) / 10) + '%');
  put('winSub', T.length ? `${tWin} of ${T.length} trades` : `${st.green} green / ${st.days - st.green} red days`);
  put('dd', '−' + Math.abs(st.maxDD) + '%');
  put('days', st.days);
  put('peakSub', `Peak +${st.peakComp.toFixed(1)}% on Day ${S.comp.indexOf(st.peakComp) + 1}`);
  // rings (circumference of r=50)
  const C = 2 * Math.PI * 50;
  const ring = (k, frac) => {
    const r = document.querySelector(`[data-ring="${k}"]`);
    if (r) { r.style.strokeDasharray = C; r.style.strokeDashoffset = C * (1 - Math.max(0, Math.min(1, frac))); }
  };
  ring('win', tRate / 100);
  ring('dd', Math.abs(st.maxDD) / 100);
  const prof = D.reduce((a, d) => a + d.usd, 0);
  document.querySelectorAll('[data-s1-profit]').forEach(e => e.textContent = '+$' + Math.round(prof));

  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  };

  // ---------- growth chart ----------
  const X_END = 40; // axis runs to Day 40; the line stays flat after the last trading day (season closed)
  function drawGrowth() {
    const box = document.querySelector('[data-growth]');
    const read = document.querySelector('[data-read-growth]');
    box.innerHTML = '';
    const W = box.clientWidth, small = W < 440, H = small ? 280 : 420;
    const L = small ? 50 : 56, R = 16, T = 22, B = 34;
    const svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, box);
    const vals = [0, ...S.comp];
    const last = vals.length - 1;
    const yMax = Math.ceil(Math.max(...vals) / 200) * 200;
    const x = i => L + i * (W - L - R) / X_END;
    const y = v => T + (1 - v / yMax) * (H - T - B);

    const defs = el('defs', {}, svg);
    const fillC = getComputedStyle(document.body).getPropertyValue('--chart-fill').trim() || '#8B5CF6';
    const g = el('linearGradient', { id: 'gg', x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
    el('stop', { offset: 0, 'stop-color': fillC, 'stop-opacity': .42 }, g);
    el('stop', { offset: 1, 'stop-color': fillC, 'stop-opacity': 0 }, g);

    for (let v = 0; v <= yMax; v += 200) {
      el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: 'grid' }, svg);
      const t = el('text', { x: L - 10, y: y(v) + 4, class: 'axis', 'text-anchor': 'end' }, svg);
      t.textContent = (v ? '+' : '') + v + '%';
    }
    (small ? [1, 20, X_END] : [1, 10, 20, 30, X_END]).forEach(i => {
      const t = el('text', { x: x(i), y: H - 10, class: 'axis', 'text-anchor': i === X_END ? 'end' : 'middle' }, svg);
      t.textContent = 'Day ' + i;
    });

    // closed zone (after the last trading day)
    el('rect', { x: x(last), y: T, width: x(X_END) - x(last), height: H - T - B, class: 'closed-zone' }, svg);
    const cz = el('text', { x: (x(last) + x(X_END)) / 2, y: T + 14, class: 'closed-label', 'text-anchor': 'middle' }, svg);
    cz.textContent = 'Closed';

    const pts = vals.map((v, i) => [x(i), y(v)]);
    pts.push([x(X_END), y(vals[last])]); // flat to Day 40
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    el('path', { d: `${line} L${x(X_END)},${y(0)} L${x(0)},${y(0)} Z`, fill: 'url(#gg)', class: 'garea' }, svg);
    el('path', { d: line, class: 'gline' }, svg);
    el('circle', { cx: x(last), cy: y(vals[last]), r: 4.5, class: 'endpt' }, svg);

    const pi = vals.indexOf(Math.max(...vals));
    el('circle', { cx: x(pi), cy: y(vals[pi]), r: 5, class: 'peak' }, svg);
    const pt = el('text', { x: x(pi), y: y(vals[pi]) - 12, class: 'peak-label', 'text-anchor': 'middle' }, svg);
    pt.textContent = 'Peak';

    const cross = el('line', { y1: T, y2: H - B, class: 'cross', opacity: 0 }, svg);
    const dot = el('circle', { r: 6, class: 'hdot', opacity: 0 }, svg);

    const show = raw => {
      const i = Math.max(1, Math.min(last, raw));
      const d = D[i - 1];
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i)); cross.setAttribute('opacity', 1);
      dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(vals[i])); dot.setAttribute('opacity', 1);
      read.innerHTML = raw > last
        ? `<span>Day ${d.n} · Season closed</span><b class="pos">+${d.comp.toFixed(1)}%</b>`
        : `<span>Day ${d.n} · ${fmtDate(d.date)}</span><b class="pos">+${d.comp.toFixed(1)}%</b>`;
    };
    svg.addEventListener('pointermove', e => {
      const r = svg.getBoundingClientRect();
      show(Math.round((e.clientX - r.left - L) / ((W - L - R) / X_END)));
    });
    // at rest (and whenever the mouse/finger leaves) the readout sits on the last trading day, where the season ended
    const rest = () => { show(last); cross.setAttribute('opacity', 0); };
    svg.addEventListener('pointerleave', rest);
    rest();
  }


  // ---------- trading record: real trades from the broker statement ----------
  const p2 = n => String(n).padStart(2, '0');
  const keyOf = dt => `${dt.getFullYear()}-${p2(dt.getMonth() + 1)}-${p2(dt.getDate())}`;
  const byKey = {};
  D.forEach(d => { d.key = keyOf(d.date); d.trades = []; byKey[d.key] = d; });
  (window.S1_TRADES || []).forEach(r => {
    const d = byKey['2026-' + r[1].slice(0, 5)]; if (!d) return;
    d.trades.push({ open: r[0].slice(6), close: r[1].slice(6), sym: r[2], side: r[3] === 'b' ? 'buy' : 'sell', lots: r[4], op: r[5], cp: r[6], profit: r[7] });
  });
  D.forEach(d => { if (d.trades.length) d.usd = +d.trades.reduce((a, t) => a + t.profit, 0).toFixed(2); });
  const nTrades = D.reduce((a, d) => a + d.trades.length, 0);
  put('histSum', `${D.length} days · ${nTrades} trades`);
  const pct2 = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(2) + '%';
  const fullDay = d => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  // daily history: newest first, arrow opens that day's trades
  const list = document.querySelector('[data-hist]'), PAGE = 10; let shown = PAGE;
  const newest = [...D].reverse();
  const tradeRows = d => d.trades.map((t, i) => `
      <div class="tr-row"><span class="t-n">${i + 1}</span><span class="t-time">${t.open}–${t.close}</span><span class="t-sym">${t.sym}</span>
        <span><em class="side ${t.side}">${t.side.toUpperCase()}</em></span><span class="t-num">${t.lots.toFixed(2)}</span>
        <span class="t-num t-px">${t.op} → ${t.cp}</span><span class="t-num ${cls(t.profit)}">${usd(t.profit)}</span></div>`).join('');
  function renderHist() {
    list.innerHTML = newest.slice(0, shown).map(d => `
      <div class="hd" id="day-${d.key}">
        <button class="hd-row" type="button" aria-expanded="false">
          <span class="hd-n">Day ${d.n}</span>
          <span class="hd-full">${fullDay(d.date)}</span>
          <span class="hd-pct ${cls(d.pct)}">${pct2(d.pct)}</span>
          <span class="hd-usd ${cls(d.usd)}">${usd(d.usd)}</span>
          <span class="hd-arrow"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></span>
        </button>
        <div class="hd-body"><div class="hd-inner">
          <div class="tr-row tr-head"><span>#</span><span class="t-time">Time</span><span>Symbol</span><span>Side</span><span class="t-num">Lots</span><span class="t-num t-px">Open → Close</span><span class="t-num">Profit</span></div>
          ${tradeRows(d)}
        </div></div>
      </div>`).join('');
  }
  list.addEventListener('click', e => {
    const b = e.target.closest('.hd-row'); if (!b) return;
    const open = b.parentElement.classList.toggle('open'); b.setAttribute('aria-expanded', open);
  });
  const pager = window.ShowMore ? ShowMore({ button: document.querySelector('[data-hist-more]'), total: newest.length, page: PAGE, unit: 'days',
    scrollTo: document.getElementById('history'), onChange: n => { shown = n; renderHist(); } }) : (renderHist(), { reveal() {} });

  // P&L calendar: % and $ per day; a day opens it in the daily history
  const months = [...new Set(D.map(d => d.date.getFullYear() * 12 + d.date.getMonth()))];
  let mi = 0;
  function renderCal() {
    const m = months[mi], yr = Math.floor(m / 12), mo = m % 12;
    const first = new Date(yr, mo, 1), daysIn = new Date(yr, mo + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
    const inMonth = D.filter(d => d.date.getFullYear() === yr && d.date.getMonth() === mo);
    const sumPct = (inMonth.reduce((a, d) => a * (1 + d.pct / 100), 1) - 1) * 100, sumUsd = inMonth.reduce((a, d) => a + d.usd, 0);
    document.querySelector('[data-cal-month]').textContent = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    document.querySelector('[data-cal-sum]').innerHTML =
      `<i class="${cls(sumPct)}">${pct(+sumPct.toFixed(2))}</i> · <i class="${cls(sumUsd)}">${usd(sumUsd)}</i> · ${inMonth.length} days · ${inMonth.reduce((a, d) => a + d.trades.length, 0)} trades`;
    let html = '';
    for (let i = 0; i < lead; i++) html += '<div class="cal-cell empty"></div>';
    for (let day = 1; day <= daysIn; day++) {
      const dt = new Date(yr, mo, day), rec = byKey[keyOf(dt)], wk = dt.getDay() === 0 || dt.getDay() === 6;
      html += rec
        ? `<button type="button" class="cal-cell ${rec.pct >= 0 ? 'win' : 'loss'}" data-day="${rec.key}"><span class="cd">${day}</span><b>${pct(rec.pct)}</b><small>${usd(rec.usd)}</small></button>`
        : `<div class="cal-cell ${wk ? 'closed' : 'idle'}"><span class="cd">${day}</span>${wk ? '<small>Closed</small>' : ''}</div>`;
    }
    document.querySelector('[data-cal-grid]').innerHTML = html;
    document.querySelector('[data-cal-prev]').disabled = mi === 0;
    document.querySelector('[data-cal-next]').disabled = mi === months.length - 1;
  }
  renderCal();
  document.querySelector('[data-cal-prev]').addEventListener('click', () => { if (mi > 0) { mi--; renderCal(); } });
  document.querySelector('[data-cal-next]').addEventListener('click', () => { if (mi < months.length - 1) { mi++; renderCal(); } });

  // Daily history / Calendar switch
  const setView = v => {
    document.querySelectorAll('[data-view-btn]').forEach(b => b.classList.toggle('on', b.dataset.viewBtn === v));
    document.querySelectorAll('[data-view]').forEach(p => p.hidden = p.dataset.view !== v);
  };
  document.querySelectorAll('[data-view-btn]').forEach(b => b.addEventListener('click', () => setView(b.dataset.viewBtn)));
  document.querySelector('[data-cal-grid]').addEventListener('click', e => {
    const c = e.target.closest('[data-day]'); if (!c) return;
    const k = c.dataset.day; pager.reveal(newest.findIndex(d => d.key === k) + 1);
    setView('list');
    const row = document.getElementById('day-' + k); if (!row) return;
    row.classList.add('open', 'flash'); row.querySelector('.hd-row').setAttribute('aria-expanded', true);
    row.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => row.classList.remove('flash'), 1800);
  });

  // ---------- gain bars (shared gainbars.js; compounded like the broker) ----------
  window.GainBars && GainBars({ days: D.map(d => ({ date: d.date, pct: d.pct, usd: d.usd })), compound: true });

  // ---------- draw + redraw ----------
  const draw = () => { drawGrowth(); };
  draw();
  let t; addEventListener('resize', () => { clearTimeout(t); t = setTimeout(draw, 150); });
})();
