# Synkra AIOS — Claude Code Install (com ATLAS Master Orchestrator)

Instalado neste projeto: **1 master orchestrator (ATLAS)**, **12 squads**, **145 agentes** (1 master + 144 squad), **120 tasks**, **24 workflows**, **2 entry-point commands** (`/go` e `/atlas`), **1 wrapper Gemini API** (text/image/video/multimodal/embed) e **8 templates de prompt master**.

## ⚡ COMO USAR (modo recomendado — 1 comando)

**Tudo passa pelo ATLAS.** Digite:

```
/go <o que você quer, em linguagem natural>
```

ou o alias:

```
/atlas <...>
```

ATLAS é o Master Chief Orchestrator. Ele SEMPRE executa uma análise crítica de 5 fases ANTES de delegar:

1. **Intent Decoding** — qual o pedido real, stakes, ambiguidades
2. **Knowledge Base Inventory** — quais arquivos da KB consultar (Steak Store / AF / Stockyards)
3. **Squad Routing Diagnosis** — qual squad/agente é o certo
4. **Gemini Augmentation** — precisa Gemini? qual modelo? qual template?
5. **Execution Plan + Validation Gates** — passos, donos, critério de "pronto"

Depois executa, sintetiza, e entrega UM deliverable polido.

📖 **Documentação completa:** ver `MASTER_WORKFLOW.md`

### Exemplos
```
/go 5 headlines pra campanha de Picanha de Maio do Steak Store
/go audita a proposta de rebrand da Stockyards e dá top-3 fixes
/go gera uma foto hero pro Tomahawk em estilo dark/moody
/go reel de 8s do Top Rib na grelha — vertical
/go plano de mídia pra lançar AF em Maio com R$ 30k
```

## Como usar (uso direto — modo power user)

Quando você sabe exatamente qual squad chamar (e não precisa da análise crítica):

- **Agentes**: invoque pelo Agent tool com o `name` (ex.: `advisory-board-board-chair`, `copy-squad-eugene-schwartz`). O roteador também escolhe automaticamente baseado em descrição.
- **Slash commands**: digite `/` e veja a lista — namespaced por squad (ex.: `/advisory-board:diagnose`, `/copy-squad:write-vsl-script`).

> ⚠️ Para qualquer pedido não-trivial, use **`/go`** — a análise prévia evita 80% dos erros de roteamento.

## Como usar (coworking via plugin marketplace)

Cada squad também é empacotado como plugin independente. Em uma sessão de Cowork:

```bash
# Adicionar o marketplace local
/plugin marketplace add ./

# Listar squads disponíveis
/plugin marketplace browse synkra-squads

# Instalar um squad específico
/plugin install advisory-board@synkra-squads
/plugin install copy-squad@synkra-squads
/plugin install hormozi-squad@synkra-squads
```

Quando instalado via plugin, os comandos ficam sem namespace (ex.: `/diagnose`, `/write-vsl-script`).

## Squads disponíveis

