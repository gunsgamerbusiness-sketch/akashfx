/* Gain / loss bars, shared by every project page (Nova, Crown, later ones).
   Each view has a fixed number of slots, so bars always have the same width:
     Day   = one calendar month (28–31 slots), ‹ › moves month by month, starts on the latest month
     Week  = 16 weeks, ‹ › moves 16 weeks at a time
     Month = Jan–Dec of one year, ‹ › moves year by year
     Year  = 10 years from the first year
   Days without trading (weekends, future days) stay as empty slots.
   Day view skips the days before the record starts and, on an ended project (ended:true), the days after it ends.
   Use: GainBars({ days:[{date, pct, usd}], compound:true|false, ended:true|false })
   compound: true  = period % is chained (balance grows with profit, Crown)
             false = period % is summed (fixed base, profit withdrawn, 5K) */
window.GainBars = function (opt) {
  const NS = 'http://www.w3.org/2000/svg';
  const box = document.querySelector('[data-bars]'); if (!box) return;
  const navLab = document.querySelector('[data-bar-period]'), navSum = document.querySelector('[data-bar-sum]');
  const prevB = document.querySelector('[data-bar-prev]'), nextB = document.querySelector('[data-bar-next]');
  const sign = v => (v > 0 ? '+' : v < 0 ? '−' : '');
  const pct = v => sign(v) + Math.abs(v).toFixed(2) + '%';
  const usd = v => sign(v) + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const cls = v => (v > 0 ? 'pos' : v < 0 ? 'neg' : '');
  const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const k10 = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const monday = d => { const m = new Date(d.getFullYear(), d.getMonth(), d.getDate()); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); return m; };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const WEEKS = 16;

  const days = opt.days, byKey = {};
  days.forEach(d => byKey[k10(d.date)] = d);
  const first = days[0].date, lastD = days[days.length - 1].date;
  const join = list => {           // combine several days into one bar
    if (!list.length) return null;
    const usdT = list.reduce((a, d) => a + d.usd, 0);
    const p = opt.compound ? (list.reduce((a, d) => a * (1 + d.pct / 100), 1) - 1) * 100 : list.reduce((a, d) => a + d.pct, 0);
    return { pct: p, usd: usdT, n: list.length };
  };

  let mode = 'day';
  const st = { day: { y: lastD.getFullYear(), m: lastD.getMonth() }, week: monday(lastD), month: lastD.getFullYear() };
  // a young record fills the 16-week window from its first week (empty slots then sit on the right, still to come)
  const minEnd = addDays(monday(first), (WEEKS - 1) * 7); if (st.week < minEnd) st.week = minEnd;

  function slots() {
    if (mode === 'day') {
      const { y, m } = st.day, n = new Date(y, m + 1, 0).getDate();
      const same = d => d.getFullYear() === y && d.getMonth() === m;
      const d0 = same(first) ? first.getDate() : 1, d1 = opt.ended && same(lastD) ? lastD.getDate() : n;
      return { title: `${MON[m]} ${y}`, list: Array.from({ length: d1 - d0 + 1 }, (_, i) => {
        const d = new Date(y, m, d0 + i), r = byKey[k10(d)];
        return { label: String(d0 + i), tip: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }), v: r ? join([r]) : null };
      }), canPrev: new Date(y, m, 1) > first, canNext: new Date(y, m + 1, 1) <= lastD };
    }
    if (mode === 'week') {
      const end = st.week, start = addDays(end, -(WEEKS - 1) * 7);
      const list = Array.from({ length: WEEKS }, (_, i) => {
        const a = addDays(start, i * 7), rows = [];
        for (let j = 0; j < 7; j++) { const r = byKey[k10(addDays(a, j))]; if (r) rows.push(r); }
        const lab = a.getDate() + ' ' + MON[a.getMonth()];
        return { label: lab, tip: 'Week of ' + lab, v: join(rows) };
      });
      const e = addDays(end, 6);
      return { title: `${start.getDate()} ${MON[start.getMonth()]} – ${e.getDate()} ${MON[e.getMonth()]} ${e.getFullYear()}`, list,
        canPrev: start > first, canNext: addDays(end, 7) <= lastD };
    }
    if (mode === 'month') {
      const y = st.month;
      return { title: String(y), list: MON.map((m, i) => ({ label: m, tip: `${m} ${y}`,
        v: join(days.filter(d => d.date.getFullYear() === y && d.date.getMonth() === i)) })),
        canPrev: y > first.getFullYear(), canNext: y < lastD.getFullYear() };
    }
    const y0 = first.getFullYear();
    return { title: `${y0} – ${y0 + 9}`, list: Array.from({ length: 10 }, (_, i) => ({ label: String(y0 + i), tip: String(y0 + i),
      v: join(days.filter(d => d.date.getFullYear() === y0 + i)) })), canPrev: false, canNext: false };
  }

  function draw() {
    box.innerHTML = '';
    const S = slots(), G = S.list, W = box.clientWidth, small = W < 440, H = small ? 240 : 280, L = small ? 46 : 54, R = 12, T = 22, B = 34;
    const has = G.filter(g => g.v);
    if (navLab) navLab.textContent = S.title;
    if (navSum) { const tot = join(has.flatMap(g => [{ pct: g.v.pct, usd: g.v.usd }]));
      navSum.innerHTML = tot ? `<b class="${cls(tot.pct)}">${pct(tot.pct)}</b>` : '<span>No trading</span>'; }
    if (prevB) prevB.disabled = !S.canPrev; if (nextB) nextB.disabled = !S.canNext;
    const svg = el('svg', { width: W, height: H, viewBox: `0 0 ${W} ${H}` }, box);
    const hi = Math.max(0, ...has.map(g => g.v.pct)), lo = Math.min(0, ...has.map(g => g.v.pct));
    const stp = [1, 2, 5, 10, 20, 25, 50, 100, 200].find(s => Math.max(hi, -lo, 1) / s <= 4) || 500;
    const top = Math.max(stp, Math.ceil(hi / stp) * stp), bot = Math.floor(lo / stp) * stp;
    const y = v => T + (top - v) / (top - bot) * (H - T - B);
    for (let v = bot; v <= top; v += stp) {
      el('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: v === 0 ? 'zero' : 'grid' }, svg);
      el('text', { x: L - 8, y: y(v) + 4, class: 'axis', 'text-anchor': 'end' }, svg).textContent = (v > 0 ? '+' : '') + v + '%';
    }
    const step = (W - L - R) / G.length, bw = Math.min(64, Math.max(3, step * .62));
    const bars = G.map((g, i) => {
      const cx = L + step * (i + .5);
      if (!g.v) return el('rect', { x: cx - Math.min(bw, 6) / 2, y: y(0) - 1, width: Math.min(bw, 6), height: 2, rx: 1, class: 'bar-empty' }, svg);
      return el('rect', { x: cx - bw / 2, y: Math.min(y(0), y(g.v.pct)), width: bw, height: Math.max(1.5, Math.abs(y(g.v.pct) - y(0))),
        rx: Math.min(5, bw / 3), class: 'bar ' + (g.v.pct >= 0 ? 'up' : 'down') }, svg);
    });
    // x labels: every slot when they fit, otherwise evenly spaced (day view: 1, 5, 10 … last)
    let idx;
    if (mode === 'day') { const want = small ? [1, 10, 20] : [1, 5, 10, 15, 20, 25];
      idx = G.map((g, i) => i).filter(i => i === 0 || i === G.length - 1 || (want.includes(+G[i].label) && +G[i].label - +G[0].label >= 3 && +G[G.length - 1].label - +G[i].label >= 3)); }
    else { const every = Math.ceil(G.length / Math.max(1, Math.floor((W - L - R) / (small ? 46 : 58)))); idx = G.map((_, i) => i).filter(i => i % every === 0); }
    idx.forEach(i => el('text', { x: L + step * (i + .5), y: H - 8, class: 'axis', 'text-anchor': 'middle' }, svg).textContent = G[i].label);
    const tip = document.createElement('div'); tip.className = 'bar-tip'; box.appendChild(tip); let cur = -1;
    svg.addEventListener('pointermove', e => {
      const r = svg.getBoundingClientRect(), i = Math.max(0, Math.min(G.length - 1, Math.floor((e.clientX - r.left - L) / step)));
      if (i !== cur) { if (cur >= 0) bars[cur].classList.remove('hot'); bars[i].classList.add('hot'); cur = i; }
      const g = G[i];
      tip.innerHTML = `<em>${g.tip}</em>` + (g.v ? `<b class="${cls(g.v.pct)}">${pct(g.v.pct)}</b>` : '<span>No trading</span>');
      tip.style.left = Math.max(56, Math.min(W - 56, L + step * (i + .5))) + 'px';
      tip.style.top = Math.max(0, (g.v ? Math.min(y(0), y(g.v.pct)) : y(0)) - 8) + 'px'; tip.classList.add('on');
    });
    svg.addEventListener('pointerleave', () => { tip.classList.remove('on'); if (cur >= 0) bars[cur].classList.remove('hot'); cur = -1; });
  }

  const move = dir => {
    if (mode === 'day') { const d = new Date(st.day.y, st.day.m + dir, 1); st.day = { y: d.getFullYear(), m: d.getMonth() }; }
    else if (mode === 'week') st.week = addDays(st.week, dir * WEEKS * 7);
    else if (mode === 'month') st.month += dir;
    draw();
  };
  if (prevB) prevB.addEventListener('click', () => move(-1));
  if (nextB) nextB.addEventListener('click', () => move(1));
  document.querySelectorAll('[data-bar-mode] button').forEach(b => b.addEventListener('click', () => {
    mode = b.dataset.mode; document.querySelectorAll('[data-bar-mode] button').forEach(x => x.classList.toggle('on', x === b)); draw(); }));
  draw();
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(draw, 160); });
};
