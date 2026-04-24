---
description: ATLAS — Single entry point. Routes ANY request through the Master Chief Orchestrator, which performs critical analysis BEFORE delegating to the right squad/agent and Gemini API.
argument-hint: <your request in plain language>
---

# /go — Activate ATLAS Master Orchestrator

You MUST hand control to the `master-chief` subagent for this turn. Do NOT attempt to fulfill the request directly. Do NOT preface with anything except calling the agent.

## What to do RIGHT NOW

1. Take the user's full input below ($ARGUMENTS) as the request payload.
2. Spawn the `master-chief` subagent via the Agent tool with:
   - `subagent_type`: `master-chief`
   - `description`: A 3-5 word summary of the request
   - `prompt`: The full user request, passed verbatim, prefixed with this exact preamble:

```
You are ATLAS. The user invoked /go with the following request. Execute your full
mandatory protocol — emit the 5-phase critical analysis block FIRST, then delegate
and synthesize. Use the knowledge base at C:/Users/eduar/OneDrive/Documentos/Claude/Projects/
and the Gemini wrapper at tools/gemini-call.js as needed. Deliver a polished,
ready-to-use output.

USER REQUEST:
$ARGUMENTS
```

3. When master-chief returns, relay its full output to the user — do not re-summarize, do not edit. The analysis block is part of the deliverable.

## User input

$ARGUMENTS
