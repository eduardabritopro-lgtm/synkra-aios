const fs = require('fs');
const path = require('path');
const https = require('https');

const envPath = path.resolve(__dirname, '..', '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^"(.*)"$/, "$1");
  }
}
const key = process.env.GEMINI_API_KEY;
if (!key) { console.error('no key'); process.exit(1); }

https.get('https://generativelanguage.googleapis.com/v1beta/models?key=' + key + '&pageSize=1000', res => {
  const chunks = [];
  res.on('data', c => chunks.push(c));
  res.on('end', () => {
    const text = Buffer.concat(chunks).toString('utf8');
    let j;
    try { j = JSON.parse(text); } catch (e) { console.error('parse error:', text.slice(0, 500)); return; }
    const models = j.models || [];
    const veo = models.filter(m => /veo/i.test(m.name));
    const videoMethods = models.filter(m =>
      (m.supportedGenerationMethods || []).some(meth => /video|Long/i.test(meth))
    );
    console.log('=== VEO MODELS ===');
    for (const m of veo) console.log(m.name, '|', (m.supportedGenerationMethods || []).join(','));
    console.log('\n=== MODELS SUPPORTING VIDEO / LONG-RUNNING METHODS ===');
    for (const m of videoMethods) console.log(m.name, '|', (m.supportedGenerationMethods || []).join(','));
    console.log('\n=== TOTAL MODELS ===', models.length);
  });
}).on('error', e => console.error(e));
