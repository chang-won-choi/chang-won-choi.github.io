---
title: "Accessibility as a test, not a checklist"
date: 2026-12-05
draft: true
unlisted: true
tags: [accessibility, testing, playwright, react-native]
notes_for_the_owner: >
  Not published. Lives in drafts/, outside site/, so `npm run deploy` never copies it. Before
  publishing: Showkeep and Strikebook are working names, so swap in the final names or describe
  them generically. Ticktape is already named on the site. No links to unreleased apps (G6).
---

# Accessibility as a test, not a checklist

It's easy to treat accessibility like a pre-flight checklist. Near the end of a project you tab through the pages, squint at the contrast, run a browser extension once, and fix what it flags. Two weeks later you change a colour, and nobody looks again.

A checklist only runs when you remember to run it. A test runs every time. So in my recent apps, accessibility is written down as tests that fail the build, the same as a broken date calculation would. Here's what that looks like, plus one contrast bug the tests caught that I'd have shipped otherwise.

## axe-core on every screen, in both languages

My web apps (a library-card reading log, a stub book for shows, and a matchbook box for favourite spots) all have the same file, `e2e/a11y.spec.ts`. It uses `@axe-core/playwright` to run the axe rules against the real built app in a real browser:

```ts
async function expectNoViolations(page: Page): Promise<void> {
  // Let the print-in finish so contrast is checked on the settled stub.
  await page.waitForTimeout(1000)
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([])
}
```

Three small choices make this worth having.

**The assertion is a list of strings, not a count.** `expect(violations.length).toBe(0)` tells you *that* something failed. Mapping each violation to `rule-id: selector` means the failure message reads like `color-contrast: .stub .serial`, which tells you where to look without opening a report.

**It waits for the animation.** New stubs "print in" with a short animation. If axe measures contrast halfway through that fade, it's judging text that is only semi-transparent for that instant. The answer isn't to loosen the rule. The test waits for the settled frame. People who'd rather not see the motion get none at all, because reduced motion turns the print-in off.

**It runs on every route, empty and filled, in English and Korean.** An empty screen and a full one are different pages as far as accessibility goes: the empty state has its own copy, and the full one has cards, stamps and dates. So the spec seeds data first, then visits each route:

```ts
for (const route of ['/', '/#/add', '/#/backup', '/#/privacy', '/#/terms']) {
  test(`no WCAG AA violations on ${route}`, async ({ page }) => {
    await seed(page)
    await page.goto(route)
    await expectNoViolations(page)
  })
}
```

The detail page and the edit form are checked again after switching to Korean. Korean labels are different lengths, the `lang` attribute changes, and the language button itself has to be named in a way a screen reader can say. Running the same checks in both languages costs one extra line, and it means a missing Korean label fails the build like any other bug.

## Focus rings you can actually see

The CSS rule is boring on purpose:

```css
:focus-visible {
  outline: 3px solid var(--focus);
  outline-offset: 3px;
}
```

The tricky part is custom controls. Choosing a kind of show (concert, film, play) is a row of radio buttons drawn as chips, each with a swatch of that kind's ticket paper. The real `<input>` sits on top at `opacity: 0`, and the `<span>` next to it is what you see. So the outline has to move to the span, or keyboard users tab into nothing:

```css
.kind-option input:focus-visible + span {
  outline: 3px solid var(--focus);
  outline-offset: 3px;
}
```

Every app also has a skip link as the first focusable element. The matchbook app's filter chips report their state with `aria-pressed`, and the line that counts how many spots are showing is an `aria-live="polite"` region, so filtering is announced and not just shown.

## The Ticktape contrast fix

Ticktape is a focus timer for phones, built in React Native. axe doesn't run on a native screen, so for this one I made contrast a plain unit test. The core is the WCAG formula, written out in about ten lines:

```ts
/** WCAG 2.x relative luminance of a #rrggbb colour. */
function luminance(hex: string): number {
  const channels = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  const [r = 0, g = 0, b = 0] = channels.map((c) =>
    c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]
  return (hi + 0.05) / (lo + 0.05)
}
```

The app has two mode colours: a bright orange for focus and a calm green for rest. The orange was already handled. White text on `#FF5A1F` only reaches 3.1:1, so labels on it use near-black ink, which reaches 5.4:1. There's even a test that pins *why*:

```ts
it('would fail with white text, which is why onAccent is ink', () => {
  expect(contrast(colors.white, colors.accent)).toBeLessThan(4.5)
  expect(colors.onAccent).toBe(colors.ink)
})
```

The green was the one I'd eyeballed. When I wrote tests for every surface it's actually drawn on, the original `#4F8A6B` failed in two places. It reached only 4.05:1 under white labels on the rest key, and 3.66:1 as text on the device body. Both are below the 4.5:1 AA line for normal text, and neither is something I'd have caught by looking.

Darkening it to `#3D7257` fixed both:

| Surface | Ratio |
|---|---|
| White label on the green | 5.61:1 |
| Green text on paper | 5.37:1 |
| Green text on the device body | 5.06:1 |
| Green as a fill on the desk (UI, needs 3:1) | 4.39:1 |

The more interesting finding came out of the arithmetic. I'd wanted one text colour for every mode, but with this ink, **no colour can carry both white and ink text at 4.5:1**. White needs the background's luminance at about 0.18 or below, and the ink needs about 0.23 or above. There's a gap between them, so no colour qualifies for both.

So each mode got its own text colour through a small `onModeColor()` helper, and the test now asserts the pairing rather than a single constant:

```ts
it('pairs each mode colour with a text colour that reaches 4.5:1 on it', () => {
  for (const mode of ['focus', 'rest'] as const) {
    expect(contrast(onModeColor(mode), modeColor(mode))).toBeGreaterThanOrEqual(4.5)
  }
})
```

That change found one more real bug. One receipt style printed ink text on the mode-coloured block, and on the darker green, ink only reaches 3.0:1. It now uses the mode's text colour, and a receipt test covers it.

The rest of the green tests are a table: every text surface at 4.5:1 or more, every UI surface at 3:1 or more, all in an `it.each`. If someone tweaks the palette next year, the test names the exact surface that broke.

## The same idea on this site

This page has the same kind of test. Playwright opens the page, reads the computed text and background colours of each element I care about, and asserts 4.5:1 or better. The secondary text colour on the dark page is 7.3:1, and the link colour is 5.5:1. If I nudge the palette later, the test decides whether it still passes, not my monitor.

## What tests can't do

axe checks rules. It can't tell you whether a screen makes sense when it's read aloud in order, or whether an announcement comes at a useful moment. The readiness list for each app still has an unchecked line for a full VoiceOver walk-through on a real phone, and I won't call an app ready until a person has done that.

The tests are the floor, not the ceiling. But a floor that fails the build is worth more than a ceiling I check once.
