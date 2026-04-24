#!/usr/bin/env node
/**
 * Install Synkra AIOS squads as native Claude Code components.
 *
 * Generates two parallel structures:
 *
 *  A) Project-level direct install (works immediately in this folder):
 *     .claude/agents/<squad>-<agent>.md      Subagents (flat, prefixed)
 *     .claude/commands/<squad>/<task>.md     Slash commands (namespaced)
 *
 *  B) Plugin marketplace (for /plugin install in coworking sessions):
 *     .claude-plugin/marketplace.json        Marketplace manifest
 *     plugins/<squad>/.claude-plugin/plugin.json   Per-squad plugin manifest
 *     plugins/<squad>/agents/<agent>.md      Agent files (no prefix needed inside plugin)
 *     plugins/<squad>/commands/<task>.md     Command files (flat per plugin spec)
 *
 *  C) Master CLAUDE.md user guide.
 */

const fs = require("fs");
const path = require("path");

const ROOT = __dirname;
const SQUADS_DIR = ROOT;
const OUT_AGENTS = path.join(ROOT, ".claude", "agents");
const OUT_COMMANDS = path.join(ROOT, ".claude", "commands");
const OUT_PLUGINS = path.join(ROOT, "plugins");
const OUT_MARKETPLACE = path.join(ROOT, ".claude-plugin");

function mkdirp(p) { fs.mkdirSync(p, { recursive: true }); }
function rimraf(p) { fs.rmSync(p, { recursive: true, force: true }); }

function readIfExists(p) {
  try { return fs.readFileSync(p, "utf8"); } catch { return null; }
}

function listDir(p) {
  try { return fs.readdirSync(p, { withFileTypes: true }); } catch { return []; }
}

function extractAgentDescription(content, fallback) {
  const patterns = [
    /whenToUse:\s*"([^"\n]+)"/,
    /whenToUse:\s*'([^'\n]+)'/,
    /whenToUse:\s*\|?\s*\n\s*([^\n]+)/,
    /description:\s*"([^"\n]+)"/,
    /description:\s*'([^'\n]+)'/,
    /ACTIVATION-NOTICE:\s*([^\n]+)/,
    /^>\s*(.+)$/m,
    /##\s*Purpose\s*\n+([^\n#][^\n]*(?:\n[^\n#][^\n]*)*)/,
    /##\s*Objetivo\s*\n+([^\n#][^\n]*(?:\n[^\n#][^\n]*)*)/,
  ];
  for (const re of patterns) {
    const m = content.match(re);
    if (m && m[1]) {
      return m[1].replace(/"/g, "'").replace(/\s+/g, " ").trim().slice(0, 450);
    }
  }
  return fallback;
}

function extractAgentTitle(content) {
  const m = content.match(/^#\s+(.+)$/m);
  return m ? m[1].trim() : null;
}

function pickModel(agentName) {
  const opusKeywords = [
    "chief", "chair", "orchestrator", "architect", "advisor",
    "mastery", "council", "board",
  ];
  const n = agentName.toLowerCase();
  if (opusKeywords.some(k => n.includes(k))) return "opus";
  return "sonnet";
}

function agentFrontmatter(name, description, model, squad) {
  const safeDesc = description.replace(/"/g, '\\"').replace(/\n/g, " ");
  return [
    "---",
    `name: ${name}`,
    `description: "${safeDesc}"`,
    `model: ${model}`,
    `squad: ${squad}`,
    "---",
    "",
  ].join("\n");
}

function commandFrontmatter(description, argumentHint) {
  const safeDesc = description.replace(/"/g, '\\"').replace(/\n/g, " ");
  const lines = [
    "---",
    `description: "${safeDesc}"`,
  ];
  if (argumentHint) lines.push(`argument-hint: ${argumentHint}`);
  lines.push("---", "");
  return lines.join("\n");
}

function extractSquadManifest(squadDir) {
  const candidates = ["squad.yaml", "config.yaml"];
  let raw = null, source = null;
  for (const c of candidates) {
    raw = readIfExists(path.join(squadDir, c));
    if (raw) { source = c; break; }
  }
  if (!raw) return null;
  const descM = raw.match(/^description:\s*"([^"]+)"/m)
             || raw.match(/^\s{2,}description:\s*"([^"]+)"/m)
             || raw.match(/description:\s*\|\s*\n((?:\s{2,}.+\n?)+)/);
  const shortM = raw.match(/^short-title:\s*"([^"]+)"/m)
              || raw.match(/^\s{2,}display_name:\s*"([^"]+)"/m);
  const slashM = raw.match(/^slashPrefix:\s*"([^"]+)"/m);
  const nameM = raw.match(/^name:\s*(.+)$/m)
             || raw.match(/^\s{2,}name:\s*(.+)$/m);
  const versionM = raw.match(/^version:\s*"([^"]+)"/m)
                || raw.match(/^\s{2,}version:\s*"([^"]+)"/m);
  const tagsM = raw.match(/^tags:\s*\n((?:\s+-\s+.+\n?)+)/m)
             || raw.match(/^\s{2,}keywords:\s*\n((?:\s+-\s+.+\n?)+)/m);
  let description = "";
  if (descM) description = descM[1].replace(/\s+/g, " ").trim();
  let tags = [];
  if (tagsM) {
    tags = tagsM[1].split("\n")
      .map(l => l.replace(/^\s*-\s*/, "").trim())
      .filter(Boolean);
  }
  return {
    name: nameM ? nameM[1].trim() : path.basename(squadDir),
    shortTitle: shortM ? shortM[1] : null,
    description,
    slashPrefix: slashM ? slashM[1] : path.basename(squadDir),
    version: versionM ? versionM[1] : "1.0.0",
    tags,
    sourceFile: source,
  };
}

