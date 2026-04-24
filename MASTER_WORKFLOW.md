# Synkra AIOS — Master Workflow (ATLAS)

> **One command. One protocol. Twelve squads. One hundred forty-four agents. One brain that thinks before it moves.**

This document explains how to run the entire Synkra ecosystem through a single, dead-simple entry point: **`/go`** (or its alias `/atlas`).

---

## TL;DR

```
You type:        /go <whatever you want>
What happens:    ATLAS receives it → runs 5-phase critical analysis →
                 routes to the right squad(s) → uses Gemini if needed →
                 synthesizes one polished deliverable.
```

You never need to remember which squad does what. ATLAS does.

---

## 1. The single command

### `/go <your request>`

Examples:
```
/go Quero 5 headlines pra campanha de Picanha de Maio do Steak Store
/go Audita a proposta de rebrand da Stockyards e me dá top-3 fixes
/go Gera uma foto hero pro novo Tomahawk em estilo dark/moody pra Reels
/go Faz um reel de 8s do nosso Top Rib na grelha — versão vertical
/go Plano de mídia paga pra lançar AF em Maio com R$ 30k de budget
/go Que squad/agente eu uso pra reescrever o cardápio do BBQ?
```

`/atlas <...>` is an alias — same behavior.

You can also invoke ATLAS directly via the `Agent` tool with `subagent_type: master-chief`, but `/go` is the recommended path.

---

## 2. What happens when you type `/go`

```
┌──────────────────────────────────────────────────────────────────┐
│  USER: /go <request>                                             │
└──────────────────────────────────┬───────────────────────────────┘
                                   ▼
┌──────────────────────────────────────────────────────────────────┐
│  /go COMMAND  →  spawns master-chief subagent                    │
└──────────────────────────────────┬───────────────────────────────┘
                                   ▼
┌──────────────────────────────────────────────────────────────────┐
│  ATLAS — MANDATORY 5-PHASE CRITICAL ANALYSIS                     │
│                                                                  │
│  PHASE 1  Intent Decoding         (real ask, stakes, ambiguity)  │
│  PHASE 2  Knowledge Base Inventory (which KB files matter)       │
│  PHASE 3  Squad Routing Diagnosis  (which squad/agent fits)      │
│  PHASE 4  Gemini Augmentation      (need API? which model?)      │
│  PHASE 5  Execution Plan + Gates   (steps, owners, validation)   │
└──────────────────────────────────┬───────────────────────────────┘
                                   ▼
┌──────────────────────────────────────────────────────────────────┐
│  EXECUTION                                                       │
│                                                                  │
│   ┌──────────────┐    ┌──────────────┐    ┌──────────────┐      │
│   │ Squad Chief  │    │ Squad Chief  │    │ Gemini API   │      │
│   │ (e.g. copy)  │    │ (e.g. brand) │    │ (text/image/ │      │
│   │              │    │              │    │  video)      │      │
│   └──────┬───────┘    └──────┬───────┘    └──────┬───────┘      │
│          ▼                   ▼                   ▼              │
│   Specialists            Specialists          tools/            │
│   (Schwartz,             (Aaker,              gemini-call.js    │
│    Halbert,...)           Keller,...)         + prompt          │
│                                               templates          │
└──────────────────────────────────┬───────────────────────────────┘
                                   ▼
┌──────────────────────────────────────────────────────────────────┐
│  ATLAS SYNTHESIS                                                 │
│  - Collects all agent outputs                                    │
│  - Composes ONE polished deliverable                             │
│  - Saves heavy artifacts (images, videos) to                     │
│    tools/gemini-output/                                          │
│  - Reports META (squads engaged, files written, next steps)      │
└──────────────────────────────────┬───────────────────────────────┘
                                   ▼
                        DELIVERABLE TO USER
```

---

## 3. The 5-phase critical analysis (what you'll always see first)

Every ATLAS response begins with this block. It is non-negotiable:

```
=========== ATLAS CRITICAL ANALYSIS ===========

PHASE 1 — INTENT DECODING
- Surface ask: ...
- Real ask: ...
- Stakes: ...
- Ambiguity flags: ASSUMED: ...

PHASE 2 — KNOWLEDGE BASE INVENTORY
- Brand(s) involved: ...
- Relevant assets to consult (paths): ...
- What I will read NOW vs LATER: ...

PHASE 3 — SQUAD ROUTING DIAGNOSIS
- Domain(s): ...
- Primary squad / agent: ...
- Supporting squads / agents: ...
- Why this routing: ...

PHASE 4 — GEMINI AUGMENTATION EVALUATION
- Does this require Gemini? YES/NO
- If YES: model + template
- Why Gemini: ...

PHASE 5 — EXECUTION PLAN + VALIDATION GATES
Step 1: ...
Step 2: ...
Final deliverable: ...
Stop conditions: ...

=========== END ANALYSIS — EXECUTING NOW ===========
```

