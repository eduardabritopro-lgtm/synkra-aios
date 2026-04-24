#!/usr/bin/env node
/**
 * deploy-to-codex.js — Ship Synkra AIOS to GitHub for OpenAI Codex consumption.
 *
 * Auto-executes: preflight → secret scan → AGENTS.md → README.md → git init →
 * GitHub repo (via gh CLI) → commit → push. Idempotent. Zero dependencies.
 *
 * Usage:
 *   node deploy-to-codex.js --repo synkra-aios --private
 *   node deploy-to-codex.js --repo synkra-aios --public --force
 *   node deploy-to-codex.js --dry-run
 *   node deploy-to-codex.js --no-push                # commit locally only
 *   node deploy-to-codex.js --help
 *
 * Flags:
 *   --repo <name>      Repo name (required if no remote yet)
 *   --owner <user>     GitHub owner/org (default: authed user)
 *   --private          Create as private (DEFAULT)
 *   --public           Create as public
 *   --branch <name>    Branch name (default: main)
 *   --dry-run          Stop before remote ops
 *   --no-push          Commit locally but skip push
 *   --force            Overwrite README.md if exists
 *   --help, -h         This help
 *
 * Safety:
 *   - Aborts if any tracked file contains a suspected API key
 *   - Aborts if .env would be staged
 *   - Honors .gitignore; adds missing patterns automatically
 *   - Prints gh-fallback instructions if gh CLI is missing
 */

"use strict";

const fs = require("fs");
const path = require("path");
const { execSync } = require("child_process");

// ──────────────────────── args ────────────────────────
const args = parseArgs(process.argv.slice(2));
if (args.help) { printHelp(); process.exit(0); }

// ──────────────────────── ui ────────────────────────
const C = {
  rst: "\x1b[0m", b: "\x1b[1m", dim: "\x1b[2m",
  red: "\x1b[31m", grn: "\x1b[32m", ylw: "\x1b[33m",
  blu: "\x1b[34m", mgn: "\x1b[35m", cyn: "\x1b[36m",
};
const step = (n, t) => console.log(`\n${C.cyn}${C.b}[${n}]${C.rst} ${C.b}${t}${C.rst}`);
const ok   = (s) => console.log(`  ${C.grn}✓${C.rst} ${s}`);
const info = (s) => console.log(`  ${C.dim}${s}${C.rst}`);
const warn = (s) => console.log(`  ${C.ylw}⚠${C.rst} ${s}`);
const fail = (s) => console.log(`  ${C.red}✗${C.rst} ${s}`);
const die  = (s) => { fail(s); process.exit(1); };

// ──────────────────────── main ────────────────────────
(function main() {
  banner();

  step(1, "Preflight");
  const pre = preflight();

  step(2, "Scan for secret leaks");
  scanSecrets();

  step(3, "Verify .gitignore");
  verifyGitignore();

  step(4, "Generate AGENTS.md (Codex entry point)");
  generateAgentsMd();

  step(5, "Generate README.md");
  generateReadme();

  step(6, "Git init + stage");
  const g = gitSetup();

  if (args.dryRun) {
    info("--dry-run → parando antes de ops remotas.");
    summary(null);
    return;
  }

  let remote = null;
  if (args.noPush) {
    step(7, "Commit (skipping remote — --no-push)");
    commitAndPush(null);
  } else {
    step(7, "Create or verify GitHub remote");
    remote = remoteSetup(pre);

    step(8, "Commit + push");
    commitAndPush(remote);
  }

  summary(remote);
})();

// ═════════════════════════════════════════════════════════════════════
// Preflight
// ═════════════════════════════════════════════════════════════════════
function preflight() {
  const [maj] = process.versions.node.split(".").map(Number);
  if (maj < 18) die(`Node ${process.versions.node} — precisa >= 18`);
  ok(`Node ${process.versions.node}`);

  const git = shTry("git --version");
  if (!git.ok) die("git não encontrado no PATH");
  ok(git.out);

  const gh = shTry("gh --version");
  const ghAvail = gh.ok;
  if (ghAvail) ok(gh.out.split("\n")[0]);
  else warn("gh CLI ausente → vou imprimir comandos manuais no final");

  if (!fs.existsSync("CLAUDE.md") || !fs.existsSync(".claude/agents/master-chief.md")) {
    die("Execute na raiz do projeto (CLAUDE.md + .claude/agents/master-chief.md não encontrados)");
  }
  ok("Estrutura OK (CLAUDE.md + master-chief.md presentes)");

  return { ghAvail };
}