const stats = { squads: 0, agents: 0, tasks: 0, workflows: 0, plugins: 0 };
const squadSummaries = [];

function processSquad(squadDirName) {
  const squadDir = path.join(SQUADS_DIR, squadDirName);
  if (!fs.statSync(squadDir).isDirectory()) return;
  if (squadDirName.startsWith("_") || squadDirName.startsWith(".")) return;
  if (["plugins", "node_modules"].includes(squadDirName)) return;

  const manifest = extractSquadManifest(squadDir);
  if (!manifest) return;
  stats.squads++;

  const summary = {
    key: squadDirName,
    name: manifest.name,
    shortTitle: manifest.shortTitle,
    description: manifest.description,
    version: manifest.version,
    tags: manifest.tags,
    agents: [],
    commands: [],
  };

  // Plugin folder for this squad
  const pluginDir = path.join(OUT_PLUGINS, squadDirName);
  const pluginAgentsDir = path.join(pluginDir, "agents");
  const pluginCommandsDir = path.join(pluginDir, "commands");
  const pluginManifestDir = path.join(pluginDir, ".claude-plugin");
  mkdirp(pluginAgentsDir);
  mkdirp(pluginCommandsDir);
  mkdirp(pluginManifestDir);

  // === Agents ===
  const agentsDir = path.join(squadDir, "agents");
  for (const entry of listDir(agentsDir)) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    const srcPath = path.join(agentsDir, entry.name);
    const raw = fs.readFileSync(srcPath, "utf8");
    const baseName = entry.name.replace(/\.md$/, "");
    const prefixedName = `${squadDirName}-${baseName}`;
    const description = extractAgentDescription(
      raw,
      `${manifest.shortTitle || manifest.name} — ${baseName}. ${manifest.description}`
    );
    const title = extractAgentTitle(raw) || baseName;
    const model = pickModel(baseName);

    const cleanedBody = raw.replace(/^#\s+.+\n+/, "");
    const headerProject = [
      `# ${title}`,
      ``,
      `> Squad: **${manifest.shortTitle || manifest.name}** (\`${squadDirName}\`)`,
      `> Identifier: \`${prefixedName}\``,
      ``,
      `---`,
      ``,
    ].join("\n");
    const headerPlugin = [
      `# ${title}`,
      ``,
      `> Squad: **${manifest.shortTitle || manifest.name}** (\`${squadDirName}\`)`,
      ``,
      `---`,
      ``,
    ].join("\n");

    // A) Project-level (flat, prefixed)
    const fmProject = agentFrontmatter(prefixedName, description, model, squadDirName);
    fs.writeFileSync(
      path.join(OUT_AGENTS, `${prefixedName}.md`),
      fmProject + headerProject + cleanedBody
    );

    // B) Plugin (no prefix needed — plugin scope isolates)
    const fmPlugin = agentFrontmatter(baseName, description, model, squadDirName);
    fs.writeFileSync(
      path.join(pluginAgentsDir, `${baseName}.md`),
      fmPlugin + headerPlugin + cleanedBody
    );

    stats.agents++;
    summary.agents.push({ name: prefixedName, base: baseName, title, model, description });
  }

  // === Tasks → slash commands ===
  const tasksDir = path.join(squadDir, "tasks");
  const projectCmdDir = path.join(OUT_COMMANDS, squadDirName);
  for (const entry of listDir(tasksDir)) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    mkdirp(projectCmdDir);
    const srcPath = path.join(tasksDir, entry.name);
    const raw = fs.readFileSync(srcPath, "utf8");
    const baseName = entry.name.replace(/\.md$/, "");
    const fallbackDesc = `${manifest.shortTitle || manifest.name} — ${baseName.replace(/-/g, " ")}`;
    const description = extractAgentDescription(raw, fallbackDesc);
    const fm = commandFrontmatter(description, "[contexto]");

    const headerProject = [
      `# /${squadDirName}:${baseName}`,
      ``,
      `> Task from **${manifest.shortTitle || manifest.name}**.`,
      ``,
      `User context: $ARGUMENTS`,
      ``,
      `---`,
      ``,
    ].join("\n");
    const headerPlugin = [
      `# /${baseName}`,
      ``,
      `> Task from **${manifest.shortTitle || manifest.name}** plugin.`,
      ``,
      `User context: $ARGUMENTS`,
      ``,
      `---`,
      ``,
    ].join("\n");

    fs.writeFileSync(path.join(projectCmdDir, `${baseName}.md`), fm + headerProject + raw);
    fs.writeFileSync(path.join(pluginCommandsDir, `${baseName}.md`), fm + headerPlugin + raw);
    stats.tasks++;
    summary.commands.push({
      type: "task",
      slashProject: `/${squadDirName}:${baseName}`,
      slashPlugin: `/${baseName}`,
      description,
    });
  }

  // === Workflows → slash commands ===
  const wfDir = path.join(squadDir, "workflows");
  for (const entry of listDir(wfDir)) {
    if (!entry.isFile() || !/\.(ya?ml|md)$/.test(entry.name)) continue;
    mkdirp(projectCmdDir);
    const srcPath = path.join(wfDir, entry.name);
    const raw = fs.readFileSync(srcPath, "utf8");
    const baseName = entry.name.replace(/\.(ya?ml|md)$/, "");
    const description = `Workflow ${baseName} from ${manifest.shortTitle || manifest.name}`;
    const fm = commandFrontmatter(description, "[contexto]");
    const isYaml = !entry.name.endsWith(".md");
    const headerProject = [
      `# /${squadDirName}:${baseName}`,
      ``,
      `> Workflow from **${manifest.shortTitle || manifest.name}**.`,
      ``,
      `User context: $ARGUMENTS`,
      ``,
      `---`,
      ``,
      isYaml ? "```yaml" : "",
    ].filter(l => l !== null).join("\n");
    const headerPlugin = [
      `# /${baseName}`,
      ``,
      `> Workflow from **${manifest.shortTitle || manifest.name}** plugin.`,
      ``,
      `User context: $ARGUMENTS`,
      ``,
      `---`,
      ``,
      isYaml ? "```yaml" : "",
    ].filter(l => l !== null).join("\n");
    const footer = isYaml ? "\n```\n" : "\n";

    fs.writeFileSync(path.join(projectCmdDir, `${baseName}.md`), fm + headerProject + "\n" + raw + footer);
    fs.writeFileSync(path.join(pluginCommandsDir, `${baseName}.md`), fm + headerPlugin + "\n" + raw + footer);
    stats.workflows++;
    summary.commands.push({
      type: "workflow",
      slashProject: `/${squadDirName}:${baseName}`,
      slashPlugin: `/${baseName}`,
      description,
    });
  }

  // === Per-plugin manifest ===
  const pluginJson = {
    name: squadDirName,
    description: manifest.description,
    version: manifest.version,
    author: { name: "Synkra AIOS" },
    license: "MIT",
    keywords: manifest.tags,
  };
  fs.writeFileSync(
    path.join(pluginManifestDir, "plugin.json"),
    JSON.stringify(pluginJson, null, 2)
  );

  // Per-plugin README
  const pluginReadme = [
    `# ${manifest.shortTitle || manifest.name}`,
    ``,
    manifest.description,
    ``,
    `## Agents (${summary.agents.length})`,
    ``,
    ...summary.agents.map(a => `- **${a.base}** — ${a.description.slice(0, 120)}`),
    ``,
    `## Commands (${summary.commands.length})`,
    ``,
    ...summary.commands.map(c => `- \`${c.slashPlugin}\` — ${c.description.slice(0, 120)}`),
    ``,
  ].join("\n");
  fs.writeFileSync(path.join(pluginDir, "README.md"), pluginReadme);

  stats.plugins++;
  squadSummaries.push(summary);
}

