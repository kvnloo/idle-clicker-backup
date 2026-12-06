# MOTION-SPEC — From Dirt to AI pretotypes (round 2)

Verdict on round 1: "it looks too crazy". Target: **calm, weighty, premium**. One thing moves at a time; everything else rests.

## Research distilled (what the top tier actually does)
- **Balatro**: juice is *reserved for the score event*; idle is a slow sine breathe (~0.6 px, 4-6 s), reward gets one big squash then settles with a damped spring. Nothing else competes.
- **Hades / Hades II UI**: panels slide on 180-260 ms ease-out, text appears once, no loops on chrome. Reward screens hold still on the thing earned.
- **Ori / BotW / TotK / Mario Wonder UI**: anticipation → action → settle (three beats), 1 overshoot max, ~8 % squash. Ambient motion is slow (wind, light) and low contrast.
- **Monument Valley / Alto / Townscaper / Mini Motorways**: ambient world moves at 20-60 s per cycle; the player's tap is the only fast thing; sound confirms, never decorates.
- **GDC "Juice it or lose it" / "Art of Screenshake"**: used as the *upper bound*. We take: squash on input, one particle puff, one number. We drop: screenshake, simultaneous multi-effect stacking, infinite loops on every object.

## Hierarchy (one hero motion at a time)
1. **Hero** = the thing the player just did or earned (click squash, era unlock, ability). Only one hero motion may be in flight; a new hero request within 450 ms of the last is downgraded to tier 2.
2. **Support** = one particle puff + one floating number tied to the hero. Capped.
3. **Ambient** = at most ONE slow looping motion per scene (clay: light breathe 9 s; atelier: bottleneck conduit glow 2.4 s, soft; world: island drift 24 s). Everything else is static at rest.
4. **Chrome** = panels, toasts, bars: 180-260 ms ease-out, no overshoot, no loops.

## Easing & duration tokens (CSS vars on `:root`, `--m-*`)
| token | value | use |
|---|---|---|
| `--m-out` | `cubic-bezier(.22,.8,.26,1)` | enter, settle (default) |
| `--m-inout` | `cubic-bezier(.45,.05,.3,1)` | ambient loops |
| `--m-soft-spring` | `cubic-bezier(.3,1.25,.5,1)` | hero settle only (≤ 4 % overshoot; old 1.7-1.8 banned) |
| fast / base / slow | 140 / 240 / 520 ms | chrome / panels / era change |
| hero squash | scale(1.045,.94) → rest, 320 ms | click (old: 1.08/.86 + 0.94/1.1 wobble) |

## Budgets
- Max concurrent *animated element groups* on screen: 3 (hero + support + 1 ambient).
- Particle cap: **90 live** (was 700), per-burst ≤ 8, streak sparks removed from tap bursts; sparks only for unlock/ability, ≤ 14.
- Floating numbers: ≤ 2 at once, rise 46 px over 1.5 s, opacity ≤ .9, no 1.15 overshoot pop.
- Banners/toasts: one at a time, 3.2 s hold; a new one replaces rather than stacks. Demo mode at ≥ 10× suppresses support motion and keeps only hero state changes (otherwise it becomes strobing).
- Era change: crossfade 1.1 s only (no camera zoom), then the new units fade up staggered 120 ms.

## Idle vs reward
- Idle: still except the single ambient loop (amplitude ≤ 0.8 % scale / 1.2 % translate). No bobbing crowds, no pulsing hints (the "tap" hint fades once after 6 s and is gone after first click).
- Reward: anticipation (none, input is instant) → squash 120 ms → settle 200 ms → number. Total hero ≤ 600 ms.

## prefers-reduced-motion
All CSS animations/transitions → 0.01 ms, ambient loops off, particles off (floating number remains as a 1 s fade), parallax off; state remains legible.

## Audio coupling (see SOUND-AUDIT.md)
One cue per hero. Click cue ≤ 80 ms, level −18 LUFS-ish, pitch-varied in a 4-take round robin so repeats do not fatigue; unlock/ability cues once; ambience bed ≥ 14 dB under cues.