### Advisory Board (`advisory-board`)
Board de 11 conselheiros estrategicos — Ray Dalio, Charlie Munger, Naval Ravikant, Peter Thiel, Reid Hoffman, Simon Sinek, Brene Brown, e mais.
- **Agentes (11)**: `advisory-board-board-chair`, `advisory-board-brene-brown`, `advisory-board-charlie-munger`, `advisory-board-derek-sivers`, `advisory-board-naval-ravikant`, `advisory-board-patrick-lencioni`, `advisory-board-peter-thiel`, `advisory-board-ray-dalio`, `advisory-board-reid-hoffman`, `advisory-board-simon-sinek`, `advisory-board-yvon-chouinard`
- **Commands (9)**: `/advisory-board:convene-board`, `/advisory-board:diagnose`, `/advisory-board:evaluate-scaling`, `/advisory-board:get-founder-counsel`, `/advisory-board:resolve-culture-crisis`, `/advisory-board:review`, `/advisory-board:seek-investment-counsel`, `/advisory-board:wf-board-meeting`, `/advisory-board:wf-decision-framework`
### Brand Squad (`brand-squad`)
O squad definitivo de estratégia de marca — 10 pensadores lendários de branding clonados como agentes de IA, mais 4 especialistas funcionais e 1 orquestrador. Cobre brand equity, posicionamento, identidade, arquitetura e crescimento.
- **Agentes (15)**: `brand-squad-al-ries`, `brand-squad-alina-wheeler`, `brand-squad-archetype-consultant`, `brand-squad-brand-chief`, `brand-squad-byron-sharp`, `brand-squad-david-aaker`, `brand-squad-denise-yohn`, `brand-squad-domain-scout`, `brand-squad-donald-miller`, `brand-squad-emily-heyward`, `brand-squad-jean-noel-kapferer`, `brand-squad-kevin-keller`, `brand-squad-marty-neumeier`, `brand-squad-miller-sticky-brand`, `brand-squad-naming-strategist`
- **Commands (11)**: `/brand-squad:audit-brand`, `/brand-squad:build-identity`, `/brand-squad:create-brand-story`, `/brand-squad:create-positioning`, `/brand-squad:design-architecture`, `/brand-squad:diagnose`, `/brand-squad:generate-names`, `/brand-squad:map-archetype`, `/brand-squad:review`, `/brand-squad:wf-brand-creation`, `/brand-squad:wf-rebrand`
### C-Level Squad (`c-level-squad`)
C-suite virtual de 6 executivos — CEO (Vision Chief), COO, CMO, CTO, CIO, CAIO. Estrategia, operacoes, marketing, tecnologia, AI.
- **Agentes (6)**: `c-level-squad-caio-architect`, `c-level-squad-cio-engineer`, `c-level-squad-cmo-architect`, `c-level-squad-coo-orchestrator`, `c-level-squad-cto-architect`, `c-level-squad-vision-chief`
- **Commands (9)**: `/c-level-squad:design-operations`, `/c-level-squad:diagnose`, `/c-level-squad:evaluate-technology`, `/c-level-squad:plan-fundraise`, `/c-level-squad:plan-go-to-market`, `/c-level-squad:review`, `/c-level-squad:set-vision`, `/c-level-squad:wf-board-presentation`, `/c-level-squad:wf-strategic-planning`
### Claude Code Mastery Squad (`claude-code-mastery`)
ALL agents understand AIOS-core architecture
- **Agentes (8)**: `claude-code-mastery-claude-mastery-chief`, `claude-code-mastery-config-engineer`, `claude-code-mastery-hooks-architect`, `claude-code-mastery-mcp-integrator`, `claude-code-mastery-project-integrator`, `claude-code-mastery-roadmap-sentinel`, `claude-code-mastery-skill-craftsman`, `claude-code-mastery-swarm-orchestrator`
- **Commands (29)**: `/claude-code-mastery:audit-integration`, `/claude-code-mastery:audit-settings`, `/claude-code-mastery:audit-setup`, `/claude-code-mastery:brownfield-setup`, `/claude-code-mastery:ci-cd-setup`, `/claude-code-mastery:claude-md-engineer`, `/claude-code-mastery:configure-claude-code`, `/claude-code-mastery:context-rot-audit`, `/claude-code-mastery:create-agent-definition`, `/claude-code-mastery:create-rules`, `/claude-code-mastery:create-team-topology`, `/claude-code-mastery:diagnose`, `/claude-code-mastery:enterprise-config`, `/claude-code-mastery:hook-designer`, `/claude-code-mastery:integrate-project`, `/claude-code-mastery:mcp-integration-plan`, `/claude-code-mastery:mcp-workflow`, `/claude-code-mastery:multi-project-setup`, `/claude-code-mastery:optimize-context`, `/claude-code-mastery:optimize-workflow`, `/claude-code-mastery:parallel-decomposition`, `/claude-code-mastery:permission-strategy`, `/claude-code-mastery:sandbox-setup`, `/claude-code-mastery:setup-repository`, `/claude-code-mastery:setup-wizard`, `/claude-code-mastery:worktree-strategy`, `/claude-code-mastery:wf-audit-complete`, `/claude-code-mastery:wf-knowledge-update`, `/claude-code-mastery:wf-project-setup`
### Copy Squad (`copy-squad`)
Squad de elite com 23 agentes de copywriting — 22 copywriters lendários + 1 orquestrador. Cobre direct response, email, funis, VSLs, cartas de vendas, ofertas e copywriting de marca.
- **Agentes (23)**: `copy-squad-andre-chaperon`, `copy-squad-ben-settle`, `copy-squad-claude-hopkins`, `copy-squad-clayton-makepeace`, `copy-squad-copy-chief`, `copy-squad-dan-kennedy`, `copy-squad-dan-koe`, `copy-squad-david-deutsch`, `copy-squad-david-ogilvy`, `copy-squad-eugene-schwartz`, `copy-squad-frank-kern`, `copy-squad-gary-bencivenga`, `copy-squad-gary-halbert`, `copy-squad-jim-rutz`, `copy-squad-joe-sugarman`, `copy-squad-john-carlton`, `copy-squad-jon-benson`, `copy-squad-parris-lampropoulos`, `copy-squad-robert-collier`, `copy-squad-russell-brunson`, `copy-squad-ry-schwartz`, `copy-squad-stefan-georgi`, `copy-squad-todd-brown`
- **Commands (15)**: `/copy-squad:analyze-copy`, `/copy-squad:create-funnel-copy`, `/copy-squad:create-offer`, `/copy-squad:critique-copy`, `/copy-squad:diagnose`, `/copy-squad:review`, `/copy-squad:write-ad-copy`, `/copy-squad:write-bullets`, `/copy-squad:write-email-sequence`, `/copy-squad:write-headline`, `/copy-squad:write-landing-page`, `/copy-squad:write-sales-letter`, `/copy-squad:write-vsl-script`, `/copy-squad:wf-copy-review-cycle`, `/copy-squad:wf-full-copy-project`
### Cybersecurity Squad (`cybersecurity`)
Squad de 15 agentes de ciberseguranca. Pentest, red team, blue team, AppSec, incident response, recon, exploitation — tudo com framework etico.
- **Agentes (15)**: `cybersecurity-busterer`, `cybersecurity-cartographer`, `cybersecurity-chris-sanders`, `cybersecurity-command-generator`, `cybersecurity-cyber-chief`, `cybersecurity-dirber`, `cybersecurity-fuzzer`, `cybersecurity-georgia-weidman`, `cybersecurity-jim-manico`, `cybersecurity-marcus-carey`, `cybersecurity-omar-santos`, `cybersecurity-peter-kim`, `cybersecurity-ripper`, `cybersecurity-rogue`, `cybersecurity-shannon-runner`
- **Commands (11)**: `/cybersecurity:analyze-vulnerability`, `/cybersecurity:assess-security`, `/cybersecurity:audit-app-security`, `/cybersecurity:diagnose`, `/cybersecurity:generate-commands`, `/cybersecurity:respond-incident`, `/cybersecurity:review`, `/cybersecurity:run-pentest`, `/cybersecurity:run-recon`, `/cybersecurity:wf-incident-response`, `/cybersecurity:wf-pentest-engagement`
### Data Squad (`data-squad`)
Squad de 7 estrategistas data-driven — analytics (Kaushik), CLV (Fader), growth (Ellis), community (Spinks), customer success (Mehta), audience (Kao).
- **Agentes (7)**: `data-squad-avinash-kaushik`, `data-squad-data-chief`, `data-squad-david-spinks`, `data-squad-nick-mehta`, `data-squad-peter-fader`, `data-squad-sean-ellis`, `data-squad-wes-kao`
- **Commands (9)**: `/data-squad:analyze-data`, `/data-squad:build-audience`, `/data-squad:build-community-strategy`, `/data-squad:diagnose`, `/data-squad:measure-growth`, `/data-squad:optimize-retention`, `/data-squad:review`, `/data-squad:wf-analytics-setup`, `/data-squad:wf-growth-sprint`
### Design Squad (`design-squad`)
Squad de design operations — 3 experts (Brad Frost, Dan Mall, Dave Malouf) + 4 especialistas + 1 orquestrador. Design systems, UX, UI, visual.
- **Agentes (8)**: `design-squad-brad-frost`, `design-squad-dan-mall`, `design-squad-dave-malouf`, `design-squad-design-chief`, `design-squad-design-system-architect`, `design-squad-ui-engineer`, `design-squad-ux-designer`, `design-squad-visual-generator`
- **Commands (10)**: `/design-squad:audit-design`, `/design-squad:create-component-spec`, `/design-squad:create-design-system`, `/design-squad:design-ux-flow`, `/design-squad:diagnose`, `/design-squad:generate-handoff`, `/design-squad:review`, `/design-squad:setup-design-ops`, `/design-squad:wf-design-system-creation`, `/design-squad:wf-feature-design`
### Hormozi Squad (`hormozi-squad`)
Squad de 16 agentes implementando os frameworks de Alex Hormozi. Offers, leads, pricing, sales, content, hooks, launch, retention, scaling.
- **Agentes (16)**: `hormozi-squad-hormozi-ads`, `hormozi-squad-hormozi-advisor`, `hormozi-squad-hormozi-audit`, `hormozi-squad-hormozi-chief`, `hormozi-squad-hormozi-closer`, `hormozi-squad-hormozi-content`, `hormozi-squad-hormozi-copy`, `hormozi-squad-hormozi-hooks`, `hormozi-squad-hormozi-launch`, `hormozi-squad-hormozi-leads`, `hormozi-squad-hormozi-models`, `hormozi-squad-hormozi-offers`, `hormozi-squad-hormozi-pricing`, `hormozi-squad-hormozi-retention`, `hormozi-squad-hormozi-scale`, `hormozi-squad-hormozi-workshop`
- **Commands (12)**: `/hormozi-squad:audit-business`, `/hormozi-squad:close-sale`, `/hormozi-squad:create-hooks`, `/hormozi-squad:create-offer`, `/hormozi-squad:design-workshop`, `/hormozi-squad:diagnose`, `/hormozi-squad:generate-leads`, `/hormozi-squad:plan-launch`, `/hormozi-squad:review`, `/hormozi-squad:set-pricing`, `/hormozi-squad:wf-business-turnaround`, `/hormozi-squad:wf-offer-creation`
### Movement Squad (`movement`)
Squad de 7 agentes para construcao de movimentos. Fenomenologia, identidade, manifestos, ciclos de crescimento, medicao de impacto.
- **Agentes (7)**: `movement-analista-de-impacto`, `movement-estrategista-de-ciclo`, `movement-fenomenologo`, `movement-identitario`, `movement-manifestador`, `movement-movement-architect`, `movement-movement-chief`
- **Commands (8)**: `/movement:analyze-phenomenon`, `/movement:build-movement`, `/movement:create-identity`, `/movement:diagnose`, `/movement:measure-impact`, `/movement:review`, `/movement:write-manifesto`, `/movement:wf-movement-launch`
### Storytelling Squad (`storytelling`)
Squad de 12 mestres do storytelling. Mitologia, screenwriting, narrativa pessoal, business storytelling, improviso, pitching, movimentos sociais.
- **Agentes (12)**: `storytelling-blake-snyder`, `storytelling-dan-harmon`, `storytelling-joseph-campbell`, `storytelling-keith-johnstone`, `storytelling-kindra-hall`, `storytelling-marshall-ganz`, `storytelling-matthew-dicks`, `storytelling-nancy-duarte`, `storytelling-oren-klaff`, `storytelling-park-howell`, `storytelling-shawn-coyne`, `storytelling-story-chief`
- **Commands (10)**: `/storytelling:analyze-story`, `/storytelling:build-narrative`, `/storytelling:create-pitch`, `/storytelling:create-presentation`, `/storytelling:diagnose`, `/storytelling:review`, `/storytelling:unblock-creative`, `/storytelling:write-manifesto`, `/storytelling:wf-brand-narrative`, `/storytelling:wf-story-development`
### Traffic Masters (`traffic-masters`)
Squad de 16 agentes especialistas em trafego pago. Facebook, YouTube, Google Ads, media buying, creative analysis, scaling, tracking.
- **Agentes (16)**: `traffic-masters-ad-midas`, `traffic-masters-ads-analyst`, `traffic-masters-creative-analyst`, `traffic-masters-depesh-mandalia`, `traffic-masters-fiscal`, `traffic-masters-kasim-aslam`, `traffic-masters-media-buyer`, `traffic-masters-molly-pittman`, `traffic-masters-nicholas-kusmich`, `traffic-masters-pedro-sobral`, `traffic-masters-performance-analyst`, `traffic-masters-pixel-specialist`, `traffic-masters-ralph-burns`, `traffic-masters-scale-optimizer`, `traffic-masters-tom-breeze`, `traffic-masters-traffic-chief`
- **Commands (11)**: `/traffic-masters:analyze-performance`, `/traffic-masters:audit-ad-account`, `/traffic-masters:create-ad-creative`, `/traffic-masters:create-ad-strategy`, `/traffic-masters:diagnose`, `/traffic-masters:manage-budget`, `/traffic-masters:review`, `/traffic-masters:scale-campaign`, `/traffic-masters:setup-tracking`, `/traffic-masters:wf-account-audit`, `/traffic-masters:wf-campaign-launch`