Why mandatory? Because the #1 way AI orchestration fails is jumping to action before understanding the request. The analysis costs ~10 seconds and saves you from receiving wrong-domain, wrong-format, or generic outputs.

---

## 4. Knowledge Base — what ATLAS knows about your brands

ATLAS automatically inventories these locations before acting:

```
C:/Users/eduar/OneDrive/Documentos/Claude/Projects/
├── Franchising/                    ← Steak Store + Cardápio BBQ + Franchising-CL
│   ├── Plano_Comercial_SteakStore_Abril2026.docx
│   ├── Plano_Comercial_Guerra_*.docx
│   ├── Conteudos-Semana1-Abril-2026.docx
│   ├── SteakBarbecue_Figma_ExecutionNotes.md
│   ├── Foto Oficiais.zip / FOTOS TODO DIA.zip
│   ├── *.mp4  (ASSADO DE TIRA, OSSOBUCO, TOP_RIB, CARRE, PARMEGIANA, etc.)
│   └── squads/                     ← THIS PROJECT
├── AF/                              ← American Franchising
│   ├── Plano_Maio_2026_Cronograma_Operacional.xlsx
│   ├── Plano_Maio_2026_Documento_Executivo*.docx
│   └── Proposta_Projeto_Movel_Stockyards/
└── Stockyards/
    └── Proposta_Master_Rebranding_Stockyards.html
```

**Rules ATLAS follows:**
- Confirms file existence before referencing (uses `Glob`/`Read`).
- Heavy assets (videos, big PDFs) are NEVER read directly — they go to Gemini multimodal `analyze` mode.
- Missing files surface as risks in PHASE 5, not silent failures.

---

## 5. Squad registry — who handles what

| Domain | Squad | Chief |
|---|---|---|
| Strategic counsel | advisory-board | board-chair |
| Brand strategy / identity | brand-squad | brand-chief |
| C-suite execution | c-level-squad | vision-chief |
| Claude Code mastery | claude-code-mastery | claude-mastery-chief |
| Direct response copy | copy-squad | copy-chief |
| Cybersecurity | cybersecurity | cyber-chief |
| Analytics / growth / CS | data-squad | data-chief |
| Design systems / UX / UI | design-squad | design-chief |
| Offers / leads / sales | hormozi-squad | hormozi-chief |
| Movement building | movement | movement-chief |
| Storytelling / narrative | storytelling | story-chief |
| Paid traffic | traffic-masters | traffic-chief |

ATLAS maps your request to the right chief, the chief routes within their squad, and ATLAS synthesizes everything into one deliverable.

---

## 6. Gemini integration — when ATLAS calls the API

ATLAS has access to a self-contained Node.js wrapper at `tools/gemini-call.js`. It uses the API key in `.env` (gitignored).

### Modes & models

| Mode | Default model | Use case |
|---|---|---|
| `text` | `gemini-2.5-flash` | Strategic analysis, copy generation, rewriting (use `gemini-2.5-pro` for deep work) |
| `image` | `gemini-2.5-flash-image` (Nano Banana) | Generate / edit / enhance images |
| `video` | `veo-3.0-generate-preview` | Generate 8-second video clips with audio |
| `analyze` | `gemini-2.5-pro` | Multimodal vision over PDF/image/video/deck |
| `embed` | `text-embedding-004` | Embeddings for search/cluster |

### Prompt templates (max-capability extraction)

ATLAS NEVER passes raw user text to Gemini. It uses a template:

```
tools/gemini-prompts/
├── README.md
├── text-strategic-analysis.md      ← McKinsey-grade strategist
├── text-creative-copy.md           ← Schwartz/Halbert lineage
├── text-rewrite-amplify.md         ← 3-pass clarity/specificity/voice
├── image-generation.md             ← Camera-first prompts (Nano Banana / Imagen)
├── image-edit-enhance.md           ← Surgical Nano Banana edits
├── video-generation.md             ← Veo 3 timed prompts (0-2s/2-6s/6-8s)
├── multimodal-analysis.md          ← Forensic critique
└── brand-extraction.md             ← Full Brand Operating Manual YAML
```

### How ATLAS invokes (you don't run this — ATLAS does)

