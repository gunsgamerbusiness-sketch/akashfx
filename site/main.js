/* ===== EDIT HERE: links ===== */
const CONFIG = {
  links: {
    circle: "https://t.me/akashfxpro", // AFX Circle (Telegram)
    support: "AkashFX_SP",        // ⚠️ support account username, without @ (e.g. "akashfx_support"); empty = Join button stays inactive (never opens the group)
  },
  join: {
    // message already typed in the support chat; the visitor only presses Send
    crown: "Hi 👋\nআমি Project Crown-এ join করতে চাই, আমি অনেক interested 🚀\nকিভাবে join করবো, step by step একটু guide করবেন please? 🙏\nThank you! 😊",
    ruby: "Hi 👋\nআমি Project Ruby-এ join করতে চাই, আমি অনেক interested 🚀\nকিভাবে join করবো, step by step একটু guide করবেন please? 🙏\nThank you! 😊",
    gold: "Hi 👋\nআমি Project Gold-এ join করতে চাই, আমি অনেক interested 🚀\nকিভাবে join করবো, step by step একটু guide করবেন please? 🙏\nThank you! 😊",
    emerald: "Hi 👋\nআমি Project Emerald-এ join করতে চাই, আমি অনেক interested 🚀\nকিভাবে join করবো, step by step একটু guide করবেন please? 🙏\nThank you! 😊",
    amethyst: "Hi 👋\nআমি Project Amethyst-এ join করতে চাই, আমি অনেক interested 🚀\nকিভাবে join করবো, step by step একটু guide করবেন please? 🙏\nThank you! 😊",
  },
  season2: {
    start: "2026-12-07", // Season 2 Day 1 (YYYY-MM-DD); the Day counter on the card updates itself
    page: "gold.html",  // Project Gold page; the Gold cards open it (empty = show the old popup instead)
  },
};
/* ============================ */

document.querySelectorAll('[data-link]').forEach(a => {
  const url = CONFIG.links[a.dataset.link];
  if (url) { a.href = url; a.target = '_blank'; a.rel = 'noopener'; }
});
// Join buttons: open the support chat with the message pre-filled (t.me/<user>?text=...)
document.querySelectorAll('[data-join]').forEach(a => {
  const u = CONFIG.links.support, msg = CONFIG.join[a.dataset.join || 'gold'] || CONFIG.join.gold;
  if (!u) { a.removeAttribute('href'); a.title = 'Support link coming soon'; return; }
  a.href = `https://t.me/${u}?text=${encodeURIComponent(msg)}`; a.target = '_blank'; a.rel = 'noopener';
});
document.querySelectorAll('[data-year]').forEach(el => el.textContent = new Date().getFullYear());

// Season 1 board: stats + sparkline
const S1 = window.AFX_DATA && window.AFX_DATA.season1;
if (S1) {
  const st = S1.stats;
  const put = (k, v) => document.querySelectorAll(`[data-s1="${k}"]`).forEach(el => el.textContent = v);
  put('days', st.days);
  put('winDays', `${st.green}/${st.days}`);
  put('maxdd', `−${Math.abs(st.maxDD)}%`);

  // ended project: max drawdown against its limit, and the peak gain
  { const dd = Math.abs(S1.stats.maxDD), lim = S1.ddLimit || 40, w = Math.min(100, dd / lim * 100).toFixed(1) + '%';
    document.querySelectorAll('[data-s1-ddtxt]').forEach(e => e.textContent = `−${dd}%`);
    setTimeout(() => { document.querySelectorAll('[data-s1-ddbar]').forEach(e => e.style.width = w); document.querySelectorAll('[data-s1-ddknob]').forEach(e => e.style.left = w); }, 500);
    document.querySelectorAll('[data-s1-best]').forEach(e => e.textContent = '+' + S1.stats.bestDay + '%');
    document.querySelectorAll('[data-s1-peak]').forEach(e => e.textContent = '+' + Math.round(S1.stats.peakComp) + '%'); }
  document.querySelectorAll('[data-s1-gain]').forEach(e => e.textContent = '+' + Math.round(S1.comp[S1.comp.length - 1]) + '%');
  // Project Nova goal bar: target 0% -> 1000%; progress = final compounded gain (as the broker shows it)
  document.querySelectorAll('[data-goal="s1"]').forEach(g1 => {
    const profit = S1.days.reduce((a, d) => a + d.usd, 0);
    const gain = S1.comp[S1.comp.length - 1];
    const p = Math.min(100, gain / S1.goalPct * 100);
    const f1 = g1.querySelector('.gt-bar i, .xc-fill'), k1 = g1.querySelector('.gt-bar em, .xc-knob');
    setTimeout(() => { f1.style.width = p.toFixed(1) + '%'; k1.style.left = p.toFixed(1) + '%'; }, 500);
    g1.querySelector('.gt-reached').innerHTML = g1.classList.contains('xc')
      ? `+${Math.round(gain)}%`
      : `<b>${S1.goalPct}%</b>`;
  });

  const sp = document.querySelector('[data-spark]');
  if (sp) {
    const W = 400, H = 200, P = 12;
    const vals = [0, ...S1.comp];
    const max = Math.max(...vals);
    const pts = vals.map((v, i) => [P + i * (W - 2 * P) / (vals.length - 1), H - P - v / max * (H - 2 * P)]);
    const line = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
    sp.innerHTML = `
      <defs><linearGradient id="spg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#8B5CF6" stop-opacity=".45"/><stop offset="1" stop-color="#8B5CF6" stop-opacity="0"/></linearGradient></defs>
      <path d="${line} L${W - P},${H - P} L${P},${H - P} Z" fill="url(#spg)" stroke="none"/>
      <path d="${line}" fill="none" stroke="#C4B5FD" stroke-width="2.5" vector-effect="non-scaling-stroke"/>`;
  }
}