## Knowledge Base — onde ficam as marcas

ATLAS conhece e consulta automaticamente esta estrutura no parent folder:

```
C:/Users/eduar/OneDrive/Documentos/Claude/Projects/
├── Franchising/                ← Steak Store + Cardápio BBQ + Franchising-CL
│   ├── Plano_Comercial_SteakStore_Abril2026.docx
│   ├── Plano_Comercial_Guerra_*.docx
│   ├── Conteudos-Semana1-Abril-2026.docx
│   ├── SteakBarbecue_Figma_ExecutionNotes.md
│   ├── Foto Oficiais.zip / FOTOS TODO DIA.zip
│   ├── *.mp4 (ASSADO DE TIRA, OSSOBUCO, TOP_RIB, CARRE, PARMEGIANA, etc.)
│   └── squads/                  ← ESTE projeto
├── AF/                          ← American Franchising
│   ├── Plano_Maio_2026_*.{docx,xlsx}
│   └── Proposta_Projeto_Movel_Stockyards/
└── Stockyards/
    └── Proposta_Master_Rebranding_Stockyards.html
```

ATLAS sempre confirma a existência de arquivos antes de referenciá-los. Assets pesados (vídeos, PDFs grandes) vão pro modo `analyze` do Gemini — não são lidos diretamente.

