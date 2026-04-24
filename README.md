# Synkra AIOS

Single-operator AI Operating System. Runs in both **Claude Code** and **OpenAI Codex** with identical UX.

- **ATLAS** master orchestrator (5-phase critical analysis before every delegation)
- **12 squads · 145 agents · 146 commands**
- **Gemini API wrapper** + 8 max-capability prompt templates
- Entry points: `/go`, `/atlas`, plus `/<squad>:<task>`

## Quick start

### Claude Code
```
/go <anything>
```

### OpenAI Codex
1. Connect this repo to Codex.
2. Settings → Environment variables → set `GEMINI_API_KEY`.
3. Type `/go <anything>`.

## Docs

- `AGENTS.md` — Codex entry point (full behavioral contract)
- `CLAUDE.md` — Claude Code entry point (mirror)
- `MASTER_WORKFLOW.md` — full ATLAS protocol spec

## Regenerate squads

```bash
node install-squads.js
```

## Ship updates to Codex

```bash
node deploy-to-codex.js --repo <name> [--public] [--dry-run]
```
