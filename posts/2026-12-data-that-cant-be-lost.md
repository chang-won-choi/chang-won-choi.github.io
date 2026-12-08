---
title: "Data that can't be lost: localStorage apps that move bad data aside instead of deleting it"
date: 2026-12-05
draft: true
unlisted: true
tags: [web, localStorage, testing, typescript]
notes_for_the_owner: >
  Not published. Lives in drafts/, outside site/, so `npm run deploy` (gh-pages -d site) never
  copies it. Before publishing: Showkeep and Strikebook are working names (Showkeep is taken, and
  Strikebook still needs a name check). Swap in the final names, or describe them as "a stub book
  app" and "a matchbook app". No links to the apps until they're public (G6).
---

# Data that can't be lost

I've been building three small web apps that keep something personal:
- **Stampslip** is a library checkout card for every book you read.
- **Showkeep** is a stub book for the shows you go to.
- **Strikebook** is a box of matchbooks for the cafés and restaurants you go back to.

None of them has an account or a server. Everything lives in the browser's `localStorage`.

That choice keeps them private and simple. It also means the browser is the only copy. If my code mangles that data, there's no database to restore from and no support ticket to file. The person just opens the app one morning and their year of reading is gone.

So I wrote all three around one rule: **the app is allowed to fail, but it is never allowed to delete.** These are the four pieces that rule turned into.

## 1. Unreadable data gets moved aside, never overwritten

The dangerous moment is load. Say a save was interrupted, a browser extension wrote something odd, or an older version of the app left data in a shape the new version rejects. The obvious code reads the key, fails to parse it, starts an empty library, and saves the empty library over the broken one at the first tap. That last step is where the data actually dies.

Here's what Stampslip does instead:

```ts
export function loadLibrary(
  storage: KeyValueStore,
  now: () => Date = () => new Date(),
): { library: Library; recovered: boolean } {
  const saved = storage.getItem(LIBRARY_KEY)
  if (saved === null) return { library: emptyLibrary(), recovered: false }
  try {
    return { library: parseBackup(saved), recovered: false }
  } catch {
    storage.setItem(`${LIBRARY_KEY}.unreadable.${now().toISOString()}`, saved)
    return { library: emptyLibrary(), recovered: true }
  }
}
```

If the saved data can't be read, the raw string is copied to a dated key like `stampslip.library.unreadable.2026-03-01T00:00:00.000Z` before anything else happens. The app then starts fresh and reports `recovered: true`, and the UI turns that into a plain sentence:

> Your saved cards couldn't be read, so they were set aside and a fresh library started. Load a backup to bring them back.

Two details matter here. The function takes a `KeyValueStore` interface rather than touching `window.localStorage`, so the test can hand it a plain in-memory object. And `now` is injected, so the dated key is predictable in a test.

## 2. One format for storage and backups

Every app has a "Save a backup file" button that downloads plain JSON. I decided early that the copy in `localStorage` is saved in exactly the same format as that file:

```ts
/** Saved in the same format as a backup file, so one reader handles both. */
export function saveLibrary(storage: KeyValueStore, library: Library, now: Date = new Date()): void {
  storage.setItem(LIBRARY_KEY, exportLibrary(library, now))
}
```

That means there's one parser, `parseBackup`, and it's strict. It checks the envelope with Zod: the right app name, and a version number it understands. Then it checks every card. It never returns half a library. A bad card fails the whole file, with a sentence that says where:

```ts
const cards = envelope.data.cards.map((value, index) => {
  const parsed = cardSchema.safeParse(value)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    throw new Error(`The backup has a problem in card ${index + 1} (${issue?.path.join('.') ?? 'card'}: ${issue?.message ?? 'invalid'}).`)
  }
  return normalize(parsed.data)
})
```

A backup from a newer version gets its own message ("Update the app first") instead of being misread. Because the same strict reader guards both doors, a bug can't sneak half-valid data into storage through the import path and then trip the load path.

## 3. Restoring a backup merges instead of replacing