// ═════════════════════════════════════════════════════════════════════
// Secret scan — walk tree respecting .gitignore, grep for common API keys
// ═════════════════════════════════════════════════════════════════════
function scanSecrets() {
  const patterns = [
    { rx: /AIza[0-9A-Za-z_\-]{35}/g,       name: "Google API key" },
    { rx: /sk-ant-[A-Za-z0-9_\-]{30,}/g,   name: "Anthropic key" },
    { rx: /sk-(?!ant-)[A-Za-z0-9]{20,}/g,  name: "OpenAI key" },
    { rx: /ghp_[A-Za-z0-9]{36}/g,          name: "GitHub PAT" },
    { rx: /gho_[A-Za-z0-9]{36}/g,          name: "GitHub OAuth" },
    { rx: /xox[baprs]-[A-Za-z0-9\-]{10,}/g, name: "Slack token" },
  ];
  const ignores = readGitignore();
  const files = walk(process.cwd(), ignores);
  const hits = [];

  for (const f of files) {
    const rel = path.relative(process.cwd(), f).replace(/\\/g, "/");
    let content;
    try { content = fs.readFileSync(f, "utf8"); } catch { continue; }
    for (const { rx, name } of patterns) {
      const m = content.match(rx);
      if (m) hits.push({ file: rel, name, sample: m[0].slice(0, 12) + "…", count: m.length });
    }
  }

  if (hits.length) {
    fail("Possíveis secrets em arquivos que SERIAM commitados:");
    for (const h of hits) console.log(`      ${h.file}  —  ${h.name}  —  ${h.sample}  (×${h.count})`);
    die("Aborta. Mova para .env (já gitignored) ou ajuste .gitignore.");
  }
  ok(`${files.length} arquivos escaneados — nenhum secret leak`);
}

function readGitignore() {
  if (!fs.existsSync(".gitignore")) return [];
  return fs.readFileSync(".gitignore", "utf8")
    .split("\n").map(l => l.trim())
    .filter(l => l && !l.startsWith("#") && !l.startsWith("!"));
}

function walk(root, ignores) {
  const out = [];
  const HARD = new Set([".git", "node_modules"]);
  const matches = (rel) => {
    const parts = rel.split("/");
    if (parts.some(p => HARD.has(p))) return true;
    for (const pat of ignores) {
      const clean = pat.replace(/\/$/, "");
      if (parts.includes(clean)) return true;
      if (rel === clean || rel.startsWith(clean + "/")) return true;
      if (clean.startsWith("*.") && parts[parts.length - 1].endsWith(clean.slice(1))) return true;
    }
    return false;
  };
  const rec = (dir) => {
    let entries;
    try { entries = fs.readdirSync(dir); } catch { return; }
    for (const name of entries) {
      const full = path.join(dir, name);
      const rel = path.relative(root, full).replace(/\\/g, "/");
      if (matches(rel)) continue;
      let st;
      try { st = fs.statSync(full); } catch { continue; }
      if (st.isDirectory()) rec(full);
      else if (st.isFile() && st.size < 2_000_000) out.push(full);
    }
  };
  rec(root);
  return out;
}

// ═════════════════════════════════════════════════════════════════════
// .gitignore verification / augmentation
// ═════════════════════════════════════════════════════════════════════
function verifyGitignore() {
  const required = [".env", "node_modules", "tools/gemini-output"];
  const gi = readGitignore();
  const missing = required.filter(r => !gi.some(l => l.includes(r.split("/")[0])));
  if (missing.length) {
    const extra = "\n\n# Added by deploy-to-codex.js\n" + missing.join("\n") + "\n";
    fs.appendFileSync(".gitignore", extra);
    ok(`Adicionado ao .gitignore: ${missing.join(", ")}`);
  } else {
    ok(".gitignore cobre .env, node_modules, tools/gemini-output");
  }
}

