---
title: "What three lint rules found in 13 open-source React Native apps"
date: 2026-12-23
draft: true
tags: [react-native, accessibility, eslint, open-source]
summary: "Three ESLint rules for React Native buttons, run on 13 open-source apps. An AI read 453 of the 1,577 reports. The patterns that came up most, and where the rules were wrong."
---

# What three lint rules found in 13 open-source React Native apps

Here is a button with only an icon in it:

```jsx
<Pressable onPress={playNext}>
  <NextIcon />
</Pressable>
```

This code gives a screen reader very little. There is no text and no label. Nothing says it is a button either, because React Native does not give a `Pressable` or a `TouchableOpacity` a role. Two props fill the gap:

```jsx
<Pressable
  accessibilityRole="button"
  accessibilityLabel="Next track"
  onPress={playNext}
>
  <NextIcon />
</Pressable>
```

I maintain a small ESLint plugin, [eslint-plugin-pressable-a11y](https://github.com/chang-won-choi/eslint-plugin-pressable-a11y), that looks for this kind of gap. I wanted to know what it reports in real apps, and how often it is wrong. So I had Claude, an AI assistant, run version 0.3.1 on 13 open-source apps and compare the reports with the source code.

The rules made 1,577 reports. **Claude read 453 of them. No person has checked its verdicts.** The other 1,124 were not read, and 28 of the 453 stayed unclear. Nobody ran these apps or tried them with VoiceOver or TalkBack for this post. So the findings are about code, and a device may behave differently.

## How this was done

The plugin looks at `Pressable` and the `Touchable` components. It has three rules:

- `pressable-role`: every pressable has a role, such as button or link, unless it is hidden from screen readers or marked `accessible={false}`.
- `pressable-name`: a pressable has a label when there are no words inside it, only an icon, an image or nothing at all.
- `no-nested-pressables`: no pressable sits inside another one, or inside a view marked `accessible`. This one is about iOS only.

Some limits of the rules matter for the numbers. The rules stay silent when they can't tell, for example when props are spread. They don't look inside an app's own button component unless you list it in the options. And a missing prop in a list row counts once, however many rows the screen shows.

The rules ran with the recommended settings on the `.js`, `.jsx` and `.tsx` files in each repository, 13,037 in all. Tests, mocks, stories, end-to-end test folders and build output were left out by their paths. Comments that turn lint rules off were ignored. Two more projects were looked at and left out: jellyfin-ios, which had 41 files and no reports, and podverse-rn, whose last commit was in April 2025.

Claude read the reports like this:

- **Roles:** up to 25 per app, spread evenly over the list. In tlon-apps the 25 came from 99 of its 143 role reports. The other 44 turned up later, when a mistake in the first count was fixed, and they are not in the sample.
- **Names:** the first 25 per app, in file order. That was all of them except in three apps.
- **Nested:** all of them.

This is not a random sample, so the shares below don't hold for the reports that were not read.

| Rule | Reports | Read by the AI | It said right | It said wrong | Unclear | Not read |
|---|---|---|---|---|---|---|
| `pressable-role` | 1,252 | 255 | 240 | 0 | 15 | 997 |
| `pressable-name` | 287 | 160 | 147 | 1 | 12 | 127 |
| `no-nested-pressables` | 38 | 38 | 37 | 0 | 1 | 0 |
| Total | 1,577 | 453 | 424 | 1 | 28 | 1,124 |

"Right" means that, in Claude's reading, the code at that line has the gap the rule describes. It doesn't mean that anyone saw a problem on a phone. It also includes 17 role reports on backdrops, where adding a role is usually not the best fix. If you count those as false alarms, 223 of the 255 are right.

Half of the unclear ones are buttons on test and development screens. The rest are mostly focus guards, containers, and pressables with no press handler.

The numbers don't say which app is better, so I'm not listing them per app. An app that wraps its buttons in its own component gets few reports, whether or not that component is right. In the next section I don't link to the apps' code, because no person has checked those reports. The examples there are made up.

## The patterns

The counts here are only from the reports that Claude read and called right.

**A control with no role.** This is the most common one: 223 of the 240 role reports. In 21 of them the code already had a label, and only the role was missing. In 33 both were missing.

**An icon with no label.** Of the 147 name reports, 126 are on a pressable with only an icon. In 22 of them, across 8 apps, the icon is a cross that closes, clears or removes something. Playback and volume buttons came up 12 times, in 2 apps.

The rules accept `role` and `aria-label` too. Use `role` only on a `Pressable`, though. In the React Native source I checked (0.89.1), the `Touchable` components don't pass it on, and the rule doesn't warn about that.

**A backdrop that closes a sheet.** The dimmed area behind a sheet is often a pressable with no words in it. It showed up in 17 role reports and 13 name reports. Some backdrops got both, so that is 21 backdrops in all.

If the sheet has its own close button, the backdrop can be hidden from screen readers. It should sit next to the sheet, not around it:

```jsx
<View accessibilityViewIsModal style={StyleSheet.absoluteFill}>
  <Pressable aria-hidden onPress={close} style={StyleSheet.absoluteFill} />
  <View style={styles.sheet}>
    <Pressable accessibilityRole="button" onPress={close}>
      <Text>Close</Text>
    </Pressable>
    {children}
  </View>
</View>
```

`aria-hidden` covers both platforms. In the source, React Native turns it into `accessibilityElementsHidden` on iOS and `importantForAccessibility="no-hide-descendants"` on Android. It hides everything inside as well, so never put it on something that holds the sheet. `accessible={false}` also satisfies the rules, but it is not enough on Android. A `Pressable` stays clickable there, so TalkBack may still stop on it.

The screen behind the sheet needs hiding too. [`accessibilityViewIsModal`](https://reactnative.dev/docs/accessibility#accessibilityviewismodal-ios) is for iOS only, and it hides only the siblings of the view it is on. That is why it is on the outer view here, which should be next to the screen and not inside it. On Android, put `importantForAccessibility="no-hide-descendants"` on the view that holds the screen behind, while the sheet is open. This is for a sheet drawn in the same view tree as the screen. I didn't look at React Native's own `Modal`.

If the backdrop is the only way to close the sheet, don't hide it. Give it a role and a label such as "Close".

**A button inside a button.** React Native makes each pressable one accessibility element by default, and [its docs](https://reactnative.dev/docs/accessibility#accessible) say that VoiceOver doesn't allow nested ones. On Android, they say, TalkBack may focus the parent instead. Of the 37 nested reports, 18 are a small control inside a card, row or bar that can be pressed too:

```jsx
<Pressable accessibilityRole="button" onPress={openRecipe}>
  <Text>Tomato soup</Text>
  <Pressable
    accessibilityRole="button"
    accessibilityLabel="Save recipe"
    onPress={saveRecipe}
  >
    <HeartIcon />
  </Pressable>
</Pressable>
```

Going by those docs, VoiceOver may not reach the save button. There are two ways to fix it. One is to put the two pressables side by side inside a plain `View`. The other keeps the row as it is and offers "Save recipe" on the outer pressable, with [`accessibilityActions` and `onAccessibilityAction`](https://reactnative.dev/docs/accessibility#accessibility-actions). The docs describe them for both platforms.

The other 19 sit inside a wrapper that only catches taps, for example a backdrop drawn around the whole sheet. The better fix is the layout above, with the backdrop next to the sheet. If the wrapper has to stay, `accessible={false}` on it stops iOS from treating it and everything inside as one element. On Android it stays clickable, unless you add `focusable={false}`.

I took this advice from the React Native docs and source code. I have not tried these examples on a device, so check them with VoiceOver and TalkBack before you rely on them.

## Where the rules were wrong

Among the reports it read, Claude found four wrong ones. Three of them came up with the version before this one and are fixed in 0.3.1, so they are not in the table. I link to the code here because the mistake was in my rules, not in the apps.

**A part of an app's own component.** The role rule saw [`<OptionRow.Pressable>`](https://github.com/Expensify/App/blob/98fcb28ed728ab2100bc5a4c770febbfce62c12b/src/components/LHNOptionsList/OptionRowLHN/OptionRowLHN.tsx#L38) in Expensify and asked for a role. That component sets its own role. The rule now leaves such parts alone.

**An app's own `Pressable`.** The nested rule assumed that anything called `Pressable` is React Native's. In tlon-apps it is [a plain view with a press handler](https://github.com/tloncorp/tlon-apps/blob/8d9d2698522eed440c7199f16a3131d328ecafb1/packages/ui/src/components/Pressable.tsx), so the reason for the rule doesn't apply. That caused two wrong reports. The rule now skips an outer `Pressable` that isn't imported from React Native or `react-native-gesture-handler`. This has a cost: a report in another app, which Claude had read as right, went away too.

**A label or a role added from outside.** This one is not fixed. A parent can add both to its child when the app runs. Shortened, the code in tlon-apps looks like this:

```jsx
<ComposerAction label="Remove attachment" onPress={remove}>
  <Pressable>
    <Icon type="Close" />
  </Pressable>
</ComposerAction>
```

On iOS and Android, [`ComposerAction`](https://github.com/tloncorp/tlon-apps/blob/8d9d2698522eed440c7199f16a3131d328ecafb1/packages/app/ui/components/MessageInput/ComposerAction.tsx#L26) uses `cloneElement` to give the `Pressable` a label and a role. The rules read one file at a time, so they don't see that. The name report on this `Pressable` is the wrong one in the table. The role rule is wrong about it too, and about [a second place](https://github.com/tloncorp/tlon-apps/blob/8d9d2698522eed440c7199f16a3131d328ecafb1/packages/app/ui/components/MessageInput/ComposerModelTrigger.tsx#L54) that uses the same parent. Those two role reports are not in the sample, so the table counts them as not read. If your code does this, turn the rule off for that line.

There is one more known case, from the plugin's docs. The nested rule doesn't understand `Platform.OS`, so it reports a pressable that is only drawn on the web.

There may be more wrong reports among the ones that were not read.

## What lint can't see

- Whether a label is right. `accessibilityLabel="Button"` passes.
- Whether the role is the right one, or whether a toggle says that it is on.
- Problems inside an app's own components, unless you list them in the rule's options.
- What was missed. Only reports were read, so I can't say how many real problems the rules didn't report.
- What a screen reader says. For that you need a phone with VoiceOver or TalkBack turned on.

If you want to check your own app, the icon buttons that close something are a good place to start. Then turn on the screen reader and try to close every sheet.

## The apps

These are the commits that were linted: [artsy/eigen](https://github.com/artsy/eigen/tree/40f55ff4f0fbe1f7270660c36d75646bd8f1b5ae), [bluesky-social/social-app](https://github.com/bluesky-social/social-app/tree/aeda0446c1432be21d2fa3443fd268b05fe0babf), [BlueWallet](https://github.com/BlueWallet/BlueWallet/tree/f6216f99f222deae10d4ede01a4e15b6a4cd8dd8), [Expensify/App](https://github.com/Expensify/App/tree/98fcb28ed728ab2100bc5a4c770febbfce62c12b), [LNReader](https://github.com/lnreader/lnreader/tree/588045494b572e938ad25b6d186f161b5e39f6de), [mattermost-mobile](https://github.com/mattermost/mattermost-mobile/tree/0c1c7f3102c7a8be1d50f1de289d14efb6ae353c), [Notesnook](https://github.com/streetwriters/notesnook/tree/193d9549f2df3d1a05d803c7d1e4c6724bf3cb60), [PocketPal AI](https://github.com/a-ghorbani/pocketpal-ai/tree/ae0e943826e4fb50248a78fab2707c66bf660ac5), [Rainbow](https://github.com/rainbow-me/rainbow/tree/15d81a078e5fd1b657035377b75171a429acfe1c), [Rocket.Chat.ReactNative](https://github.com/RocketChat/Rocket.Chat.ReactNative/tree/1d3e563c03bb2b0d1483b87281130e40c4eb467a), [Streamyfin](https://github.com/streamyfin/streamyfin/tree/2996f27d029cba7a0d34643ae1a9be335b7ca235), [tlon-apps](https://github.com/tloncorp/tlon-apps/tree/8d9d2698522eed440c7199f16a3131d328ecafb1), [ZEUS](https://github.com/ZeusLN/zeus/tree/da21b77cc6139a2f9f15d350839526205837516e).
