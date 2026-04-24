// Split the extracted brief into 16 per-scene prompt files for Veo.
// Each file combines MASTER PROMPT + "Avoid:" appended negatives.
const fs = require('fs');
const path = require('path');

const brief = fs.readFileSync(
  path.join(__dirname, 'gemini-output', '_quem-cuida-do-fogo-brief.txt'),
  'utf8'
);

// Scene spec: { num, seconds, hasDialoguePT }
// Durations from brief section 5.
const scenes = [
  { num: 1, seconds: 3 },
  { num: 2, seconds: 4 },
  { num: 3, seconds: 5 },
  { num: 4, seconds: 4 },
  { num: 5, seconds: 4 },
  { num: 6, seconds: 4 },
  { num: 7, seconds: 4 },
  { num: 8, seconds: 4 },
  { num: 9, seconds: 4 },
  { num: 10, seconds: 4 },
  { num: 11, seconds: 5 },
  { num: 12, seconds: 7 },
  { num: 13, seconds: 6 },
  { num: 14, seconds: 7 },
  { num: 15, seconds: 6 },
  { num: 16, seconds: 4 },
];

// Extract MASTER PROMPT and NEGATIVE PROMPT per scene.
const manifest = [];
for (const s of scenes) {
  const num = String(s.num).padStart(2, '0');
  // Build regex. Brief uses "CENA 01 · MASTER PROMPT · COPY-PASTE READY" then prompt lines, then blank or "CENA 01 · NEGATIVE PROMPT"
  const cenaStr = `CENA ${num}`;
  const masterTag = `${cenaStr} · MASTER PROMPT · COPY-PASTE READY`;
  const negTag = `${cenaStr} · NEGATIVE PROMPT`;
  const idxMaster = brief.indexOf(masterTag);
  const idxNeg    = brief.indexOf(negTag);
  if (idxMaster < 0 || idxNeg < 0) {
    console.error(`Missing markers for scene ${num}`);
    process.exit(1);
  }
  const masterBlock = brief.slice(idxMaster + masterTag.length, idxNeg).trim();
  // Negative block ends at "NOTAS DE PRODUÇÃO" or next "◆ ◆ ◆"
  const endMarkers = ['NOTAS DE PRODUÇÃO', '◆ ◆ ◆'];
  let idxEnd = brief.length;
  for (const m of endMarkers) {
    const ix = brief.indexOf(m, idxNeg + negTag.length);
    if (ix > 0 && ix < idxEnd) idxEnd = ix;
  }
  const negBlock = brief.slice(idxNeg + negTag.length, idxEnd).trim();

  const finalPrompt = `${masterBlock}\n\nAVOID: ${negBlock}`;
  const outPath = path.join(__dirname, 'gemini-output', '_prompts', `cena-${num}.txt`);
  fs.writeFileSync(outPath, finalPrompt, 'utf8');
  manifest.push({ num: s.num, seconds: s.seconds, file: outPath, chars: finalPrompt.length });
  console.log(`Scene ${num}: ${finalPrompt.length} chars → ${outPath}`);
}

fs.writeFileSync(
  path.join(__dirname, 'gemini-output', '_manifest.json'),
  JSON.stringify({ scenes: manifest, total: manifest.length }, null, 2)
);
console.log('\nManifest written.');
