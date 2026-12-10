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
from datetime import datetime as _dt, timezone as _tz
for _p in REG:   # start date reached: the project is running (the 3-hourly build switches it without a manual edit)
    if _p['stage'] == 'upcoming' and _p.get('start') and _dt.fromisoformat(_p['start']) <= _dt.now(_tz.utc):
        _p['stage'] = 'running'
TPL = open(os.path.join(HERE, 'templates', 'project.html'), encoding='utf-8').read()
V = dict(V_STYLE=45, V_HERO=61, V_TIERHERO=47, V_THEMES=2, V_MAIN=46, V_PROJECT=12, V_PAGE=17, V_ABOUT=11, V_JOIN=4)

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

def full_name(p):
    """'Project Gold'; a season-2 project carries its own support word instead: 'Emerald Dragon'"""
    return f"{p['name']} {p['support']}" if p.get('support') else f"Project {p['name']}"


def title_html(p, tag='h2'):
    """Card / page title: the support word small, the project name big. 'Project' sits above the name;
    a season-2 support word (e.g. Dragon) sits below it (user, 2026-12-04)."""
    n = f'<span>{html.escape(p["name"])}</span>'
    return f'<{tag} class="t-s2">{n}{html.escape(p["support"])}</{tag}>' if p.get('support') else f'<{tag}>Project {n}</{tag}>'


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

# ---------- 2. home cards ----------
GEM = '<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z"/></svg>'
LOCK = '<svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>'
OUT = {'success': 'Goal reached', 'partial': 'Partly successful', 'failed': 'Failed'}

def pics(p, lazy=''):
    return (f'        <img class="xc-bg" src="assets/{p["image"]}" alt=""{lazy}>\n'
            f'        <img class="xc-art" src="assets/{p["image"]}" alt="Project {p["name"]} trophy"{lazy}>\n')

LEVEL = {'silver': 'EASY', 'gold': 'NORMAL', 'emerald': 'MEDIUM', 'ruby': 'HARD', 'amethyst': 'EXTRA HARD'}   # difficulty name per tier

def tier_tag(p):
    return f'<div class="xc-tier">{GEM}{LEVEL[p["tier"]]}</div>'

def body(p, pad='        ', lazy='', cd=True):
    """Inside of a project card (xc-body): ONE skeleton per stage, used by every card of that stage:
    home grid, Completed row, hero (main.js copies the grid card) and the floating card on the project page."""
    n, g, st = p['name'], p['goalPct'], p['stage']
    title = title_html(p)
    fx = '<i class="xc-fx"></i>' if st in ('upcoming', 'running') else ''
    badge = {'soon': f'<div class="xc-live xc-soon">{LOCK}COMING SOON</div>', 'upcoming': f'<div class="xc-live xc-soon">{LOCK}UPCOMING</div>',
             'running': '<div class="xc-live"><i></i>LIVE</div>', 'ended': '<div class="xc-live xc-ended"><i></i>ENDED</div>'}[st]
    if st == 'soon':
        txt = [title, '<p class="xc-cs">Coming soon</p>']
    elif st == 'upcoming':
        txt = [title, '<div class="xc-bar beat"><i class="xc-fill"></i><i class="xc-knob"></i></div>',
               f'<div class="xc-ends"><span>0%</span><span>{g}%</span></div>']
        if cd:   # project-row cards only; floating cards (hero, project page) skip it, the page summary already shows it
            txt += [f'<div class="xc-cd" data-countdown="{p["start"]}">',
                    '  <div><b data-cd="d">--</b><span>DAYS</span></div><div><b data-cd="h">--</b><span>HOURS</span></div>',
                    '  <div><b data-cd="m">--</b><span>MIN</span></div><div><b data-cd="s">--</b><span>SEC</span></div>', '</div>']
    else:
        now = p.get('finalPct' if st == 'ended' else 'nowPct') or 0
        txt = [title, '<div class="xc-bar"><i class="xc-fill"></i><i class="xc-knob"></i></div>',
               f'<div class="xc-ends"><span class="now" data-x="now">{pfmt(now)}</span><span>{g}%</span></div>']
    lines = [f'<img class="xc-bg" src="assets/{p["image"]}" alt=""{lazy}>',
             f'<img class="xc-art" src="assets/{p["image"]}" alt="{html.escape(full_name(p))} trophy"{lazy}'
             + art_style(p) + '>']
    lines += ([fx] if fx else []) + ['<div class="xc-tint"></div>', badge, tier_tag(p), '<div class="xc-txt">'] + ['  ' + t for t in txt] + ['</div>']
    return ''.join(pad + l + '\n' for l in lines)


