# Drafts (not published)

Devlog drafts for the site. Nothing in this folder is published:
- **GitHub Pages serves only the `gh-pages` branch.**
- **`npm run deploy` copies only `site/` there** (`gh-pages -d site`). This folder sits outside `site/`, and nothing in `site/` links to it.
- **Every draft also says `draft: true` and `unlisted: true`** in its front matter, for whatever post system comes later.

The drafts live on the local branch `drafts/devlog`. That branch isn't pushed: this repo is public, so pushing it would make the text readable on GitHub even though the site wouldn't show it.

| File | Topic | Words (prose, excluding code) |
|---|---|---|
| `2026-12-data-that-cant-be-lost.md` | localStorage apps that move bad data aside, merge backups, and survive full storage | about 1,020 |
| `2026-12-accessibility-as-a-test.md` | axe-core on every screen in two languages, focus rings, the Ticktape contrast fix | about 1,040 |
| `2026-12-designing-around-a-physical-object.md` | library card, ticket stub, matchbook, receipt: how the object drives data, UI and copy | about 1,190 |
| `2026-12-sharing-code-without-a-registry.md` | four apps share code by vendored copies with a drift check, a framework-free `followHash`, and a mutation check on the emoji fix | about 1,000 |
| `2026-12-receipt-to-video.md` | Ticktape's printing animation as an MP4 on iOS and Android with a small native module instead of FFmpeg; the two bugs only the simulator showed | about 1,100 |
| `2026-12-screen-readers-on-native.md` | name, role and state for every button in the React Native app; the tests, the deadlocked busy test, and a small shared lint rule | about 920 |

## Before publishing any of them

- [ ] Showkeep and Strikebook are working names. Swap in the final names, or describe them generically ("a stub book app").
- [ ] No links to apps that aren't public yet (G6). The drafts have none. Keep it that way.
- [ ] Re-check the numbers against the repos on the day: test counts, contrast ratios, quoted copy.
- [ ] Read them aloud once. They're written in your voice, but they're drafts.

## Smallest way to add posts (proposal, not built)

The site promises "no framework, no build step". The smallest change that keeps that promise:
1. **One static page per post** at `site/writing/<slug>/index.html`, written by hand, or converted once from the Markdown here and committed. It reuses `styles.css`, plus a few rules for `pre`/`code` and tables. There's no syntax highlighter, so nothing loads from elsewhere.
2. **A "Writing" list on the home page**, one line per post (title, date), between the projects and the timeline, in both languages. Posts can stay English-only at first, with a Korean note that says so.
3. **Extend the tests:**
   - `tests/content.test.mjs` scans `site/writing/**/*.html` with the same rules as the home page: no prices, stay out of the employer's field, no outside resources, links only to allowed places.
   - `tests/page.test.mjs` runs the contrast check on one post.
4. **Publishing stays manual:** move a draft into `site/writing/`, run `npm test`, then the owner runs `npm run deploy` (G3).

If converting Markdown by hand gets tedious, the next step up is a ~30-line `scripts/post.mjs`. It would convert only files with `draft: false`, using a dev-only Markdown package, and write the HTML into `site/writing/`. The site itself still ships plain HTML.
