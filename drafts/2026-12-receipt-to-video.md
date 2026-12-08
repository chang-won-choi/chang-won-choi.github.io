---
title: "From a receipt animation to an MP4, on two phones, without FFmpeg"
date: 2026-12-07
draft: true
unlisted: true
tags: [react-native, expo, ios, android, video, testing]
notes_for_the_owner: >
  Not published. Lives in drafts/, outside site/, so `npm run deploy` never copies it. Numbers are
  from the iPhone 17 Pro Max simulator and a Pixel 8 API 35 emulator on 12/07; re-check them on a real
  phone before publishing, and don't quote render times as phone numbers until then. No links to the
  app until it's public (G6).
---

# From a receipt animation to an MP4

Ticktape is a focus timer that prints a receipt when you finish. The receipt feeds out of a little printer slot in uneven jerks, like a real thermal printer. People already save the finished receipt as an image. The obvious next request: *let me post the printing itself.*

Stories and Reels want video. An animated GIF posts as a still on most of them. So the target was an MP4 (H.264), vertical 1080×1920, about four seconds long, made on the phone with nothing uploaded anywhere.

## Why not FFmpeg

The usual answer in React Native is an FFmpeg wrapper. The popular one was retired, the binary is large, and its licence needs a careful read. Both phones already ship a hardware-friendly H.264 encoder: `AVAssetWriter` on iOS, `MediaCodec` plus `MediaMuxer` on Android. So I wrote a small local Expo module. It takes a list of PNG files and writes an MP4: about 160 lines of Swift and 160 of Kotlin, with no new dependency.

The split that made it manageable:

1. **The motion as plain numbers.** The on-screen animation already had a seeded "feed plan": 12–16 uneven steps over 2.0–2.6 s, eased with a cubic curve. I pulled it out of the animation code into a pure module. It has `progressAt(plan, t)` and `videoFrames(plan, { fps, tailMs })`, which returns the progress for every frame. The screen and the video now read the same numbers, so the clip moves exactly like the app does.
2. **One still frame at any progress.** A `PrintFrame` component draws the printer with the paper pushed out by `progress` and no animation at all.
3. **A capture loop.** It sets the progress, waits two animation frames, snapshots the view with `react-native-view-shot`, and repeats. The lead-in and the final hold are the same picture many times over, so each distinct progress is captured once and its file reused.
4. **The native encoder.** It turns frames into video, and nothing else.

Steps 1, 3 and 4 are testable without a phone. The pipeline test checks that each distinct moment is rendered once, that every frame is sent in order, that progress only goes up and ends at exactly 1, that leaving the screen cancels before encoding, and that a native failure comes back as one readable error that keeps its cause.

## The encoders

On iOS it's an `AVAssetWriter` with a pixel-buffer adaptor. Each PNG is drawn into a BGRA buffer and appended at `CMTime(i, fps)`. On Android, `MediaCodec` gives you an input `Image` in YUV 4:2:0 with its own row and pixel strides. I convert each bitmap with the BT.601 limited-range formula and write through those strides, rather than assuming a packed layout. That assumption is the classic source of green, sheared video on some chips. Both sides check their inputs before doing any work: frames present, fps 1–60, even sides up to 4096 (H.264 needs even dimensions). Errors come back as "Can't make the clip: …" or "Making the clip failed: …", not a stack trace.

The module loads with `requireOptionalNativeModule`. On the web, or on an older binary without the module, the Clip button simply isn't there, instead of the whole screen crashing on import.

## What the simulator caught that tests couldn't

**Frames drawn into a corner.** The first real MP4 had the right size, frame rate and length: 1080×1920, 24 fps, 91 frames, 3.6 s. But every frame showed the receipt in the top-left third of a white canvas. Passing an output size to view-shot on iOS, together with render-in-context (which off-screen views need), made a 1080×1920 bitmap and drew the 360-point view into it at 1×. The fix was to stop passing a size on iOS. It captures at device scale, and the encoder scales every frame to the clip size anyway. Android keeps the exact size, where it works as documented. The unit test now pins this per platform, with the reason in its name.

**Long receipts ran off the bottom.** A normal session receipt only just fit 9:16, and its torn edge was cut. A Z-report, a full day itemised, was much worse. Everything on the receipt is drawn at `width / 360`, so its height grows linearly with its width. The stage measures the printer once and, if it's too tall, shrinks it once in proportion (never below 200 points). It then remounts it at that width and only starts capturing after that second layout. Shrinking doesn't change the motion. The feed plan picks its step count as `height / (58 × scale)`, and height and scale shrink together. A test asserts both the shrink and that capture waits for it. The Z-report clip now shows the whole report, torn edge included.

## Checking an MP4 without a video tool

I didn't have `ffprobe` on the machine and didn't want to install it, so I wrote a 40-line Swift script against AVFoundation. It reads the duration, size, nominal frame rate and frame count, then writes four frames to PNG with zero time tolerance so I can look at them. That script is how both bugs above were found and confirmed fixed.

On Android, a release build's cache can't be read over `adb`, and the emulator image has no root. The dev screen that makes a clip on launch got a "Save to Photos" button. The file lands in `DCIM/`, `adb pull` fetches it, and the same Swift script checks it. Result on a Pixel 8 API 35 emulator: the same 1080×1920, 24 fps, 91 frames, 3.6 s, colours correct, made in 9.2 s (4.5 s on the iOS simulator).

## What it looks like now

After the receipt prints, there's a **Clip** button next to the photo and format options. Its label counts up while the clip is made. Then the share sheet opens with the MP4, and iOS offers Save Video right there. If the sheet won't open, it saves to Photos instead. That's one action, not the "Save clip" and "Share clip" pair I first planned. The share sheet already saves, and the action bar was full.

## Not done yet

- Real phones. Simulator and emulator times say nothing about a low-end Android phone.
- Posting to Stories for real.
- A new store binary. A native module can't ship over the air.

## Numbers

- 495 tests in the app; the pipeline module at 100% coverage.
- Native code: about 160 lines of Swift and 160 of Kotlin. New dependencies: none.
- Clip: H.264, 1080×1920, 24 fps, about 3.6–3.8 s, 1.1–1.6 MB.