// Season 2 card: Day counter + optional link
(function () {
  const s2 = CONFIG.season2;
  const start = new Date(s2.start + 'T00:00:00');
  const day = Math.max(1, Math.floor((Date.now() - start) / 86400000) + 1);
  document.querySelectorAll('[data-s2-day]').forEach(el => el.textContent = day);
  const card = document.querySelector('[data-s2-link]');
  if (card && s2.page) {
    card.href = s2.page;
    const o = card.querySelector('[data-s2-open]');
    if (o) o.innerHTML = 'View live portfolio <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  } else if (card) {
    card.classList.add('no-link');
  }
})();

// Project Crown hero card: progress synced from AFX_DATA.season2, float/tilt, details popup
(function () {
  const S2 = window.AFX_DATA && window.AFX_DATA.season2;
  if (!S2) return;
  // one % format on the whole site: + / − sign, 2 decimals under 10%, else 1 decimal, trailing zeros dropped, exactly 0 = "0%"
  const fmt = v => { const r = Math.abs(v) < 10 ? Math.round(v * 100) / 100 : Math.round(v * 10) / 10; return r === 0 ? '0%' : (r > 0 ? '+' : '−') + Math.abs(r) + '%'; };
  const pct = Math.max(0, Math.min(100, S2.nowPct / S2.goalPct * 100));
  document.querySelectorAll('[data-s2="now"]').forEach(el => el.textContent = fmt(S2.nowPct));
  document.querySelectorAll('[data-s2="goal"]').forEach(el => el.textContent = fmt(S2.goalPct));
  document.querySelectorAll('[data-s2="start"]').forEach(el => el.textContent =
    new Date(S2.start + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }));
  const g2 = document.querySelector('[data-goal="s2"] .gt-bar i'); if (g2) g2.style.width = pct.toFixed(1) + '%';

  const card = document.getElementById('xc'); if (!card) return;
  const fill = card.querySelector('.xc-fill'), knob = card.querySelector('.xc-knob'), art = card.querySelector('.xc-art');
  setTimeout(() => document.querySelectorAll('#xc, .xc[data-xc-open]').forEach(c => {
    c.querySelector('.xc-fill').style.width = pct + '%'; c.querySelector('.xc-knob').style.left = pct + '%'; }), 500);

  let mx = 0, my = 0, tx = 0, ty = 0;
  const stage = card.parentElement;
  stage.addEventListener('pointermove', e => { const r = stage.getBoundingClientRect();
    mx = ((e.clientX - r.left) / r.width - .5) * 2; my = ((e.clientY - r.top) / r.height - .5) * 2; });
  stage.addEventListener('pointerleave', () => { mx = 0; my = 0; });
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // hero card alternates between the live project and the upcoming one: every 5 s a 180° 3D turn;
  // the face is swapped while the card is edge-on, the podium pulse takes the new card's colour.
  // Each face is copied from that project's own card in the project grid (one skeleton per stage: same badge, level, bar, countdown).
  const TCLS = /^xc-(gold|ruby|silver|amethyst)$/;
  const faceOf = g => { const href = g.dataset.href, cls = [...g.classList].find(c => TCLS.test(c)) || '';
    return { key: href.replace('.html', ''), href, cls, st: 'st-' + (cls ? cls.slice(3) : 'emerald'), img: g.querySelector('.xc-art').getAttribute('src'),
             alt: g.querySelector('.xc-art').alt, label: g.getAttribute('aria-label'), fill: +g.dataset.fill || 0,
             badge: g.querySelector('.xc-live').outerHTML, tier: (g.querySelector('.xc-tier') || {}).outerHTML || '',
             txt: (t => { t.querySelectorAll('.xc-cd').forEach(e => e.remove()); return t.innerHTML; })(g.querySelector('.xc-txt').cloneNode(true)) }; };   // floating card: no countdown
  const grid = [...document.querySelectorAll('.season-cards .xc-grid[data-href]')];
  const live = grid.find(g => !g.dataset.start);
  // upcoming projects by start date (upcoming grid cards carry data-start)
  const ups = grid.filter(g => g.dataset.start).sort((a, b) => new Date(a.dataset.start) - new Date(b.dataset.start));
  // faces: live project + the upcoming one that starts first; with nothing live yet: the first two upcoming projects
  const picks = live ? [live, ups[0]] : [ups[0], ups[1]];
  if (!picks[0]) return;
  const faces = picks.filter(Boolean).map(faceOf);
  if (live) faces[0].label = card.getAttribute('aria-label');  // the live face keeps the popup / page behaviour
  if (!card.querySelector('.xc-tier')) card.querySelector('.xc-live').insertAdjacentHTML('afterend', '<div class="xc-tier"></div>');
  if (!card.querySelector('.xc-fx')) card.querySelector('.xc-tint').insertAdjacentHTML('beforebegin', '<i class="xc-fx"></i>');
  faces.forEach(f => { new Image().src = f.img; });
  let face = 0, flipT0 = -1, swapped = false, hover = false;
  card.addEventListener('pointerenter', () => hover = true); card.addEventListener('pointerleave', () => hover = false);
  const setFace = i => {
    const f = faces[i];
    faces.forEach(o => { if (o.cls) card.classList.remove(o.cls); stage.classList.remove(o.st); });
    face = i; card.dataset.face = f.key; if (f.cls) card.classList.add(f.cls); stage.classList.add(f.st);
    card.querySelectorAll('.xc-bg, .xc-art').forEach(im => im.src = f.img); card.querySelector('.xc-art').alt = f.alt;
    card.querySelector('.xc-live').outerHTML = f.badge; card.querySelector('.xc-tier').outerHTML = f.tier || '<div class="xc-tier" hidden></div>';
    card.querySelector('.xc-txt').innerHTML = f.txt;
    card.setAttribute('aria-label', f.label);
    const w = (live && i === 0 ? pct : f.fill) + '%'; card.querySelector('.xc-fill').style.width = w; card.querySelector('.xc-knob').style.left = w;
    document.dispatchEvent(new Event('afx:countdown'));       // a countdown face ticks at once (no "--")
  };
  setFace(0);
  if (!still && faces.length > 1) setInterval(() => { if (flipT0 < 0 && !hover && !document.hidden && !document.body.classList.contains('xm-on')) { flipT0 = performance.now(); swapped = false; } }, 5000);
  const ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
  const flipAngle = now => {
    if (flipT0 < 0) return 0;
    const p = Math.min(1, (now - flipT0) / 1100), a = 180 * ease(p);
    if (a >= 90 && !swapped) { swapped = true; setFace(1 - face); }
    if (p >= 1) { flipT0 = -1; return 0; }
    return a < 90 ? a : a - 180;                     // one continuous half turn: 0 → 90, swap, -90 → 0
  };
  // a click on the upcoming face opens that project's page instead of the live popup
  const goSoon = () => { const f = faces[face]; if (face > 0 || !live) { location.href = f.href; return true; } return false; };
  card.addEventListener('click', e => { if (goSoon()) e.stopImmediatePropagation(); }, true);
  card.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && (face > 0 || !live)) { e.preventDefault(); e.stopImmediatePropagation(); goSoon(); } }, true);

  (function tick(t) {
    tx += (mx - tx) * .06; ty += (my - ty) * .06; const s = still ? 0 : (t || 0) / 1000;
    const ry = Math.sin(s * .55) * 8 + tx * 12, rx = Math.sin(s * .8 + 1) * 3 - ty * 8;
    card.style.setProperty('--ry', (ry + flipAngle(t || 0)).toFixed(2) + 'deg'); card.style.setProperty('--rx', rx.toFixed(2) + 'deg');
    card.style.setProperty('--fy', (Math.sin(s * 1.1) * 8).toFixed(1) + 'px');
    art.style.setProperty('--px', (-ry * .8).toFixed(1) + 'px'); art.style.setProperty('--py', (rx * .8).toFixed(1) + 'px');
    requestAnimationFrame(tick);
  })();

  // the hero card opens the page of the project on its current face (the old details popup was removed, 2026-12-04)
  const open = () => { location.href = (faces[face] && faces[face].href) || CONFIG.season2.page || '#seasons'; };
  [card, ...document.querySelectorAll('[data-xc-open]')].forEach(c => {
    c.addEventListener('click', open);
    c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
  });
})();

