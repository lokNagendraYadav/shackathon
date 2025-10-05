// simple TF-IDF store using 'natural' package
const natural = require('natural');
const TfIdf = natural.TfIdf;
const tfidf = new TfIdf();

// maintain memory store of chunk ids -> text for scoring; for persistence you would rebuild at startup.
const chunkStore = []; // {id:chunkId, resumeId, text}
// We'll persist tfidf vector as a JS object mapping term->score

exports.addDocument = (chunkId, text) => {
  tfidf.addDocument(text, chunkId.toString()); // uses chunkId as document key
  chunkStore.push({ id: chunkId, text });
};

exports.vectorForChunk = (text) => {
  const terms = {};
  const tokenizer = new natural.WordTokenizer();
  const tokens = tokenizer.tokenize(text.toLowerCase());
  const freqs = {};
  tokens.forEach(t => freqs[t] = (freqs[t]||0) + 1);
  for (const t in freqs) {
    terms[t] = freqs[t];
  }
  return terms;
};

exports.cosineSim = (vecA, vecB) => {
  // both are sparse objects term->score
  let dot = 0, normA = 0, normB = 0;
  for (const k in vecA) {
    const a = vecA[k];
    normA += a*a;
    if (vecB[k]) dot += a * vecB[k];
  }
  for (const k in vecB) normB += vecB[k]*vecB[k];
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
};
