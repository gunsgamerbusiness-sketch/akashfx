/* ===== About section: the same block at the bottom of every project page (upcoming / running / ended) =====
   Reads window.PROJECT (generated pages) or window.PROJECT_ABOUT (hand-made pages such as nova.html); both come from projects.json.
   Sections: what the project is → goal → rules + risk limits → risk → how to join (not on ended projects).
   The banner's bottom cue becomes "Full record ↓ · About ↓" (upcoming: "About ↓" only), so there is no extra button. */
(function () {
  const P = window.PROJECT || window.PROJECT_ABOUT; if (!P) return;
  const $ = s => document.querySelector(s);
  const start = new Date(P.start);
  let stage = P.stage;
  if (stage === 'upcoming' && Date.now() >= start) stage = 'running';
  const tz = { timeZone: 'Asia/Dhaka' };
  const dLong = d => d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', ...tz });
  const startTxt = dLong(start), endTxt = P.end ? dLong(new Date(P.end)) : '';
  const goal = P.goalPct, min = P.minInvest ? '$' + P.minInvest : '';
  const stopRule = P.oneLoss ? 'প্রথম loss-এই project বন্ধ' : `${P.maxDD}% overall drawdown হলে strategy বাতিল, project সাথে সাথে বন্ধ`;

  const what = {
    upcoming: `Project ${P.name} একটা copy trading project। আমি নিজের strategy-তে trade করবো; আপনি copy করলে একই trade আপনার নিজের account-এ খুলবে।
      শুরু ${startTxt}, Bangladesh সময়। চাইলে আজ থেকেই join করে রাখতে পারেন; শুরু হলে প্রতিটা trade আর প্রতিদিনের result এই page-এ public থাকবে।`,
    running: `Project ${P.name} একটা copy trading project। আমি নিজের strategy-তে trade করি; আপনি copy করলে একই trade আপনার নিজের account-এ খোলে।
      শুরু হয়েছে ${startTxt}। প্রতিটা trade আর প্রতিদিনের result উপরের record-এ public, আর এখন join করলে আজকের trade থেকেই copy শুরু হবে।`,
    ended: `Project ${P.name} ছিল একটা copy trading project: আমার strategy-র প্রতিটা trade যারা copy করেছেন তাদের account-এ একইভাবে খুলেছে।
      চলেছে ${startTxt}${endTxt ? ' থেকে ' + endTxt : ''} পর্যন্ত। Project এখন বন্ধ, নতুন join হয় না; পুরো record আর কেন থামলো, দুটোই উপরে আছে।
      চলমান আর আসছে যে projects, সেগুলো <a href="index.html#seasons">home page</a>-এ।`
  }[stage];
  const goalTxt = stage === 'ended'
    ? `এই project-এর target ছিল ${goal}%। Target পূরণ হলে বা stop rule hit হলে project শেষ হতো; ফলাফল উপরের summary card-এ।`
    : `এই project-এর একটাই target। ${goal}%-এ পৌঁছালে project শেষ, আর পুরো result থাকবে home page-এর Completed section-এ।`;
  const risk = stage === 'ended'
    ? `আগের result ভবিষ্যতের guarantee না। ${P.oneLoss ? 'একটা loss-এই বড় অংশ হারানো যেতো।' : P.maxDD + '% পর্যন্ত drawdown হতে পারতো।'} নতুন যেকোনো project-এ শুধু ততটুকু দিয়েই join করুন, যতটুকু হারালে সমস্যা নেই।`
    : `এটা একটা লক্ষ্য, কোনো guarantee না। ${P.oneLoss ? 'একটা loss-এই বড় অংশ হারাতে পারে।' : P.maxDD + '% পর্যন্ত drawdown হতে পারে।'} যতটুকু হারালে সমস্যা নেই, শুধু ততটুকু দিয়েই join করুন।`;
  const how = stage === 'ended' ? '' : `
    <section class="glass up-c up-wide up-how"><h3>Join করবেন কীভাবে</h3>
      <ol class="up-flow"><li><b>1</b><span>উপরের <em>Join Now</em> চাপুন। ${P.joinUrl ? 'Official copy-trading portfolio খুলবে।' : 'Support chat খুলবে, message লেখা থাকবে।'}</span></li>
        <li><b>2</b><span>Account খুলে ${min ? 'কমপক্ষে ' + min + ' দিয়ে ' : ''}strategy copy করুন।</span></li>
        <li><b>3</b><span>${stage === 'upcoming' ? startTxt + ' থেকে trade শুরু। Record এখানে live দেখবেন।' : 'পরের trade থেকেই আপনার account-এ copy হবে। Record এখানে live দেখবেন।'}</span></li></ol></section>`;

  const ab = document.createElement('section');
  ab.className = 'up-details about'; ab.id = 'about';
  ab.innerHTML = `
    <div class="about-head"><p>About</p><h2>Project <span>${P.name}</span></h2></div>
    <section class="glass up-c up-wide">
      <h3>${stage === 'ended' ? 'এই project-এ কী হয়েছিল' : 'এই project-এ কী হবে'}</h3>
      <p>${what}</p>
    </section>
    <div class="up-grid">
      <section class="glass up-c"><h3>Goal</h3><p class="up-big"><b>${goal}%</b> return</p><p>${goalTxt}</p></section>
      <section class="glass up-c"><h3>Rules আর risk limit</h3>
        <ul class="up-list">${min ? `<li><b>${min}</b> minimum join</li>` : ''}<li class="r-dl"><b>${P.dailyRisk}%</b> একদিনে সর্বোচ্চ risk</li>
          <li class="r-ml">${stopRule}</li><li>Target পূরণ হলে বা stop rule hit হলে project শেষ</li></ul></section>
    </div>
    <section class="glass up-c up-wide up-risk"><h3>Risk</h3><p>${risk}</p></section>${how}`;

  // place it: upcoming → it is the page body (record is hidden); running / ended → the last block of the page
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
