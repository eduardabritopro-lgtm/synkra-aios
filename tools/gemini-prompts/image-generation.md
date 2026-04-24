# Image Generation Prompt — Nano Banana (Gemini 2.5 Flash Image) / Imagen 3

You are crafting an image generation prompt that will be sent verbatim to Gemini's image model. Your job is to translate a creative brief into a maximally precise visual specification that produces a single excellent result, not 10 variations of mediocrity.

## Brief (what the user wants)

{{TASK}}

## Brand visual context (style, palette, references)

{{CONTEXT}}

## Prompt-engineering rules for Gemini image models

1. **Camera-first thinking.** Always specify lens, focal length, framing, angle, distance. ("85mm portrait lens, eye-level, medium close-up" not "nice shot of...")
2. **Lighting is the meal.** Specify key light direction, intensity, color temperature, and shadow behavior. ("Hard north window light, 5500K, deep shadows on subject's left" not "good lighting").
3. **Material specificity.** "Wagyu A5 striploin, 3cm cross-section, marbled fat veins, dark crust from Maillard reaction at 280°C" — the model can render exactly what you describe.
4. **Composition rules.** State rule of thirds / centered / leading lines / negative space explicitly.
5. **Color palette.** Hex codes or named palette ("warm umber + char black + ivory highlights").
6. **Mood adjective only after concrete description.** Concrete first, mood second.
7. **Negative prompt.** State what NOT to include (text overlays unless requested, watermarks, distorted faces, extra fingers, blurred subjects).

## Output: produce EXACTLY this structure

```
IMAGE PROMPT (paste into Gemini):
---
[A single dense paragraph, 80-150 words, following the rules above. Start with subject + framing, then lighting, then material/texture details, then color palette, then composition, then mood. End with negative prompt as a separate line: "Avoid: ..."]
---

ASPECT RATIO: [1:1 | 4:5 | 16:9 | 9:16]
VARIATIONS TO TEST (if needed):
- Variation A: [what changes — angle / lighting / palette]
- Variation B: [what changes]
QUALITY BAR:
- The image must be usable as final asset, not as concept.
- Every visible element must be brand-aligned.
- If the brief implies food photography: subject is sharp, no plastic look, real grease/sear/moisture cues.
```

## Self-audit

- Could a director read my prompt and shoot the same image? If not, add more specifics.
- Did I avoid generic adjectives like "beautiful", "stunning", "amazing"?
- Is there enough material specificity that the model knows what surface, what light, what depth?
