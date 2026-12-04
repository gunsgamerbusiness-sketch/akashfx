"""Build every project from projects.json: pages, home cards, publish list.

Run:  .venv\\Scripts\\python.exe -I projects\\2026-12-01_afx-website\\build_projects.py
Then: .venv\\Scripts\\python.exe -I projects\\2026-12-01_afx-website\\build_dist.py   (publish copy)

What it does
  1. Picks each project's tier from its risk numbers (tier_rules_internal.md).
  2. Writes site/<key>.html from templates/project.html for upcoming / running / ended projects
     (not for "soon": a coming-soon project has no page; not for projects with their own "page").
  3. Rewrites the home cards (index.html, between the CARDS markers): running, upcoming and coming-soon
     cards in the Projects row, ended cards in Completed.
  4. Writes pages.json (the list build_dist.py publishes) and syncs the hero project's nowPct into data.js.
"""
import os, re, json, sys, html

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, 'site')
REG = json.load(open(os.path.join(HERE, 'projects.json'), encoding='utf-8'))['projects']
TPL = open(os.path.join(HERE, 'templates', 'project.html'), encoding='utf-8').read()
V = dict(V_STYLE=24, V_HERO=42, V_TIERHERO=44, V_THEMES=2, V_MAIN=31, V_PROJECT=6, V_PAGE=4, V_ABOUT=1)

TIERS = {  # name: (number, card class, theme colour)
    'silver': (1, 'xc-silver', '#0A0C10'), 'gold': (2, 'xc-gold', '#0A0804'), 'emerald': (3, '', '#050B08'),
    'ruby': (4, 'xc-ruby', '#0B0406'), 'amethyst': (5, 'xc-amethyst', '#0A0614')}

RULES = os.path.join(HERE, 'tier_rules.json')   # internal tier table: local only, never published (see .gitignore)

def tier_of(p):
    """Tier by risk (tier_rules_internal.md): nearest row by daily risk / overall drawdown.
    Locally the internal table decides and the result is saved as "tierAuto" in projects.json;
    the online build (GitHub Actions) has no table and uses the saved "tierAuto"."""
    if p.get('tier'):
        return p['tier']
    if not os.path.isfile(RULES):
        if not p.get('tierAuto'):
            sys.exit(f"{p['key']}: no tier yet. Run build_projects.py once on the computer that has tier_rules.json.")
        return p['tierAuto']
    r = json.load(open(RULES, encoding='utf-8'))
    d, m = p['dailyRisk'], p.get('maxDD') or 0
    if p.get('oneLoss') or d >= r['oneLossFromDaily']: return r['oneLossTier']
    return min(r['rows'], key=lambda x: abs(x[1] - d) / r['wDaily'] + abs(x[2] - m) / r['wDD'])[0]

def date_long(iso):
    from datetime import datetime
    d = datetime.fromisoformat(iso)
    return f'{d.day} {d.strftime("%B %Y")}'

def page_of(p):
    return p.get('page') or f"{p['key']}.html"

for p in REG:
    p['tier'] = tier_of(p)
    p['tierAuto'] = p['tier']
    p['tierNo'] = TIERS[p['tier']][0]
    if p['stage'] not in ('soon', 'upcoming', 'running', 'ended'):
        sys.exit(f"{p['key']}: unknown stage {p['stage']}")
    if not os.path.isfile(os.path.join(SITE, 'assets', p['image'])):
        sys.exit(f"{p['key']}: picture assets/{p['image']} not found")

