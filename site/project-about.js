/* ===== About section: one template at the bottom of every UPCOMING and RUNNING project page =====
   Reads window.PROJECT (generated from projects.json); every number comes from that project's own data.
   Sections (user's wording, 2026-12-04): Goal & Target + Rules & Risk Management (side by side) → Risk Disclaimer → How to Join.
   ENDED projects get no About at all: the user's closing statement is the last thing on the page.
   The banner's bottom cue becomes "Full record ↓ · About ↓" (upcoming: "About ↓" only), so there is no extra button. */
(function () {
  const P = window.PROJECT || window.PROJECT_ABOUT; if (!P) return;
  let stage = P.stage;
  if (stage === 'ended') return;                       // rule: an ended project ends with the closing statement
  if (stage === 'upcoming' && Date.now() >= new Date(P.start)) stage = 'running';
  const $ = s => document.querySelector(s);
  const goal = P.goalPct, min = P.minInvest ? '$' + P.minInvest : '';

  // Goal & Target
  const goalTxt = `<p>এই project-এর একটাই লক্ষ্য — ${goal}% Return Achieve করা।</p>
    <p>Target পূরণ হলেই project officially completed হবে এবং সম্পূর্ণ performance history ও final results website-এর homepage-এর Completed Projects section-এ প্রকাশ করা হবে।</p>`;

  // Rules & Risk Management (minInvest, dailyRisk, maxDD, oneLoss)
  const rules = [
    min ? `<li><b>${min}</b> দিয়ে project-এ join করা যাবে।</li>` : '',
    `<li class="r-dl">প্রতিদিন সর্বোচ্চ <b>${P.dailyRisk}%</b> risk নেওয়া হবে।</li>`,
    P.oneLoss
      ? `<li class="r-ml">প্রথম loss-এই project শেষ, তাই সর্বোচ্চ <b>${P.maxDD}%</b> drawdown।</li>`
      : `<li class="r-ml"><b>${P.maxDD}%</b> overall drawdown limit নির্ধারিত।</li>`,
    `<li>Project-এর journey সম্পন্ন হবে দুটি condition-এর যেকোনো একটিতে — Target Achieved অথবা ${P.oneLoss ? 'First Loss' : P.maxDD + '% Overall Drawdown Reached'}।</li>`
  ].join('');

  // Risk Disclaimer
  const lossLine = P.oneLoss
    ? 'একটি বড় loss-এই আপনার capital-এর উল্লেখযোগ্য অংশ হারিয়ে যেতে পারে।'
    : `${P.maxDD}% পর্যন্ত drawdown হতে পারে, অর্থাৎ আপনার capital-এর উল্লেখযোগ্য অংশ হারিয়ে যেতে পারে।`;
  const risk = `<p>${goal}% Return কোনো guaranteed outcome নয়, এটি আমাদের target মাত্র।</p>
    <p>Forex trading-এ substantial risk রয়েছে। ${lossLine} তাই শুধুমাত্র সেই পরিমাণ অর্থ দিয়েই join করুন, যতটুকু হারালে আপনার financial situation ক্ষতিগ্রস্ত হবে না।</p>`;

  // How to Join: three steps joined by glowing "current" cables (CSS .up-flow li::after)
  const how = `
    <section class="glass up-c up-wide up-how"><h3>How to Join</h3>
      <ol class="up-flow">
        <li><b>01</b><strong>Choose Your Plan</strong><span>Join চাপুন, তারপর plan বেছে নিন: আমার IB partner হলে 20% profit share, অন্যদের জন্য 30%।</span></li>
        ${window.AFX_JOIN && AFX_JOIN.hasLinks(P.key)
          ? `<li><b>02</b><strong>Copy on Vantage</strong><span>Risk note পড়ে টিক দিন, Continue চাপুন। Vantage-এ এই project-এর portfolio খুলবে। Copy করার সময় Stop Loss ${P.maxDD}% দিন।</span></li>`
          : `<li><b>02</b><strong>Get Support</strong><span>Continue চাপলে Support Chat খুলবে, আপনার plan লেখা থাকবে। আমাদের Support Representative join link দিয়ে step by step guide করবেন।</span></li>`}
        <li><b>03</b><strong>Track Your Progress</strong><span>Website-এ সম্পূর্ণ portfolio ও performance history দেখুন। AFX Circle-এ পাবেন regular updates ও important announcements।</span></li>
      </ol></section>`;

  const ab = document.createElement('section');
  ab.className = 'up-details about'; ab.id = 'about';
  ab.innerHTML = `
    <div class="about-head"><p>About</p><h2>${P.support ? `<span>${P.name}</span> ${P.support}` : `Project <span>${P.name}</span>`}</h2></div>
    <div class="up-grid">
      <section class="glass up-c up-goal"><h3>Goal &amp; Target</h3><p class="up-big"><b>${goal}%</b> Return</p>${goalTxt}</section>
      <section class="glass up-c up-rules"><h3>Rules &amp; Risk Management</h3>
        <ul class="up-list">${rules}</ul>
        <p class="up-aim">Our goal is to achieve the target while staying within the predefined risk limits.</p></section>
    </div>
    <section class="glass up-c up-wide up-risk"><h3>Risk Disclaimer</h3>${risk}</section>${how}`;

  // place it: upcoming → it is the page body (record is hidden); running → the last block of the page
  const rec = $('#record');
  if (!rec) return;
  if (stage === 'upcoming') { ab.classList.add('season'); rec.parentNode.insertBefore(ab, rec); }
  else rec.appendChild(ab);

  // banner cue: "Full record ↓ · About ↓"
  const down = $('.th-down');
  if (down) {
    const chev = '<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg>';
    const cue = document.createElement('div'); cue.className = 'th-down';
    cue.innerHTML = (stage === 'upcoming' ? '' : `<a href="#record">Full record ${chev}</a><i></i>`) + `<a href="#about">About ${chev}</a>`;
    down.replaceWith(cue);
  }
})();
