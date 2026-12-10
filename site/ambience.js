/* Premium background for every project page, stepping up by tier (read from the body class):
     Silver (least) < Emerald < Gold < Ruby < Amethyst (most)
   BAKED (2026-12-10, for low-end phones): the sky, light pools, rays, dust, glints, stars, embers and shooting stars are no longer
   generated in the browser on every visit. They are one pre-rendered loop per tier (assets/ambience/<tier>-land|port.webm + .mp4,
   with a .webp poster of the first frame), made from the old generator by tools/bake_ambience.mjs (the old code is kept in
   tools/ambience.live.js). Poster = first paint, fallback if the video cannot play, and the still picture for prefers-reduced-motion.
   Still live (cheap): the floating gems/coins beside the content (parallax on scroll) and the wandering light on every glass card.
   Display only: fixed layer behind the page, no clicks. */
(function () {
  const b = document.body, tier = ['silver', 'emerald', 'gold', 'ruby', 'amethyst'].find(t => b.classList.contains('tier-' + t));
  if (!tier) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const R = (a, z) => a + Math.random() * (z - a);
  const amb = document.createElement('div'); amb.className = 'amb amb-' + tier + ' amb-baked'; amb.setAttribute('aria-hidden', 'true');
  b.prepend(amb);
  const add = (cls, css, html, to = amb) => { const e = document.createElement('i'); e.className = cls;
    for (const k in css) e.style[k] = css[k];
    if (html) e.innerHTML = html; to.appendChild(e); return e; };
  const small = innerWidth < 700;

  // ---- the baked sky: poster first (also the fallback), video on top once it really plays ----
  const base = 'assets/ambience/' + tier + (small ? '-port' : '-land');
  const bg = document.createElement('div'); bg.className = 'amb-bg'; bg.style.backgroundImage = 'url(' + base + '.webp?v=1)'; amb.appendChild(bg);
  if (!still) {
    const v = document.createElement('video');
    v.className = 'amb-vid'; v.muted = true; v.defaultMuted = true; v.loop = true; v.autoplay = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', ''); v.setAttribute('aria-hidden', 'true'); v.disablePictureInPicture = true;
    v.innerHTML = '<source src="' + base + '.webm?v=1" type="video/webm"><source src="' + base + '.mp4?v=1" type="video/mp4">';
    v.addEventListener('playing', () => v.classList.add('on'), { once: true });   // until then the poster shows; on any error it simply stays
    amb.appendChild(v);
    const go = () => { const p = v.play(); if (p && p.catch) p.catch(() => {}); };
    go(); addEventListener('load', go);
    document.addEventListener('visibilitychange', () => document.hidden ? v.pause() : go());
  }
  if (tier !== 'amethyst') add('amb-grain', {});   // fine film grain (the top tier goes without it, see ambience.css)

  // ---- floating objects (gems / coins) live ON the page, not on the screen ----
  // They sit only in empty space (never under text, bars, the card, its rings, charts or boxes), scroll with the page
  // with a light parallax by depth, and new pieces keep appearing further down.
  const docH = () => document.documentElement.scrollHeight;
  const onScroll = [];
  const CRYSTALS = [['1-gold-frame-glow', 70, 104], ['2-gold-frame-tall', 62, 92], ['3-cluster', 66, 96], ['4-point-right', 46, 72],
                    ['5-point-left', 46, 72], ['6-chunk', 36, 56], ['7-chip', 22, 34], ['8-sapphire', 48, 70]];
  const RUBIES = [['1-gold-frame', 56, 84], ['2-gold-frame-tall', 44, 66], ['3-cluster', 54, 80], ['4-point-right', 44, 66],
                  ['5-point-left', 40, 60], ['6-rough', 38, 58], ['7-brilliant', 26, 40], ['8-padparadscha', 46, 70]];
  const EMERALDS = [['1-silver-frame', 44, 64], ['2-silver-frame-tall', 34, 50], ['3-cluster', 42, 62], ['4-point-right', 34, 50],
                    ['5-point-left', 34, 50], ['6-rough', 32, 48], ['7-step-cut', 22, 34], ['8-aqua', 34, 50]];
  const GOLD = [['1-coin-front', 36, 56], ['2-coin-tilt', 34, 52], ['3-coin-edge', 14, 22], ['4-bar', 30, 44],
                ['5-nugget', 32, 50], ['6-coin-stack', 46, 66], ['7-nugget-small', 18, 28], ['8-citrine', 32, 48]];
  const SILVER = [['1-coin-front', 30, 46], ['2-coin-tilt', 28, 44], ['3-bar', 30, 44], ['4-diamond', 26, 40],
                  ['5-quartz', 28, 42], ['6-pearl', 20, 30], ['7-nugget', 24, 36], ['8-moonstone', 26, 40]];
  const [GEMS, gemDir] = { silver: [SILVER, 'silver'], amethyst: [CRYSTALS, 'crystals'], ruby: [RUBIES, 'rubies'], gold: [GOLD, 'gold'], emerald: [EMERALDS, 'emeralds'] }[tier];
  {
    const mid = document.createElement('div'); mid.className = 'amb-mid'; amb.appendChild(mid);
    let objs = [];
    const place = () => {
      mid.innerHTML = ''; objs = [];
      const vw = document.documentElement.clientWidth, vh = innerHeight, dH = docH();
      const cols = [...document.querySelectorAll('.glass,.th-txt,.th-stage')].map(e => e.getBoundingClientRect()).filter(r => r.width > 0);
      const cl = cols.length ? Math.min(...cols.map(r => r.left)) : vw * .1, cr = cols.length ? Math.max(...cols.map(r => r.right)) : vw * .9;
      const N = Math.max(4, Math.round(dH / (small ? 420 : 280)));
      const pool = (small ? [0, 2, 3, 6, 7] : [...GEMS.keys()]).sort(() => Math.random() - .5);
      const sides = Array.from({ length: N }, (_, i) => i % 2).sort(() => Math.random() - .5);   // exactly half left, half right
      for (let i = 0; i < N; i++) {
        const [f, lo, hi] = GEMS[pool[i % pool.length]];
        const far = Math.random() < .4, s = R(lo, hi) * (far ? .75 : 1);
        const sp = far ? R(.3, .42) : R(.55, .75);                       // scroll speed: far pieces drift slower
        const yMax = vh + (dH - vh) * sp;                                 // the range this piece can be seen in, at its speed
        const y = (i + R(.15, .85)) / N * yMax - s * .5;
        const x = sides[i] ? R(Math.min(cr + 14, vw - s * .65), vw - s * .65) : R(-s * .35, Math.max(-s * .35, cl - 14 - s));
        const html = `<img class="amb-crys" src="assets/${gemDir}/${f}.png?v=2" alt="" decoding="async" style="animation-duration:${R(7, 12).toFixed(1)}s,${R(3, 6).toFixed(1)}s;animation-delay:-${R(0, 8).toFixed(1)}s,-${R(0, 5).toFixed(1)}s">`;
        const w = document.createElement('i'); w.className = 'amb-fl';
        w.style.cssText = `left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--s:${s.toFixed(0)}px;animation-duration:${R(7, 13).toFixed(1)}s;animation-delay:-${R(0, 12).toFixed(1)}s;` +
          (far ? `filter:blur(${R(1.4, 2.6).toFixed(1)}px);opacity:${R(.4, .6).toFixed(2)}` : `opacity:${R(.8, 1).toFixed(2)}`);
        w.innerHTML = html; mid.appendChild(w); objs.push({ el: w, sp });
      }
      drift();
    };
    const drift = () => objs.forEach(o => o.el.style.translate = `0 ${(-scrollY * o.sp).toFixed(1)}px`);
    onScroll.push(drift);
    if (!still) { let tk = 0; addEventListener('scroll', () => { if (!tk) tk = requestAnimationFrame(() => { tk = 0; onScroll.forEach(f => f()); }); }, { passive: true }); }
    const go = () => setTimeout(place, 300);
    document.readyState === 'complete' ? go() : addEventListener('load', go);
    let rt, lastW = innerWidth, lastH = 0;
    addEventListener('resize', () => { if (innerWidth === lastW) return; lastW = innerWidth; clearTimeout(rt); rt = setTimeout(place, 300); });
    new ResizeObserver(() => { const hgt = docH(); if (lastH && Math.abs(hgt - lastH) > 200) { clearTimeout(rt); rt = setTimeout(place, 500); } lastH = hgt; }).observe(document.body);
  }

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
