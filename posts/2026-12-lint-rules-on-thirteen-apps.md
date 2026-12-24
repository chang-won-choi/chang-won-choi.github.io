---
title: "What three lint rules found in 13 open-source React Native apps"
date: 2026-12-23
draft: true
tags: [react-native, accessibility, eslint, open-source]
summary: "Three ESLint rules for React Native buttons, run on 13 open-source apps: the patterns that came up most, and where the rules were wrong."
---

# What three lint rules found in 13 open-source React Native apps

Picture a row of playback buttons: previous, play, stop, next. On screen, the icons explain everything. In code, each one can look like this:

```jsx
<TouchableOpacity onPress={playNext}>
  <NextIcon />
</TouchableOpacity>
```

A screen reader has very little to work with here. There is no text to read and no label. Nothing says it is a button either, because React Native does not give a `TouchableOpacity` or a `Pressable` a role. With both added, the same button is clear:

```jsx
<TouchableOpacity
  accessibilityRole="button"
  accessibilityLabel="Next track"
  onPress={playNext}
>
  <NextIcon />
</TouchableOpacity>
```

I maintain a small ESLint plugin, [eslint-plugin-pressable-a11y](https://github.com/chang-won-choi/eslint-plugin-pressable-a11y), that looks for this kind of gap. I wanted to know what it finds in real apps, and how often it is wrong. So it was run on 13 open-source ones.

## How this was done

The plugin has three rules:

- `pressable-role`: every pressable has a role, such as button or link.
- `pressable-name`: a pressable with only an icon or an image inside has a label.
- `no-nested-pressables`: no pressable sits inside another one.

Claude, an AI assistant, ran the rules and read the reports against the source code. **No person has checked its verdicts, and nobody ran these apps or listened to them with VoiceOver or TalkBack for this post.** The findings are about code, and a device may behave differently.

Three of the rules' limits matter for the numbers. The rules stay silent when they can't tell, for example when props are spread. They don't look inside an app's own button component. And one missing prop in a list row counts once, however many rows the screen shows.

Not every report was read. For roles and names it was up to 25 per app: the first 25 for names, and 25 spread over the list for roles. All the nested ones were read. That is not a random sample, so please don't stretch the shares to every report.

| Rule | Reports | Read | Right | Wrong | Unclear |
|---|---|---|---|---|---|
| `pressable-role` | 1,253 | 256 | 240 | 1 | 15 |
| `pressable-name` | 286 | 159 | 146 | 1 | 12 |
| `no-nested-pressables` | 41 | 41 | 38 | 2 | 1 |

"Unclear" is mostly test screens, focus helpers, and pressables with no press handler.

These are apps that people build in the open, and that is the only reason anyone can check them. Almost all of them already set roles and labels in places. I'm not listing counts per app, because they would mostly show how each project organizes its buttons.

## The patterns

**A control with no role.** This is the most common one: 223 of the 240 correct role reports. Often the text inside gives it a name, so a screen reader can read "Save" but isn't told that it is a button. In 21 of the 223, someone had already written a label and only the role was missing.

**An icon with no label.** Of the 146 correct name reports, 126 are a lone icon. The cross that closes, clears or removes something came up 22 times, in 8 apps. Playback and volume buttons came up 12 times. [One row of playback buttons](https://github.com/streamyfin/streamyfin/blob/2996f27d029cba7a0d34643ae1a9be335b7ca235/app/%28auth%29/%28tabs%29/%28more%29/sessions/index.tsx#L253-L350) shows how easy this is to miss, since the icons are so familiar to the eye.

**A backdrop that closes a sheet.** The dimmed area behind a sheet is often a pressable with nothing inside. It showed up in 17 of the correct role reports and 12 of the name reports. "Button" is usually the wrong fix here. If the sheet has its own close button, the backdrop can be hidden:

```jsx
<Pressable accessible={false} onPress={close} style={styles.backdrop} />
```

On Android, check this on a device. A view that handles taps can still take focus there.

**A button inside a button.** React Native makes each pressable one accessibility element, and [its docs](https://reactnative.dev/docs/accessibility) say VoiceOver does not support nested ones. Half of the 38 correct reports are a small control inside a card, row or bar that can be pressed too:

```jsx
<Pressable accessibilityRole="button" onPress={openCall}>
  <Text>Call with Sam</Text>
  <Pressable
    accessibilityRole="button"
    accessibilityLabel="Leave call"
    onPress={leave}
  >
    <HangUpIcon />
  </Pressable>
</Pressable>
```

By those docs, a VoiceOver user can open the call from here but can't leave it. [This call bar](https://github.com/mattermost/mattermost-mobile/blob/0c1c7f3102c7a8be1d50f1de289d14efb6ae353c/app/products/calls/components/current_call_bar/current_call_bar.tsx#L217) has that shape. The fix is to put the two side by side, inside a plain `View`.

The other half have a wrapper that only catches taps, such as a backdrop drawn around the whole sheet. Nobody thinks of that wrapper as a button, but it can hide everything in the sheet. `accessible={false}` on the wrapper is enough for VoiceOver.

## Where the rules were wrong

Four of the 456 reports that were read were wrong. Three led to changes in version 0.3.1.

**A part of an app's own component.** The role rule saw [`<OptionRow.Pressable>`](https://github.com/Expensify/App/blob/98fcb28ed728ab2100bc5a4c770febbfce62c12b/src/components/LHNOptionsList/OptionRowLHN/OptionRowLHN.tsx#L38) and asked for a role. That component sets its own role. The rule now leaves such parts alone.

**An app's own `Pressable`.** The nested rule assumed that anything called `Pressable` is React Native's. In one app it is [a plain view with a press handler](https://github.com/tloncorp/tlon-apps/blob/8d9d2698522eed440c7199f16a3131d328ecafb1/packages/ui/src/components/Pressable.tsx), so the reason for the rule doesn't apply. That caused two wrong reports. The rule now skips an outer `Pressable` that comes from the app's own files. This has a cost: one correct report in another app went away too.

**A label added from outside.** This one is not fixed. A parent can add the label to its child when the app runs:

```jsx
<ToolbarAction label="Remove attachment" onPress={remove}>
  <Pressable accessibilityRole="button">
    <CloseIcon />
  </Pressable>
</ToolbarAction>
```

[The parent](https://github.com/tloncorp/tlon-apps/blob/8d9d2698522eed440c7199f16a3131d328ecafb1/packages/app/ui/components/MessageInput/ComposerAction.tsx#L26) uses `cloneElement`, and the rule reads one file at a time. It still reports the child. Turn the rule off for that line.

## What lint can't see

- Whether a label is right. `accessibilityLabel="Button"` passes.
- Whether the role is the right one, or whether a toggle says that it is on.
- Problems inside an app's own components, unless you list them in the rule's options.
- What was missed. Only the reports were read, so I can't say how many real problems the rules walked past.
- How any of it sounds. For that you need a phone with VoiceOver or TalkBack turned on.

If you want to start somewhere in your own app, search for the close icon. Then turn the screen reader on and try to leave every sheet you can open.

## The apps

Linted at these commits, tests and stories left out: [artsy/eigen](https://github.com/artsy/eigen/tree/40f55ff4f0fbe1f7270660c36d75646bd8f1b5ae), [bluesky-social/social-app](https://github.com/bluesky-social/social-app/tree/aeda0446c1432be21d2fa3443fd268b05fe0babf), [BlueWallet](https://github.com/BlueWallet/BlueWallet/tree/f6216f99f222deae10d4ede01a4e15b6a4cd8dd8), [Expensify/App](https://github.com/Expensify/App/tree/98fcb28ed728ab2100bc5a4c770febbfce62c12b), [LNReader](https://github.com/lnreader/lnreader/tree/588045494b572e938ad25b6d186f161b5e39f6de), [mattermost-mobile](https://github.com/mattermost/mattermost-mobile/tree/0c1c7f3102c7a8be1d50f1de289d14efb6ae353c), [Notesnook](https://github.com/streetwriters/notesnook/tree/193d9549f2df3d1a05d803c7d1e4c6724bf3cb60), [PocketPal AI](https://github.com/a-ghorbani/pocketpal-ai/tree/ae0e943826e4fb50248a78fab2707c66bf660ac5), [Rainbow](https://github.com/rainbow-me/rainbow/tree/15d81a078e5fd1b657035377b75171a429acfe1c), [Rocket.Chat.ReactNative](https://github.com/RocketChat/Rocket.Chat.ReactNative/tree/1d3e563c03bb2b0d1483b87281130e40c4eb467a), [Streamyfin](https://github.com/streamyfin/streamyfin/tree/2996f27d029cba7a0d34643ae1a9be335b7ca235), [tlon-apps](https://github.com/tloncorp/tlon-apps/tree/8d9d2698522eed440c7199f16a3131d328ecafb1), [ZEUS](https://github.com/ZeusLN/zeus/tree/da21b77cc6139a2f9f15d350839526205837516e). The table shows version 0.3.0, before the fixes above.