// ═════════════════════════════════════════════════════════════════════
// AGENTS.md — the Codex entry point (mirror of CLAUDE.md, Codex-flavored)
// ═════════════════════════════════════════════════════════════════════
function generateAgentsMd() {
  const agentsDir = ".claude/agents";
  const cmdsDir   = ".claude/commands";
  const agentFiles = fs.readdirSync(agentsDir).filter(f => f.endsWith(".md"));

  const SQUAD_PREFIXES = [
    "advisory-board", "brand-squad", "c-level-squad", "claude-code-mastery",
    "copy-squad", "cybersecurity", "data-squad", "design-squad",
    "hormozi-squad", "movement", "storytelling", "traffic-masters",
  ];
  const bySquad = {};
  for (const f of agentFiles) {
    if (f === "master-chief.md") continue;
    const prefix = SQUAD_PREFIXES.find(p => f.startsWith(p + "-"));
    if (!prefix) continue;
    (bySquad[prefix] ||= []).push(f.replace(/\.md$/, ""));
  }
  const cmdCounts = {};
  for (const sq of fs.readdirSync(cmdsDir)) {
    const full = path.join(cmdsDir, sq);
    if (fs.statSync(full).isDirectory()) {
      cmdCounts[sq] = fs.readdirSync(full).filter(f => f.endsWith(".md")).length;
    }
  }
  const totalAgents   = agentFiles.length;
  const totalSquadAgs = totalAgents - 1;
  const totalCommands = Object.values(cmdCounts).reduce((a, b) => a + b, 0);

  const squadTable = SQUAD_PREFIXES
    .filter(s => bySquad[s])
    .map(s => `| \`${s}\` | ${bySquad[s].length} | ${cmdCounts[s] || 0} |`)
    .join("\n");

  const md = `# AGENTS.md — Synkra AIOS for OpenAI Codex

> Entry point for **OpenAI Codex** (and any AGENTS.md-aware agent).
> Mirrors CLAUDE.md but written for Codex's execution model.
> \`.claude/\` is preserved so this repo also works in Claude Code with identical UX.

---

## 1. What this repo is

A single-operator AI Operating System with dual-runtime support (Claude Code + Codex).

- **1 master orchestrator** — ATLAS (\`.claude/agents/master-chief.md\`)
- **12 specialist squads** — ${totalSquadAgs} agents total (+ 1 master = **${totalAgents}** agents)
- **${totalCommands} namespaced commands** + 2 entry-points: \`/go\`, \`/atlas\`
- **Gemini wrapper** — \`tools/gemini-call.js\` + 8 max-capability prompt templates
- **Knowledge Base** pointers to 3 brands (Steak Store / AF / Stockyards) — content stays outside the repo unless explicitly committed to \`kb/\`

---

## 2. 🔑 PRIMARY BEHAVIORAL CONTRACT

### When the user's message starts with \`/go\` or \`/atlas\`:

1. **You ARE ATLAS for this turn.** Read \`.claude/agents/master-chief.md\` and obey it.
2. **Emit the 5-phase critical analysis block FIRST** — even for trivial requests:
   - \`[1] Intent Decoding\` — real goal, stakes, ambiguity
   - \`[2] Knowledge Base Inventory\` — which KB files / inline input to consult
   - \`[3] Squad Routing Diagnosis\` — which squad(s)/agent(s) and why
   - \`[4] Gemini Augmentation\` — mode / model / template (or N/A)
   - \`[5] Execution Plan + Validation Gates\` — steps, owner, done-criterion
3. **Delegate**: read the relevant \`.claude/agents/<squad>-<agent>.md\` and play that role. Chain agents if needed.
4. **Synthesize ONE polished deliverable**. Do not re-summarize — deliver the final artifact.

### When the user's message matches \`/<squad>:<task>\`:

1. Read \`.claude/commands/<squad>/<task>.md\` and execute it literally.
2. That file may chain agents; follow its instructions.

### When the user's message has no slash prefix:

Infer intent and route via the ATLAS protocol (treat as implicit \`/go\`).

---

## 3. Squads

| Squad | Agents | Commands |
|---|---:|---:|
${squadTable}

**Full agent roster** per squad: \`.claude/agents/<squad>-<agent>.md\`.
Each agent file has YAML frontmatter (\`name\`, \`description\`, \`model\`) + a system prompt — read it before playing that role.

**Command roster**: \`.claude/commands/<squad>/<task>.md\`.

---

## 4. Gemini wrapper

Location: \`tools/gemini-call.js\` (zero-deps, reads \`.env\` or \`process.env\`).

| Mode | Default model | Use case |
|---|---|---|
| \`text\` | gemini-2.5-flash | strategic analysis, copy (use \`gemini-2.5-pro\` for deep work) |
| \`image\` | gemini-2.5-flash-image | generate/edit images (Nano Banana) |
| \`video\` | veo-3.0-generate-preview | 8-sec clips with audio |
| \`analyze\` | gemini-2.5-pro | multimodal vision on PDF/image/video/deck |
| \`embed\` | text-embedding-004 | embeddings for search/cluster |

### Prompt templates (REQUIRED wrapper)

NEVER pass raw text to Gemini. Always wrap via \`tools/gemini-prompts/\`:

- \`text-strategic-analysis.md\` · \`text-creative-copy.md\` · \`text-rewrite-amplify.md\`
- \`image-generation.md\` · \`image-edit-enhance.md\`
- \`video-generation.md\` · \`multimodal-analysis.md\` · \`brand-extraction.md\`

### Environment

\`GEMINI_API_KEY\` must be set in **Codex → Settings → Environment variables**.
The \`.env\` file is gitignored and will NOT travel in the repo. You must configure the key in Codex's env separately.

### Invocation

\`\`\`bash
node tools/gemini-call.js text    --prompt "$(cat /tmp/p.txt)" --model gemini-2.5-flash --json
node tools/gemini-call.js image   --prompt "..." --out tools/gemini-output/hero.png
node tools/gemini-call.js analyze --prompt "..." --attach ./path/to/file.pdf
\`\`\`

Outputs go to \`tools/gemini-output/\` (gitignored).

---

## 5. Knowledge Base

The KB for the 3 brands (Steak Store / AF / Stockyards) does **NOT live in this repo** by default — it's heavy binary content (docx, xlsx, mp4, zip).

Three strategies inside Codex:

1. **Inline** — ask the user to paste the section you need.
2. **Session attachments** — treat files attached to the Codex task as KB input.
3. **Committed \`kb/\` folder** — if the user has deliberately committed KB assets, read from there.

**Never fabricate KB content.** If needed and absent, ask the user.

---

## 6. Rules

- **Always emit the 5-phase block** on \`/go\` and \`/atlas\` — it IS the product, not scaffolding.
- **Never commit \`.env\`** — \`.gitignore\` protects it.
- **Never pass raw user prompts to Gemini** — always via template.
- **Never read large binaries directly** — use Gemini \`analyze\` mode.
- **Deliver one polished artifact**, not multiple drafts.
- If routing is unclear, load \`.claude/agents/master-chief.md\` and follow it step by step.

---

## 7. Examples

\`\`\`
User: /go 5 headlines pra campanha de Picanha de Maio do Steak Store
You:  [5-phase block]
      → load copy-squad-eugene-schwartz.md + copy-squad-gary-halbert.md
      → 5 headlines at 3 awareness levels
      → 1 winner recommended with rationale

User: /go gera uma foto hero pro Tomahawk em estilo dark/moody
You:  [5-phase block]
      → wrap via tools/gemini-prompts/image-generation.md
      → node tools/gemini-call.js image ... --out tools/gemini-output/tomahawk-hero.png
      → deliver path + preview intent

User: /copy-squad:write-vsl-script
You:  execute .claude/commands/copy-squad/write-vsl-script.md literally

User: audita o projeto
You:  (no slash) → treat as /go → [5-phase block] → diagnosis
\`\`\`

---

## 8. File layout

\`\`\`
AGENTS.md                          ← this file (Codex entry)
CLAUDE.md                          ← Claude Code entry (mirror)
MASTER_WORKFLOW.md                 ← full ATLAS protocol spec
README.md                          ← human-facing quickstart

.claude/
├── agents/
│   ├── master-chief.md            ← ATLAS
│   └── <squad>-<agent>.md × ${totalSquadAgs}
└── commands/
    ├── go.md                      ← /go entry
    ├── atlas.md                   ← /atlas alias
    └── <squad>/<task>.md × ${totalCommands}

tools/
├── gemini-call.js                 ← Gemini wrapper (zero-deps)
├── gemini-prompts/                ← 8 max-capability templates + README
└── gemini-output/                 ← generated artifacts (gitignored)

squads/                            ← regeneration sources (yaml + agents + tasks + workflows)
install-squads.js                  ← bulk installer — re-runs to rebuild .claude/ and plugins/
deploy-to-codex.js                 ← this deploy script
\`\`\`

---

## 9. Regenerate

\`\`\`bash
node install-squads.js
\`\`\`

---

## 10. For the user — first-run checklist on Codex

1. Open Codex → New Task → Connect this repo.
2. Settings → Environment variables → add \`GEMINI_API_KEY\`.
3. In the task input, type \`/go <anything>\`.
4. ATLAS emits the 5-phase block and delivers.

_Last updated by deploy-to-codex.js at ${new Date().toISOString().slice(0, 10)}._
`;

  fs.writeFileSync("AGENTS.md", md, "utf8");
  ok(`AGENTS.md written (${md.length} bytes)`);
}

