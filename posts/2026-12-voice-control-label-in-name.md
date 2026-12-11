---
title: "Voice Control: the accessible name has to start with what you see"
date: 2026-12-08
draft: false
tags: [react-native, expo, accessibility, testing]
summary: "Voice Control users tap a button by saying what they see. When the accessible name says something else, the command fails. How I fixed it in three languages."
---

# Voice Control: the accessible name has to start with what you see

An earlier post gave every button in my React Native timer a name, a role and a state, so a screen
reader could read it. This time I looked at the same buttons from another side. Not someone listening to
the screen, but someone talking to it.

Voice Control on iOS and Voice Access on Android let you use a phone without touching it. You look at
the screen and say "Tap Log". The system finds the control called "Log" and taps it. The name it looks
for is the accessible name. In React Native that is the `accessibilityLabel`, or the visible text when
there is no label.

That works until the two disagree. A screen reader user may never see the visible text, so a label
written for them can say anything that helps. A Voice Control user sees the screen and says what is on
it. If the label says something else, nothing happens.

## The rule

WCAG has a success criterion for exactly this: 2.5.3 Label in Name, Level A. When a control has a
visible text label, its accessible name must contain that text. The W3C's explanation of the criterion
goes one step further. It recommends putting the visible text at the start of the name.

In practice that gives three rules:

- The accessible name starts with the visible words.
- Extra context goes after them, or in a hint.
- A button that shows only a symbol or an icon keeps a spoken name. There is no word on screen to match.

## What I found

Ticktape, my focus timer, runs in English, Korean and Japanese. I went through every `Pressable` and
touchable and wrote down each one whose visible text differed from its label. Three had a real mismatch.

**The quick duration chips.** The manual log screen has six chips for common lengths. They showed
`15m`, `30m`, `45m`, `1h`, `1.5h` and `2h`. Their labels were "15 MIN" up to "120 MIN". Someone who says
"Tap 2h" is saying exactly what they see, and there is no control by that name. The chips were also the
same in every language, so Korean and Japanese users saw an English abbreviation.

**The log button.** The home screen header has a small button that reads `+ Log`. Its label was the log
screen's title, "Log time". In English that works, because the name starts with "Log". In Korean the
button shows `+ 기록` and the label was `직접 기록`, so the visible word came second. In Japanese the
button shows `+ 記録` and the label was `手入力`, which doesn't contain it at all.

**The per-day Z button.** The receipt list has a small `Z` beside each day, which opens that day's
report. Its label was the report name plus the day: "Z-REPORT, Yesterday". Again, English starts with
Z. The Korean name (`오늘 정산`) and the Japanese one (`本日の精算`) don't.

Two of the three bugs only existed outside English. If I had checked only the English build, I would
have called the app done.

## The fixes

The chips were the simplest case, because the visible text and the name can be the same string. Before,
each chip had a label and a separate display string:

```tsx
accessibilityLabel={`${q} ${t('min')}`}
// ...
<Text style={[styles.chipText, minutes === q && { color: colors.white }]}>{q >= 60 ? `${q / 60}h` : `${q}m`}</Text>
```

After, there is one localized message, `quickMin`, and no `accessibilityLabel` at all:

```tsx
<Text style={[styles.chipText, minutes === q && { color: colors.white }]}>{t('quickMin', { n: q })}</Text>
```

`quickMin` is `{n} min` in English, `{n}분` in Korean and `{n}分` in Japanese. With no label set, the
visible text is the name. The two can't drift apart, because there is only one string. The cost is
width: `2h` became `120 min`. That seems a fair trade for a chip you can say out loud.

For the log button, the `+` is decoration and isn't worth saying. A new key, `logShortLabel`, is
"Log time", "기록 추가" and "記録を追加". Each starts with the visible word, and the rest ("time", or
"add") gives a little meaning after it.

The Z button keeps its context, because the list has one Z per day. Several buttons called just "Z"
would be impossible to tell apart. A new key, `zDayLabel`, puts the visible letter first and the day
after: `Z-REPORT, {day}`, `Z 정산, {day}` and `Z 精算, {day}`.

Some controls stayed as they were:

- The `−` and `+` steppers beside the minutes read-out keep their labels, "-5 MIN" and "+5 MIN". There
  is no word on them to match.
- The proof shot button shows `Proof shot +` before a photo and `Proof shot ✓` after. Its name is
  "Proof shot", the visible words without the symbol, and the check mark is reported as a selected
  state.
- Icon-only buttons, like settings and back, keep their spoken names.

## Testing it

The tests render each screen in each language and find the button by role and name, the way assistive
tech sees it. For the chips, the test also checks that the same text is on screen:

```tsx
it.each(QUICK_CHIP_CASES)('voice control (%s): log quick chips show and speak the exact same label', async (locale, labels) => {
  // Arrange / Act
  await renderScreen(<Log />, locale);

  // Assert
  for (const label of labels) {
    expect(screen.getByText(label)).toBeOnTheScreen();
    expect(button(label, { selected: label === labels[3] })).toBeOnTheScreen();
  }
});
```

For the log button, the test finds the visible `+ 기록` text and a button named `기록 추가`, on both
screens where it appears. For the Z button, it matches the name against `/^Z 정산, /`, so the letter has
to come first.

These tests pin the pairs I fixed. They don't check the rule in general. A new button with a label that
starts with a different word would pass, unless I write a test for it too.

## A related check

I also keep a small ESLint 9 rule, `eslint-plugin-pressable-a11y`, open source on my
[GitHub](https://github.com/chang-won-choi). It checks one thing: every `Pressable` or `Touchable` sets
`accessibilityRole` or `role`, or opts out with `accessible={false}`. It doesn't look at labels or
visible text. It would not have caught any of the bugs in this post, because every one of these buttons
already had a role.

Could a lint rule check label in name? Not well, in this app. Most labels are `t('someKey')`, and the
text behind the key depends on the language. A rule would have to read the message files and compare
three languages. For now, a written list of every mismatch and the screen tests are the check.

## What I haven't checked

The tests read the accessibility tree. They don't prove that Voice Control hears "Tap 120 min" or
"Tap Z" the way I expect, in each language. That needs a phone with Voice Control on and a person saying
the commands. Until then, I know the names are right. I don't yet know that every command works.

## A short checklist

- For each control with visible text, read the text out loud. Is it the start of the accessible name?
- If you don't need a separate label, don't set one. Let the visible text be the name.
- When the name must say more, put the visible words first and the extra context after.
- Build the visible text and the name from the same message, with a placeholder for numbers.
- Check every language, not only the one you write in.
- Keep spoken names on symbol-only and icon-only buttons.
- Report selected or busy as state, not as a symbol in the name.
- Then say the commands to a real phone.
