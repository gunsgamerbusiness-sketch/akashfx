# Akash FX website

Static site in `site/`. The GitHub Action (`.github/workflows/publish.yml`) runs every 3 hours:
1. `myfxbook_sync.py <key>` for every running project (login from the repository Secrets),
2. `build_projects.py` (pages + home cards from `projects.json`),
3. `build_dist.py` (publish copy in `dist/`),
4. deploys `dist/` to GitHub Pages.

Add a project: edit `projects.json` (see the fields of an existing entry), push. Trading involves risk; nothing here is financial advice.
