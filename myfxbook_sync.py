"""Pull a running project's record from Myfxbook into the website.

Run:  .venv\\Scripts\\python.exe -I projects\\2026-12-01_afx-website\\myfxbook_sync.py <project key>
      (e.g. ... myfxbook_sync.py tenx), then build_projects.py and build_dist.py.

Needs (never written into the site, never committed):
  MYFXBOOK_EMAIL / MYFXBOOK_PASSWORD   environment variables, or the same two lines in tools/.env
  projects.json -> the project's "myfxbookId": the account id (shown in the Myfxbook account URL)

Writes:
  site/data/<key>.js   window.PROJECT_DATA = { trades: [...closed trades...], gain: { 'YYYY-MM-DD': total % }, ... }
  projects.json        the project's "nowPct" (Myfxbook total gain) and "data": "data/<key>.js"
Uses Myfxbook's public JSON API (login, get-my-accounts, get-history, get-daily-gain, logout), read-only.
"""
import os, sys, json, urllib.request, urllib.parse
from datetime import datetime, date

HERE = os.path.dirname(os.path.abspath(__file__))
API = 'https://www.myfxbook.com/api/'

def env():
    e = {k: (os.environ.get(k) or '').strip() for k in ('MYFXBOOK_EMAIL', 'MYFXBOOK_PASSWORD')}   # pasted secrets often carry a space or line break
    f = os.path.join(HERE, '..', '..', 'tools', '.env')
    if (not all(e.values())) and os.path.isfile(f):
        for line in open(f, encoding='utf-8'):
            k, _, v = line.strip().partition('=')
            if k in e and not e[k]:
                e[k] = v.strip().strip('"')
    if not all(e.values()):
        sys.exit('Set MYFXBOOK_EMAIL and MYFXBOOK_PASSWORD (environment or tools/.env).')
    return e

def call(name, **q):
    with urllib.request.urlopen(API + name + '.json?' + urllib.parse.urlencode(q), timeout=60) as r:
        d = json.load(r)
    if d.get('error'):
        sys.exit(f'Myfxbook {name}: {d.get("message")}')
    return d

def iso(s):      # Myfxbook dates: "MM/dd/yyyy HH:mm" or "MM/dd/yyyy"
    for f in ('%m/%d/%Y %H:%M', '%m/%d/%Y'):
        try:
            return datetime.strptime(s, f)
        except ValueError:
            pass
    raise ValueError(s)

def main(key):
    reg_path = os.path.join(HERE, 'projects.json')
    reg = json.load(open(reg_path, encoding='utf-8'))
    p = next((x for x in reg['projects'] if x['key'] == key), None)
    if not p: sys.exit(f'no project "{key}" in projects.json')
    if not p.get('myfxbookId'): sys.exit(f'{key}: add "myfxbookId" (the Myfxbook account id) to projects.json')
    e = env()
    session = urllib.parse.unquote(call('login', email=e['MYFXBOOK_EMAIL'], password=e['MYFXBOOK_PASSWORD'])['session'])
    try:
        acc = next((a for a in call('get-my-accounts', session=session)['accounts'] if str(a['id']) == str(p['myfxbookId'])), None)
        if not acc: sys.exit(f'Myfxbook account {p["myfxbookId"]} not found on this login')
        hist = call('get-history', session=session, id=acc['id'])['history']
        start = p['start'][:10]
        dg = call('get-daily-gain', session=session, id=acc['id'], start='2000-01-01', end=date.today().isoformat())['dailyGain']   # rebased below
    finally:
        try: call('logout', session=session)
        except SystemExit: pass

    # cent accounts (Vantage USC): Myfxbook reports cents; the site shows dollars
    k = 0.01 if str(acc.get('currency', '')).upper() in ('USC', 'USX', 'CENT') else 1
    trades = []
    for t in hist:
        if t.get('action', '').lower() not in ('buy', 'sell'):        # deposits / withdrawals are not trades
            continue
        o, c = iso(t['openTime']), iso(t['closeTime'])
        if c.date().isoformat() < start:
            continue
        trades.append({'open': o.isoformat(timespec='minutes'), 'close': c.isoformat(timespec='minutes'), 'sym': t['symbol'],
                       'side': t['action'].lower(), 'lots': float(t['sizing']['value']), 'openPrice': t['openPrice'],
                       'closePrice': t['closePrice'],
                       'profit': round((float(t['profit']) + float(t.get('interest') or 0)) * k, 4)})  # Myfxbook profit is already net of commission (balance check)
    allg = {}
    for row in dg:
        for d in (row if isinstance(row, list) else [row]):
            allg[iso(d['date']).date().isoformat()] = float(d['value'])
    # Myfxbook's daily gain is the account total since it opened; the project starts at 0% on its start date
    base = next((allg[k] for k in sorted(allg, reverse=True) if k < start), 0.0)
    gain = {k: round(((1 + v / 100) / (1 + base / 100) - 1) * 100, 2) for k, v in sorted(allg.items()) if k >= start}
    out = {'demo': False, 'currency': 'USD' if k != 1 else acc.get('currency', 'USD'), 'startBalance': round(float(acc.get('deposits') or 0) * k, 2) or 100,
           'goalPct': p['goalPct'], 'updated': datetime.now().isoformat(timespec='minutes'), 'gain': gain,
           'trades': sorted(trades, key=lambda t: t['close'])}
    os.makedirs(os.path.join(HERE, 'site', 'data'), exist_ok=True)
    rel = f'data/{key}.js'
    with open(os.path.join(HERE, 'site', rel), 'w', encoding='utf-8') as f:
        f.write(f'/* {p["name"]}: synced from Myfxbook account {acc["id"]} on {out["updated"]}. Generated by myfxbook_sync.py. */\n'
                'window.PROJECT_DATA = ' + json.dumps(out, separators=(',', ':')) + ';\n')
    p['data'], p['nowPct'] = rel, (gain[max(gain)] if gain else 0)
    json.dump(reg, open(reg_path, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print(f'{key}: {len(trades)} trades, {len(gain)} days, total gain {p["nowPct"]}% -> site/{rel}')

if __name__ == '__main__':
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