## Integração Gemini API

Wrapper Node.js auto-contido em `tools/gemini-call.js` (zero deps, lê `.env`).

### Modos disponíveis

| Modo | Modelo padrão | Uso |
|---|---|---|
| `text` | `gemini-2.5-flash` | Análise estratégica, copy, rewriting (use `gemini-2.5-pro` para deep work) |
| `image` | `gemini-2.5-flash-image` (Nano Banana) | Gerar / editar / aprimorar imagens |
| `video` | `veo-3.0-generate-preview` | Gerar clipes de 8 segundos com áudio |
| `analyze` | `gemini-2.5-pro` | Visão multimodal sobre PDF/imagem/vídeo/deck |
| `embed` | `text-embedding-004` | Embeddings p/ search/cluster |

### Templates de prompt master (extraem capacidade máxima do modelo)

```
tools/gemini-prompts/
├── README.md
├── text-strategic-analysis.md     ← Estrategista grade McKinsey
├── text-creative-copy.md          ← Linhagem Schwartz/Halbert
├── text-rewrite-amplify.md        ← 3 passes: clarity / specificity / voice
├── image-generation.md            ← Camera-first prompts
├── image-edit-enhance.md          ← Edits cirúrgicos Nano Banana
├── video-generation.md            ← Veo 3 timed prompts (0-2s/2-6s/6-8s)
├── multimodal-analysis.md         ← Crítica forense
└── brand-extraction.md            ← Brand Operating Manual completo
```

