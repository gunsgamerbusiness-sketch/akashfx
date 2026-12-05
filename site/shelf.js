/* Completed = Trophy Shelf. Wraps the Completed row in a sideways shelf, adds the outcome strip + filters. */
(function () {
  const row = document.querySelector('#completed .done-row'); if (!row) return;
  const items = [...row.querySelectorAll('.done-item')];
  const outOf = it => { const o = it.querySelector('.done-out'); return !o ? '' : o.classList.contains('success') ? 'success' : o.classList.contains('fail') ? 'failed' : 'partial'; };
  items.forEach(it => it.dataset.out = outOf(it));
  const count = k => items.filter(it => !k || it.dataset.out === k).length;

  // summary strip (counts + filter)
  const strip = document.createElement('div'); strip.className = 'ts-strip'; strip.setAttribute('role', 'tablist');
  [['', 'All'], ['success', 'Reached'], ['partial', 'Partial'], ['failed', 'Failed']].forEach(([k, label], i) => {
    if (k && !count(k)) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'ts-chip' + (i ? '' : ' on'); b.dataset.f = k; b.setAttribute('role', 'tab');
    b.innerHTML = (k ? '<i></i>' : '') + `${label}<b data-to="${count(k)}">0</b>`; strip.appendChild(b);
  });

  // shelf wrapper, arrows, position bar
  const shelf = document.createElement('div'); shelf.className = 'shelf';
  row.parentNode.insertBefore(strip, row); row.parentNode.insertBefore(shelf, row); shelf.appendChild(row);
  const chev = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`;
  const prev = document.createElement('button'), next = document.createElement('button');
  prev.className = 'ts-arr ts-prev'; prev.type = 'button'; prev.setAttribute('aria-label', 'Previous'); prev.innerHTML = chev('M15 6l-6 6 6 6');
  next.className = 'ts-arr ts-next'; next.type = 'button'; next.setAttribute('aria-label', 'Next'); next.innerHTML = chev('M9 6l6 6-6 6');
  const bar = document.createElement('div'); bar.className = 'ts-bar'; bar.innerHTML = '<i></i>';
  shelf.append(prev, next, bar);

  const step = () => { const v = items.find(it => !it.classList.contains('ts-hide')); return v ? v.getBoundingClientRect().width + parseFloat(getComputedStyle(row).columnGap || 16) : 200; };
  const page = () => Math.max(1, Math.floor((row.clientWidth + 4) / step())) * step();
  prev.onclick = () => row.scrollBy({ left: -page(), behavior: 'smooth' });
  next.onclick = () => row.scrollBy({ left: page(), behavior: 'smooth' });
  function update() {
    const max = row.scrollWidth - row.clientWidth, x = row.scrollLeft;
    shelf.classList.toggle('fits', max < 4);
    shelf.classList.toggle('more-l', x > 4); shelf.classList.toggle('more-r', x < max - 4);
    prev.disabled = x <= 4; next.disabled = x >= max - 4;
    const w = row.clientWidth / row.scrollWidth * 100;
    bar.firstChild.style.width = w + '%'; bar.firstChild.style.left = (max > 0 ? x / max * (100 - w) : 0) + '%';
  }
  row.addEventListener('scroll', () => requestAnimationFrame(update), { passive: true });
  addEventListener('resize', update); update();
  // the cards' own reveal animation runs per card as it slides in (the shelf is its scroll box)
  items.forEach(it => it.classList.add('in'));

  // filter
  strip.addEventListener('click', e => {
    const b = e.target.closest('.ts-chip'); if (!b) return;
    strip.querySelectorAll('.ts-chip').forEach(x => x.classList.toggle('on', x === b));
    const k = b.dataset.f;
    items.forEach(it => it.classList.toggle('ts-hide', !!k && it.dataset.out !== k));
    row.scrollTo({ left: 0, behavior: 'auto' }); update();
    items.filter(it => !it.classList.contains('ts-hide')).forEach((it, i) => it.animate(
      [{ opacity: 0, transform: 'translateY(10px) scale(.97)' }, { opacity: 1, transform: 'none' }],
      { duration: 420, delay: i * 45, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' }));
  });


  // numbers count up once the strip is on screen
  const io = new IntersectionObserver(es => es.forEach(en => {
    if (!en.isIntersecting) return; io.disconnect();
    strip.querySelectorAll('b[data-to]').forEach(b => {
      const to = +b.dataset.to, t0 = performance.now();
      const tick = t => { const p = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - p, 3); b.textContent = Math.round(to * e); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick);
    });
  }), { threshold: .4 });
  io.observe(strip);
})();
