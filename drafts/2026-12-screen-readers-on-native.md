---
title: "Every button says three things: screen readers in a React Native app"
date: 2026-12-08
draft: true
unlisted: true
tags: [react-native, expo, accessibility, testing, eslint]
notes_for_the_owner: >
  Not published. Lives in drafts/, outside site/, so `npm run deploy` never copies it. Companion to
  "Accessibility as a test, not a checklist" (the web apps); this one is the native app. Everything
  here was checked in tests and on simulators only: listen with VoiceOver and TalkBack on a real phone
  before publishing, and soften any claim that doesn't survive that. No links to the apps until they
  are public (G6).
---

# Every button says three things

The web apps had axe-core. Every screen, both languages, zero violations, or the build fails. The
receipt app is React Native, and there is no axe for a native view tree. So when I added a video
button to the print screen, nothing told me that VoiceOver would read it as "Clip" and stop there.
Not "Clip, button". Just a word floating in the middle of the screen.

That one button led to a sweep of the whole app, and the sweep led to a lint rule.

## Name, role, state

A screen reader needs three things from anything you can tap:

- **A name.** What it is called, read aloud.
- **A role.** What kind of thing it is. "Button" is what tells someone it does something.
- **A state.** Whether it is selected, busy, off.

In React Native the name usually comes free: the text inside a `Pressable` becomes its label. The
role never does. A `Pressable` is a view with a touch handler; unless you pass
`accessibilityRole="button"`, it is announced as plain text. The state never comes free either.

Searching for pressables without a role turned up two dozen across seven files: the print
screen's actions, the home screen's header icons and label chips, the manual log screen's steppers and
presets, the receipt list, settings, the back button. Most were fixed by adding one prop. The
interesting ones were the names and the states.

## Names that read badly

Visible labels are written for eyes. Three of mine didn't survive being read out:

- The photo action showed "Proof shot +" before a photo was added and "Proof shot ✓" after. Read
  aloud, that's "Proof shot plus" and "Proof shot check mark". It now has a spoken name without the
  symbol, and the check mark became a state: `selected`.
- The log screen's steppers were labelled "+5" and "−5". Five what? They now say "+5 MIN".
- The receipt list has a Z-report link at the top and a small "Z" beside each day. Once the small ones
  had a role, a screen reader user would hear several "Z-REPORT, button" in a row with no way to tell
  them apart. Each day's now says its day: "Z-REPORT, Yesterday".

## States that only existed as colour

Chips that pick a label or a session length showed the picked one in a darker fill. Settings segments
did the same. To a screen reader they were all identical. Each now passes
`accessibilityState={{ selected }}`.

The video button was the subtler case. Making the clip takes a few seconds, and the button shows a
percentage while it works. Pressing it again does nothing. Without `busy: true`, a screen reader user
taps, hears nothing new, and taps again.

## Testing it

The tests query the way a screen reader looks:

```tsx
expect(screen.getByRole('button', { name: 'Proof shot', selected: false })).toBeOnTheScreen();
```

If the role, the name or the state is wrong, the query finds nothing. A new test file walks every
main screen this way, and the print screen got three more.

One test hung. I wanted to check that the clip button reports `busy` while the clip is being made, so
I held the encoder open and awaited the press. But the testing library's async `press` waits for the
handler's promise, which was waiting for the encoder, which was waiting for the test. The fix is to
start the press, check the state while it is in flight, then let the encoder finish:

```tsx
const pressing = fireEvent.press(screen.getByRole('button', { name: 'Clip' }));
await waitFor(() => expect(encodeAsync).toHaveBeenCalled());
expect(screen.getByRole('button', { name: /^Clip/, busy: true })).toBeOnTheScreen();
finish();
await pressing;
```

## Keeping it fixed

A sweep fixes today. The next screen I write will have the same gap unless something catches it.

There is an ESLint plugin for React Native accessibility, but its peer range stops at ESLint 8, and
the apps run 9. The check I needed is small: if an element is a `Pressable` or one of the `Touchable`
components, it must have `accessibilityRole` or `role`. It is allowed to opt out with
`accessible={false}` (a backdrop that closes a sheet is not a button). A spread of props might carry
the role, so it gets the benefit of the doubt. That is about seventy lines of rule and twenty test
cases, in the studio's shared packages, copied into each app the same way as the other shared code.

Two practical snags:

- The rule was meant to live in each app's lint config, but a guard in my own setup refuses edits to
  lint config files, to stop anyone weakening them. It refused this one too. Rather than work around
  my own guard, the rule runs from a test instead. Same check, different place.
- ESLint wouldn't run inside the Expo test environment, which installs some globals lazily. Running
  it in a child process from the test fixed that.

The rule found two more pressables on a developer-only screen. In the photo app it found nothing; that
app had been written with roles from the start. Now both apps fail their tests if a button without a
role ever comes back.

## What the rule can't see

The rule knows whether a role is there. It can't know whether a chip should report `selected`, or
whether a three-second action should report `busy`. Those stay in the screen tests.

And none of it replaces listening. Tests check that the tree says the right things. Only a phone with
VoiceOver on tells you whether the order makes sense, whether the names are too long, whether the
busy state is announced at a useful moment. That pass is still ahead of me.
