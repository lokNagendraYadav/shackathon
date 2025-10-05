const db = require('../db');
const tfidfStore = require('../services/tfidfStore');
const { redactPII } = require('../services/pii');

exports.ask = async (req, res) => {
  const { query, k = 5 } = req.body;
  if (!query) return res.status(400).json({ ok: false, message: 'query required' });

  // compute vector for query (same deterministic method)
  const qVec = tfidfStore.vectorForChunk(query);

  // fetch all chunks (for efficiency, in production do vector DB or precompute)
  const chunksRes = await db.query('SELECT id, resume_id, chunk_text, tfidf_vector FROM resume_chunks');
  const scored = [];
  for (const row of chunksRes.rows) {
    const vec = row.tfidf_vector || {};
    const score = tfidfStore.cosineSim(qVec, vec);
    scored.push({ chunk_id: row.id, resume_id: row.resume_id, score, text: row.chunk_text });
  }

  // deterministic sorting: score desc, resume_id asc, chunk_id asc
  scored.sort((a,b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.resume_id !== b.resume_id) return a.resume_id - b.resume_id;
    return a.chunk_id - b.chunk_id;
  });

  const top = scored.slice(0, k);

  // build simple extractive answer: select sentences from top chunks that contain any query token
  const queryTokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  const answers = [];
  const evidence = [];
  for (const item of top) {
    const sentences = item.text.split(/(?<=[.?!])\s+/);
    for (const s of sentences) {
      const low = s.toLowerCase();
      if (queryTokens.some(t => low.includes(t))) {
        answers.push(s.trim());
        evidence.push({
          resume_id: item.resume_id,
          chunk_id: item.chunk_id,
          score: item.score,
          snippet: redactPII(s.trim())
        });
        break;
      }
    }
    if (answers.length >= k) break;
  }

  const finalAnswer = answers.length ? answers.slice(0,3).join(' ') : 'No direct extractive answer found — see evidence snippets.';
  return res.json({
    ok: true,
    answer: finalAnswer,
    evidence,
    metadata: { query, k, returned: evidence.length }
  });
};
