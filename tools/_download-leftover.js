// Attempt to download a Veo-generated file that was produced but not saved due to parser bug.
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

const uri = 'https://generativelanguage.googleapis.com/v1beta/files/od25qotoocjj:download?alt=media';
const out = path.resolve(__dirname, 'gemini-output', 'quem-cuida-do-fogo-01.mp4');

const url = new URL(uri);
https.get({
  hostname: url.hostname,
  path: url.pathname + url.search,
  headers: { 'x-goog-api-key': key },
}, res => {
  if (res.statusCode >= 400) {
    let chunks = [];
    res.on('data', c => chunks.push(c));
    res.on('end', () => {
      console.error('HTTP', res.statusCode, Buffer.concat(chunks).toString('utf8').slice(0, 500));
      process.exit(1);
    });
    return;
  }
  const file = fs.createWriteStream(out);
  res.pipe(file);
  file.on('finish', () => {
    file.close();
    const stat = fs.statSync(out);
    console.log('OK', out, stat.size, 'bytes');
  });
}).on('error', e => { console.error(e); process.exit(1); });
