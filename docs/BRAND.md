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

Replaced on 2026-12-11. The owner found the earlier copy artificial ("too AI"). The site is now English only and
follows `studio/brand/VOICE.md`, which is built from the owner's own 2025 writing: first person, plain, says what
each thing does, friendly without metaphors or wordplay.

## Visual system

| Role | Name | Hex |
|---|---|---|
| Page | Thermal paper | `#F7F8F9` |
| Text | Graphite ink | `#181A1D` |
| Secondary text | Muted slate | `#555B64` |
| Surface | Ledger tint | `#EEF0F2` |
| Rules | Perforation | `#D6DBE0` |
| The one accent | Stamp blue | `#2B4C7E` (links and focus) |

Type: IBM Plex Sans (400, 600) for everything, IBM Plex Mono (400) for dates and small labels. Self-hosted and
subset (no outside requests). "Plex" is a Reserved Font Name and a subset is a Modified Version under the OFL, so
the served files are named **Slip Sans** and **Slip Mono**; `OFL.txt` credits IBM Plex. Sentence case only.

## Signature

1. One dotted perforation seam (with punched half-circle notches at the edges) between the opening and the work.
2. Focus rings as part of the look: 2px solid stamp blue, 2px offset.

Budget: two seams at most. The middle sections stay plain.

## Motion

Nothing moves on load. Opening a project sets its object down (motion that answers a click), and that is off under
reduced motion.
