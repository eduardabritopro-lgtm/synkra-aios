// Minimal DOCX text extractor — zero deps, uses only Node built-ins.
// Usage: node _docx-extract.js <path-to-docx>
const fs = require('fs');
const zlib = require('zlib');
const path = process.argv[2];
if (!path) { console.error('usage: node _docx-extract.js <file.docx>'); process.exit(1); }

const buf = fs.readFileSync(path);

// Parse ZIP central directory to find word/document.xml
function findEntry(buf, name) {
  // Find End of Central Directory
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('EOCD not found');
  const cdSize = buf.readUInt32LE(eocd + 12);
  const cdOff  = buf.readUInt32LE(eocd + 16);
  const total  = buf.readUInt16LE(eocd + 10);

  let p = cdOff;
  for (let i = 0; i < total; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('bad CD at ' + p);
    const method   = buf.readUInt16LE(p + 10);
    const compSize = buf.readUInt32LE(p + 20);
    const uncSize  = buf.readUInt32LE(p + 24);
    const nLen     = buf.readUInt16LE(p + 28);
    const eLen     = buf.readUInt16LE(p + 30);
    const cLen     = buf.readUInt16LE(p + 32);
    const localOff = buf.readUInt32LE(p + 42);
    const fname = buf.slice(p + 46, p + 46 + nLen).toString('utf8');
    if (fname === name) {
      // Parse local header to find actual data offset
      if (buf.readUInt32LE(localOff) !== 0x04034b50) throw new Error('bad LH');
      const lnLen = buf.readUInt16LE(localOff + 26);
      const leLen = buf.readUInt16LE(localOff + 28);
      const dataOff = localOff + 30 + lnLen + leLen;
      const comp = buf.slice(dataOff, dataOff + compSize);
      if (method === 0) return comp; // stored
      if (method === 8) return zlib.inflateRawSync(comp); // deflate
      throw new Error('unsupported method: ' + method);
    }
    p += 46 + nLen + eLen + cLen;
  }
  throw new Error('entry not found: ' + name);
}

const xml = findEntry(buf, 'word/document.xml').toString('utf8');

// Extract text preserving paragraph breaks. Parse <w:p> blocks, then <w:t> within.
// Also detect <w:br/> inside runs as line breaks.
const paragraphs = [];
const pRegex = /<w:p\b[^>]*>([\s\S]*?)<\/w:p>/g;
const tRegex = /<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/g;
const brRegex = /<w:br\b[^\/>]*\/?>/g;
let pm;
while ((pm = pRegex.exec(xml))) {
  const inner = pm[1];
  // Replace <w:br/> with newline markers
  const pieces = [];
  let remaining = inner;
  // Walk through <w:r> in order and within each collect <w:t> with <w:br> handling
  const rRegex = /<w:r\b[^>]*>([\s\S]*?)<\/w:r>/g;
  let rm;
  let hasAny = false;
  while ((rm = rRegex.exec(inner))) {
    hasAny = true;
    const rInner = rm[1];
    // Iterate tokens: <w:t>...</w:t> and <w:br/>
    const tokenRegex = /<w:(t|br)(?:\s[^>]*)?(?:\/>|>([\s\S]*?)<\/w:\1>)/g;
    let tm;
    while ((tm = tokenRegex.exec(rInner))) {
      if (tm[1] === 't') {
        pieces.push(decodeXml(tm[2] || ''));
      } else if (tm[1] === 'br') {
        pieces.push('\n');
      }
    }
  }
  if (!hasAny) {
    // fallback: just grab any <w:t>
    let tm;
    tRegex.lastIndex = 0;
    while ((tm = tRegex.exec(inner))) pieces.push(decodeXml(tm[1]));
  }
  paragraphs.push(pieces.join(''));
}

function decodeXml(s) {
  return s
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(parseInt(d, 10)))
    .replace(/&amp;/g, '&');
}

console.log(paragraphs.join('\n'));