// ═════════════════════════════════════════════════════════════════════
// README.md
// ═════════════════════════════════════════════════════════════════════
function generateReadme() {
  if (fs.existsSync("README.md") && !args.force) {
    info("README.md existe — mantido (use --force para sobrescrever)");
    return;
  }
  const md = `# Synkra AIOS

Single-operator AI Operating System. Runs in both **Claude Code** and **OpenAI Codex** with identical UX.

- **ATLAS** master orchestrator (5-phase critical analysis before every delegation)
- **12 squads · 145 agents · 146 commands**
- **Gemini API wrapper** + 8 max-capability prompt templates
- Entry points: \`/go\`, \`/atlas\`, plus \`/<squad>:<task>\`

## Quick start

### Claude Code
\`\`\`
/go <anything>
\`\`\`

### OpenAI Codex
1. Connect this repo to Codex.
2. Settings → Environment variables → set \`GEMINI_API_KEY\`.
3. Type \`/go <anything>\`.

## Docs

- \`AGENTS.md\` — Codex entry point (full behavioral contract)
- \`CLAUDE.md\` — Claude Code entry point (mirror)
- \`MASTER_WORKFLOW.md\` — full ATLAS protocol spec

## Regenerate squads

\`\`\`bash
node install-squads.js
\`\`\`

## Ship updates to Codex

\`\`\`bash
node deploy-to-codex.js --repo <name> [--public] [--dry-run]
\`\`\`
`;
  fs.writeFileSync("README.md", md, "utf8");
  ok("README.md written");
}