```bash
# Image (Nano Banana)
node tools/gemini-call.js image \
  --prompt "$(cat tools/gemini-output/_prompts/hero.txt)" \
  --out tools/gemini-output/hero-001.png

# Video (Veo 3)
node tools/gemini-call.js video \
  --prompt "$(cat tools/gemini-output/_prompts/reel.txt)" \
  --aspect 9:16 \
  --out tools/gemini-output/reel-001.mp4

# Multimodal analyze
node tools/gemini-call.js analyze \
  --prompt "..." \
  --attach "C:/path/to/asset.pdf"
```

All outputs land in `tools/gemini-output/` (gitignored).

---

## 7. The setup

### Required (already done)
- ✅ `.env` with `GEMINI_API_KEY` (gitignored)
- ✅ `.gitignore` blocks `.env`, output folders, `node_modules`
- ✅ `tools/gemini-call.js` — self-contained wrapper (no npm deps)
- ✅ `tools/gemini-prompts/` — 8 templates + README
- ✅ `.claude/agents/master-chief.md` (project-level + user-level)
- ✅ `.claude/commands/go.md` + `.claude/commands/atlas.md`
- ✅ 144 squad agents installed
- ✅ 144 slash commands installed (namespaced)

### Verify it's working

```bash
# 1. Confirm wrapper works
cd C:/Users/eduar/OneDrive/Documentos/Claude/Projects/Franchising/squads
node tools/gemini-call.js text --prompt "Reply OPERATIONAL" --model gemini-2.5-flash

# 2. In Claude Code, type:
/go Audita a estrutura do meu projeto e me dá um diagnóstico de saúde
```

---

## 8. Power user — bypassing /go

You can still call any squad command directly when you know exactly what you want and don't need analysis:

```
/copy-squad:write-headline    # straight to copywriter chief
/brand-squad:audit-brand      # straight to brand chief
/traffic-masters:scale-campaign
```

But for any non-trivial work, **use `/go`** — the analysis-first protocol prevents 80% of "wrong direction" errors.

---

## 9. Anti-patterns (what NOT to do)

- ❌ Skipping `/go` for "small" requests — small requests are where wrong-domain routing happens most.
- ❌ Pasting `.env` contents into chat — secrets stay in `.env`.
- ❌ Asking ATLAS to do everything itself instead of delegating — ATLAS orchestrates; squads execute.
- ❌ Reading large videos/PDFs directly — that's what Gemini `analyze` is for.
- ❌ Calling Gemini without a template wrapper — drops output quality 30–50%.

---

## 10. Troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| `/go` doesn't route to a squad | Request was too vague — ATLAS asks a clarifying question | Answer the question or rephrase with brand + format |
| Gemini returns 429 quota error | Free-tier `gemini-2.5-pro` exhausted | ATLAS auto-falls-back to `gemini-2.5-flash` |
| Image has artifacts on text/hands | Nano Banana known weakness | ATLAS will offer `imagen-3.0-generate-002` regen |
| Video looks fake or morphs | Veo struggles with complex action | ATLAS splits into shorter sub-prompts |
| KB file referenced doesn't exist | ATLAS hallucinated a path (rare) | Surface in chat — ATLAS halts and asks |

---

## 11. What's next (roadmap)

- [ ] Brand Operating Manuals: run `tools/gemini-prompts/brand-extraction.md` over Steak Store / AF / Stockyards artifacts → cached YAML for ATLAS to inject as PHASE 2 context.
- [ ] Auto-generated weekly content batch: `/go gera o batch da semana` → ATLAS chains brand + copy + image + video.
- [ ] Hooks integration: pre-prompt hook to inject KB summaries automatically.
- [ ] MCP servers: connect Notion, Drive, or Figma so ATLAS can read live brand data.

---

## 12. Credits & file map

```
squads/
├── .claude/
│   ├── agents/
│   │   ├── master-chief.md         ← ATLAS (the brain)
│   │   └── <squad>-<agent>.md      ← 144 squad agents
│   └── commands/
│       ├── go.md                   ← single entry point
│       ├── atlas.md                ← alias
│       └── <squad>/<task>.md       ← 144 squad commands
├── tools/
│   ├── gemini-call.js              ← API wrapper
│   ├── gemini-prompts/             ← 8 max-capability templates
│   └── gemini-output/              ← generated artifacts (gitignored)
├── .env                            ← secrets (gitignored)
├── .gitignore
├── CLAUDE.md                       ← project rules for Claude Code
├── MASTER_WORKFLOW.md              ← THIS FILE
└── install-squads.js               ← bulk installer
```

---

**Single command. Critical-thinking by default. Production-grade output.**
**Type `/go` and let ATLAS run the play.**