def art_style(p):
    """Pictures that are not square: "imageZoom" = picture width in % of the card (default 128), "imageAspect" = its w/h (default 1).
    Applied through CSS variables, so every card of the project (grid, hero, completed, page) shows the same crop."""
    v = ([f'--artw:{p["imageZoom"]}%'] if p.get('imageZoom') else []) + ([f'--arta:{p["imageAspect"]}'] if p.get('imageAspect') else [])
    return f' style="{";".join(v)}"' if v else ''


def pfmt(v):
    """the site's one % format: + / − sign, 2 decimals under 10%, else 1, trailing zeros dropped, 0 = "0%" (same as the JS)"""
    r = round(v, 2 if abs(v) < 10 else 1)
    return '0%' if r == 0 else ('+' if r > 0 else '−') + f'{abs(r):g}%'


def fill_of(p):
    now = p.get('finalPct' if p['stage'] == 'ended' else 'nowPct') or 0
    return max(0, min(100, now / p['goalPct'] * 100)) if p['stage'] in ('running', 'ended') else 0


def card(p):
    xc, n, st = TIERS[p['tier']][1], p['name'], p['stage']
    tail = '      <div class="xc-gloss"></div>\n      <div class="xc-sheen"></div>\n    </div>\n'
    if st == 'soon':
        return (f'    <!-- {n} (coming soon: not clickable, no page) -->\n'
                f'    <div class="xc xc-grid {xc} xc-locked reveal" aria-label="{full_name(p)}, coming soon">\n      <div class="xc-body">\n'
                + body(p) + '      </div>\n' + tail)
    if st == 'upcoming':
        return (f'    <!-- {n} (upcoming, countdown) -->\n'
                f'    <div class="xc xc-grid {xc} reveal" data-href="{page_of(p)}" data-start="{p["start"]}" role="link" tabindex="0" aria-label="{full_name(p)} (upcoming)">\n      <div class="xc-body">\n'
                + body(p) + '      </div>\n' + tail)
    if st == 'running':
        return (f'    <!-- {n} (running) -->\n'
                f'    <div class="xc xc-grid {xc} reveal" data-href="{page_of(p)}" data-fill="{fill_of(p):.1f}" role="link" tabindex="0" aria-label="{full_name(p)} live record">\n      <div class="xc-body">\n'
                + body(p) + '      </div>\n' + tail)
    now = p.get('finalPct') or 0
    out = p.get('outcome') or ('success' if now >= p['goalPct'] else 'partial' if now > 0 else 'failed')
    return (f'        <a class="done-item reveal" href="{page_of(p)}" aria-label="{full_name(p)} record">\n'
            f'          <div class="done-fit">\n'
            f'            <div class="xc xc-mini {xc}" data-fill="{fill_of(p):.1f}">\n'
            f'              <div class="xc-body">\n'
            + body(p, '                ', ' loading="lazy"') +
            f'              </div>\n'
            f'              <div class="xc-gloss"></div>\n'
            f'              <div class="xc-sheen"></div>\n'
            f'            </div>\n'
            f'          </div>\n'
            f'          <div class="done-meta"><span class="done-out {"fail" if out == "failed" else out}"><i></i>{OUT[out]}</span></div>\n'
            f'        </a>\n')

