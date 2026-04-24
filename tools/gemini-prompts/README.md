# Gemini Prompt Library — Synkra Master

Estes templates são chamados pelo **master-chief** quando ele decide que a Gemini API agrega valor a uma tarefa. Cada template é otimizado para um caso de uso e modelo específico.

## Templates disponíveis

| Template | Caso de uso | Modelo recomendado |
|----------|-------------|---------------------|
| `text-strategic-analysis.md` | Análise estratégica profunda, deliberação complexa | `gemini-2.5-pro` (deep) |
| `text-creative-copy.md` | Copy de marketing, headlines, descrições, posts | `gemini-2.5-flash` |
| `text-rewrite-amplify.md` | Reescrita amplificando força emocional / clareza | `gemini-2.5-flash` |
| `image-generation.md` | Geração de imagens (Nano Banana / Imagen) | `gemini-2.5-flash-image` ou `imagen-3.0-generate-002` |
| `image-edit-enhance.md` | Edição/enhance de imagem existente | `gemini-2.5-flash-image` |
| `video-generation.md` | Geração de vídeo (Veo) | `veo-3.0-generate-preview` |
| `multimodal-analysis.md` | Análise crítica de imagens/vídeos/PDFs | `gemini-2.5-pro` |
| `brand-extraction.md` | Extrair brand DNA de assets (PDFs de manual, decks) | `gemini-2.5-pro` |

## Padrões usados em todos os templates

1. **Role priming** — Cada prompt começa estabelecendo o papel/expertise.
2. **Context injection** — Slot explícito `{{CONTEXT}}` para injetar knowledge base.
3. **Constraints rigorosos** — O que NÃO fazer.
4. **Output format spec** — Schema explícito do output esperado.
5. **Quality bar** — Critérios de excelência declarados.
6. **Self-review** — Antes de finalizar, modelo audita o próprio output.

## Como o master-chief usa

```bash
# 1. Carrega o template
TEMPLATE=$(cat tools/gemini-prompts/text-strategic-analysis.md)

# 2. Injeta context (knowledge base + demanda do usuário)
PROMPT=$(echo "$TEMPLATE" | sed "s|{{CONTEXT}}|$CONTEXT|" | sed "s|{{TASK}}|$TASK|")

# 3. Chama via wrapper
echo "$PROMPT" | node tools/gemini-call.js text --model gemini-2.5-pro --json
```
