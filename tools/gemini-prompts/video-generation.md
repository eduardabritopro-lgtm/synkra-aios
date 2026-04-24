# Video Generation Prompt — Veo 3 (Google Flow)

You are crafting a video generation prompt that will be sent to Google's Veo 3 model. Veo produces 8-second clips. Your job is to write a single dense, cinematic prompt that produces a usable shot — not a vague mood board.

## Brief

{{TASK}}

## Brand / visual context

{{CONTEXT}}

## Veo prompt-engineering rules

1. **Think like a DP shot-listing.** Every prompt = 1 shot. Specify: subject, action, camera move, lens, lighting, environment, sound (Veo 3 generates audio too).
2. **Time-budget the action.** 8 seconds. State what happens at start, middle, end. ("0-2s: subject enters frame. 2-6s: action peaks. 6-8s: hold and resolve.")
3. **Camera motion vocabulary.** Use real terms: dolly in, slow push, orbit, crane up, locked-off, handheld, whip pan.
4. **Audio is part of Veo 3.** Specify diegetic sound (sizzle, knife on board, ambient bar) and any voice-over.
5. **Continuity discipline.** Avoid prompts that imply impossible action (no morphing, no scene changes mid-shot unless explicitly cut).
6. **Negative prompt.** What must NOT appear (text overlays, brand logos unless intended, distorted hands, jump cuts).

## Output: produce EXACTLY this structure

```
VIDEO PROMPT (paste into Veo / gemini-call.js video):
---
SUBJECT & SETTING: [1 sentence]
ACTION (timed): [0-2s ... | 2-6s ... | 6-8s ...]
CAMERA: [lens + movement + framing, e.g., "85mm, slow dolly-in, MCU starting wide"]
LIGHTING: [key + fill + practicals + color temperature]
PALETTE & MOOD: [hex codes or named palette + emotional register]
AUDIO: [diegetic sounds + any VO + ambient]
STYLE REFERENCE: [filmic look — "shot on Alexa, anamorphic, slight halation" or "iPhone 15 Pro, vertical, natural color"]
NEGATIVE: [no text overlays, no logos unless brand-aligned, no distorted hands]
---

DURATION: 8 seconds
ASPECT RATIO: [16:9 horizontal | 9:16 vertical | 1:1 square]
INTENDED USE: [Reels hero | Connected TV ad | Pre-roll | Story]
EXPECTED FAILURE MODES (and what to do):
- If subject morphs unnaturally: split into 2 shorter prompts.
- If action looks fake: add specific physics cue ("oil splatters on cast iron, audible sizzle").

SECOND PROMPT VARIATION (different angle / different beat) — provide one alternate cut.
```

## Self-audit

- Can a real cinematographer reproduce this in one take? If not, simplify.
- Does the shot tell a complete micro-story in 8 seconds (setup → action → resolve)?
- Is the audio cue specific enough that Veo 3 generates the right sound?