if os.path.isfile(RULES):
    raw = json.load(open(os.path.join(HERE, 'projects.json'), encoding='utf-8'))
    for q in raw['projects']:
        q['tierAuto'] = next(p['tier'] for p in REG if p['key'] == q['key'])
    json.dump(raw, open(os.path.join(HERE, 'projects.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

# ---------- 1. project pages ----------
written = []
for p in REG:
    if p['stage'] == 'soon' or p.get('page'):
        continue
    cfg = {k: p.get(k) for k in ('key', 'name', 'tier', 'tierNo', 'season', 'stage', 'start', 'goalPct', 'dailyRisk', 'maxDD', 'oneLoss',
                                 'minInvest', 'length', 'joinUrl', 'myfxbook', 'outcome', 'closing', 'closingTitle', 'lead', 'end')}
    cfg['demo'] = p.get('data') == 'demo'
    data = ''
    if p.get('data') == 'demo':
        data = f'<script>window.DEMO_CFG = {json.dumps(p["demoCfg"])};</script>\n<script src="project-data.js?v=6"></script>\n'
    elif p.get('data'):
        f = os.path.join(SITE, p['data'])
        if not os.path.isfile(f):
            sys.exit(f"{p['key']}: data file {p['data']} not found (run myfxbook_sync.py first)")
        data = f'<script src="{p["data"]}?v={int(os.path.getmtime(f))}"></script>\n'
    stop = 'one loss closes it' if p.get('oneLoss') else f"{p['maxDD']}% overall drawdown stop"
    desc = {'upcoming': f"Upcoming copy trading project, starts {date_long(p['start'])}.", 'running': 'Live copy trading project: every trade and every day public.',
            'ended': 'Ended copy trading project: the full record.'}[p['stage']]
    desc = html.escape(f"Project {p['name']} by Akash FX. {desc} Goal {p['goalPct']}%, {p['dailyRisk']}% daily max risk, {stop}. A goal, not a guarantee.", quote=True)
    t = TPL
    rep = dict(NAME=html.escape(p['name']), TIER=p['tier'], XC=TIERS[p['tier']][1], THEME=TIERS[p['tier']][2], IMAGE=p['image'],
               GOAL=str(p['goalPct']), DESC=desc, CONFIG=json.dumps(cfg, ensure_ascii=False), DATA_SCRIPTS=data,
               ROBOTS='<meta name="robots" content="noindex">\n' if cfg['demo'] else '', **{k: str(v) for k, v in V.items()})
    for k, v in rep.items():
        t = t.replace('{{' + k + '}}', v)
    assert '{{' not in t, (p['key'], re.findall(r'\{\{\w+\}\}', t))
    open(os.path.join(SITE, page_of(p)), 'w', encoding='utf-8').write(t)
    written.append(page_of(p))

# hand-made pages (e.g. nova.html) get the same config, for the About section (project-about.js)
for p in REG:
    if not p.get('page') or p['stage'] == 'soon':
        continue
    f = os.path.join(SITE, p['page']); t = open(f, encoding='utf-8').read()
    a, b = '<!-- PROJECT_CFG (written by build_projects.py from projects.json) -->\n', '<!-- /PROJECT_CFG -->'
    if a in t:
        cfg = {k: p.get(k) for k in ('key', 'name', 'tier', 'tierNo', 'season', 'stage', 'start', 'end', 'goalPct', 'dailyRisk', 'maxDD',
                                     'oneLoss', 'minInvest', 'length', 'joinUrl', 'myfxbook', 'outcome')}
        i, j = t.index(a) + len(a), t.index(b)
        t = t[:i] + f'<script>window.PROJECT_ABOUT = {json.dumps(cfg, ensure_ascii=False)};</script>\n' + t[j:]
        t = re.sub(r'project-about\.js\?v=\d+', f'project-about.js?v={V["V_ABOUT"]}', t)
        open(f, 'w', encoding='utf-8').write(t)

# ---------- 2. home cards ----------
GEM = '<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z"/></svg>'
LOCK = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'
OUT = {'success': 'Goal reached', 'partial': 'Partly successful', 'failed': 'Failed'}

def pics(p, lazy=''):
    return (f'        <img class="xc-bg" src="assets/{p["image"]}" alt=""{lazy}>\n'
            f'        <img class="xc-art" src="assets/{p["image"]}" alt="Project {p["name"]} trophy"{lazy}>\n')

def tier_tag(p):
    return f'<div class="xc-tier">{GEM}TIER {p["tierNo"]} · {p["tier"].upper()}</div>'

def card(p):
    xc, n, g = TIERS[p['tier']][1], p['name'], p['goalPct']
    title = f'<h2>Project <span>{html.escape(n)}</span></h2>'
    if p['stage'] == 'soon':
        return f'''    <!-- Tier {p["tierNo"]} · {p["tier"].title()} · {n} (coming soon: not clickable, no page) -->
    <div class="xc xc-grid {xc} xc-locked reveal" aria-label="Project {n}, coming soon">
      <div class="xc-body">
{pics(p)}        <div class="xc-tint"></div>
        <div class="xc-live xc-soon">{LOCK}COMING SOON</div>
        {tier_tag(p)}
        <div class="xc-txt">
          {title}
          <p class="xc-cs">Coming soon</p>
        </div>
      </div>
      <div class="xc-gloss"></div>
      <div class="xc-sheen"></div>
    </div>
'''
    if p['stage'] == 'upcoming':
        return f'''    <!-- Tier {p["tierNo"]} · {p["tier"].title()} · {n} (upcoming, countdown) -->
    <div class="xc xc-grid {xc} reveal" data-href="{page_of(p)}" role="link" tabindex="0" aria-label="Project {n} (upcoming)">
      <div class="xc-body">
{pics(p)}        <i class="xc-fx"></i>
        <div class="xc-tint"></div>
        <div class="xc-live xc-soon">{LOCK}UPCOMING</div>
        {tier_tag(p)}
        <div class="xc-txt">
          {title}
          <div class="xc-bar beat"><i class="xc-fill"></i><i class="xc-knob"></i></div>
          <div class="xc-ends"><span>0%</span><span>{g}%</span></div>
          <div class="xc-cd" data-countdown="{p["start"]}">
            <div><b data-cd="d">--</b><span>DAYS</span></div><div><b data-cd="h">--</b><span>HRS</span></div>
            <div><b data-cd="m">--</b><span>MIN</span></div><div><b data-cd="s">--</b><span>SEC</span></div>
          </div>
          <p class="xc-start">Starts {date_long(p["start"])}</p>
        </div>
      </div>
      <div class="xc-gloss"></div>
      <div class="xc-sheen"></div>
    </div>
'''
    now = p.get('finalPct' if p['stage'] == 'ended' else 'nowPct') or 0
    fill = max(0, min(100, now / g * 100))
    nowtxt = f'{"+" if now > 0 else ""}{now:g}%'
    if p['stage'] == 'running':
        return f'''    <!-- Tier {p["tierNo"]} · {p["tier"].title()} · {n} (running) -->
    <div class="xc xc-grid {xc} reveal" data-href="{page_of(p)}" data-fill="{fill:.1f}" role="link" tabindex="0" aria-label="Project {n} live record">
      <div class="xc-body">
{pics(p)}        <div class="xc-tint"></div>
        <div class="xc-live"><i></i>LIVE</div>
        <i class="xc-fx"></i>
        {tier_tag(p)}
        <div class="xc-txt">
          {title}
          <div class="xc-bar"><i class="xc-fill"></i><i class="xc-knob"></i></div>
          <div class="xc-ends"><span class="now">{nowtxt}</span><span>{g}%</span></div>
        </div>
      </div>
      <div class="xc-gloss"></div>
      <div class="xc-sheen"></div>
    </div>
'''
    out = p.get('outcome') or ('success' if now >= g else 'partial' if now > 0 else 'failed')
    return f'''        <a class="done-item reveal" href="{page_of(p)}" aria-label="Project {n} record">
          <div class="done-fit">
            <div class="xc xc-mini {xc}" data-fill="{fill:.1f}">
              <div class="xc-body">
{pics(p, ' loading="lazy"').replace("        <img", "                <img")}                <div class="xc-tint"></div>
                <div class="xc-live xc-ended"><i></i>ENDED</div>
                {tier_tag(p)}
                <div class="xc-txt">
                  {title}
                  <div class="xc-bar"><i class="xc-fill"></i><i class="xc-knob"></i></div>
                  <div class="xc-ends"><span class="now">{nowtxt}</span><span>{g}%</span></div>
                </div>
              </div>
              <div class="xc-gloss"></div>
              <div class="xc-sheen"></div>
            </div>
          </div>
          <div class="done-meta"><span class="done-out {"fail" if out == "failed" else out}"><i></i>{OUT[out]}</span></div>
        </a>
'''

order = {'running': 0, 'upcoming': 1, 'soon': 2}
row = ''.join(card(p) for p in sorted([p for p in REG if p['stage'] != 'ended'], key=lambda p: (order[p['stage']], p['tierNo'])))
done = ''.join(card(p) for p in sorted([p for p in REG if p['stage'] == 'ended'], key=lambda p: p.get('start', ''), reverse=True))
idx = open(os.path.join(SITE, 'index.html'), encoding='utf-8').read()
for name, body in (('projects', row), ('completed', done)):
    a, b = f'<!-- CARDS:{name} (generated by build_projects.py) -->\n', f'<!-- /CARDS:{name} -->'
    if a not in idx:
        sys.exit(f'index.html has no {a.strip()} marker')
    i, j = idx.index(a) + len(a), idx.index(b)
    idx = idx[:i] + body + '    ' + idx[j:]
idx = re.sub(r'main\.js\?v=\d+', f'main.js?v={V["V_MAIN"]}', idx)
open(os.path.join(SITE, 'index.html'), 'w', encoding='utf-8').write(idx)

# ---------- 3. hero project number + publish list ----------
hero = next((p for p in REG if p.get('hero')), None)
if hero:
    d = open(os.path.join(SITE, 'data.js'), encoding='utf-8').read()
    d = re.sub(r'(nowPct:\s*)[-\d.]+', lambda m: m.group(1) + str(hero.get('nowPct') or 0), d, count=1)
    open(os.path.join(SITE, 'data.js'), 'w', encoding='utf-8').write(d)
pages = ['index.html'] + [page_of(p) for p in REG if p['stage'] != 'soon']
json.dump(pages, open(os.path.join(HERE, 'pages.json'), 'w'), indent=1)
print('tiers:', ', '.join(f"{p['name']}={p['tier']}" for p in REG))
print('pages written:', ', '.join(written) or '-')
print('published pages:', ', '.join(pages))
