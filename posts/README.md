# Posts

The Markdown source of the site's Writing section. Each file with `draft: false` in its front matter becomes a
plain HTML page at `site/writing/<slug>/`. The slug is the file name without the `YYYY-MM-` prefix. The page
is listed on the home page between the `writing:start` and `writing:end` markers. The site still ships no
framework and no script on post pages.

| File | Topic |
|---|---|
| `2026-12-data-that-cant-be-lost.md` | localStorage apps that move bad data aside, merge backups, and survive full storage |
| `2026-12-accessibility-as-a-test.md` | axe-core on every screen in two languages, focus rings, the Ticktape contrast fix |
| `2026-12-designing-around-a-physical-object.md` | library card, ticket stub, matchbook, receipt: how the object drives data, UI and copy |
| `2026-12-sharing-code-without-a-registry.md` | four apps share code by vendored copies with a drift check |
| `2026-12-receipt-to-video.md` | Ticktape's printing animation as an MP4 on iOS and Android without FFmpeg |
| `2026-12-screen-readers-on-native.md` | name, role and state for every button in the React Native app |
| `2026-12-voice-control-label-in-name.md` | Voice Control: the accessible name has to start with the visible label, in three languages |
| `2026-12-label-in-name-without-spaces.md` | the label-in-name check in Japanese, Chinese and Korean, where a space doesn't end a word |
| `2026-12-audit-scrolls-back.md` | an XCUITest accessibility audit moved the scroll position, so auditing after each swipe never reached the bottom |

## Adding a post

1. Write `posts/YYYY-MM-<slug>.md` with this front matter:

   ```yaml
   ---
   title: "The title"
   date: 2026-12-08
   draft: true
   tags: [web, testing]
   summary: "One line for the page description."
   ---
   ```

2. Start the body with `# The title` (the builder drops it, because the page header shows the title) and
   use `##` for sections.
3. When it's ready, set `draft: false` and run `npm run post`, then `npm test`.
   - The tests hold posts to the home page's rules: no prices or paid tiers, nothing from the employer's
     field, nothing loaded from other servers, links only to the owner's own profiles and mail, and AA
     contrast on the paper.
   - They also check that a published source has no notes to the author and no working app names.
4. Commit the Markdown and the generated HTML, push, and run `npm run deploy`.

Don't link to apps that aren't public yet.
