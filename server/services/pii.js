// deterministic PII redaction utility
const emailRe = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/ig;
const phoneRe = /(?:\+?\d{1,3}[-.\s]?)?(?:\d{10}|\d{5}[-.\s]\d{5}|\d{3}[-.\s]\d{3}[-.\s]\d{4})/g;
const panRe = /\b[A-Z]{5}[0-9]{4}[A-Z]{1}\b/ig; // INDIA PAN format
const aadharRe = /\b\d{4}[-\s]?\d{4}[-\s]?\d{4}\b/g;

function maskToken(token) {
  if (token.length <= 2) return '*'.repeat(token.length);
  return token[0] + '*'.repeat(Math.max(1, token.length - 2)) + token[token.length - 1];
}

function maskEmail(match) {
  const parts = match.split('@');
  return maskToken(parts[0]) + '@' + parts[1].replace(/.(?=.)/g, '*');
}

exports.redactPII = (text) => {
  return text
    .replace(emailRe, maskEmail)
    .replace(phoneRe, m => '*'.repeat(m.length))
    .replace(panRe, m => m[0] + '****' + m.slice(-1))
    .replace(aadharRe, m => '**** **** ' + m.slice(-4));
};

exports.redactPIIIfVisitor = (text, role) => {
  if (role === 'recruiter') return text;
  return exports.redactPII(text);
};
