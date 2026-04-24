// Orchestrator: generate all 16 scenes sequentially via gemini-call.js
// Skips scenes already present (with valid mp4 size > 100 KB). Retries once on failure.
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'tools', 'gemini-output');
const PROMPTS = path.join(OUT, '_prompts');

const scenes = JSON.parse(fs.readFileSync(path.join(OUT, '_manifest.json'), 'utf8')).scenes;

function run(cmd, args, env) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { cwd: ROOT, env: { ...process.env, ...(env || {}) }, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '', err = '';
    p.stdout.on('data', c => out += c);
    p.stderr.on('data', c => err += c);
    p.on('close', code => resolve({ code, out, err }));
  });
}

function logLine(s) { process.stdout.write(s + '\n'); }

(async () => {
  const log = [];
  for (const s of scenes) {
    const num = String(s.num).padStart(2, '0');
    const outFile = path.join(OUT, `quem-cuida-do-fogo-${num}.mp4`);
    const promptFile = path.join(PROMPTS, `cena-${num}.txt`);

    // Skip if already generated with substantial size
    if (fs.existsSync(outFile)) {
      const stat = fs.statSync(outFile);
      if (stat.size > 100 * 1024) {
        logLine(`[${num}] SKIP (already generated, ${stat.size} bytes)`);
        log.push({ scene: s.num, status: 'skipped', bytes: stat.size });
        continue;
      }
    }

    const prompt = fs.readFileSync(promptFile, 'utf8');
    logLine(`[${num}] generating... (${prompt.length} chars prompt, target ${s.seconds}s, 16:9)`);

    const t0 = Date.now();
    // Try up to 2 times
    let ok = false, lastErr = '';
    for (let attempt = 1; attempt <= 2; attempt++) {
      const { code, out, err } = await run('node', [
        'tools/gemini-call.js', 'video',
        '--prompt', prompt,
        '--model', 'veo-3.1-generate-preview',
        '--aspect', '16:9',
        '--duration', '8',
        '--out', outFile.replace(ROOT + path.sep, '').replace(/\\/g, '/'),
        '--timeout', '600000',
      ]);
      if (code === 0) {
        ok = true;
        const stat = fs.existsSync(outFile) ? fs.statSync(outFile) : { size: 0 };
        const elapsed = Math.round((Date.now() - t0) / 1000);
        logLine(`[${num}] OK in ${elapsed}s (${stat.size} bytes)`);
        log.push({ scene: s.num, status: 'ok', bytes: stat.size, seconds: elapsed, attempt });
        break;
      }
      lastErr = err.slice(-600);
      logLine(`[${num}] attempt ${attempt} FAILED: ${lastErr.split('\n')[0]}`);
      await new Promise(r => setTimeout(r, 5000));
    }
    if (!ok) {
      log.push({ scene: s.num, status: 'failed', error: lastErr });
      logLine(`[${num}] GIVE UP after 2 attempts. Continuing with remaining scenes.`);
    }
  }

  fs.writeFileSync(path.join(OUT, '_generation-log.json'), JSON.stringify(log, null, 2));
  logLine('\n===== SUMMARY =====');
  for (const r of log) {
    logLine(`Scene ${String(r.scene).padStart(2, '0')}: ${r.status}${r.seconds ? ' (' + r.seconds + 's)' : ''}${r.bytes ? ' ' + r.bytes + ' B' : ''}`);
  }
  const okCount = log.filter(r => r.status === 'ok' || r.status === 'skipped').length;
  logLine(`\nTotal OK: ${okCount}/${scenes.length}`);
})();
