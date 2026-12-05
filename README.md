# chang-won-choi.github.io

Personal site of Chang Won Choi. One static page in English and Korean: no framework, no build step, no trackers, and nothing loaded from other servers.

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

The design follows the Stubworks brand tokens (carbon page, paper for things you keep, stamp red). The brand notes live in the studio repo: `studio/brand/PERSONAL_BRAND.md`.