// ----- Main execution -----

mkdirp(OUT_AGENTS);
mkdirp(OUT_COMMANDS);
mkdirp(OUT_PLUGINS);
mkdirp(OUT_MARKETPLACE);

const dirs = fs.readdirSync(SQUADS_DIR, { withFileTypes: true })
  .filter(d => d.isDirectory())
  .map(d => d.name)
  .filter(n => !n.startsWith(".") && !n.startsWith("_") && !["plugins", "node_modules"].includes(n));

for (const d of dirs) processSquad(d);

// ----- Marketplace manifest -----
const marketplace = {
  name: "synkra-squads",
  owner: { name: "Synkra AIOS" },
  metadata: {
    description: "12 squads estratégicos (144+ agentes, 144+ commands) para copywriting, traffic, branding, storytelling, data, design, C-level, advisory, cybersecurity, movement, Hormozi e Claude Code mastery.",
    version: "1.0.0",
    pluginRoot: "../plugins",
  },
  plugins: squadSummaries.map(s => ({
    name: s.key,
    source: `../plugins/${s.key}`,
    description: s.description,
    version: s.version,
    keywords: s.tags,
  })),
};
fs.writeFileSync(
  path.join(OUT_MARKETPLACE, "marketplace.json"),
  JSON.stringify(marketplace, null, 2)
);