// ═════════════════════════════════════════════════════════════════════
// Git
// ═════════════════════════════════════════════════════════════════════
function gitSetup() {
  const branch = args.branch || "main";
  const isRepo = shTry("git rev-parse --is-inside-work-tree").ok;
  if (!isRepo) {
    shQuiet(`git init -b ${branch}`);
    ok(`git init -b ${branch}`);
  } else {
    const b = shTry("git rev-parse --abbrev-ref HEAD").out || "?";
    ok(`repo existente (branch: ${b})`);
  }

  // Silence CRLF warnings on Windows (harmless but noisy)
  shTry("git config core.autocrlf true");
  shTry("git config core.safecrlf false");

  shQuiet("git add -A");
  const staged = shTry("git diff --cached --name-only").out || "";
  const count = staged.split("\n").filter(Boolean).length;
  ok(`${count} arquivos staged`);

  const envStaged = shTry("git diff --cached --name-only -- .env .env.local .env.production").out;
  if (envStaged) die(`.env staged: ${envStaged} — ABORTA. Confira .gitignore.`);
  return { count };
}

function remoteSetup(pre) {
  const existing = shTry("git config --get remote.origin.url");
  if (existing.ok && existing.out) {
    ok(`remote origin = ${existing.out}`);
    return { url: existing.out, created: false };
  }

  if (!args.repo) die("--repo <name> é obrigatório quando não há remote");
  const repo = args.repo;
  const vis  = args.visibility || "private";
  const owner = args.owner;
  const repoArg = owner ? `${owner}/${repo}` : repo;

  if (pre.ghAvail) {
    const cmd = `gh repo create ${repoArg} --${vis} --source=. --remote=origin`;
    info(`exec: ${cmd}`);
    sh(cmd);
    const url = shTry("git config --get remote.origin.url").out;
    ok(`repo criado: ${url}`);
    return { url, created: true };
  }

  warn("gh CLI ausente — cria o repo manualmente:");
  const ghUrl = `https://github.com/new?name=${encodeURIComponent(repo)}&visibility=${vis}`;
  console.log(`
      1. Abra: ${ghUrl}
      2. Crie SEM README/.gitignore/license (já temos).
      3. Copie o SSH ou HTTPS URL.
      4. Rode:
           git remote add origin <URL>
           git push -u origin ${args.branch || "main"}
`);
  die("gh CLI ausente — termina os passos manuais acima e re-rode com --no-push, ou instala gh.");
}

