"""Build the publish-ready copy of the AFX website into ./dist (static files only).

Run:  .venv\\Scripts\\python.exe -I projects\\2026-12-01_afx-website\\build_dist.py
Upload the whole dist folder to any static host (Netlify, Cloudflare Pages, GitHub Pages, Vercel ...).

Only pages the public can reach are copied: the home page plus live, upcoming and ended project pages.
Coming-soon projects have no page. Demo/preview pages, backups and Gemini source sheets are left out.
The page list comes from pages.json, written by build_projects.py from projects.json.
"""
import os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SRC, OUT = os.path.join(HERE, 'site'), os.path.join(HERE, 'dist')
import json
PAGES = json.load(open(os.path.join(HERE, 'pages.json')))   # written by build_projects.py: home + upcoming/running/ended pages
PAGES += [p for p in ['community.html'] if p not in PAGES]   # AFX Circle landing page (FB auto-DM + TikTok bio link)

def read(p):
    with open(os.path.join(SRC, p), encoding='utf-8') as f:
        return f.read()

# 1. pages and every css/js they load
files = set(PAGES) | {'404.html'}   # GitHub Pages shows 404.html for any missing address
for p in PAGES:
    files.update(re.findall(r'(?:href|src)="([\w./-]+\.(?:css|js|webmanifest))(?:\?[^"]*)?"', read(p)))
code = {f: read(f) for f in files}

# 2. pictures named anywhere in that code; gem folders are loaded by name pattern, so copy them whole
assets = set()
for txt in code.values():
    assets.update(re.findall(r'assets/[\w./-]+\.(?:jpg|jpeg|png|webp|svg|gif|mp4|woff2?)', txt))
gem_dirs = ['crystals', 'rubies', 'emeralds', 'gold', 'silver']

# 3. links between pages must stay inside the build
for p in PAGES + ['404.html']:
    for link in re.findall(r'(?:href|data-href)="([\w-]+\.html)(?:#[^"]*)?"', code[p]):
        if link not in PAGES:
            sys.exit(f'{p} links to {link}, which is not in PAGES. Fix the link or add the page.')

if os.path.isdir(OUT):   # empty it but keep the folder itself (a shell or server sitting in it locks the folder on Windows)
    for e in os.scandir(OUT):
        shutil.rmtree(e.path) if e.is_dir() and not e.is_symlink() else os.remove(e.path)
os.makedirs(OUT, exist_ok=True)
# Clean addresses on the live site (user, 2026-12-05): akashfx.com/gold, not /gold.html. GitHub Pages serves gold.html
# for /gold, so only the links change. site/ keeps .html links for the local preview server; the rewrite happens here.
NAMES = sorted({p[:-5] for p in PAGES} | {'404'}, key=len, reverse=True)
def clean(txt):
    txt = re.sub(r'/index\.html(?=[#"\'?])', '/', txt)                          # https://akashfx.com/index.html -> /
    txt = re.sub(r'(?<=["\'=`])index\.html(?=[#"\'?`])', '/', txt)                # href="index.html#x" -> href="/#x"
    return re.sub(r'(?<=["\'=`/])(' + '|'.join(map(re.escape, NAMES)) + r')\.html(?=[#"\'?`]|$)', r'\1', txt, flags=re.M)
# a visitor who opens an old .html address sees the clean one in the address bar
TIDY = ('<script>if(/\\.html$/.test(location.pathname))history.replaceState(null,"",'
        'location.pathname.replace(/(index)?\\.html$/,"")+location.search+location.hash)</script>\n</head>')
for f in sorted(files):
    os.makedirs(os.path.dirname(os.path.join(OUT, f)), exist_ok=True)   # e.g. data/crown.js (Myfxbook sync)
    if f.endswith(('.html', '.js')):
        txt = clean(code[f])
        if f.endswith('.html') and f != '404.html' and '</head>' in txt:
            txt = txt.replace('</head>', TIDY, 1)
        with open(os.path.join(OUT, f), 'w', encoding='utf-8', newline='') as o:
            o.write(txt)
    else:
        shutil.copy2(os.path.join(SRC, f), os.path.join(OUT, f))
for a in sorted(assets):
    if os.path.isfile(os.path.join(SRC, a)):
        os.makedirs(os.path.dirname(os.path.join(OUT, a)), exist_ok=True)
        shutil.copy2(os.path.join(SRC, a), os.path.join(OUT, a))
for d in gem_dirs:
    s = os.path.join(SRC, 'assets', d)
    for f in os.listdir(s):
        if f.endswith('.png') and not f.startswith('_'):
            os.makedirs(os.path.join(OUT, 'assets', d), exist_ok=True)
            shutil.copy2(os.path.join(s, f), os.path.join(OUT, 'assets', d, f))

# baked tier backgrounds (ambience.js builds their names from the tier): copy webm/mp4/webp whole
amb_dir = os.path.join(SRC, 'assets', 'ambience')
if os.path.isdir(amb_dir):
    os.makedirs(os.path.join(OUT, 'assets', 'ambience'), exist_ok=True)
    for f in os.listdir(amb_dir):
        if f.endswith(('.webm', '.mp4', '.webp')):
            shutil.copy2(os.path.join(amb_dir, f), os.path.join(OUT, 'assets', 'ambience', f))

# 4. search engines: robots.txt + sitemap.xml with every public page (redirect stubs and noindex pages left out)
SITE_URL = 'https://akashfx.com/'
listed = [p for p in PAGES if 'name="robots" content="noindex"' not in code[p]]
with open(os.path.join(OUT, 'robots.txt'), 'w', encoding='utf-8', newline='\n') as f:
    f.write(f'User-agent: *\nAllow: /\n\nSitemap: {SITE_URL}sitemap.xml\n')
with open(os.path.join(OUT, 'sitemap.xml'), 'w', encoding='utf-8', newline='\n') as f:
    f.write('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n')
    for p in listed:
        f.write(f'  <url><loc>{SITE_URL}{"" if p == "index.html" else p[:-5]}</loc></url>\n')
    f.write('</urlset>\n')
print('sitemap:', ', '.join(listed))

n = sum(len(fs) for _, _, fs in os.walk(OUT))
size = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(OUT) for f in fs)
print(f'dist ready: {n} files, {size / 1e6:.1f} MB -> {OUT}')
