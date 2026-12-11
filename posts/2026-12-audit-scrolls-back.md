---
title: "The accessibility audit that scrolled the screen back"
date: 2026-12-10
draft: false
tags: [ios, accessibility, testing, xcuitest]
summary: "Auditing after every swipe never reached the bottom of a screen at the largest text size. The audit itself was moving the scroll position."
---

# The accessibility audit that scrolled the screen back

Since Xcode 15, a UI test can call `performAccessibilityAudit()` and fail when the screen has clipped text, low contrast, a tap target that's too small, or an element without a usable description. I run it on every screen of a small SwiftUI app, at the default text size and at the largest accessibility size (AX5), in English and Korean.

At AX5 one screen gets tall. The controls at the bottom are a few screens down. So the test scrolls: audit, swipe up, audit again, until the last button is on screen. That way every row gets audited while it's actually in view, not as a sliver at the edge.

The test failed. The button never became hittable.

## More swipes didn't help

My first guess was that the screen was simply longer than I thought. The loop allowed eight swipes, so I made it twenty. Same failure, same message, and the run took longer.

The test recording told a different story. I didn't have ffmpeg on that machine, so I wrote a few lines of Swift with `AVAssetImageGenerator` to pull frames out of the `.xcresult` video and looked at them in order. Each swipe moved the content up. Then, while the audit ran, it was back near the top. The next swipe started from there.

So the loop wasn't slow. It was running in place: swipe down the page, audit, end up near the top again, swipe, audit, back again. Twenty swipes reach no further than eight.

I didn't find this behaviour in Apple's documentation, so take it as what I observed, not as a rule. My guess is that the audit brings elements into view to inspect them, and the scroll view keeps wherever that leaves it. Either way, a test can't assume the scroll position survives an audit.

## Scroll first, audit there

The fix is to stop auditing on the way down:

```swift
try audit(app)                       // the top, as it first appears
let onScreen = { target.exists && !isMostlyOffScreen(target, in: app) }
var swipes = 0
while !onScreen() && swipes < maxSwipes {
    app.swipeUp()
    swipes += 1
}
XCTAssertTrue(onScreen(), "target did not come into view within \(maxSwipes) swipes")
try audit(app)                       // the bottom, with the target in view
```

Two audits: one at the top and one where the test was going. Nothing in between can move the screen while the loop is counting.

The loop's exit condition also changed. It used to wait for `isHittable`. Under a navigation bar, an element can report hittable while most of it is hidden, and an audit of that position judges a sliver. `isMostlyOffScreen` compares the element's frame with the window minus the bar and calls it off screen when less than half of it shows. The same helper already tells the audit to skip findings on elements that are mostly out of view, so the stop condition and the audit agree on what "in view" means.

## What this gives up

Rows the loop scrolls past aren't audited at AX5 any more. If one of them matters, it should be the target of its own test, not something checked on the way to another one. That's a trade I'm happy with: a test that audits the middle of the screen but never reaches the bottom checks less than one that audits two places it actually got to.

## If you write audits like this

- Don't put an audit inside a scrolling loop. Scroll to where you want to look, then audit.
- When a scrolling test "needs more swipes", look at the recording before raising the limit.
- Decide what "in view" means once, and use it both to stop scrolling and to filter findings.
- Run the audit at the largest accessibility text size. That's where screens get long enough for this to show up.
