/* "Show more / Show less" for any long list on the site (trading record now, later reviews, trades, etc.).
   Each click shows `page` more items; once everything is shown the same button becomes "Show less"
   and folds the list back to the first page (scrolling back to the list top). It never loops past the data.

   const pager = ShowMore({
     button: document.querySelector('[data-hist-more]'),
     total: 31, page: 10, unit: 'days',
     scrollTo: document.querySelector('#history'),   // optional: where to go back to on "Show less"
     onChange: shown => render(shown),                // draw the first `shown` items
   });
   pager.reveal(n)  // make sure at least n items are shown (e.g. jump to an old day) */
window.ShowMore = function (o) {
  const btn = o.button, page = o.page || 10, unit = o.unit || 'items';
  let total = o.total, shown = Math.min(page, total);
  const label = () => {
    if (total <= page) { btn.style.display = 'none'; return; }
    btn.style.display = '';
    const left = total - shown;
    btn.innerHTML = left > 0
      ? `Show ${Math.min(page, left)} more ${Math.min(page, left) === 1 ? unit.replace(/s$/, "") : unit} <span class="sm-arr">↓</span>`
      : `Show less <span class="sm-arr">↑</span>`;
    btn.setAttribute('aria-expanded', left <= 0);
  };
  btn.addEventListener('click', () => {
    if (shown < total) shown = Math.min(total, shown + page);
    else {
      shown = Math.min(page, total);
      const top = o.scrollTo || btn.parentElement;
      if (top && top.getBoundingClientRect().top < 0) top.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    o.onChange(shown); label();
  });
  o.onChange(shown); label();
  return {
    get shown() { return shown; },
    reveal(n) { if (n > shown) { shown = Math.min(total, Math.ceil(n / page) * page); o.onChange(shown); label(); } },
    setTotal(n) { total = n; shown = Math.min(Math.max(shown, page), total); o.onChange(shown); label(); },
  };
};