// reveal on scroll
const io = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
}, { threshold: 0.12 });
document.querySelectorAll('.reveal').forEach(el => io.observe(el));

// Season cards: the picture INSIDE moves, the card stays still.
// Every card drifts on its own slow, uneven rhythm (never in step with the others).
// Desktop: only the card under the mouse follows the cursor; it eases back to drifting when the mouse leaves.
// Phone: the same drift, plus a gentle slide while the card scrolls past.
(() => {
  const cards = [...document.querySelectorAll('.xc.xc-grid')];
  if (!cards.length || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const st = cards.map(c => {
    const o = { x: 0, y: 0, hover: false, mx: 0, my: 0,
      // two mixed sine waves per axis, random speeds/phases = natural, non-repeating looking sway
      fx1: rnd(.13, .22), fx2: rnd(.31, .47), px1: rnd(0, 6.3), px2: rnd(0, 6.3),
      fy1: rnd(.09, .17), fy2: rnd(.23, .37), py1: rnd(0, 6.3), py2: rnd(0, 6.3) };
    if (fine) {
      c.addEventListener('pointerenter', () => { o.hover = true; });
      c.addEventListener('pointerleave', () => { o.hover = false; });
      c.addEventListener('pointermove', e => { const r = c.getBoundingClientRect();
        o.mx = ((e.clientX - r.left) / r.width - .5) * 2; o.my = ((e.clientY - r.top) / r.height - .5) * 2; });
    }
    return o;
  });
  (function loop(t) {
    const s = (t || 0) / 1000, vh = innerHeight;
    cards.forEach((c, i) => {
      const r = c.getBoundingClientRect();
      if (r.bottom < -50 || r.top > vh + 50) return;   // off screen: skip
      const p = st[i];
      let tx, ty, k = .025;                               // slow easing while drifting
      if (p.hover) { tx = p.mx; ty = p.my; k = .08; }      // hovered card follows the mouse
      else {
        tx = Math.sin(s * p.fx1 + p.px1) * .6 + Math.sin(s * p.fx2 + p.px2) * .3;
        ty = Math.sin(s * p.fy1 + p.py1) * .3 + Math.sin(s * p.fy2 + p.py2) * .15;
        if (!fine) ty -= Math.max(-1, Math.min(1, ((r.top + r.height / 2) - vh / 2) / (vh / 2))) * .6;
      }
      p.x += (tx - p.x) * k; p.y += (ty - p.y) * k;
      if (!fine) {                                         // phones: move only the picture layer (no style recalculation of the whole card)
        if (!p.art) p.art = c.querySelector('.xc-art');
        if (p.art) p.art.style.transform = `translate3d(${(p.x * 14).toFixed(1)}px,${(p.y * 10).toFixed(1)}px,0) scale(1.07)`;
        return;
      }
      c.style.setProperty('--gx', (p.x * 14).toFixed(2) + 'px');
      c.style.setProperty('--gy', (p.y * 10).toFixed(2) + 'px');
      c.style.setProperty('--gry', (p.x * 5).toFixed(2) + 'deg');
      c.style.setProperty('--grx', (-p.y * 4).toFixed(2) + 'deg');
      c.style.setProperty('--lx', (50 + p.x * 35).toFixed(1) + '%');
      c.style.setProperty('--ly', (40 + p.y * 30).toFixed(1) + '%');
    });
    requestAnimationFrame(loop);
  })();
})();

// Every card keeps its own rhythm: edge-light speed/phase/direction, glow breathing, sparkle twinkle,
// and the shine sweep fires at random moments (never in step with the other cards).
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const rnd = (a, b) => a + Math.random() * (b - a);
  document.querySelectorAll('.xc').forEach(c => {
    const silver = c.classList.contains('xc-silver');
    if (!silver) {
      const base = parseFloat(getComputedStyle(c).animationDuration) || 7;
      c.style.animationDuration = (base * rnd(.8, 1.35)).toFixed(2) + 's';
      c.style.animationDelay = (-rnd(0, 10)).toFixed(2) + 's';
      if (Math.random() < .35) c.style.animationDirection = 'reverse';
    }
    c.style.setProperty('--br-d', rnd(2.3, 4.4).toFixed(2) + 's');
    c.style.setProperty('--br-o', (-rnd(0, 4)).toFixed(2) + 's');
    c.style.setProperty('--tw-d', rnd(2.4, 4.8).toFixed(2) + 's');
    c.style.setProperty('--tw-o', (-rnd(0, 4)).toFixed(2) + 's');
    const sh = c.querySelector('.xc-sheen'); if (!sh) return;
    const fire = (cls, min, max, dur) => {
      setTimeout(() => {
        sh.style.setProperty('--sw-d', dur());
        sh.classList.remove(cls); void sh.offsetWidth; sh.classList.add(cls);
        fire(cls, min, max, dur);
      }, rnd(min, max));
    };
    const slow = silver ? 1.6 : 1;
    setTimeout(() => fire('go', 4000 * slow, 12000 * slow, () => rnd(1.8, 2.8).toFixed(2) + 's'), rnd(300, 5000));
    if (c.classList.contains('xc-ruby')) setTimeout(() => fire('go2', 6000, 14000, () => '2.6s'), rnd(2000, 8000));
  });
})();

