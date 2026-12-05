/* Project page script (Crown, Ruby, any project): everything comes from PROJECT_DATA.trades (demo now, real export later). */
(function () {
  const X = window.PROJECT_DATA; if (!X || !X.trades || !X.trades.length) return;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const sign = v => (v > 0 ? '+' : v < 0 ? '−' : '');
  const pct = (v, d = 2) => sign(v) + Math.abs(v).toFixed(d) + '%';      // record tables: fixed decimals
  // one % format on the whole site: + / − sign, 2 decimals under 10%, else 1 decimal, trailing zeros dropped, exactly 0 = "0%"
  const F = v => { const d = Math.abs(v) < 10 ? 2 : 1, r = +v.toFixed(d); return r === 0 ? '0%' : sign(r) + Math.abs(r) + '%'; };
  const usd = v => sign(v) + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const cls = v => (v > 0 ? 'pos' : v < 0 ? 'neg' : '');
  const dkey = s => s.slice(0, 10);
  const fmtDay = d => d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const hm = s => s.slice(11, 16);

  // ---------- days from trades ----------
  const map = new Map();
  X.trades.forEach(t => { const k = dkey(t.close); if (!map.has(k)) map.set(k, []); map.get(k).push(t); });
  // Gain is compounded (time-weighted), the way brokers and Myfxbook show it: each day's % is on that day's
  // starting balance and the days are chained, so withdrawals don't change the %.
  // Money rule: a green day's profit is withdrawn (balance goes back to where the day started); a red day is not topped up.
  // When the real feed arrives, the daily % and total come straight from Myfxbook instead of being calculated here.
  let bal = X.startBalance, idx = 1, peak = 1, mdd = 0;
  const days = [...map.keys()].sort().map((k, i) => {
    const tr = map.get(k).sort((a, b) => a.close.localeCompare(b.close));
    const profit = +tr.reduce((a, t) => a + t.profit, 0).toFixed(2);
    // real feed: Myfxbook's own compounded gain per day (X.gain[date] = total % at that day's close) wins over our estimate
    const g = X.gain && X.gain[k];
    const p = g != null ? ((1 + g / 100) / idx - 1) * 100 : profit / bal * 100;
    if (profit < 0) bal += profit;                       // profit withdrawn, losses stay
    idx = g != null ? 1 + g / 100 : idx * (1 + p / 100); peak = Math.max(peak, idx); mdd = Math.min(mdd, idx / peak - 1);
    return { n: i + 1, key: k, date: new Date(k + 'T00:00:00'), trades: tr, profit, pct: p, comp: (idx - 1) * 100, running: k === X.running };
  });
  // No money on the site (user, 2026-12-04): every trade is shown as % of the balance the day started with.
  // That balance = the day's money result ÷ the day's %; so the trade %s of a day add up to the day's %.
  let dayBal = X.startBalance || 100;
  days.forEach(d => {
    if (Math.abs(d.pct) > 1e-6 && d.profit !== 0 && Math.sign(d.profit) === Math.sign(d.pct)) dayBal = d.profit / (d.pct / 100);
    d.trades.forEach(t => { t.pct = t.profit / dayBal * 100; });
  });
  const last = days[days.length - 1], now = last.comp;
  const green = days.filter(d => d.profit > 0).length, allTrades = X.trades.length;
  const tradeWins = X.trades.filter(t => t.profit > 0).length;
  // shared with project-page.js (summary card on every stage)
  window.PROJECT_STATS = { now, mdd, days: days.length, green, trades: allTrades, tradeWins,
    peak: Math.max(0, ...days.map(d => d.comp)), best: Math.max(...days.map(d => d.pct)) };

  // ---------- banner: card bar + milestones ----------
  const goal = (window.PROJECT && window.PROJECT.goalPct) || X.goalPct, nowFrac = Math.max(0, Math.min(1, now / goal));
  $$('[data-x="now"]').forEach(e => e.textContent = F(now));
  setTimeout(() => { const f = $('#thc .xc-fill'), k = $('#thc .xc-knob');
    if (f) { f.style.width = nowFrac * 100 + '%'; k.style.left = nowFrac * 100 + '%'; } }, 500);
  const ms = $('[data-milestones]');
  if (ms) {
    // one clean track: start 0% -> goal, no in-between dots
    const pos = p => Math.max(0, Math.min(1, p / goal)) * 100;
    ms.innerHTML = `<div class="ms-track"><i class="ms-fill" style="width:0"></i>` +
      `<span class="ms-pt start" style="left:0%"><b>0%</b></span><i class="ms-knob" style="left:0"></i>` +
      `<span class="ms-pt ${now >= goal ? 'hit' : ''}" style="left:100%"><i></i><b>${goal}%</b></span></div>`;
    setTimeout(() => { ms.querySelector('.ms-fill').style.width = pos(now) + '%'; ms.querySelector('.ms-knob').style.left = pos(now) + '%'; }, 500);
  }
  $$('[data-x="since"]').forEach(e => e.textContent = days[0].date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }));

  // ---------- KPIs ----------
  const put = (k, v) => $$(`[data-k="${k}"]`).forEach(e => e.textContent = v);
  put('total', F(now)); put('win', Math.round(tradeWins / allTrades * 100) + '%');
  put('winSub', `${tradeWins} of ${allTrades} trades`); put('dd', F(-Math.abs(mdd * 100)));
  put('days', days.length); put('daysSub', `${green} green · ${days.length - green} red ${days.length - green === 1 ? 'day' : 'days'}`);
  const C = 2 * Math.PI * 50, ring = (k, f) => { const r = $(`[data-ring="${k}"]`); if (r) { r.style.strokeDasharray = C; r.style.strokeDashoffset = C * (1 - Math.max(0, Math.min(1, f))); } };
  ring('win', tradeWins / allTrades); ring('dd', Math.abs(mdd));
  if (X.updated) put('updated', new Date(X.updated).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }));

  const el = (tag, attrs = {}, parent) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (parent) parent.appendChild(n); return n; };

  // ---------- growth chart (readout rests on the latest day) ----------
  function drawGrowth() {
    const box = $('[data-growth]'), read = $('[data-read-growth]'); box.innerHTML = '';
    const W = box.clientWidth, small = W < 440, H = small ? 280 : 400, L = small ? 50 : 58, R = 16, T = 22, B = 34;
    const svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, box);
    const vals = [0, ...days.map(d => d.comp)], n = vals.length - 1;
    // fit the axis to the data: a little headroom above the top, and below 0 only if the curve went under it
    const hiV = Math.max(...vals), loV = Math.min(...vals), span = Math.max(10, hiV - Math.min(0, loV));
    const step = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000].find(s => span / s <= 5) || 2000;
    const yMax = hiV + span * .06, yMin = loV < 0 ? loV - span * .06 : 0;
    const x = i => L + i * (W - L - R) / n, y = v => T + (yMax - v) / (yMax - yMin) * (H - T - B);
    const fillC = getComputedStyle(document.body).getPropertyValue('--chart-fill').trim() || '#34D399';
    const g = el('linearGradient', { id: 'xg', x1: 0, y1: 0, x2: 0, y2: 1 }, el('defs', {}, svg));
    el('stop', { offset: 0, 'stop-color': fillC, 'stop-opacity': .4 }, g); el('stop', { offset: 1, 'stop-color': fillC, 'stop-opacity': 0 }, g);
    for (let v = Math.ceil(yMin / step) * step; v <= yMax; v += step) {
      el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: v === 0 ? 'zero' : 'grid' }, svg);
      el('text', { x: L - 10, y: y(v) + 4, class: 'axis', 'text-anchor': 'end' }, svg).textContent = (v > 0 ? '+' : '') + v + '%';
    }
    (small ? [1, n] : [1, Math.round(n / 3), Math.round(2 * n / 3), n]).forEach(i =>
      el('text', { x: x(i), y: H - 10, class: 'axis', 'text-anchor': i === n ? 'end' : 'middle' }, svg).textContent = 'Day ' + i);
    const line = vals.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(v).toFixed(1)).join(' ');
    el('path', { d: `${line} L${x(n)},${y(yMin)} L${x(0)},${y(yMin)} Z`, fill: 'url(#xg)' }, svg);
    el('path', { d: line, class: 'gline' }, svg);
    el('circle', { cx: x(n), cy: y(vals[n]), r: 4.5, class: 'endpt' }, svg);
    const cross = el('line', { y1: T, y2: H - B, class: 'cross', opacity: 0 }, svg), dot = el('circle', { r: 6, class: 'hdot' }, svg);
    const show = raw => {
      const i = Math.max(1, Math.min(n, raw)), d = days[i - 1];
      cross.setAttribute('x1', x(i)); cross.setAttribute('x2', x(i));
      dot.setAttribute('cx', x(i)); dot.setAttribute('cy', y(vals[i]));
      read.innerHTML = `<span>Day ${d.n} · ${fmtDay(d.date)}${d.running ? ' · today' : ''}</span><b class="${cls(d.comp)}">${pct(d.comp, Math.abs(d.comp) < 10 ? 2 : 1)}</b>`;
    };
    svg.addEventListener('pointermove', e => { const r = svg.getBoundingClientRect(); cross.setAttribute('opacity', 1); show(Math.round((e.clientX - r.left - L) / ((W - L - R) / n))); });
    const rest = () => { show(n); cross.setAttribute('opacity', 0); };
    svg.addEventListener('pointerleave', rest); rest();
  }

  // ---------- gain bars (shared gainbars.js; compounded like the broker) ----------
  window.GainBars && GainBars({ days: days.map(d => ({ date: d.date, pct: d.pct, usd: d.profit })), compound: true, ended: !!(window.PROJECT && window.PROJECT.stage === 'ended') });

  // ---------- history: one row per day, arrow opens that day's trades ----------
  const list = $('[data-hist]'); const PAGE = 10; let shown = PAGE;
  const newest = [...days].reverse();
  const tradeRows = d => d.trades.map((t, i) => `
      <div class="tr-row"><span class="t-n">${i + 1}</span><span class="t-time">${hm(t.open)}–${hm(t.close)}</span><span class="t-sym">${t.sym}</span>
        <span><em class="side ${t.side}">${t.side.toUpperCase()}</em></span><span class="t-num">${t.lots.toFixed(2)}</span>
        <span class="t-num t-px">${t.openPrice}</span><span class="t-num t-px">${t.closePrice}</span><span class="t-num ${cls(t.pct)}">${pct(t.pct, 2)}</span></div>`).join('');
  const fullDay = d => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  function renderHist() {
    list.innerHTML = newest.slice(0, shown).map(d => `
      <div class="hd ${d.running ? 'running' : ''}" id="day-${d.key}">
        <button class="hd-row" type="button" aria-expanded="false">
          <span class="hd-n">Day ${d.n}${d.running ? ' <i class="hd-live">TODAY</i>' : ''}</span>
          <span class="hd-full">${fullDay(d.date)}</span>
          <span class="hd-pct ${cls(d.pct)}">${pct(d.pct)}</span>
          <span class="hd-arrow"><svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></span>
        </button>
        <div class="hd-body"><div class="hd-inner">
          <div class="tr-row tr-head"><span>#</span><span class="t-time">Time</span><span>Symbol</span><span>Side</span><span class="t-num">Lots</span><span class="t-num t-px">Open</span><span class="t-num t-px">Close</span><span class="t-num">Result</span></div>
          ${tradeRows(d)}
        </div></div>
      </div>`).join('');
  }
  list.addEventListener('click', e => {
    const b = e.target.closest('.hd-row'); if (!b) return;
    const open = b.parentElement.classList.toggle('open'); b.setAttribute('aria-expanded', open);
  });
  // shared show more / show less (showmore.js): stops at the last day, then folds back
  const pager = ShowMore({ button: $('[data-hist-more]'), total: newest.length, page: PAGE, unit: 'days',
    scrollTo: $('#history'), onChange: n => { shown = n; renderHist(); } });
  put('histSum', `${days.length} days · ${allTrades} trades`);

  // ---------- calendar ----------
  const months = [...new Set(days.map(d => d.date.getFullYear() * 12 + d.date.getMonth()))];
  let mi = months.length - 1; const byKey = Object.fromEntries(days.map(d => [d.key, d]));
  function renderCal() {
    const m = months[mi], yr = Math.floor(m / 12), mo = m % 12, first = new Date(yr, mo, 1), daysIn = new Date(yr, mo + 1, 0).getDate();
    const inM = days.filter(d => d.date.getFullYear() === yr && d.date.getMonth() === mo), sum = (inM.reduce((a, d) => a * (1 + d.pct / 100), 1) - 1) * 100;   // month = compounded %
    $('[data-cal-month]').textContent = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
    $('[data-cal-sum]').innerHTML = `<i class="${cls(sum)}">${pct(sum, 2)}</i> · ${inM.length} days · ${inM.reduce((a, d) => a + d.trades.length, 0)} trades`;
    let h = ''; for (let i = 0; i < (first.getDay() + 6) % 7; i++) h += '<div class="cal-cell empty"></div>';
    for (let day = 1; day <= daysIn; day++) {
      const dt = new Date(yr, mo, day), k = `${yr}-${String(mo + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`, r = byKey[k], wk = dt.getDay() === 0 || dt.getDay() === 6;
      h += r ? `<button type="button" class="cal-cell ${r.profit >= 0 ? 'win' : 'loss'} ${r.running ? 'run' : ''}" data-day="${k}"><span class="cd">${day}</span><b>${pct(r.pct, Math.abs(r.pct) < 10 ? 2 : 1)}</b><small>${r.trades.length} trades</small></button>`
             : `<div class="cal-cell ${wk ? 'closed' : 'idle'}"><span class="cd">${day}</span>${wk ? '<small>Closed</small>' : ''}</div>`;
    }
    $('[data-cal-grid]').innerHTML = h;
    $('[data-cal-prev]').disabled = mi === 0; $('[data-cal-next]').disabled = mi === months.length - 1;
  }
  renderCal();
  $('[data-cal-prev]').addEventListener('click', () => { if (mi > 0) { mi--; renderCal(); } });
  $('[data-cal-next]').addEventListener('click', () => { if (mi < months.length - 1) { mi++; renderCal(); } });

  // ---------- Daily list / Calendar switch; a calendar day opens that day in the list ----------
  const setView = v => {
    $$('[data-view-btn]').forEach(b => b.classList.toggle('on', b.dataset.viewBtn === v));
    $$('[data-view]').forEach(p => p.hidden = p.dataset.view !== v);
  };
  $$('[data-view-btn]').forEach(b => b.addEventListener('click', () => setView(b.dataset.viewBtn)));
  $('[data-cal-grid]').addEventListener('click', e => {
    const c = e.target.closest('[data-day]'); if (!c) return;
    const k = c.dataset.day, idx = newest.findIndex(d => d.key === k);
    pager.reveal(idx + 1);
    setView('list');
    const row = document.getElementById('day-' + k);
    row.classList.add('open', 'flash'); row.querySelector('.hd-row').setAttribute('aria-expanded', true);
    row.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setTimeout(() => row.classList.remove('flash'), 1800);
  });

  const draw = () => { drawGrowth(); }; draw();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(draw, 150); });
})();