// ----- Master CLAUDE.md index -----
const claudeMd = [
  "# Synkra AIOS Squads — Claude Code Install",
  "",
  `Instalados em \`.claude/\` deste projeto: **${stats.squads} squads**, **${stats.agents} agentes**, **${stats.tasks} tasks** e **${stats.workflows} workflows** como slash commands.`,
  "",
  "## Como usar (uso direto)",
  "",
  "Tudo já está pronto e descoberto pelo Claude Code automaticamente quando este folder é o cwd:",
  "",
  "- **Agentes**: invoque pelo Agent tool com o `name` (ex.: `advisory-board-board-chair`, `copy-squad-eugene-schwartz`). O roteador também escolhe automaticamente baseado em descrição.",
  "- **Slash commands**: digite `/` e veja a lista — namespaced por squad (ex.: `/advisory-board:diagnose`, `/copy-squad:write-vsl-script`).",
  "",
  "## Como usar (coworking via plugin marketplace)",
  "",
  "Cada squad também é empacotado como plugin independente. Em uma sessão de Cowork:",
  "",
  "```bash",
  "# Adicionar o marketplace local",
  "/plugin marketplace add ./",
  "",
  "# Listar squads disponíveis",
  "/plugin marketplace browse synkra-squads",
  "",
  "# Instalar um squad específico",
  "/plugin install advisory-board@synkra-squads",
  "/plugin install copy-squad@synkra-squads",
  "/plugin install hormozi-squad@synkra-squads",
  "```",
  "",
  "Quando instalado via plugin, os comandos ficam sem namespace (ex.: `/diagnose`, `/write-vsl-script`).",
  "",
  "## Squads disponíveis",
  "",
  ...squadSummaries.map(s => [
    `### ${s.shortTitle || s.name} (\`${s.key}\`)`,
    "",
    s.description,
    "",
    `- **Agentes (${s.agents.length})**: ${s.agents.map(a => `\`${a.name}\``).join(", ")}`,
    s.commands.length ? `- **Commands (${s.commands.length})**: ${s.commands.map(c => `\`${c.slashProject}\``).join(", ")}` : null,
    "",
  ].filter(Boolean).join("\n")),
  "",
  "## Estrutura no disco",
  "",
  "```",
  ".claude/                              # Project-level (uso direto neste folder)",
  "├── agents/                           # 144 subagentes (flat, prefixados por squad)",
  "└── commands/                         # 144 slash commands (namespaced por squad)",
  "    └── <squad>/<task>.md",
  "",
  ".claude-plugin/",
  "└── marketplace.json                  # Manifesto do marketplace (12 plugins)",
  "",
  "plugins/                              # Cada squad como plugin instalável",
  "└── <squad>/",
  "    ├── .claude-plugin/plugin.json",
  "    ├── README.md",
  "    ├── agents/                       # Agentes (sem prefix dentro do plugin)",
  "    └── commands/                     # Commands (flat dentro do plugin)",
  "",
  "squads/                               # Fonte original (squad.yaml + agents/tasks/workflows)",
  "└── <squad>/...",
  "```",
  "",
  "## Regenerar",
  "",
  "Edite os arquivos-fonte em `squads/<nome>/` e rode:",
  "",
  "```bash",
  "node install-squads.js",
  "```",
  "",
].join("\n");
fs.writeFileSync(path.join(ROOT, "CLAUDE.md"), claudeMd);

console.log(JSON.stringify({
  ok: true,
  stats,
  squads: squadSummaries.map(s => ({
    key: s.key,
    agents: s.agents.length,
    commands: s.commands.length,
  })),
}, null, 2));
