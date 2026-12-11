---
title: "Label in name when words have no spaces"
date: 2026-12-08
draft: false
tags: [react-native, accessibility, testing, i18n]
summary: "A check that the accessible name starts with the visible text has to know where a word ends. In Japanese, Chinese and Korean, a space doesn't tell you."
---

# Label in name when words have no spaces

The last post was about Voice Control. You look at the screen and say "Tap Log", and the phone taps the
control whose accessible name matches. WCAG 2.5.3, Label in Name, asks that the name contain the visible
text. The W3C's guidance recommends that it start with it. Since then, that rule has become a shared
check in my studio repo, `label-in-name`. An app copies it in and runs it over the screens its tests
render.

Its first version only worked for languages that put spaces between words. This post is about how that
broke in Japanese, my first workaround, and the change that replaced it.

## Where a word ends

"Start with" needs care even in English. A button that shows `Edit` and is named `Editor` should fail:
same four letters, but "Edit" is not the name's first word. So the check compared whole words, by adding
a space to the end of both strings and testing the prefix:

```ts
// Whole words only: "Editor" does not start with "Edit".
if (shown && !`${said} `.startsWith(`${shown} `)) problems.push({ kind: 'notStartingWithVisible', role, name, visibleText: visibleText.trim() })
```

`said` and `shown` are the name and the visible text reduced to what a person would say: letters and
numbers, lower case, with everything else turned into spaces. `Save draft` passes for a visible `Save`.
`Saved items` does not.

That trick treats the space as the end of a word. In English that is close enough. In Japanese, Chinese
and Korean it is wrong:

- **Japanese** writes no spaces between words. A particle like を (marking the object) sits right
  against the noun before it: `記録を追加` is "add a record", with no gap after 記録.
- **Chinese** writes no spaces at all. `保存草稿` is "save draft", four characters in a row.
- **Korean** uses spaces, but particles and verb endings join the word they belong to. `저장하기` is
  저장 ("save") plus an ending. `기록을 추가` has the particle 을 glued to 기록.

To the old check, each of those runs was one long word. A button that showed `저장` and was named
`저장하기` failed, although a Korean reader sees the visible word plus an ending.

## The workaround I used first

Ticktape, my focus timer, has a small `+ 記録` button in the home screen header in Japanese. Its name was
`記録を追加`. The shared check flagged it.

My first fix was to change the copy, not the check. The label became `記録 を追加`, with a space no
Japanese writer would put there, and a comment in the message file explaining why. The comment said
speech would read it unchanged, and the test went green.

That was the wrong way round. The test was meant to protect people who speak to the phone, and instead
it was bending Japanese text to fit a rule written for English. Every app that copied the check would
need the same odd space in its Japanese, Chinese and Korean labels.

## The change

Commit `81237c9` in the studio repo changed the rule. A plain prefix now counts when either side of the
join is Han, Hiragana, Katakana or Hangul. Latin letters and digits on both sides still need a whole
word.

```ts
const UNSPACED = '[\\p{scx=Han}\\p{scx=Hiragana}\\p{scx=Katakana}\\p{scx=Hangul}]'
const ENDS_UNSPACED = new RegExp(`${UNSPACED}$`, 'u')
const STARTS_UNSPACED = new RegExp(`^${UNSPACED}`, 'u')

function startsWithWords(said: string, shown: string): boolean {
  if (!said.startsWith(shown)) return false
  const rest = said.slice(shown.length)
  return rest === '' || rest.startsWith(' ') || STARTS_UNSPACED.test(rest) || ENDS_UNSPACED.test(shown)
}
```

A word ends in one of four places: at the end of the name, at a space, where the rest of the name starts
with one of these scripts, or where the visible text ends with one.

The classes use `scx`, Unicode's Script_Extensions property, rather than plain Script. The long vowel
mark `ー` is shared by Hiragana and Katakana, so its plain Script is "Common", and a button showing
`コピー` ("copy") would end in a character the rule ignores. With Script_Extensions, it counts.

The tests list what passes and what fails, in all three languages:

| Visible | Name | Result |
|---|---|---|
| `記録` | `記録を追加` | passes |
| `コピー` | `コピー3件` | passes |
| `保存` | `保存草稿` | passes |
| `添加` | `添加记录` | passes |
| `저장` | `저장하기` | passes |
| `기록` | `기록을 추가` | passes |
| `記録` | `追加記録` | fails: the visible word comes last |
| `保存` | `草稿保存` | fails: the visible word comes last |
| `저장` | `임시 저장` | fails: the visible word comes second |
| `Save` | `Saved items` | fails, as before |

The old workaround, `記録 を追加`, still passes, so syncing the new check broke nothing. Ticktape's
commit `78fc123` then synced it and put the label back to `記録を追加`.

None of my apps ship in Chinese. The Chinese rows are only test cases: the rule gives the expected answer
for those strings, but no Chinese screen has been through it.

## What a speaker says

For the Japanese button, the person sees `+ 記録`. They don't say the plus sign. They say the word,
記録, inside whatever command form Voice Control uses in Japanese. Japanese puts the verb last, so the
command is shaped like "記録をタップ" rather than "Tap 記録". That is the same particle を again, joined
to the same word, this time in speech.

In Korean the person sees `+ 기록` and says 기록. The name is `기록 추가`, which passed even under the old
rule because of the space.

## What the rule gets wrong

The rule has no dictionary. It knows where scripts change, not where words end. So it lets through
names whose first word only begins with the visible text. A button showing `저장` and named
`저장소 열기` ("open storage") passes, although 저장소 is a different word from 저장. The package README
says so and asks you to check those by reading.

The second limit is a choice about mixed scripts. `QR` shown on a button named `QR코드 인쇄` ("print the
QR code") passes, because Korean, and Japanese in `QRコードを読む`, join words straight onto Latin
abbreviations, and a speaker says "QR" as a word of its own. But that is only true because Hangul is on
the other side of the join. `Wi` shown on a button named `WiFi 설정` still fails, because the next
letter is Latin. `10` shown on `100개` still fails, because the next character is a digit. I think the
line is in the right place, but it's a judgment, and the tests pin it rather than prove it.

The check is also stricter than WCAG in one direction. 2.5.3 asks only that the name contain the visible
text. `임시 저장` ("save temporarily") shown as `저장` meets that, and the check still reports it, because
it follows the recommendation to put the visible text first.

## What still needs a phone

Everything above is about names in the accessibility tree, not how Voice Control hears them. I haven't
yet tried any of this on a real phone with Voice Control in Japanese or Korean. The questions I want
answered:

- What does the Japanese command actually sound like, and does saying 記録 in it activate a button
  named `記録を追加`, with no space after the word?
- Does saying 저장 activate a button named `저장하기`?
- Does Voice Control match a name in two scripts, like `QR코드 인쇄`, when someone says only "QR"?
- How does it hear a bare number joined to a counter, like `3개 선택`?
- Does Android Voice Access behave the same way?

If the phone disagrees with the rule, the rule changes. Until then, the check tells me the names have the
shape WCAG asks for. It doesn't tell me the commands work.

## A short checklist

- If your check splits on spaces, try it on a Japanese, Chinese and Korean label before trusting it.
- Don't change the copy to please a test. Change the test.
- Use Script_Extensions, not Script, when you match by script, so shared marks like `ー` count.
- Write down what the rule can't know, such as where a Korean word ends.
- Then say the commands to a phone in each language.
