/* ===== Universal project page (generated pages: one template for every project) =====
   window.PROJECT comes from projects.json (build_projects.py writes it into the page):
   { key, name, tier, tierNo, season, stage: 'upcoming'|'running'|'ended', start, end, goalPct, dailyRisk, maxDD, oneLoss,
     minInvest, length, joinUrl, myfxbook, demo, outcome, closing, closingTitle }
   Running / ended numbers come from window.PROJECT_STATS (project.js, from the trading record).
   Same layout on every stage: tags → PROJECT + name → one line → ONE summary card (centred on the trophy card). */
(function () {
  const P = window.PROJECT; if (!P) return;
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const start = new Date(P.start);
  let stage = P.stage;
  if (stage === 'upcoming' && Date.now() >= start) stage = 'running';          // countdown reached: the record takes over
  document.body.classList.add('stage-' + stage);
  const S = window.PROJECT_STATS || null;
  const tz = { timeZone: 'Asia/Dhaka' };
  const dateTxt = start.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', ...tz });
  const shortTxt = start.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...tz });
  const sign = v => (v > 0 ? '+' : v < 0 ? '−' : '');
  const dp = v => Math.abs(v) < 10 ? 2 : 1;                       // small numbers keep 2 decimals (+0.51%, like Myfxbook)
  // one % format on the whole site: + / − sign, 2 decimals under 10%, else 1 decimal, trailing zeros dropped, exactly 0 = "0%"
  const pc = (v, d = dp(v)) => +v.toFixed(d) === 0 ? '0%' : sign(v) + Math.abs(+v.toFixed(d)) + '%';
  const arrow = '<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
  const gem = '<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z"/></svg>';
  const LEVEL = { silver: 'EASY', gold: 'NORMAL', emerald: 'MEDIUM', ruby: 'HARD', amethyst: 'EXTRA HARD' };   // difficulty name per tier
  const tierPill = `<span class="th-pill">${gem}${LEVEL[P.tier] || P.tier.toUpperCase()}</span>`;
  const season = '';   // no Season labels on the site (user, 2026-12-04)
  const ddCell = P.oneLoss ? '<div><dt>Stop rule</dt><dd><em class="dr">One loss</em></dd></div>'
                           : `<div><dt>Overall drawdown</dt><dd><em class="dr">${P.maxDD}%</em></dd></div>`;
  const verify = P.myfxbook ? `<a class="sum-verify" href="${P.myfxbook}" target="_blank" rel="noopener">✓ Verified on Myfxbook ↗</a>`
                           : '<p class="sum-verify sum-note">Full record below</p>';   // every card keeps the same footer line
  const bar = (label, txt, cls = '', attr = '') => `
      <div class="sum-bar ${cls}">
        <div class="sum-bl"><span>${label}</span><span>${txt}</span></div>
        <div class="gt-bar big"><i ${attr}i style="width:0"></i><em ${attr}k style="left:0"></em></div>
      </div>`;
  const cd = `<div class="up-cd" data-countdown="${P.start}">
      <div><b data-cd="d">--</b><span>DAYS</span></div><div><b data-cd="h">--</b><span>HOURS</span></div>
      <div><b data-cd="m">--</b><span>MIN</span></div><div><b data-cd="s">--</b><span>SEC</span></div></div>`;
  const join = `<a class="up-join" data-up-join href="#">Join Now ${arrow}</a>`;

  // ---------- numbers for this stage ----------
  const now = S ? S.now : 0, goal = P.goalPct;
  const goalW = Math.max(0, Math.min(100, now / goal * 100));
  const dd = S ? Math.abs(S.mdd * 100) : 0, ddLim = P.oneLoss ? P.dailyRisk : P.maxDD, ddW = Math.min(100, dd / ddLim * 100);
  const ddBox = `<div class="sum-goal sum-dd"><span>Max drawdown</span><b class="${dd ? 'neg' : ''}">${dd ? '−' : ''}${+dd.toFixed(dp(dd))}%</b></div>`;
  const ddBar = bar('Max drawdown', `<b>${ddLim}%</b>`, 'dd', 'data-d');   // limit on the label, the bar fills with the real max drawdown
  const outcome = P.outcome || (now >= goal ? 'success' : now > 0 ? 'partial' : 'failed');
  const outTxt = { success: 'Goal reached', partial: 'Partly successful', failed: 'Failed' }[outcome];

  // ---------- banner + summary card ----------
  const tags = { upcoming: `<span class="th-pill live"><i></i>${season}UPCOMING</span>`,
                 running: `<span class="th-pill live"><i></i>${season}LIVE</span>`,
                 ended: `<span class="th-pill"><i></i>${season}ENDED</span>` }[stage];
  // banner lead (user templates, 2026-12-04): 01 = not started, 02 = already started; goal % from projects.json
  const tgt = `${P.goalPct}% আমাদের Target, কোনো Guaranteed Return নয়।<br>`;
  const lead = P.lead || { upcoming: tgt + 'Project শুরু হলে সকল details ও updates এখানে দেখতে পারবেন।',
                           running: tgt + 'Project-এর সকল details ও updates নিচে দেওয়া আছে।',
                           ended: { success: 'Project শেষ। Goal পূরণ হয়েছে, পুরো record নিচে।', partial: 'Project শেষ। Goal পূরণ হয়নি, তবে project বন্ধ হয়েছে profit-এ।',
                                    failed: 'Project শেষ। Project বন্ধ হয়েছে loss-এ; পুরো record আর কারণ নিচে।' }[outcome] }[stage];
  const GRID = `<dl class="sum-grid"><div><dt>Minimum join</dt><dd>${P.minInvest ? '$' + P.minInvest : '—'}</dd></div>
        <div><dt>Daily max risk</dt><dd><em class="lr">${P.dailyRisk}%</em></dd></div>${ddCell}</dl>`;
  let card = '';
  if (stage === 'upcoming') card = `
    <div class="sum sum-up">
      <div class="sum-head"><span class="sum-out soon"><i></i>Upcoming</span>${join}</div>
      <div class="sum-main">${cd}</div>
      ${bar('Goal', `<b>${goal}%</b>`)}
      ${ddBar}
      ${GRID}
      <p class="sum-verify sum-note">Record goes public from day 1</p>
    </div>`;
  if (stage === 'running') card = `
    <div class="sum sum-run">
      <div class="sum-head"><span class="sum-out live"><i></i>Running</span>${join}</div>
      <div class="sum-main"><div class="sum-big"><b class="${now < 0 ? 'neg' : ''}">${pc(now)}</b><span>Gain so far (compounded)</span></div>${ddBox}</div>
      ${bar('Goal', `<b>${goal}%</b>`, '', 'data-g')}
      ${ddBar}
      ${GRID}
      ${verify}
    </div>`;
  if (stage === 'ended') card = `
    <div class="sum">
      <div class="sum-head"><span class="sum-out ${outcome === 'failed' ? 'failed' : outcome}"><i></i>${outTxt}</span></div>
      <div class="sum-main"><div class="sum-big"><b class="${now < 0 ? 'neg' : ''}">${pc(now)}</b><span>Final gain (compounded)</span></div>
        <div class="sum-side"><div class="sum-goal"><span>Peak gain</span><b class="pos">${S ? pc(S.peak) : '—'}</b></div>${ddBox}</div></div>
      ${bar('Goal', `<b>${goal}%</b>`, '', 'data-g')}
      ${ddBar}
      ${GRID}
      ${verify}
    </div>`;
  $('[data-banner]').innerHTML = `
    <div class="th-tags">${tags}${tierPill}</div>
    ${P.support ? `<h1 class="t-s2"><span>${P.name}</span>${P.support}</h1>` : `<h1>Project <span>${P.name}</span></h1>`}
    <p class="th-lead">${lead}</p>${card}`;
  setTimeout(() => {
    $$('[data-gi]').forEach(e => e.style.width = goalW + '%'); $$('[data-gk]').forEach(e => e.style.left = goalW + '%');
    $$('[data-di]').forEach(e => e.style.width = ddW + '%'); $$('[data-dk]').forEach(e => e.style.left = ddW + '%');
  }, 500);

  if (!(window.PROJECT_DATA && window.PROJECT_DATA.updated)) $$('[data-sync]').forEach(e => { e.hidden = true; });   // ended / imported records: no sync time

  // ---------- floating card ----------
  // build_projects.py writes it with the same skeleton as the home cards of this stage; only an upcoming project whose
  // countdown has just ended is switched to the live look here (until the next build marks it running)
  const fc = $('#thc');
  if (fc && stage !== P.stage) {
    fc.querySelector('.xc-live').outerHTML = '<div class="xc-live"><i></i>LIVE</div>';
    const cd = fc.querySelector('.xc-cd'); if (cd) cd.hidden = true;
    fc.querySelector('.xc-bar').classList.remove('beat');
    fc.querySelector('.xc-ends').innerHTML = `<span class="now" data-x="now">0%</span><span>${goal}%</span>`;
  }

  // ---------- join: official copy-trading link, or the support chat with the message ready ----------
  const C = typeof CONFIG !== 'undefined' ? CONFIG : {}, sup = C.links && C.links.support, msgs = C.join || {};
  const msg = msgs[P.key] || `Hi 👋\nআমি Project ${P.name}-এ join করতে চাই 🚀\nকিভাবে join করবো, step by step একটু guide করবেন please? 🙏\nThank you! 😊`;
  const href = P.joinUrl || (sup ? `https://t.me/${sup}?text=${encodeURIComponent(msg)}` : '');
  $$('[data-up-join]').forEach(a => { if (href) { a.href = href; a.target = '_blank'; a.rel = 'noopener'; } else a.removeAttribute('href'); });

  // ---------- below the banner ----------
  const rec = $('#record');
  if (stage === 'upcoming') {
    document.body.classList.add('is-upcoming');
    if (rec) rec.hidden = true;                         // nothing to record yet: the About section (project-about.js) is the page body
    // countdown (reloads into the running record at zero)
    const p2 = n => String(n).padStart(2, '0');
    const tick = () => {
      let t = Math.floor((start - Date.now()) / 1000); if (t <= 0) { location.reload(); return; }
      const v = { d: String(Math.floor(t / 86400)), h: p2(Math.floor(t % 86400 / 3600)), m: p2(Math.floor(t % 3600 / 60)), s: p2(t % 60) };
      $$('.up-cd [data-cd]').forEach(b => { if (b.textContent !== v[b.dataset.cd]) b.textContent = v[b.dataset.cd]; });
    };
    tick(); setInterval(tick, 1000);
  } else if (!window.PROJECT_DATA || !S) {
    // started, first sync not in yet
    if (rec) rec.innerHTML = '<section class="glass up-c up-wide"><h3>Record আসছে</h3><p>Project শুরু হয়েছে। প্রথম sync হলেই প্রতিটা trade আর প্রতিদিনের result এখানে দেখা যাবে।</p></section>';
  }
  if (stage === 'ended' && P.closing) {
    const cl = $('[data-closing]'); cl.hidden = false;
    $('[data-closing-title]').textContent = P.closingTitle || `কেন Project ${P.name} থামাতে হলো`;
    $('[data-closing-text]').innerHTML = P.closing;
  }

  // ---------- demo ribbon + footer note ----------
  if (P.demo && stage !== 'upcoming') {
    const r = document.createElement('div'); r.className = 'demo-ribbon';
    r.textContent = 'DEMO · every number on this page is randomly generated sample data, not a real result';
    document.querySelector('.nav').after(r);
  }
  // footer (user, 2026-12-04): every page has the same legal risk warning; pages with a record add one line on how gain is counted
  const disc = $('[data-disclaimer]');
  if (disc && stage !== 'upcoming') {
    disc.textContent = (P.demo ? 'Demo page: all figures are randomly generated placeholders. ' : '') +
      'Gain is shown compounded (time-weighted), the way the broker and Myfxbook report it, so profit withdrawals do not change the %. Every result on this site is shown in %.';
    disc.hidden = false;
  }
})();
