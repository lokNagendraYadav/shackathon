// server/services/parseResume.js
const fs = require('fs');
const pdf = require('pdf-parse');
const mammoth = require('mammoth');
const path = require('path');

function safeString(s) {
  if (!s) return '';
  let out = String(s);
  // remove NUL bytes
  out = out.replace(/\u0000/g, '');
  // normalize unicode
  try { out = out.normalize('NFKC'); } catch (e) {}
  // remove control chars except newline/tab
  out = out.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, ' ');
  return out.trim();
}

async function parseFile(filepath) {
  const ext = path.extname(filepath).toLowerCase();
  let text = '';

  if (ext === '.pdf') {
    const dataBuffer = fs.readFileSync(filepath);
    const data = await pdf(dataBuffer);
    text = data && data.text ? data.text : '';
  } else if (ext === '.docx' || ext === '.doc') {
    const res = await mammoth.extractRawText({ path: filepath });
    text = res && res.value ? res.value : '';
  } else {
    const buf = fs.readFileSync(filepath);
    // try utf8 first, fallback to latin1
    try {
      text = buf.toString('utf8');
    } catch (e) {
      text = buf.toString('latin1');
    }
  }

  text = safeString(text);
  return { text, metadata: { source: path.basename(filepath) } };
}

function chunkText(text, approxWords = 300) {
  if (!text) return [];
  // split into sentences first
  const sentences = text.split(/(?<=[.?!])\s+/);
  const chunks = [];
  let cur = [];
  let curLen = 0;

  for (const s of sentences) {
    const words = s.split(/\s+/).filter(Boolean).length;
    cur.push(s);
    curLen += words;
    if (curLen >= approxWords) {
      chunks.push(cur.join(' ').trim());
      cur = [];
      curLen = 0;
    }
  }
  if (cur.length) chunks.push(cur.join(' ').trim());
  return chunks;
}

module.exports = {
  parseFile,
  chunkText,
  safeString
};