The naive import replaces whatever is in the browser with the file. But people restore old backups onto devices that have newer data, so "replace" silently throws away everything since the backup was made.

So loading a backup *joins* it with what's already there. The interesting part is that "join" means something different for each object:

- **Library cards** join their reading stamps. The same card on both sides keeps every day from either copy, and the newest return date wins.
- **Show stubs** carry a printed serial number ("No. 0007") that's never reused. A stub from the backup whose number is already taken gets the next free one instead of a duplicate:

  ```ts
  const added = incoming.stubs
    .filter((s) => !known.has(s.id))
    .map((s) => {
      if (!taken.has(s.serial)) {
        taken.add(s.serial)
        return s
      }
      const renumbered = { ...s, serial: nextSerial }
      taken.add(nextSerial)
      nextSerial += 1
      return renumbered
    })
  ```

- **Matchbooks** keep every visit from both copies, newest first.

All of these are pure functions that return a new value. That made them easy to test exhaustively.

## 4. A full disk is an error message, not a lost change

`localStorage` has a quota, and `setItem` throws `QuotaExceededError` when you go over it. The tempting order is to update the UI state and then save. When the save fails, the screen shows a change that exists nowhere, and it vanishes on the next reload.

Now each change is computed, saved, and only then shown:

```ts
const update = useCallback((change: (library: Library) => Library) => {
  try {
    const next = change(latest.current)
    const storage = browserStorage()
    if (storage) saveLibrary(storage, next)
    latest.current = next
    setLibrary(next)
    setError(null)
    return true
  } catch (e) {
    setError(e instanceof Error ? e.message : String(e))
    return false
  }
}, [])
```

If the save throws, the state never changes and the error is shown in a `role="alert"` region. What you see is always what's saved.

## Tests that prove it

I don't trust storage code I haven't watched fail, so each of these has a test.

The move-aside is a unit test with an in-memory store:

```ts
it('keeps unreadable data aside instead of overwriting it, and starts fresh', () => {
  const storage = new MemoryStorage()
  storage.setItem(BOX_KEY, '{broken')

  const result = loadBox(storage, () => new Date('2026-03-01T00:00:00Z'))

  expect(result).toEqual({ box: emptyBox(), recovered: true })
  expect(storage.keys()).toContain(`${BOX_KEY}.unreadable.2026-03-01T00:00:00.000Z`)
})
```

The full-storage case needs a real browser. The Playwright test patches `Storage.prototype.setItem` to throw for the app's key, tries to add something, and checks that the old data is still there:

```ts
await page.evaluate(() => {
  const original = Storage.prototype.setItem
  Storage.prototype.setItem = function (key: string, value: string) {
    if (key === 'showkeep.book') throw new DOMException('Storage is full', 'QuotaExceededError')
    return original.call(this, key, value)
  }
})

await addStub(page, { title: 'Does not fit' })
await expect(page.getByRole('alert')).toContainText('Storage is full')
await page.getByRole('link', { name: 'Stub book' }).click()
await expect(page.locator('.stub-grid a')).toHaveCount(1)
```

In Stampslip the same trick runs during a backup import, which proves a failed import leaves the library exactly as it was.

## What's still rough

Two honest gaps:
- **The set-aside copy is only reachable from the browser's developer tools.** The message points people to their backup file, which is the real recovery path. The dated key is a safety net for the day someone writes to me.
- **If storage is so full that the copy itself can't be written, the load throws.** Nothing gets overwritten, because the original key is untouched, but the app fails loudly instead of gracefully. That's the next fix, and it'll come with its own test first.

## Backups people actually make

Safari can clear a site's storage after about a week without a visit, unless the site has been added to the Home Screen. So the apps say so on iPhone. They also show a gentle reminder when you have data and no backup in the last 14 days. Every recovery path above ends at "load your backup", so nudging people to make one matters as much as any of the code.

None of this is clever. It's a handful of small rules, each with a test that fails if someone breaks it, and that someone is usually me six weeks later.
