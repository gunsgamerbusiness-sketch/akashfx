/* Premium background for every project page, stepping up by tier (read from the body class):
     Silver   : soft light + a little dust                        (least)
     Emerald  : + green glints
     Gold     : + light rays + small blurred floating gold coins
     Ruby     : + rising embers + red flares + floating rubies (Gemini artwork in assets/rubies/)
     Amethyst : + Milky Way galaxy sky, star field, floating crystals (Gemini artwork in assets/crystals/), prismatic rays, the odd shooting star   (most)
   Every glass card also gets a soft light that wanders to random spots at its own random pace.
   Display only: fixed layer behind the page, no clicks, paused for prefers-reduced-motion. */
(function () {
  const b = document.body, tier = ['silver', 'emerald', 'gold', 'ruby', 'amethyst'].find(t => b.classList.contains('tier-' + t));
  if (!tier) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = (a, z) => a + Math.random() * (z - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const amb = document.createElement('div'); amb.className = 'amb amb-' + tier; amb.setAttribute('aria-hidden', 'true');
  b.prepend(amb);
  const add = (cls, css, html, to = amb) => { const e = document.createElement('i'); e.className = cls;
    for (const k in css) k.startsWith('--') ? e.style.setProperty(k, css[k]) : (e.style[k] = css[k]);   // custom properties need setProperty
    if (html) e.innerHTML = html; to.appendChild(e); return e; };
  const small = innerWidth < 700;

  const P = {   // per-tier recipe
    silver:   { blobs: ['rgba(226,232,240,.07)', 'rgba(148,163,184,.06)'], dust: 16, dustC: '#E2E8F0' },
    emerald:  { blobs: ['rgba(16,185,129,.12)', 'rgba(31,162,201,.08)', 'rgba(52,211,153,.07)'], dust: 18, dustC: '#A7F3D0', glints: 12, glC: '#D1FAE5' },
    gold:     { blobs: ['rgba(245,196,81,.12)', 'rgba(224,168,46,.09)', 'rgba(255,214,140,.07)'], dust: 22, dustC: '#FCD97A', glints: 7, glC: '#FFF3C4', rays: 'gold', coins: 9 },
    ruby:     { blobs: ['rgba(225,29,72,.13)', 'rgba(251,146,60,.07)', 'rgba(244,63,94,.08)'], dust: 10, dustC: '#FECDD3', glints: 8, glC: '#FFE4E6', rays: 'ruby', embers: 30 },
    amethyst: { blobs: ['rgba(139,92,246,.16)', 'rgba(236,72,153,.08)', 'rgba(56,189,248,.06)', 'rgba(253,230,138,.05)'], dust: 0, glints: 10, glC: '#EDE9FE', rays: 'amethyst', stars: 70, shards: 7, shoot: true },
  }[tier];
  const k = small ? .6 : 1, n = v => Math.round((v || 0) * k);

  add('amb-grain', {});
  // ---- the sky scrolls too, slower than the page and each depth at its own speed (parallax), so it feels deep, not glued ----
  const docH = () => document.documentElement.scrollHeight;
  const sky = [], onScroll = [];
  const layer = sp => { const e = document.createElement('div'); e.className = 'amb-sky'; amb.appendChild(e); sky.push({ el: e, sp }); return e; };
  const skyH = sp => Math.round(innerHeight + Math.max(0, docH() - innerHeight) * sp + 140);
  const L0 = layer(.04), L1 = layer(.1), L2 = layer(.22);        // light pools  /  galaxy + rays  /  stars, dust, glints
  const hr = skyH(.22) / innerHeight;                             // the star layer is taller than the screen: more stars to fill it
  P.blobs.forEach(c => add('amb-blob', { background: `radial-gradient(circle, ${c}, transparent 65%)`,
    left: R(-15, 70) + '%', top: R(-10, 80) + '%', width: R(45, 75) + 'vmax', height: R(45, 75) + 'vmax',
    animationDuration: R(26, 44) + 's', animationDelay: -R(0, 30) + 's' }, null, L0));
  if (P.rays) add('amb-rays amb-rays-' + P.rays, { animationDuration: R(14, 20) + 's', top: '-15vh', height: '90vh' }, null, L1);
  for (let i = 0; i < n(P.dust * hr); i++) add('amb-dust', { left: R(0, 100) + '%', top: R(0, 100) + '%', background: P.dustC,
    width: R(1.5, 3.2) + 'px', height: 'auto', animationDuration: R(14, 30) + 's', animationDelay: -R(0, 30) + 's', opacity: R(.25, .7) }, null, L2);
  for (let i = 0; i < n(P.glints * hr); i++) add('amb-glint', { left: R(2, 98) + '%', top: R(2, 98) + '%', '--gc': P.glC,
    '--gs': R(8, 20) + 'px', animationDuration: R(3.5, 8) + 's', animationDelay: -R(0, 8) + 's' }, null, L2);
  for (let i = 0; i < n(P.stars * hr); i++) add('amb-star', { left: R(0, 100) + '%', top: R(0, 100) + '%', width: R(1, 2.6) + 'px',
    animationDuration: R(2.5, 7) + 's', animationDelay: -R(0, 7) + 's', opacity: R(.3, .9) }, null, L2);
  for (let i = 0; i < n(P.embers); i++) add('amb-ember', { left: R(0, 100) + '%', '--ex': R(-60, 60) + 'px', width: R(2, 4.5) + 'px',
    animationDuration: R(9, 18) + 's', animationDelay: -R(0, 18) + 's' });

  // Amethyst (top tier): the whole sky is a multicolour Milky Way in the brand palette, painted once in code
  let galaxy = null, galH = 0;
  if (tier === 'amethyst') { galaxy = document.createElement('canvas'); galaxy.className = 'amb-galaxy'; L1.prepend(galaxy); }
  const drawGalaxy = () => {
    const W = document.documentElement.clientWidth, H = skyH(.1) + 300; galH = H;
    const dpr = Math.min(devicePixelRatio || 1, 1.5, Math.sqrt(9e6 / (W * H)));   // stay well inside GPU texture limits
    galaxy.style.width = W + 'px'; galaxy.style.height = H + 'px';
    galaxy.width = W * dpr; galaxy.height = H * dpr;
    const c = galaxy.getContext('2d'); c.scale(dpr, dpr);
    let sd = 20270510; const rnd = () => { sd |= 0; sd = sd + 0x6D2B79F5 | 0; let t = Math.imul(sd ^ sd >>> 15, 1 | sd);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };           // same sky every visit
    const G = () => (rnd() + rnd() + rnd() + rnd() - 2) / .58, rr = (a, z) => a + rnd() * (z - a);
    const blob = (x, y, r, col, al) => { const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(${col},${al})`); g.addColorStop(.45, `rgba(${col},${al * .45})`); g.addColorStop(1, `rgba(${col},0)`);
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); };
    const NEB = ['139,92,246', '167,139,250', '196,181,253', '236,72,153', '240,171,252', '56,189,248', '125,211,252', '99,102,241', '45,212,191'];
    // the band runs corner to corner down the tall sky, with a gentle bend
    const bw = Math.max(W, 700) * .15, at = t => [-.15 * W + t * 1.3 * W, H * (.06 + .86 * t) + Math.sin(t * Math.PI * 1.4) * H * .05];
    const dx = 1.3 * W, dy = .86 * H, dl = Math.hypot(dx, dy), nx = -dy / dl, ny = dx / dl;
    const on = (t, spread) => { const [x, y] = at(t), o = G() * spread; return [x + nx * o, y + ny * o]; };
    c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 150; i++) { const [x, y] = on(rnd(), bw * .5); blob(x, y, bw * rr(1, 2), rnd() < .6 ? NEB[Math.floor(rnd() * 3)] : NEB[Math.floor(rnd() * NEB.length)], rr(.025, .05)); }
    for (let i = 0; i < 260; i++) { const [x, y] = on(rnd(), bw * .75); blob(x, y, bw * rr(.15, .6), NEB[Math.floor(rnd() * NEB.length)], rr(.04, .1)); }
    for (let i = 0; i < 3; i++) { const [x, y] = on(rr(.3, .7), bw * .2); blob(x, y, bw * rr(.9, 1.5), '253,230,138', .06); blob(x, y, bw * .6, '255,245,230', .06); }  // warm bright core
    for (let i = 0; i < 4; i++) blob(rr(0, W), rr(0, H), Math.max(W, 700) * rr(.25, .45), NEB[Math.floor(rnd() * NEB.length)], .045);    // far colour clouds off the band
    // dark dust lanes split the band, like the real Milky Way
    c.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 190; i++) { const [x, y] = on(rnd(), bw * .22); const r = bw * rr(.06, .26), g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(6,3,16,${rr(.25, .5)})`); g.addColorStop(1, 'rgba(6,3,16,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
    // distant spiral galaxies
    c.globalCompositeOperation = 'lighter';
    for (let gI = 0; gI < (W < 700 ? 1 : 2); gI++) {
      const gx = gI ? rr(.9, .97) * W : rr(.03, .1) * W, gy = rr(.15, .85) * H, gr = rr(55, 95), tilt = rr(0, Math.PI), sq = rr(.35, .6);
      blob(gx, gy, gr * .5, '255,240,220', .35); blob(gx, gy, gr * 1.3, gI ? '125,211,252' : '196,181,253', .12);
      for (let i = 0; i < 900; i++) { const arm = i % 2, t = rnd(), ang = t * 4.2 + arm * Math.PI + G() * .25, rad = gr * t;
        const px = Math.cos(ang) * rad, py = Math.sin(ang) * rad * sq;
        c.fillStyle = `rgba(${rnd() < .5 ? '221,214,254' : '186,230,253'},${rr(.15, .6) * (1 - t * .6)})`;
        c.fillRect(gx + px * Math.cos(tilt) - py * Math.sin(tilt), gy + px * Math.sin(tilt) + py * Math.cos(tilt), 1, 1); }
    }
    // stars: half spread everywhere, half crowded into the band
    const SC = ['255,255,255', '237,233,254', '221,214,254', '186,230,253', '254,243,199', '251,207,232'];
    const nS = Math.round(W * H / 320);
    for (let i = 0; i < nS; i++) { const [x, y] = i % 2 ? on(rnd(), bw * .6) : [rnd() * W, rnd() * H], s = rnd() < .92 ? rr(.4, 1) : rr(1, 1.8);
      c.fillStyle = `rgba(${SC[Math.floor(rnd() * SC.length)]},${rr(.25, .95)})`; c.beginPath(); c.arc(x, y, s, 0, 7); c.fill(); }
    for (let i = 0; i < Math.round(W * H / 45000); i++) { const x = rnd() * W, y = rnd() * H, col = SC[Math.floor(rnd() * SC.length)], L = rr(5, 11);
      blob(x, y, L * 1.2, col, .5); c.fillStyle = `rgba(${col},.55)`; c.fillRect(x - L, y - .5, L * 2, 1); c.fillRect(x - .5, y - L, 1, L * 2); }
    // dither: tiny random noise on every pixel, so the soft gradients never show as horizontal bands
    const im = c.getImageData(0, 0, galaxy.width, galaxy.height), px = im.data;
    for (let i = 0; i < px.length; i += 4) { const nz = (Math.random() - .5) * 6;
      px[i] += nz; px[i + 1] += nz; px[i + 2] += nz; px[i + 3] = Math.min(255, px[i + 3] + (Math.random() * 3 | 0)); }
    c.putImageData(im, 0, 0);
  };
  const sizeSky = () => { sky.forEach(s => s.el.style.height = skyH(s.sp) + 'px');
    if (galaxy && (skyH(.1) > galH - 40 || skyH(.1) < galH - 700)) drawGalaxy(); };
  const moveSky = () => sky.forEach(s => s.el.style.transform = `translate3d(0,${(-scrollY * s.sp).toFixed(1)}px,0)`);
  sizeSky(); moveSky(); onScroll.push(moveSky);
  if (!still) addEventListener('scroll', () => requestAnimationFrame(() => onScroll.forEach(f => f())), { passive: true });
  { let sw = innerWidth; const re = () => { if (innerWidth !== sw && galaxy) { sw = innerWidth; galH = 0; } sizeSky(); moveSky(); };
    addEventListener('load', re); addEventListener('resize', re); new ResizeObserver(re).observe(document.body); }

  // ---- floating objects (gold coins, amethyst crystals) live ON the page, not on the screen ----
  // They sit only in empty space (never under text, bars, the card, its rings, charts or boxes), scroll with the page
  // with a light parallax by depth, and new pieces keep appearing further down.
  const CRYSTALS = [['1-gold-frame-glow', 70, 104], ['2-gold-frame-tall', 62, 92], ['3-cluster', 66, 96], ['4-point-right', 46, 72],
                    ['5-point-left', 46, 72], ['6-chunk', 36, 56], ['7-chip', 22, 34], ['8-sapphire', 48, 70]];
  // three depths, like a camera moving past: page (1.0)  >  crystals / coins (0.3 to 0.75, each its own speed)  >  stars 0.22, galaxy 0.1
  // The pieces live in the side gutters beside the content column, so they slide past the cards without ever going under text.
  // Ruby: the user's Gemini rubies (assets/rubies/), a little smaller than the top tier's crystals
  const RUBIES = [['1-gold-frame', 56, 84], ['2-gold-frame-tall', 44, 66], ['3-cluster', 54, 80], ['4-point-right', 44, 66],
                  ['5-point-left', 40, 60], ['6-rough', 38, 58], ['7-brilliant', 26, 40], ['8-padparadscha', 46, 70]];
  // Emerald and Gold: the user's Gemini emeralds and gold pieces; each tier a step smaller than the one above
  const EMERALDS = [['1-silver-frame', 44, 64], ['2-silver-frame-tall', 34, 50], ['3-cluster', 42, 62], ['4-point-right', 34, 50],
                    ['5-point-left', 34, 50], ['6-rough', 32, 48], ['7-step-cut', 22, 34], ['8-aqua', 34, 50]];
  const GOLD = [['1-coin-front', 36, 56], ['2-coin-tilt', 34, 52], ['3-coin-edge', 14, 22], ['4-bar', 30, 44],
                ['5-nugget', 32, 50], ['6-coin-stack', 46, 66], ['7-nugget-small', 18, 28], ['8-citrine', 32, 48]];
  const SILVER = [['1-coin-front', 30, 46], ['2-coin-tilt', 28, 44], ['3-bar', 30, 44], ['4-diamond', 26, 40],
                  ['5-quartz', 28, 42], ['6-pearl', 20, 30], ['7-nugget', 24, 36], ['8-moonstone', 26, 40]];
  const SET = { silver: [SILVER, 'silver'], amethyst: [CRYSTALS, 'crystals'], ruby: [RUBIES, 'rubies'], gold: [GOLD, 'gold'], emerald: [EMERALDS, 'emeralds'] }[tier];
  const [GEMS, gemDir] = SET || [null, null];
  const kind = SET ? 'crystal' : null;
  if (kind) {
    const mid = document.createElement('div'); mid.className = 'amb-mid'; amb.appendChild(mid);
    let objs = [];
    const place = () => {
      mid.innerHTML = ''; objs = [];
      const vw = document.documentElement.clientWidth, vh = innerHeight, dH = docH();
      const cols = [...document.querySelectorAll('.glass,.th-txt,.th-stage')].map(e => e.getBoundingClientRect()).filter(r => r.width > 0);
      const cl = cols.length ? Math.min(...cols.map(r => r.left)) : vw * .1, cr = cols.length ? Math.max(...cols.map(r => r.right)) : vw * .9;
      const N = Math.max(4, Math.round(dH / (small ? 420 : 280)));
      const pool = kind === 'coin' ? null : (small ? [0, 2, 3, 6, 7] : [...GEMS.keys()]).sort(() => Math.random() - .5);
      const sides = Array.from({ length: N }, (_, i) => i % 2).sort(() => Math.random() - .5);   // exactly half left, half right
      for (let i = 0; i < N; i++) {
        const [f, lo, hi] = kind === 'coin' ? ['', 16, 46] : GEMS[pool[i % pool.length]];
        const far = Math.random() < .4, s = R(lo, hi) * (far ? .75 : 1);
        const sp = far ? R(.3, .42) : R(.55, .75);                       // scroll speed: far pieces drift slower
        const yMax = vh + (dH - vh) * sp;                                 // the range this piece can be seen in, at its speed
        const y = (i + R(.15, .85)) / N * yMax - s * .5;
        const x = sides[i] ? R(Math.min(cr + 14, vw - s * .65), vw - s * .65) : R(-s * .35, Math.max(-s * .35, cl - 14 - s));
        const html = kind === 'coin'
          ? `<i class="amb-coin" style="animation-duration:${R(5, 11).toFixed(1)}s;animation-delay:-${R(0, 10).toFixed(1)}s"></i>`
          : `<img class="amb-crys" src="assets/${gemDir}/${f}.png?v=2" alt="" decoding="async" style="animation-duration:${R(7, 12).toFixed(1)}s,${R(3, 6).toFixed(1)}s;animation-delay:-${R(0, 8).toFixed(1)}s,-${R(0, 5).toFixed(1)}s">`;
        const w = document.createElement('i'); w.className = 'amb-fl';
        w.style.cssText = `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--s:${s.toFixed(0)}px;animation-duration:${R(7, 13).toFixed(1)}s;animation-delay:-${R(0, 12).toFixed(1)}s;` +
          (far ? `filter:blur(${R(1.4, 2.6).toFixed(1)}px);opacity:${R(.4, .6).toFixed(2)}` : `opacity:${R(.8, 1).toFixed(2)}`);
        w.innerHTML = html; mid.appendChild(w); objs.push({ el: w, sp });
      }
      drift();
    };
    const drift = () => objs.forEach(o => o.el.style.translate = `0 ${(-scrollY * o.sp).toFixed(1)}px`);
    onScroll.push(drift);
    const go = () => setTimeout(place, 300);
    document.readyState === 'complete' ? go() : addEventListener('load', go);
    let rt, lastW = innerWidth, lastH = 0;
    addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; clearTimeout(rt); rt = setTimeout(place, 300); });
    new ResizeObserver(() => { const hgt = docH(); if (lastH && Math.abs(hgt - lastH) > 200) { clearTimeout(rt); rt = setTimeout(place, 500); } lastH = hgt; }).observe(document.body);
  }
  if (P.shoot && !still) (function shoot() {
    const e = add('amb-shoot', { left: R(10, 80) + '%', top: R(3, 40) + '%' });
    setTimeout(() => e.remove(), 1600); setTimeout(shoot, R(5000, 11000));
  })();

  // a soft light on every glass card that wanders to random spots, each card on its own clock
  const glow = { silver: 'rgba(241,245,249,.10)', emerald: 'rgba(110,231,183,.12)', gold: 'rgba(252,217,122,.14)', ruby: 'rgba(251,113,133,.13)', amethyst: 'rgba(196,181,253,.15)' }[tier];
  document.querySelectorAll('.glass').forEach(card => {
    const s = document.createElement('i'); s.className = 'gl-spot'; s.style.setProperty('--glc', glow); card.prepend(s);
    card.style.setProperty('--ga-d', R(7, 13).toFixed(1) + 's'); card.style.setProperty('--ga-o', -R(0, 12).toFixed(1) + 's');   // edge light: own speed + start
    if (still) return;
    const move = () => { s.style.setProperty('--x', R(5, 95) + '%'); s.style.setProperty('--y', R(5, 95) + '%');
      s.style.setProperty('--o', R(.45, 1).toFixed(2)); s.style.transitionDuration = R(2.2, 4.5) + 's'; setTimeout(move, R(2600, 6500)); };
    setTimeout(move, R(0, 2500));
  });
})();
