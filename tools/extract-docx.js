// Extract raw text + structured HTML from DOCX
const mammoth = require('mammoth');
const fs = require('fs');
const path = require('path');

const inputPath = process.argv[2];
const outDir = process.argv[3] || path.dirname(inputPath);
const baseName = path.basename(inputPath, path.extname(inputPath));

async function run() {
  if (!fs.existsSync(inputPath)) {
    console.error('FAIL: file not found:', inputPath);
    process.exit(1);
  }
  const buffer = fs.readFileSync(inputPath);

  // Plain text
  const textResult = await mammoth.extractRawText({ buffer });
  const txtOut = path.join(outDir, baseName + '.txt');
  fs.writeFileSync(txtOut, textResult.value, 'utf8');

  // HTML structured
  const htmlResult = await mammoth.convertToHtml({ buffer });
  const htmlOut = path.join(outDir, baseName + '.html');
  fs.writeFileSync(htmlOut, htmlResult.value, 'utf8');

  console.log('OK');
  console.log('TEXT:', txtOut, '(', textResult.value.length, 'chars )');
  console.log('HTML:', htmlOut, '(', htmlResult.value.length, 'chars )');
  if (textResult.messages.length) console.log('TXT_MSGS:', textResult.messages.length);
  if (htmlResult.messages.length) console.log('HTML_MSGS:', htmlResult.messages.length);
}

run().catch(e => { console.error('ERR:', e.message); process.exit(2); });