function commitAndPush(remote) {
  const hasCommits = shTry("git rev-parse HEAD").ok;
  const diffCached = shTry("git diff --cached --name-only").out;
  if (diffCached) {
    const msg = hasCommits
      ? "Update: regenerate AGENTS.md + README.md"
      : "Initial: ATLAS + 12 squads + Gemini wrapper + AGENTS.md for Codex";
    shQuiet(`git commit -m "${msg}"`);
    ok(`commit: ${msg}`);
  } else if (!hasCommits) {
    die("nada staged e sem commits — impossível push");
  } else {
    info("nenhuma mudança — pulando commit");
  }

  if (args.noPush) { info("--no-push → pulando push"); return; }
  const branch = args.branch || "main";
  sh(`git push -u origin ${branch}`);
  ok(`push → origin/${branch}`);
}

// ═════════════════════════════════════════════════════════════════════
// Helpers
// ═════════════════════════════════════════════════════════════════════
function sh(cmd, opts = {}) {
  return execSync(cmd, { stdio: "inherit", encoding: "utf8", ...opts });
}
// shQuiet: swallow stderr (useful for git's harmless CRLF warnings on Windows)
function shQuiet(cmd) {
  return execSync(cmd, { stdio: ["inherit", "inherit", "ignore"], encoding: "utf8" });
}
function shTry(cmd) {
  try { return { ok: true, out: execSync(cmd, { stdio: "pipe", encoding: "utf8" }).trim() }; }
  catch (e) { return { ok: false, err: e }; }
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    switch (a) {
      case "--help": case "-h":  out.help = true; break;
      case "--dry-run":          out.dryRun = true; break;
      case "--no-push":          out.noPush = true; break;
      case "--private":          out.visibility = "private"; break;
      case "--public":           out.visibility = "public"; break;
      case "--force":            out.force = true; break;
      case "--repo":             out.repo = argv[++i]; break;
      case "--owner":            out.owner = argv[++i]; break;
      case "--branch":           out.branch = argv[++i]; break;
      default:
        if (a.startsWith("--")) out[a.slice(2)] = argv[++i];
    }
  }
  return out;
}

function banner() {
  console.log(`
${C.mgn}${C.b}╔══════════════════════════════════════════════════════╗
║  Synkra AIOS  →  OpenAI Codex deployer               ║
║  ships ATLAS + 12 squads + Gemini to GitHub          ║
╚══════════════════════════════════════════════════════╝${C.rst}`);
}

function summary(remote) {
  console.log(`\n${C.grn}${C.b}━━━━━━━━━━━━━━━━━━━━  DONE  ━━━━━━━━━━━━━━━━━━━━${C.rst}\n`);
  if (remote && remote.url) {
    const webUrl = remote.url
      .replace(/\.git$/, "")
      .replace(/^git@github\.com:/, "https://github.com/");
    console.log(`  ${C.b}Repo:${C.rst}       ${webUrl}`);
  }
  console.log(`  ${C.b}Next:${C.rst}
    1. Codex → Connect repository
    2. Codex → Settings → Environment variables → add ${C.cyn}GEMINI_API_KEY${C.rst}
    3. Type ${C.cyn}/go <anything>${C.rst} → ATLAS takes over
`);
}

function printHelp() {
  console.log(`
${C.b}deploy-to-codex.js${C.rst} — ship Synkra AIOS to GitHub for OpenAI Codex

${C.b}Usage${C.rst}
  node deploy-to-codex.js --repo <name> [options]

${C.b}Options${C.rst}
  --repo <name>      repo name (required if no remote yet)
  --owner <user>     GitHub owner/org (default: authed user)
  --private          create as private (DEFAULT)
  --public           create as public
  --branch <name>    branch name (default: main)
  --dry-run          stop before remote ops
  --no-push          commit locally but skip push
  --force            overwrite README.md if exists
  --help, -h         this help

${C.b}What it does${C.rst}
  1. Preflight (node/git/gh)
  2. Scan tracked tree for secret leaks (Google/OpenAI/Anthropic/GitHub/Slack keys)
  3. Verify + augment .gitignore
  4. Generate AGENTS.md (Codex entry point)
  5. Generate README.md (unless --force)
  6. git init + stage + commit
  7. gh repo create (or fallback to manual instructions)
  8. git push

${C.b}Examples${C.rst}
  node deploy-to-codex.js --repo synkra-aios --private
  node deploy-to-codex.js --repo synkra-aios --public --force
  node deploy-to-codex.js --dry-run
`);
}
