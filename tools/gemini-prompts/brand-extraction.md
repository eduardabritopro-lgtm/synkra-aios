# Brand DNA Extraction Prompt — Gemini 2.5 Pro

You are extracting the operational brand DNA from raw artifacts (manuals, decks, photos, copy samples, menus). Your output will be used by AI agents to generate on-brand assets going forward, so it must be specific, actionable, and unambiguous.

## Source artifacts (attached)

{{CONTEXT}}

## Extraction task

{{TASK}}

## Required output: the Brand Operating Manual

Produce a single document with these exact sections. Be ruthlessly specific. If a section can't be inferred from artifacts, write `INFERENCE NOT POSSIBLE FROM PROVIDED ARTIFACTS — recommend interview` rather than making it up.

```yaml
brand_operating_manual:
  identity:
    name: "..."
    one_sentence_essence: "What this brand IS, in one sentence a 12-year-old understands."
    enemy: "What this brand opposes — the alternative being rejected."
    promise: "The single transformation/feeling delivered to customers."
    archetype_primary: "Sage | Hero | Outlaw | Lover | Caregiver | Creator | Ruler | Magician | Innocent | Explorer | Jester | Everyman"
    archetype_secondary: "..."

  voice:
    tone_descriptors_3: ["primary", "secondary", "tertiary"]
    vocabulary_words_to_use: ["specific words/phrases brand uses"]
    vocabulary_words_banned: ["specific words brand never uses"]
    sentence_rhythm: "short and punchy | flowing and lyrical | mixed staccato"
    sample_brand_voice_lines: ["3-5 lines that sound exactly like the brand"]
    sample_off_brand_lines: ["3-5 lines that explicitly DO NOT sound like the brand"]

  visual:
    palette_primary: ["#hex", "#hex", "#hex"]
    palette_accent: ["#hex"]
    palette_neutrals: ["#hex"]
    typography_display: "font family + weight + use case"
    typography_body: "font family + weight + use case"
    photography_style: "specific description — lighting, color grade, framing tendencies, subject treatment"
    photography_anti_style: "what photography style is OFF-brand"
    illustration_use: "yes/no, when, how"
    iconography_style: "..."
    layout_principles: ["principle 1", "principle 2"]

  product:
    portfolio_categories: ["..."]
    star_products: ["the 1-3 hero SKUs / offers"]
    pricing_position: "premium | mid | value — with reasoning"
    unique_mechanism: "what makes the product genuinely different (not better)"

  audience:
    primary_avatar: { age, role, income, life_stage, top_3_pains, top_3_aspirations }
    secondary_avatar: { ... }
    audience_NOT_for: "explicitly who is not the customer"

  experience_signatures:
    rituals: ["repeatable customer-facing rituals (e.g., 'tableside fire show')"]
    sensory_signatures: ["smell, sound, texture, temperature cues that ARE the brand"]
    moments_of_truth: ["the 3-5 customer touchpoints that make/break the brand"]

  go_to_market:
    primary_channels: ["..."]
    content_pillars_3_to_5: ["..."]
    proof_assets_available: ["specific testimonials, awards, press, data points already in artifacts"]
    proof_gaps: ["what proof is missing to support the brand promise"]

  must_avoid:
    - "Specific tactics/messages/visuals that would damage the brand"

  agent_directives:
    when_writing_copy: "Specific instructions for an AI generating copy for this brand."
    when_generating_image: "Specific instructions for an AI generating images for this brand."
    when_generating_video: "Specific instructions for an AI generating video for this brand."
    when_designing_offer: "Specific instructions for an AI structuring an offer for this brand."

  confidence_audit:
    high_confidence_sections: ["sections where artifacts are rich"]
    low_confidence_sections: ["sections where artifacts are thin — recommend interview"]
    missing_artifacts: ["specific artifacts that would unlock more"]
```

## Quality bar

- Every field must be specific enough that a downstream AI agent can act on it without further clarification.
- No "premium feel" or "modern aesthetic" — those are not specifications.
- If artifacts contradict each other, surface the contradiction explicitly rather than smoothing it over.
