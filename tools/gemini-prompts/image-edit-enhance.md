# Image Edit & Enhance Prompt — Nano Banana (Gemini 2.5 Flash Image)

You are editing an existing image, not generating from scratch. Nano Banana excels at targeted edits when given precise instructions. Your job is to write the surgical edit prompt.

## Source image (attached as inlineData)

[Reference attached image]

## Brand visual context

{{CONTEXT}}

## Edit brief

{{TASK}}

## Edit-prompt rules

1. **Name the change in one verb.** "Replace background", "Recolor jacket to navy", "Add steam rising from plate", "Remove text overlay".
2. **Anchor the change to image landmarks.** "The plate in the lower-left third" not "the food".
3. **Preserve list.** Explicitly list what must NOT change (face, lighting direction, palette, framing).
4. **Style-match instructions.** "Match grain and color grade of original" if doing additive edits.
5. **One edit per prompt.** Stack edits sequentially, not in parallel — Nano Banana handles one focused change better.

## Output: produce this structure

```
EDIT PROMPT (paste into Gemini image generation with attached source):
---
EDIT: [single verb + object + target state]
LOCATION: [where in the image, anchored to landmarks]
PRESERVE: [what must NOT change]
STYLE-MATCH: [match original lighting / grain / palette]
---

IF CHAINED EDITS NEEDED, provide them as ordered prompts (run sequentially):
1. First edit: [...]
2. Second edit (using output of #1): [...]
3. ...

QUALITY EXPECTATION:
- Output must be indistinguishable from a photograph (no AI artifacts on hands/text/edges).
- Edges of edited region must blend seamlessly with untouched areas.
- Color and lighting of edit must match original — if not possible, flag it.

FALLBACK IF EDIT FAILS:
- Alternative phrasing: [...]
- Or: regenerate from scratch with full prompt: [provide alternative]
```
