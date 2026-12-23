---
title: "What a small lint rule found in six React Native projects"
date: 2026-12-23
draft: true
tags: [react-native, accessibility, eslint, open-source]
summary: "I ran my ESLint rule for missing button roles on five open-source apps and one component library, then checked 83 of the reports against the source."
notes_for_the_owner: >
  Claude ran the comparison and sorted the 83 reports, and the text says so. If you go through them yourself first,
  you can change that wording. Remove this note when you set draft to false.
  tests/content.test.mjs allows links only to your own profiles, so the links to exact lines fail it once this is
  published. Decide whether to allow github.com links to code.
---

# What a small lint rule found in six React Native projects

This is a sign-in button from [Jitsi Meet](https://github.com/jitsi/jitsi-meet/blob/1990e3535d79ad3d246db0837dfdb5cb50c2c08c/react/features/google-api/components/GoogleSignInButton.native.tsx#L69):

```jsx
<TouchableOpacity
    onPress = { onClick }
    style = { styles.signInButton as ViewStyle } >
    <Image
        resizeMode = { 'contain' }
        source = { GOOGLE_BRAND_IMAGE }
        style = { styles.signInImage as ImageStyle } />
</TouchableOpacity>
```

It looks like a button because the image is a picture of one. Nothing in the code tells a screen reader that. React Native does not give a `TouchableOpacity` or a `Pressable` a role, so the developer has to add `accessibilityRole="button"`. This one also has no label, because the words are inside the image.

It is an easy prop to forget. I forgot it [in my own app](../screen-readers-on-native/), and wrote an ESLint rule so I would stop. The rule grew out of my own code, so I ran it on six public projects to see what it finds and where it is wrong.

## What the rule checks

[eslint-plugin-pressable-a11y](https://github.com/chang-won-choi/eslint-plugin-pressable-a11y) has one rule. It looks at `Pressable`, `TouchableOpacity`, `TouchableHighlight`, `TouchableWithoutFeedback` and `TouchableNativeFeedback`, and reports any that have neither `accessibilityRole` nor `role`. It skips elements marked `accessible={false}`, and elements with spread props, since the spread may carry the role.

Version 0.1.0 is on npm. Version 0.2.0 is not released yet. Its results below come from my local copy.

## How I ran it

I took a shallow clone of each project on 23 December 2026. Five are apps. React Native Paper is a component library with an example app.

| Project | Commit | Files linted |
|---|---|---|
| Bluesky | [140d157345](https://github.com/bluesky-social/social-app/tree/140d157345c716568df88195a1ca086d4de05570) | 1,422 |
| Jitsi Meet | [1990e3535d](https://github.com/jitsi/jitsi-meet/tree/1990e3535d79ad3d246db0837dfdb5cb50c2c08c) | 868 |
| Joplin | [71ab522f76](https://github.com/laurent22/joplin/tree/71ab522f76579dcecad10b80cfec904d37e1e014) | 696 |
| Mattermost | [2b393855ad](https://github.com/mattermost/mattermost-mobile/tree/2b393855ad03b3ebf1527b0f8431e33a534e98c4) | 1,190 |
| React Native Paper | [746045b62c](https://github.com/callstack/react-native-paper/tree/746045b62c78971ea450dcc9b2eae3c9c08a309d) | 254 |
| Rocket.Chat | [66cefaf5e5](https://github.com/RocketChat/Rocket.Chat.ReactNative/tree/66cefaf5e5c86057b69e266c85cca171ab62155a) | 617 |

I linted every `.js`, `.jsx` and `.tsx` file except tests, mocks and stories, with my own config and with inline `eslint-disable` comments ignored. I did not install or run any project's code.

For comparison I also ran [eslint-plugin-react-native-a11y](https://github.com/FormidableLabs/eslint-plugin-react-native-a11y) 3.5.1, the established plugin. It has 14 rules and checks many things mine does not. The closest one to mine is `has-valid-accessibility-descriptors`.

## Results

"Pressables" counts the five components by name. The last three columns are reports. For the established plugin I left out 40 reports about `TextInput`, which my rule does not look at.

| Project | Pressables | 0.1.0 | 0.2.0 (unreleased) | react-native-a11y |
|---|---|---|---|---|
| Bluesky | 132 | 18 | 19 | 0 |
| Jitsi Meet | 57 | 8 | 8 | 7 |
| Joplin | 20 | 4 | 3 | 4 |
| Mattermost | 243 | 206 | 209 | 203 |
| React Native Paper | 14 | 1 | 0 | 1 |
| Rocket.Chat | 34 | 13 | 13 | 14 |
| Total | 500 | 250 | 252 | 229 |

These numbers do not rank the apps. A project that wraps its buttons in its own component gets few reports whether or not the wrapper is right.

The two plugins agree on 224 elements. The 28 that only mine reports are 4 animated pressables and 24 elements that have a label or an `accessible` prop but no role. The established rule accepts those. Bluesky already uses that plugin, and 18 of the 19 elements I found there have a label. In the other direction, the established plugin reports 5 that mine does not. I come back to two of them below.

## Reading the reports

A report is not the same as a problem, so 83 of the 252 reports from 0.2.0 were checked against the source: all 43 outside Mattermost, and 40 picked at random from Mattermost's 209. I had Claude, an AI model, do that sorting, with a file, line and verdict for each one.

| Project | Checked | Control with no role | Not a control | Unclear |
|---|---|---|---|---|
| Bluesky | 19 | 14 | 5 | 0 |
| Jitsi Meet | 8 | 2 | 4 | 2 |
| Joplin | 3 | 3 | 0 | 0 |
| Mattermost (sample) | 40 | 39 | 1 | 0 |
| Rocket.Chat | 13 | 10 | 2 | 1 |
| Total | 83 | 68 | 12 | 3 |

The 12 false alarms are mostly backdrops, or large containers that react to a tap anywhere on them. A button role would be wrong there. If the element should not be read at all, `accessible={false}` is the better fix, and the rule's message says so. Two of the 12 are markers in [Bluesky's focus trap](https://github.com/bluesky-social/social-app/blob/140d157345c716568df88195a1ca086d4de05570/src/components/FocusScope/index.tsx#L88), which already have a careful label, hint and action.

## Two findings

**One prop in a shared component.** Jitsi Meet's [native button](https://github.com/jitsi/jitsi-meet/blob/1990e3535d79ad3d246db0837dfdb5cb50c2c08c/react/features/base/ui/components/native/Button.tsx#L82) has two paths. Most types use React Native Paper's button, which sets the role by default. The tertiary type draws its own:

```jsx
<TouchableHighlight
    accessibilityLabel = { a11yLabel }
    disabled = { disabled }
    id = { id }
    onPress = { onPress }
```

The label is handled, but the role is missing on this path only. That is hard to see in review because the other path is fine. Adding the role here fixes every tertiary button at once.

**An animated button.** Bluesky's [new messages pill](https://github.com/bluesky-social/social-app/blob/140d157345c716568df88195a1ca086d4de05570/src/components/dms/NewMessagesPill.tsx#L65) is a round button with an arrow icon:

```jsx
const AnimatedPressable = Animated.createAnimatedComponent(Pressable)

<AnimatedPressable
  style={[/* … */]}
  onPress={onPress}
  onPressIn={onPressIn}
  onPressOut={onPressOut}>
  <ArrowDownIcon size="md" style={[t.atoms.text]} />
</AnimatedPressable>
```

It has no role and no label. Version 0.1.0 missed it, and so did the established plugin with its default settings, because both match components by name.

## Where my rule was wrong

Version 0.2.0 changes two things that affect these projects:

- **Hidden backdrops.** 0.1.0 reported pressables that screen readers never reach, such as [Joplin's dropdown backdrop](https://github.com/laurent22/joplin/blob/71ab522f76579dcecad10b80cfec904d37e1e014/packages/app-mobile/components/Dropdown.tsx#L176) and [Paper's tooltip backdrop](https://github.com/callstack/react-native-paper/blob/746045b62c78971ea450dcc9b2eae3c9c08a309d/src/components/Tooltip/RichTooltip.tsx#L367). Both use `aria-hidden`. Those 2 reports are gone.
- **Animated pressables.** 0.2.0 follows `createAnimatedComponent(Pressable)` in the same file. That adds 4 reports, 3 in Mattermost and 1 in Bluesky. All 4 are real.

It still misses things. Rocket.Chat's [send to channel checkbox](https://github.com/RocketChat/Rocket.Chat.ReactNative/blob/66cefaf5e5c86057b69e266c85cca171ab62155a/app/containers/MessageComposer/components/SendThreadToChannel.tsx#L71) uses `Touchable` from `react-native-gesture-handler`. It has no role, and only the icon shows whether it is checked. My rule does not know that component. The established plugin reports it, and also the [tabs](https://github.com/RocketChat/Rocket.Chat.ReactNative/blob/66cefaf5e5c86057b69e266c85cca171ab62155a/app/containers/TabView/index.tsx#L31) built the same way.

Wrappers are the larger gap. When I added Mattermost's `TouchableWithFeedback` to the rule's `components` option, it reported 45 more elements. Rocket.Chat's `Touch` gave 40 more. Those reports have not been checked, so I don't know how many are real.

I also need to correct myself. I wrote earlier that the established plugin's peer range stops at ESLint 8. That is true, but when I installed it on ESLint 9.39.5 with `--legacy-peer-deps`, it gave the same reports as on 8.57.1. If you want broad coverage, start with that plugin. Mine is a stricter check of one prop.

## Limits

- This is about source code only. Nobody ran these apps or listened to them with VoiceOver or TalkBack for this post.
- One pass sorted the reports, and someone else might sort a few differently.
- Counting misses is harder than counting false alarms. I only know the ones I looked for.
- The rule sees that a role exists. It can't tell whether it is the right one.

## Run it yourself

Fetch each project at its commit into one folder, `repos`:

```bash
git init repos/social-app && cd repos/social-app
git remote add origin https://github.com/bluesky-social/social-app.git
git fetch --depth 1 origin 140d157345c716568df88195a1ca086d4de05570
git checkout FETCH_HEAD
```

In a separate folder, `lint`, next to it:

```bash
npm init -y
npm install --ignore-scripts eslint@9.39.5 typescript@5.9.3 \
  @typescript-eslint/parser@8.77.0 eslint-plugin-pressable-a11y@0.1.0
```

```js
// lint/eslint.config.mjs
import parser from '@typescript-eslint/parser'
import plugin from 'eslint-plugin-pressable-a11y'

const PRESSABLE =
  'JSXOpeningElement[name.name=/^(Pressable|Touchable(Opacity|Highlight|WithoutFeedback|NativeFeedback))$/]'

export default [
  { ignores: ['**/__tests__/**', '**/__mocks__/**', '**/*.test.*', '**/*.spec.*', '**/*.stories.*'] },
  {
    files: ['**/*.js', '**/*.jsx', '**/*.tsx'],
    languageOptions: { parser, parserOptions: { ecmaFeatures: { jsx: true } } },
    plugins: { 'pressable-a11y': plugin },
    rules: {
      'pressable-a11y/pressable-role': 'error',
      'no-restricted-syntax': ['warn', { selector: PRESSABLE, message: 'counted' }],
    },
  },
]
```

Then, from `repos`:

```bash
../lint/node_modules/.bin/eslint -c ../lint/eslint.config.mjs --no-inline-config social-app
```

Errors are the 0.1.0 column and warnings are the pressables column. For the last column, install `eslint@8.57.1` and `eslint-plugin-react-native-a11y@3.5.1` instead, turn on `has-valid-accessibility-descriptors`, and set `ESLINT_USE_FLAT_CONFIG=true`. Jitsi Meet shows one extra error, a parsing error in a sample config file under `doc/`. The 0.2.0 column can't be reproduced from npm until that version is released.
