const db = require('../db');
const tfidfStore = require('../services/tfidfStore');
const { redactPII } = require('../services/pii');

exports.createJob = async (req, res) => {
  const { title, description, requirements } = req.body;
  const reqs = requirements || [];
  const r = await db.query(
    `INSERT INTO jobs (title, description, requirements) VALUES ($1, $2, $3) RETURNING id`,
    [title, description, reqs]
  );
  res.status(201).json({ ok: true, jobId: r.rows[0].id });
};

exports.getJob = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const r = await db.query('SELECT id, title, description, requirements FROM jobs WHERE id=$1', [id]);
  if (!r.rows.length) return res.status(404).json({ ok:false, message:'Not found' });
  res.json({ ok: true, job: r.rows[0] });
};

exports.matchJob = async (req, res) => {
  const jobId = parseInt(req.params.id, 10);
  const top_n = parseInt(req.body.top_n || 10, 10);

  const job = (await db.query('SELECT id, title, requirements FROM jobs WHERE id=$1', [jobId])).rows[0];
  if (!job) return res.status(404).json({ ok:false, message:'Job not found' });

  // fetch all resumes + chunks
  const chunksRes = await db.query('SELECT rc.id as chunk_id, rc.resume_id, rc.chunk_text, rc.tfidf_vector, r.filename FROM resume_chunks rc JOIN resumes r ON rc.resume_id=r.id');
  // For each resume, compute a score = sum of best matches to requirements
  const resumeMap = new Map(); // resumeId -> {score, matches: [{requirement, evidence}], filename}
  for (const rc of chunksRes.rows) {
    for (const reqText of job.requirements) {
      const qVec = tfidfStore.vectorForChunk(reqText);
      const score = tfidfStore.cosineSim(qVec, rc.tfidf_vector || {});
      if (!resumeMap.has(rc.resume_id)) resumeMap.set(rc.resume_id, { score: 0, matches: new Map(), filename: rc.filename });
      const entry = resumeMap.get(rc.resume_id);
      // if score high enough to count as evidence (threshold e.g. >0.05)
      if (score > 0.05) {
        // store best evidence per requirement
        const prev = entry.matches.get(reqText);
        if (!prev || prev.score < score) {
          entry.matches.set(reqText, { score, snippet: redactPII(rc.chunk_text), chunk_id: rc.chunk_id });
        }
        entry.score += score;
      }
    }
  }

  // create result array
  const arr = [];
  for (const [resume_id, v] of resumeMap.entries()) {
    const matchedRequirements = Array.from(v.matches.entries()).map(([requirement, ev]) => ({ requirement, evidence: ev }));
    arr.push({ resume_id, filename: v.filename, score: v.score, matchedRequirements });
  }

  // Deterministic sorting: score desc, resume_id asc
  arr.sort((a,b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.resume_id - b.resume_id;
  });

  const top = arr.slice(0, top_n).map(r => {
    // compute missing reqs
    const matched = new Set(r.matchedRequirements.map(m => m.requirement));
    const missing = job.requirements.filter(x => !matched.has(x));
    return {
      resume_id: r.resume_id,
      filename: r.filename,
      score: r.score,
      evidence: r.matchedRequirements,
      missing_requirements: missing
    };
  });

  res.json({ ok: true, job_id: jobId, results: top });
};
