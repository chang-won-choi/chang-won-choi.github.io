# Brand: Slip & Proof

Chosen 2026-12-10 with Gemini's Business hub ("Build my brand" → brand style setup, saved there as
`@slip_and_proof`) and checked against a separate Gemini CLI brief (`studio/research/2026-12-11-personal-brand-theme.md`,
which arrived at the same idea, "The Checked Slip"). Both started from public site facts only.

## The idea

Small software that behaves like a good physical object. Almost every app is anchored to a small, honest paper
thing (a passport stamp, a table receipt, a thermal focus slip, a punch strip, a keepsake label) and backed by
hundreds of tests and zero trackers. The page reads like a clean paper slip crossed with a test log: the
**slip** is the bounded object, the **proof** is the checking (tests, bilingual accessibility audits, data that is
set aside instead of deleted).

Rejected alternatives: "Bilingual specimen sheet" (dignified but loses the tactile charm) and "Local utility
console" (honest but drifts back to empty).

## Voice

- Plain and concrete. Say what a thing does and what it refuses to do; let the limits carry the personality.
- Evidence over claims: "stores the city, never the exact spot", not "privacy-first".
- No sales or hiring language, no "passionate", no launch talk for apps in private testing.
- English and Korean as two native voices, not translations. Calm Korean (해요/합니다 or clean noun endings).
- Default verbs keep, set aside, record. Never delete.

## Visual system

| Role | Name | Hex |
|---|---|---|
| Page | Thermal paper | `#F7F8F9` |
| Text | Graphite ink | `#181A1D` |
| Secondary text | Muted slate | `#555B64` |
| Surface | Ledger tint | `#EEF0F2` |
| Rules | Perforation | `#D6DBE0` |
| The one accent | Stamp blue | `#2B4C7E` (links, focus, active toggle, the stamp) |

Type: IBM Plex Sans KR (400, 600) for everything, IBM Plex Mono (400) for dates, the toggle and the colophon.
Self-hosted and subset to the page's characters (no outside requests). "Plex" is a Reserved Font Name and a subset
is a Modified Version under the OFL, so the served files are named **Slip Sans KR** and **Slip Mono**; the colophon
credits IBM Plex. Sentence case only. Korean body uses `word-break: keep-all`.

## Signature

1. One dotted perforation seam (with punched half-circle notches at the edges) between the opening and the work.
2. The receipt colophon footer: monospace page facts (trackers 0, accounts none, languages EN / 한국어, last
   updated) closed by a small stamp-blue seal.
3. Focus rings as part of the look: 2px solid stamp blue, 2px offset.
4. The language switch at the top right of the page, outside the slip: two plain words, English | 한국어, the one
   in use inked and underlined in stamp blue.

Budget: two seams at most, one stamp. The middle sections stay plain.

## Motion

Nothing moves on load. The one signature moment: the seal lands again, in the other language, when the
language changes. Opening a project sets its object down (motion that answers a click). Both are off under
reduced motion.
