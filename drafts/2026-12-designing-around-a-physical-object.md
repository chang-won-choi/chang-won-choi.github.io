---
title: "Designing apps around a physical object"
date: 2026-12-05
draft: true
unlisted: true
tags: [product design, data modeling, typescript, copywriting]
notes_for_the_owner: >
  Not published. Lives in drafts/, outside site/, so `npm run deploy` never copies it. Before
  publishing: Showkeep and Strikebook are working names, so swap in the final names or describe
  them generically. Hushpile and Ticktape are already named on the site. No links to unreleased
  apps (G6).
---

# Designing apps around a physical object

Most of my side projects start with an object, not a feature list:
- a library checkout card with a column of date stamps;
- a ticket stub with a serial number;
- a matchbook from a restaurant you liked;
- a thermal receipt.

I pick the object first and let it make the decisions: the data, the screen, even the button labels. Here's how that's played out in four apps.

## The library card: the stamps are the data

Stampslip is a reading log shaped like the checkout card that used to live in the back of library books. You start a card when you begin a book, stamp the date on each day you read, and stamp it RETURNED when you finish.

Once I'd decided it was a checkout card, the data model nearly wrote itself:

```ts
export interface Card {
  readonly id: string
  readonly title: string
  readonly author: string
  readonly openedOn: DayKey
  /** Days the reader read this book, sorted, no repeats. */
  readonly stamps: readonly DayKey[]
  readonly returnedOn: DayKey | null
}
```

There are no reading sessions, no page counts and no minutes. A real card doesn't record those, so the app doesn't either. A stamp is a date, and you can't stamp the same day twice. That one constraint removed a whole category of questions, like "what if I read twice in one day?", that a generic habit tracker would have to answer in settings.

The object also answered a layout question I'd otherwise have argued with myself about. What happens when a book takes two months? Real cards have a fixed number of rows. When one fills up, the librarian staples a new card behind it. So does the app:

```ts
/** Rows on one side of a checkout card. A long read fills a card and continues on the next. */
export const ROWS_PER_SHEET = 14

export function sheetsOf(card: Card): DayKey[][] {
  if (card.stamps.length === 0) return [[]]
  const sheets: DayKey[][] = []
  for (let i = 0; i < card.stamps.length; i += ROWS_PER_SHEET)
    sheets.push(card.stamps.slice(i, i + ROWS_PER_SHEET))
  return sheets
}
```

A long book becomes "Card 1", "Card 2", "Card 3". That reads as a small accomplishment instead of an endless scrolling list. Finished cards go into a card catalog with one drawer per year.

## The ticket stub: a number that's never reused

Showkeep keeps a stub for every show you go to. The defining feature of a ticket stub is the serial number printed on it, so every stub gets one:

```ts
export interface Stub {
  readonly id: string
  /** Printed as "No. 0007". Given in order and never reused, even after a stub is thrown away. */
  readonly serial: number
  // ...
}

export interface StubBook {
  readonly stubs: readonly Stub[]
  readonly nextSerial: number
}
```

That "never reused" rule is the object talking. If you throw away stub No. 0007, the next show is still No. 0012 and not a recycled 7. A real roll of tickets doesn't rewind. So `nextSerial` is stored in its own field rather than computed from the stubs that are left. Restoring a backup renumbers only when two different stubs claim the same serial.

A gap in the numbers is fine, because real stub collections have gaps too. A *duplicate* number would feel wrong in a way people notice right away, even if they couldn't say why.

The object shaped the screen too. Stubs are printed on a different paper colour for each kind of show (concert, film, theatre, sport), and they sit at a slight tilt in photo corners on an album page. That tilt is derived from the stub, so it never changes between visits.

## The matchbook: one place, one matchbook

Strikebook is for the cafés, bakeries and restaurants you go back to. Each spot gets a matchbook. The cover has its name, its neighbourhood and a stamp: **Go again**, **Maybe** or **Skip**. Every visit is written inside the cover: the date, what you had, and who came.

The rule the object gave me is that you don't have two matchbooks from the same place. So adding a spot you already have doesn't create a second one. The app points you to the matchbook you already own:

```ts
/** The spot with this name in this area, if the box already has it. */
export function sameSpot(box: SpotBox, name: string, area: string): Spot | null {
  return box.spots.find((s) => loose(s.name) === loose(name) && loose(s.area) === loose(area)) ?? null
}
```

And a matchbook exists because you went somewhere, so a spot can never have zero visits. The type comment says "never empty", and the backup reader rejects a spot without one. A generic "places" app would let you save somewhere you want to try someday. This one deliberately doesn't. That's a different object: a wish list, not a matchbook.

## The receipt: proof of time

Two of my apps end with a receipt.

Ticktape is a focus timer. Each session ends by printing a thermal-paper receipt laid over a photo of your desk, and there are daily and weekly reports in the same style. A week of studying becomes a strip of receipts, which feels more like proof than a bar chart does.

Hushpile is a party game where everyone's phone lies face down on the table. When the table ends, it gets a receipt. The receipt shows:
- the table time, in big type;
- how many phones were down, and how long they were all down together;
- each player's line, ranked by how long their phone stayed down, with a ✗ next to anyone who flipped;
- at the bottom, "First to flip", with the house rule the table agreed on. If nobody flipped, it says "Nobody flipped. Legends."

A receipt is the right object because it itemizes. It doesn't need a score or a winner screen. It lists what happened, the way a café receipt lists your coffee, and the table can read the verdict for itself.

The object also kept me honest about what to count. A receipt has room for a few lines, not a dashboard. So the game measures time face down, and who flipped first. Picking a phone up and putting it back within six seconds doesn't count as a flip. The receipt has no line for "almost".

## The copy follows the object

Once the object is fixed, the words get easier, because the object already has a vocabulary:

| Generic app | Stampslip | Showkeep | Strikebook |
|---|---|---|---|
| Add item | Check out a book | Print the stub | Strike a matchbook |
| Mark done | Return it, I finished | n/a | n/a |
| Delete | Throw this card away | Throw this stub away | Throw this matchbook away |
| Rating | n/a | n/a | Go again / Maybe / Skip |

The Korean versions follow the same idea in 해요체, the polite everyday register: 또 갈래, 글쎄, 안 갈래 for the matchbook stamps. Each app also gets a Korean name that names the object: 책도장 ("book stamp"), 관람수첩 ("show notebook") and 단골수첩 ("regulars' notebook").

## Where the metaphor stops

The object is a guide, not a costume. I break it wherever it would hurt someone:
- **A real shoebox of stubs has no backup file.** Mine do, and a backup merges instead of replacing, because losing your stubs to a cleared browser is worse than any break in the metaphor.
- **Real checkout cards have no undo.** Stampslip has "Undo today's stamp", because a mis-tap shouldn't be permanent.
- **Accessibility always wins over looks.** The paper colours and stamp reds all pass contrast tests, and the "print-in" animation turns off when reduced motion is on.

The test I use is simple. If the object suggests a rule that makes the app clearer, I keep the rule. If it suggests a rule that only makes the app harder, I drop it and keep the look.

Starting from a thing someone could hold has given me smaller apps, simpler data, and fewer settings than any feature list I've written. It also leaves people with something to keep, which was the point all along.
