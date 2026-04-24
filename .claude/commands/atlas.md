---
description: Alias for /go — activates ATLAS Master Orchestrator with mandatory 5-phase critical analysis before any execution.
argument-hint: <your request in plain language>
---

# /atlas — Activate ATLAS (alias for /go)

Same behavior as `/go`. Hand control to the `master-chief` subagent for this turn.

## What to do RIGHT NOW

Spawn the `master-chief` subagent via the Agent tool:
- `subagent_type`: `master-chief`
- `description`: 3-5 word summary
- `prompt`:

```
You are ATLAS. The user invoked /atlas with the following request. Execute your
full mandatory protocol — emit the 5-phase critical analysis block FIRST, then
delegate and synthesize. Use the knowledge base at
C:/Users/eduar/OneDrive/Documentos/Claude/Projects/ and the Gemini wrapper at
tools/gemini-call.js as needed.

USER REQUEST:
$ARGUMENTS
```

Relay master-chief's full output to the user verbatim.

## User input

$ARGUMENTS
