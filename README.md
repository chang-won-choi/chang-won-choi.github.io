# chang-won-choi.github.io

Personal site of Chang Won Choi. One static page in English: no framework, no build step, no scripts, no trackers, and nothing loaded from other servers.

```
site/            what GitHub Pages serves (index.html, styles.css, main.js, assets/)
scripts/serve.mjs   local preview server (npm run preview)
scripts/og.mjs      renders site/assets/og.png from the hero (npm run og)
scripts/shoot.mjs   review screenshots: node scripts/shoot.mjs <dir>
tests/           node:test + Playwright: copy rules, privacy, both languages, contrast, layout
```

```bash
npm install
npm test
npm run preview     # http://127.0.0.1:4173/
npm run deploy      # publishes site/ to the gh-pages branch (ask the owner first)
```

The design follows the Slip & Proof brand in [docs/BRAND.md](docs/BRAND.md): cool paper, graphite ink, one stamp-blue accent, type from IBM Plex Sans and IBM Plex Mono. The fonts are subset and renamed Slip Sans / Slip Mono (OFL Reserved Font Name) by `scripts/subset-fonts.py`. `tests/fonts.test.mjs` fails if a page uses a Latin character the subset lacks. Copy follows the studio voice guide (`studio/brand/VOICE.md`): first person, plain, built from the owner's own writing.
