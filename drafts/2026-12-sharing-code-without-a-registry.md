---
title: "Four apps, one fix: sharing code without a package registry"
date: 2026-12-07
draft: true
unlisted: true
tags: [web, architecture, testing, typescript]
notes_for_the_owner: >
  Not published. Lives in drafts/, outside site/, so `npm run deploy` never copies it. The four app
  names are the current ones (Stampslip, Torn Half, Matchtin, Cardtin); re-check them and the
  numbers on the day. No links to the apps until they're public (G6).
---

# Four apps, one fix

I have four small web apps that keep something personal:
- **Stampslip:** a library checkout card for each book you read.
- **Torn Half:** a ticket stub for each show you go to.
- **Matchtin:** a matchbook for each café you go back to.
- **Cardtin:** a recipe card for each dish you cook.

They look different, but underneath they do the same chores. They route by the URL hash, save to `localStorage`, read a backup file, and fit a title onto a picture of a card. So the same bug tends to show up four times.

This post covers how they share that code without an npm package. It also covers where I chose not to share.

## Copy the files, but make the copies honest

The obvious answer is a private npm package. I didn't want one. A package needs a registry, an account, and a release step. It also hides the code each app actually runs behind a version number.

What I do instead is plainer: a script copies the shared files into each app. A studio folder holds the source (`packages/pwa-kit/src`). `sync-into.mjs` writes it into the app's `src/vendor/studio/`, and each copied file starts with:

```ts
/* Vendored from studio/packages/pwa-kit/src/hashRoute.ts by studio/scripts/sync-into.mjs. Do not edit here: edit the studio and re-run. */
```

Copying has a reputation for drift, so two rules keep it in check:
- **The header says where to edit.** Anyone, including another coding agent, who opens the copy is told not to change it there.
- **Drift is a failing check.** `sync-into.mjs <app> --check` exits 1 if any copy differs from the source, and a small script runs it across every app. A copy can be stale for an afternoon, but not by accident.

The payoff is that each app builds alone, with no install step for shared code. Every change to shared code also shows up as a diff in each app's history. When a fix lands, I can see exactly which lines changed in Cardtin.

## Keep the shared layer framework-free

All four apps use Preact, but the shared folder doesn't import it. That sounds like purity for its own sake, so here's a concrete case.

Each app had the same `useRoute` hook: about twenty lines that follow `location.hash`. Two real bugs had been fixed inside it, four times each:
1. **A skip link sent people home.** Keyboard users press "Skip to content", which sets the hash to `#main`. The router read that as an unknown route and showed the home screen. The fix: if the hash names an element on the page, it's an anchor, not a route.
2. **A background tab missed navigation.** A tab opened in the background runs its effects late. If the hash changed between the first render and the moment the listener was attached, the app never noticed. The fix: read the hash once more right after subscribing.

I wanted those fixes to live in one place. A shared React-style hook would have dragged Preact into the shared folder. So the shared part is a plain function that subscribes and returns a stop function, like `addEventListener` does:

```ts
export function followHash<R>(
  parse: (hash: string) => R,
  onRoute: (route: R) => void,
  page: HashPage = browserPage(),
): () => void {
  const follow = (): boolean => {
    const hash = page.hash()
    if (isInPageAnchor(hash, page.has)) return false
    onRoute(parse(hash))
    return true
  }
  const onChange = (): void => {
    if (follow()) page.scrollToTop()
  }
  page.events.addEventListener('hashchange', onChange)
  follow() // catch up: the hash may have moved before we subscribed
  return () => page.events.removeEventListener('hashchange', onChange)
}
```

The hook left in each app is three lines. It keeps what really belongs to the app: its own state, and its own idea of when two routes are equal.

```ts
useEffect(
  () => followHash(parseRoute, (next) => setRoute((current) => (JSON.stringify(current) === JSON.stringify(next) ? current : next))),
  [],
)
```

## The page is a parameter, so the tests don't need a browser

Look at `page: HashPage` in that signature. `HashPage` is four things: where events fire, how to read the hash, whether an id exists, and how to scroll. The default is the real browser, and tests pass a fake:

```ts
page = { events, hash: () => hash, has: (id) => id === 'main', scrollToTop: () => (scrolls += 1) }
```

Both bugs can now be tested in a few milliseconds with no DOM:
- A test sets the hash before subscribing and checks that the route still arrives.
- Another sets `#main` and checks that nothing happens: no route, no scroll.

I still ran each app's browser tests, on a desktop and a phone profile, twice each. That came to 600 runs across the four apps, all passing. The unit tests prove the logic. The browser runs prove I wired it the same way four times.

## Fix it once, but prove the test would have caught it

Another shared piece cuts text to fit on a card picture. Each app had its own copy, and the copies didn't even agree. Matchtin's already cut by whole characters. Stampslip's and Torn Half's cut with `string.slice`, which counts UTF-16 units, so a title ending in an emoji could be cut in half and draw a broken glyph. Same feature, different bugs, depending on which app I'd written last.

The shared version cuts by whole code points (`Array.from(text)`). When I moved it, I also tried deliberately breaking it to see if the tests noticed. They didn't at first. With evenly sized test characters, every cut happened to land between emoji anyway. One more test with a mixed string (`'a😀😀'` in a box two emoji wide) caught it. It's the kind of test you only write after watching a test pass when it shouldn't.

## What I didn't share

Sharing has a cost: every app now depends on the shared folder's choices. So I keep a short list of things I left where they were:
- **The hook itself.** The shared folder stays free of any framework, so the four Preact lines stay in the apps.
- **Each app's data parser.** The same code that validates a backup also reads what's already saved on someone's phone. Making it stricter in one place could lock people out of their own data. Each app keeps its own parser.
- **Anything with one caller.** A helper moves into the shared folder when the second app needs it, not before.

## Takeaways

- **Copying is fine** if each copy says where its source is and drift fails a check.
- **Keep the shared layer free of any framework,** and pass the environment in as a parameter. Small and testable usually go together.
- **When you fix a bug in shared code, try breaking the fix** to make sure a test notices.
