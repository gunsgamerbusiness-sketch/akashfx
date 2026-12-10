/* Join popup (premium glass in the joined project's tier colours).
   Any Join button ([data-up-join] / [data-join]) opens it instead of the support chat.
   View 1: pick a plan (Non-IB 30 % / IB partner 20 %), read this project's risk note, tick the agreement,
           Continue opens that plan's Vantage copy-trading link for THIS project.
   View 2 ("How to become my IB partner"): Ask Support opens the support chat with a ready message. */
(() => {
  // EVERY PROJECT HAS ITS OWN PAIR OF LINKS (Akash gives them per project). Never reuse one project's links for another.
  // A project with no links here: Continue opens the support chat with the chosen plan in the message.
  const LINKS = {
    gold: {
      ib:   'https://vantageapp.onelink.me/tag0?af_dp=com.vttech.VantageFX%3A%2F%2F&af_force_deeplink=true&af_xp=custom&pid=CopyTrading_Offer&deep_link_value=DWEWC3DAJYIAA===',
      noib: 'https://vantageapp.onelink.me/tag0?af_dp=com.vttech.VantageFX%3A%2F%2F&af_force_deeplink=true&af_xp=custom&pid=CopyTrading_Offer&deep_link_value=DVVTFFYFBAIAA==='
    },
    amethyst: {
      ib:   'https://vantageapp.onelink.me/tag0?af_dp=com.vttech.VantageFX%3A%2F%2F&af_force_deeplink=true&af_xp=custom&pid=CopyTrading_Offer&deep_link_value=DWFWRZLY4AIAA===',
      noib: 'https://vantageapp.onelink.me/tag0?af_dp=com.vttech.VantageFX%3A%2F%2F&af_force_deeplink=true&af_xp=custom&pid=CopyTrading_Offer&deep_link_value=DWFWRZLWUAIAA==='
    }
  };
  // IB partner guide: Akash's Vantage referral (given 2026-12-08). Same for every project.
  // Existing clients: My Profile → Transfer IB/CPA/Sales → these 3 fields (names as in the Vantage portal) → 2 ticks → Submit
  const IB = {
    link: 'https://vigco.co/la-com-inv/EfESd2r3',
    code: 'EfESd2r3',
    fields: [
      { label: 'Partnership Type', value: 'IB', note: 'list থেকে select করুন' },
      { label: 'Affiliate Code', value: 'EfESd2r3', copy: true },
      { label: 'Reason for Transfer', value: 'Signal and Support', copy: true }
    ]
  };
  window.AFX_JOIN = { hasLinks: key => !!(LINKS[key] && LINKS[key].ib && LINKS[key].noib) };   // used by project-about.js (How to Join)
  // same colours as tier-themes.css / tier-hero.css: accent, light, pale, glass ground, button gradient + text
  const THEME = {
    silver:   ['148,163,184', '#CBD5E1', '#E2E8F0', '22,25,32',  '#F8FAFC', '#94A3B8', '#0B0D10'],
    gold:     ['224,168,46',  '#F5C451', '#FDE9B0', '31,24,12',  '#FCD97A', '#E0A82E', '#1A1203'],
    emerald:  ['16,185,129',  '#34D399', '#A7F3D0', '13,31,22',  '#6EE7B7', '#10B981', '#03140C'],
    ruby:     ['225,29,72',   '#F43F5E', '#FECDD3', '34,12,18',  '#FB7185', '#E11D48', '#FFF1F2'],
    amethyst: ['139,92,246',  '#A78BFA', '#DDD6FE', '23,12,38',  '#C4B5FD', '#8B5CF6', '#12062A'],
    brand:    ['124,58,237',  '#8B5CF6', '#C4B5FD', '20,12,36',  '#8B5CF6', '#7C3AED', '#FFFFFF']
  };
  const P = window.PROJECT || null;
  const tierFor = btn => {
    const t = (P && P.tier) || (btn && btn.dataset.tier) || ((document.body.className.match(/tier-(\w+)/) || [])[1]);
    return THEME[t] ? t : 'brand';
  };
  const nameFor = btn => {
    if (P && P.name) return P.support ? `${P.name} ${P.support}` : `Project ${P.name}`;
    const k = btn && btn.dataset.join; return k ? 'Project ' + k[0].toUpperCase() + k.slice(1) : 'Copy Trading';
  };
  // risk note for THIS project: difficulty, daily risk, max drawdown = the copy Stop Loss = the most a copier can lose
  const LEVEL = { silver: 'Easy', gold: 'Normal', emerald: 'Medium', ruby: 'Hard', amethyst: 'Extra Hard' };
  const riskNote = btn => {
    const base = 'Copy trading is risky, and past results do not guarantee future results. If you cannot accept a loss, please do not copy.';
    if (!P || !P.maxDD) return base;
    const lvl = LEVEL[P.tier], dd = P.maxDD;
    return `<b>${nameFor(btn)}</b> is ${lvl ? `a <b>${lvl}</b>` : 'a'} risk project: up to <b>${P.dailyRisk}%</b> risk per day and a <b>${dd}%</b> maximum drawdown${P.oneLoss ? ', and it closes after its first losing day' : ''}. `
      + `When you copy, set the copy Stop Loss to <b>${dd}%</b>. If our strategy loses, you can lose up to <b>${dd}%</b> of the amount you copy. ` + base;
  };
  const tg = msg => {
    const C = typeof CONFIG !== 'undefined' ? CONFIG : {}, sup = (C.links && C.links.support) || 'AkashFX_SP';
    return `https://t.me/${sup}?text=${encodeURIComponent(msg)}`;
  };
  const supportUrl = () => tg(`Hi 👋\nআমি আপনার IB-এর under-এ আসতে চাই 🤝\nএকটু help করবেন please? 🙏`);
  const planUrl = (btn, name, plan) => {
    const key = (P && P.key) || (btn && btn.dataset.join), own = LINKS[key];
    if (own && own[plan]) return own[plan];
    return tg(`Hi 👋\nআমি ${name}-এ join করতে চাই 🚀\nআমি ${plan === 'ib' ? 'IB partner (20% profit share)' : 'Non-IB (30% profit share)'} plan নিতে চাই। Join link-টা দিবেন please? 🙏\nThank you! 😊`);
  };
  // discount tag (always red + white), pinned to the IB row's bottom border under "20% profit share":
  // pin at (0,0) = the pivot on the border line, cord down to the hole, stitched edge, 10% OFF
  const TAG = `<svg viewBox="-20 -4 40 66" width="40" height="66" text-rendering="geometricPrecision"><defs><linearGradient id="jmTg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#E8203F"/><stop offset="1" stop-color="#C8102E"/></linearGradient></defs>
    <path d="M0 0V13" stroke="#3F4654" stroke-width="2" stroke-linecap="round"/>
    <path d="M0 9 L14 19 Q16 20.5 16 23 V56 Q16 61 11 61 H-11 Q-16 61 -16 56 V23 Q-16 20.5 -14 19 Z" fill="url(#jmTg)"/>
    <path d="M0 12 L12.5 21 Q13.5 22 13.5 23.5 V55.5 Q13.5 58.5 10.5 58.5 H-10.5 Q-13.5 58.5 -13.5 55.5 V23.5 Q-13.5 22 -12.5 21 Z" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width=".7" stroke-dasharray="2 1.6"/>
    <circle cx="0" cy="18" r="3.6" fill="#fff"/><circle cx="0" cy="18" r="1.6" fill="#E11D48"/>
    <path d="M0 13V18" stroke="#3F4654" stroke-width="2" stroke-linecap="round"/>
    <circle cx="0" cy="0" r="3.2" style="fill:rgb(var(--g));stroke:rgba(var(--rgb),.75)" stroke-width="1.1"/>
    <circle cx="0" cy=".5" r="2" fill="#000" fill-opacity=".55"/>
    <text x="0" y="38.5" text-anchor="middle" font-size="12.5" font-weight="400" fill="#fff" stroke="#7A0619" stroke-width=".9" paint-order="stroke" stroke-linejoin="round" font-family="Inter,system-ui,sans-serif" letter-spacing=".3">10%</text>
    <text x="0" y="49" text-anchor="middle" font-size="7" font-weight="500" fill="#fff" stroke="#7A0619" stroke-width=".6" paint-order="stroke" font-family="Inter,system-ui,sans-serif" letter-spacing="1.2">OFF</text></svg>`;

  // pendulum in the wind: θ'' = -(g/L)·sinθ - damping·θ' + wind(t); light gusts, a nudge on hover and on pick
  function swing(opt) {
    const tag = opt.querySelector('.jm-tag'), pct = opt.querySelector('.pct');
    if (!tag || !pct) return () => {};
    const place = () => { tag.style.left = (pct.offsetLeft + pct.offsetWidth - 14) + 'px'; tag.style.top = (opt.clientHeight - 7) + 'px'; };
    place();
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return () => {};
    let th = .05, w = 0, last = 0, gust = 0, nextGust = 1.5, t = 0, raf;
    const K = 26, DAMP = 1.1;
    opt.addEventListener('pointerenter', () => { w += (Math.random() < .5 ? -1 : 1) * .9; });
    opt.addEventListener('click', () => { w += .9; });
    (function step(ms) {
      const dt = Math.min(.033, last ? (ms - last) / 1000 : .016); last = ms; t += dt;
      if (t > nextGust) { gust = (Math.random() * 2 - 1) * 3.5; nextGust = t + 1.5 + Math.random() * 3; }
      gust *= Math.exp(-dt * 1.6);
      const wind = 1.6 * Math.sin(t * .8) + .8 * Math.sin(t * 2.1 + 1.3) + .4 * Math.sin(t * 3.7 + .4) + gust;
      w += (-K * Math.sin(th) - DAMP * w + wind) * dt; th += w * dt;
      tag.style.transform = `translateZ(0) rotate(${(th * 57.3).toFixed(2)}deg)`;
      raf = requestAnimationFrame(step);
    })(0);
    return () => cancelAnimationFrame(raf);
  }
  const arrow ='<svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  function build(btn) {
    const name = nameFor(btn);
    const [rgb, light, pale, ground, b1, b2, bt] = THEME[tierFor(btn)];
    const ov = document.createElement('div');
    ov.className = 'jm-ov';
    ov.style.cssText = `--rgb:${rgb};--al:${light};--ap:${pale};--g:${ground};--b1:${b1};--b2:${b2};--bt:${bt}`;
    ov.innerHTML = `
<div class="jm" role="dialog" aria-modal="true" aria-labelledby="jm-h">
  <button class="jm-x" aria-label="Close">×</button>
  <div class="jm-v" data-view="plan">
    <h2 id="jm-h">Join ${name}</h2>
    <p class="jm-sub">Choose your profit share. It is taken only from profit, never from losses.</p>
    <div class="jm-opts" role="radiogroup">
      <button class="jm-opt" data-plan="noib" role="radio" aria-checked="false"><span class="r"></span>
        <span class="t">Non-IB<small>Standard</small></span>
        <span class="pct"><b>30%</b><small>profit share</small></span></button>
      <button class="jm-opt jm-ib" data-plan="ib" role="radio" aria-checked="false"><span class="r"></span>
        <span class="t">IB partners<small>Lower profit share</small></span>
        <span class="jm-tag" aria-hidden="true">${TAG}</span>
        <span class="pct"><b>20%</b><small>profit share</small></span></button>
    </div>
    <div class="jm-row"><button class="jm-link" data-to="ib">How to become my IB partner ${arrow}</button></div>
    <p class="jm-agr">${riskNote(btn)}</p>
    <label class="jm-chk"><input type="checkbox" data-agree><span class="bx"></span>I have read and agree</label>
    <a class="jm-go dis" href="#" target="_blank" rel="noopener" aria-disabled="true">Continue</a>
  </div>
  <div class="jm-v" data-view="ib" hidden>
    <button class="jm-back" data-to="plan" aria-label="Back"><svg viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></svg></button>
    <h2>Become My IB Partner</h2>
    <p class="jm-sub">IB Partner হলে Profit Share মাত্র <b>20%</b>। আপনার account অনুযায়ী বেছে নিন।</p>
    <div class="jm-seg" role="tablist">
      <button class="on" data-ib="new" role="tab" aria-selected="true">নতুন Account</button>
      <button data-ib="have" role="tab" aria-selected="false">Existing Account</button>
    </div>
    <div class="jm-ibp" data-ibp="new">
      <ol class="jm-steps">
        <li><b>Open an Account</b><span>নিচের link দিয়ে Vantage account খুলুন।</span></li>
        <li><b>Verify</b><span>Verification শেষে আপনি আমার IB-তে যুক্ত হবেন।</span></li>
      </ol>
      <div class="jm-f jm-code"><span class="l">Registration Link</span><a class="v jm-url" href="${IB.link}" target="_blank" rel="noopener">${IB.link}</a>
        <button class="jm-cp" data-cp="${IB.link}" aria-label="Copy registration link"><svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg></button></div>
      <div class="jm-f jm-code jm-code2"><span class="l">Referral Code</span><span class="v">${IB.code}</span>
        <button class="jm-cp" data-cp="${IB.code}" aria-label="Copy referral code"><svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg></button></div>
      <p class="jm-cap jm-c">Manual registration-এ এই code দিন।</p>
      <a class="jm-help" href="${supportUrl(name)}" target="_blank" rel="noopener">সমস্যা হলে Support ${arrow}</a>
    </div>
    <div class="jm-ibp" data-ibp="have" hidden>
      <ol class="jm-steps">
        <li><b>Open Transfer IB</b><span>Vantage-এ login করে উপরে ডানে আপনার account-এ click করুন, তারপর:</span><code>My Profile → Transfer IB/CPA/Sales</code></li>
        <li><b>Fill in the details</b><span>Form-এর ৩টা ঘরে এগুলো দিন। Copy button চেপে paste করুন।</span></li>
      </ol>
      <div class="jm-fields">${IB.fields.map(f => `
        <div class="jm-f"><span class="l">${f.label}</span><span class="v">${f.value}${f.note ? ` <em>${f.note}</em>` : ''}</span>${f.copy
          ? `<button class="jm-cp" data-cp="${f.value}" aria-label="Copy ${f.label}"><svg viewBox="0 0 24 24"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/></svg></button>` : ''}</div>`).join('')}
      </div>
      <ol class="jm-steps" start="3">
        <li><b>Submit</b><span>নিচের ২টা box-এ tick দিয়ে Submit চাপুন। তার আগে সব open trade close করে নিন।</span></li>
        <li><b>Wait for Confirmation</b><span>Request প্রথমে <i>Pending</i> দেখাবে। <i>Confirmed</i> হলেই transfer সম্পন্ন।</span></li>
      </ol>
      <a class="jm-help" href="${supportUrl(name)}" target="_blank" rel="noopener">সমস্যা হলে Support ${arrow}</a>
    </div>
  </div>
</div>`;
    return ov;
  }

  let open = null;
  function show(btn) {
    if (open) return;
    const ov = build(btn); document.body.appendChild(ov); document.body.classList.add('jm-lock');
    requestAnimationFrame(() => ov.classList.add('on'));
    const $ = s => ov.querySelector(s), go = $('[data-view="plan"] .jm-go'), agree = $('[data-agree]');
    let plan = null;
    const sync = () => {
      const ok = plan && agree.checked;
      go.classList.toggle('dis', !ok); go.setAttribute('aria-disabled', String(!ok)); go.href = ok ? planUrl(btn, nameFor(btn), plan) : '#';
    };
    ov.querySelectorAll('.jm-opt').forEach(o => o.addEventListener('click', () => {
      plan = o.dataset.plan;
      ov.querySelectorAll('.jm-opt').forEach(x => { x.classList.toggle('sel', x === o); x.setAttribute('aria-checked', String(x === o)); });
      sync();
    }));
    agree.addEventListener('change', sync);
    go.addEventListener('click', e => { if (go.classList.contains('dis')) e.preventDefault(); });
    ov.querySelectorAll('[data-to]').forEach(b => b.addEventListener('click', () => {
      const to = b.dataset.to, cur = ov.querySelector('.jm-v:not([hidden])'), nxt = $(`[data-view="${to}"]`);
      cur.classList.add('out');
      setTimeout(() => { cur.hidden = true; cur.classList.remove('out'); nxt.hidden = false; nxt.classList.add('in');
        requestAnimationFrame(() => requestAnimationFrame(() => nxt.classList.remove('in'))); }, 180);
    }));
    // IB guide: new account / already have one
    ov.querySelectorAll('[data-ib]').forEach(b => b.addEventListener('click', () => {
      ov.querySelectorAll('[data-ib]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-selected', String(x === b)); });
      ov.querySelectorAll('[data-ibp]').forEach(p => { p.hidden = p.dataset.ibp !== b.dataset.ib; });
    }));
    ov.querySelectorAll('[data-cp]').forEach(b => b.addEventListener('click', async () => {
      try { await navigator.clipboard.writeText(b.dataset.cp); } catch (e) {
        const r = document.createRange(); r.selectNodeContents(b.previousElementSibling); getSelection().removeAllRanges(); getSelection().addRange(r); document.execCommand('copy'); getSelection().removeAllRanges(); }
      b.classList.add('ok'); setTimeout(() => b.classList.remove('ok'), 1400);
    }));
    const stopSwing = swing($('.jm-ib'));
    const close = () => { stopSwing(); ov.classList.remove('on'); document.body.classList.remove('jm-lock'); removeEventListener('keydown', esc); setTimeout(() => ov.remove(), 300); open = null; };
    const esc = e => { if (e.key === 'Escape') close(); };
    addEventListener('keydown', esc);
    $('.jm-x').addEventListener('click', close);
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    open = ov; $('.jm-x').focus();
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('[data-up-join],[data-join]');
    if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation(); show(b);
  }, true);
})();