// Cards are the 300x415 design shrunk as a whole. CSS zoom where the browser has it; otherwise (e.g. older Firefox
// on phones) the same shrink with `scale` + negative margins, so phones always get 2 cards per row. ?nozoom tests that path.
const CARD_ZOOM = !/[?&]nozoom/.test(location.search) && !!(window.CSS && CSS.supports && CSS.supports('zoom', '0.5'));
const shrink = (el, k, margins) => {
  if (CARD_ZOOM) { el.style.zoom = k.toFixed(4); return; }
  el.style.scale = k.toFixed(4); el.style.transformOrigin = '0 0';
  if (margins) { el.style.marginRight = (-300 * (1 - k)).toFixed(1) + 'px'; el.style.marginBottom = (-415 * (1 - k)).toFixed(1) + 'px'; }
};

// Completed section: mini cards are the full 300x415 card, uniformly shrunk to fit their column
(() => {
  const fits = document.querySelectorAll('.done-fit'); if (!fits.length) return;
  const size = () => fits.forEach(f => shrink(f.firstElementChild, f.clientWidth / 300, false));
  size(); if ('ResizeObserver' in window) new ResizeObserver(size).observe(document.querySelector('.done-row')); else addEventListener('resize', size);
})();

// project grid: each card is the 300x415 design zoomed to its column, so every gap and the picture crop scale together
(() => {
  const row = document.querySelector('.season-cards'); if (!row) return;
  const cards = [...row.querySelectorAll('.xc.xc-grid')];
  const size = () => cards.forEach(c => {
    c.classList.remove('xc-z'); c.style.zoom = c.style.scale = c.style.marginRight = c.style.marginBottom = '';   // measure the column the layout gives it
    const w = parseFloat(getComputedStyle(c).width) - .5;          // exact layout width (no transforms), a hair under so 2 always fit
    c.classList.add('xc-z'); shrink(c, w / 300, true);
  });
  size(); if ('ResizeObserver' in window) new ResizeObserver(size).observe(row); else addEventListener('resize', size);
})();