# ---------- 1. project pages ----------
written = []
for p in REG:
    if p['stage'] == 'soon' or p.get('page'):
        continue
    cfg = {k: p.get(k) for k in ('key', 'name', 'tier', 'tierNo', 'season', 'support', 'stage', 'start', 'goalPct', 'dailyRisk', 'maxDD', 'oneLoss',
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
    rep = dict(NAME=html.escape(p['name']), TIER=p['tier'], XC=TIERS[p['tier']][1], THEME=TIERS[p['tier']][2], IMAGE=p['image'], OG=f"og-{p['key']}.jpg" if os.path.isfile(os.path.join(SITE, 'assets', 'og', f"og-{p['key']}.jpg")) else 'og-home.jpg',
               GOAL=str(p['goalPct']), CARD_BODY=body(p, cd=False), DESC=desc, CONFIG=json.dumps(cfg, ensure_ascii=False), DATA_SCRIPTS=data,
               PAGE=page_of(p), ROBOTS='<meta name="robots" content="noindex">\n' if cfg['demo'] else f'<link rel="canonical" href="https://akashfx.com/{page_of(p)}">\n', **{k: str(v) for k, v in V.items()})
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
        cfg = {k: p.get(k) for k in ('key', 'name', 'tier', 'tierNo', 'season', 'support', 'stage', 'start', 'end', 'goalPct', 'dailyRisk', 'maxDD',
                                     'oneLoss', 'minInvest', 'length', 'joinUrl', 'myfxbook', 'outcome')}
        i, j = t.index(a) + len(a), t.index(b)
        t = t[:i] + f'<script>window.PROJECT_ABOUT = {json.dumps(cfg, ensure_ascii=False)};</script>\n' + t[j:]
        t = re.sub(r'project-about\.js\?v=\d+', f'project-about.js?v={V["V_ABOUT"]}', t)
        open(f, 'w', encoding='utf-8').write(t)

order = {'running': 0, 'upcoming': 1, 'soon': 2}
row = ''.join(card(p) for p in sorted([p for p in REG if p['stage'] != 'ended'], key=lambda p: (order[p['stage']], p.get('start') or '9999' if p['stage'] == 'upcoming' else '', p['tierNo'])))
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
# old page names (before the tier names, 2026-12-04) forward to the new pages
REDIRECTS = {'crown.html': 'gold.html', 'nova.html': 'emerald.html'}
for old, new in REDIRECTS.items():
    open(os.path.join(SITE, old), 'w', encoding='utf-8').write(
        f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Akash FX</title>'
        f'<link rel="canonical" href="https://akashfx.com/{new}"><meta name="robots" content="noindex">'
        f'<meta http-equiv="refresh" content="0; url={new}"></head><body><a href="{new}">Continue</a></body></html>\n')
pages += list(REDIRECTS)
# a coming-soon project has no page; its address (e.g. a Ruby link shared while it was upcoming) goes to the home
# Projects section instead of a 404. When the project goes upcoming again, its real page replaces this stub.
for p in REG:
    if p['stage'] == 'soon' and not p.get('page') and page_of(p) not in pages:
        open(os.path.join(SITE, page_of(p)), 'w', encoding='utf-8').write(
            '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Akash FX</title>'
            '<link rel="canonical" href="https://akashfx.com/"><meta name="robots" content="noindex">'
            '<meta http-equiv="refresh" content="0; url=index.html#seasons"></head><body><a href="index.html#seasons">Continue</a></body></html>\n')
        pages.append(page_of(p))
json.dump(pages, open(os.path.join(HERE, 'pages.json'), 'w'), indent=1)
print('tiers:', ', '.join(f"{p['name']}={p['tier']}" for p in REG))
print('pages written:', ', '.join(written) or '-')
print('published pages:', ', '.join(pages))