ATLAS NUNCA passa texto bruto pro Gemini — sempre usa template.

### Exemplos de invocação (ATLAS faz, você não precisa decorar)

```bash
node tools/gemini-call.js text   --prompt "$(cat tmp.txt)" --model gemini-2.5-flash --json
node tools/gemini-call.js image  --prompt "..." --out tools/gemini-output/hero.png
node tools/gemini-call.js video  --prompt "..." --aspect 9:16 --out tools/gemini-output/reel.mp4
node tools/gemini-call.js analyze --prompt "..." --attach "C:/path/to/file.pdf"
```

Outputs salvos em `tools/gemini-output/` (gitignored).

## Estrutura no disco

```
.claude/
├── agents/
│   ├── master-chief.md               # ATLAS — orchestrator único (model: opus)
│   └── <squad>-<agent>.md            # 144 squad agents
└── commands/
    ├── go.md                         # Entry point único — /go <pedido>
    ├── atlas.md                      # Alias — /atlas <pedido>
    └── <squad>/<task>.md             # 144 squad commands (namespaced)

.claude-plugin/
└── marketplace.json                  # Manifesto do marketplace (12 plugins)

plugins/
└── <squad>/
    ├── .claude-plugin/plugin.json
    ├── README.md
    ├── agents/                       # Agentes (sem prefix dentro do plugin)
    └── commands/                     # Commands (flat dentro do plugin)

tools/
├── gemini-call.js                    # Wrapper Gemini (text/image/video/analyze/embed)
├── gemini-prompts/                   # 8 templates max-capability + README
└── gemini-output/                    # Artefatos gerados (gitignored)

.env                                  # GEMINI_API_KEY + config (gitignored)
.gitignore                            # Bloqueia .env, output/, node_modules
MASTER_WORKFLOW.md                    # Documentação completa do fluxo ATLAS
CLAUDE.md                             # Este arquivo
install-squads.js                     # Bulk installer (regenera tudo)

squads/                               # Fonte original (squad.yaml + agents/tasks/workflows)
└── <squad>/...
```

## Regenerar squads

Edite os arquivos-fonte em `squads/<nome>/` e rode:

```bash
node install-squads.js
```

## Validar setup

```bash
# Smoke-test Gemini wrapper
node tools/gemini-call.js text --prompt "Reply OPERATIONAL" --model gemini-2.5-flash

# Em uma sessão Claude Code, teste o entry point:
/go Audita a saúde deste projeto e me dá um diagnóstico
```

## Regras de uso (resumo)

- **Sempre prefira `/go`** sobre invocar agente direto, exceto power-user mode
- **Nunca commite `.env`** — está no `.gitignore`
- **Nunca leia vídeos/PDFs grandes diretamente** — use Gemini `analyze`
- **Nunca passe prompt bruto pro Gemini** — sempre via template
- **ATLAS sempre faz a análise crítica antes de delegar** — nunca pule

📖 **Documentação completa do fluxo:** `MASTER_WORKFLOW.md`