// project cards that open their own page (data-href): Gold, Ruby, Amethyst demos and the Completed cards
document.querySelectorAll('[data-href]').forEach(c => {
  const go = () => { location.href = c.dataset.href; };
  c.addEventListener('click', go);
  c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
});

/* generated project cards: data-fill = progress in % of the goal (bar and knob move together) */
setTimeout(() => document.querySelectorAll('.xc[data-fill]').forEach(c => {
  const w = Math.max(0, Math.min(100, +c.dataset.fill)) + '%', f = c.querySelector('.xc-fill'), k = c.querySelector('.xc-knob');
  if (f) f.style.width = w; if (k) k.style.left = w;
}), 500);

/* countdown on upcoming project cards: data-countdown="ISO time" */
(function () {
  if (!document.querySelector('[data-countdown]')) return;
  const p2 = n => String(n).padStart(2, '0');
  const tick = () => document.querySelectorAll('[data-countdown]').forEach(el => {
    let t = Math.max(0, Math.floor((new Date(el.dataset.countdown) - Date.now()) / 1000));
    const d = Math.floor(t / 86400); t %= 86400;
    const v = { d: String(d), h: p2(Math.floor(t / 3600)), m: p2(Math.floor(t % 3600 / 60)), s: p2(t % 60) };
    el.querySelectorAll('[data-cd]').forEach(b => { if (b.textContent !== v[b.dataset.cd]) b.textContent = v[b.dataset.cd]; });
  });
  tick(); setInterval(tick, 1000); document.addEventListener('afx:countdown', tick);
})();
