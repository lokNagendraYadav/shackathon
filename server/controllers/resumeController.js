const db = require('../db');
const parseResume = require('../services/parseResume');
const tfidfStore = require('../services/tfidfStore');
const { redactPII } = require('../services/pii');
const zipHandler = require('../utils/zipHandler');
const fs = require('fs');
const path = require('path');
const sanitize = require('sanitize-filename');

exports.uploadResumes = async (req, res) => {
  try {
    const files = req.files || [];
    const results = [];

    // handle zipped uploads (allow users to upload a .zip file containing many resumes)
    for (const f of files) {
      if (f.mimetype === 'application/zip' || f.originalname.endsWith('.zip')) {
        const extracted = await zipHandler.extractZipToFolder(f.path, './server/uploads/tmp_' + Date.now());
        // extracted is array of file paths; parse them
        for (const p of extracted) {
          const parsed = await parseResume.parseFile(p);
          const inserted = await saveResume(parsed, f.originalname);
          results.push({ filename: p, resumeId: inserted.id });
        }
        fs.unlinkSync(f.path);
        continue;
      }

      const parsed = await parseResume.parseFile(f.path);
      const inserted = await saveResume(parsed, f.originalname);
      results.push({ filename: f.originalname, resumeId: inserted.id });

      // remove temp upload (keep stored content in DB only)
      fs.unlinkSync(f.path);
    }

    return res.status(201).json({ ok: true, uploaded: results });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ ok: false, message: err.message });
  }
};

async function saveResume(parsed, originalname) {
  // insert resume
  const result = await db.query(
    `INSERT INTO resumes (filename, uploader, raw_text, metadata)
     VALUES ($1,$2,$3,$4) RETURNING id`,
    [sanitize(originalname), parsed.uploader || null, parsed.text, parsed.metadata || {}]
  );
  const resumeId = result.rows[0].id;

  // chunk text and store chunks and compute TF-IDF vectors
  const chunks = parseResume.chunkText(parsed.text, 400); // ~400 words or characters chunk
  let order = 0;
  for (const chunk of chunks) {
    order += 1;
    const vec = tfidfStore.vectorForChunk(chunk); // returns JS object sparse vector
    await db.query(
      `INSERT INTO resume_chunks (resume_id, chunk_text, chunk_order, tfidf_vector)
       VALUES ($1,$2,$3,$4)`,
      [resumeId, chunk, order, vec]
    );
  }
  return { id: resumeId };
}

exports.listResumes = async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit || '20', 10), 100);
    const offset = parseInt(req.query.offset || '0', 10);
    const q = (req.query.q || '').trim();

    // Build query dynamically with correct parameter numbering
    const clauses = [];
    const params = [];

    if (q) {
      params.push(`%${q}%`);
      clauses.push(`raw_text ILIKE $${params.length}`);
    }

    // base
    let sql = 'SELECT id, filename, metadata, extracted_at FROM resumes';
    if (clauses.length) sql += ' WHERE ' + clauses.join(' AND ');

    // add limit & offset placeholders using next param numbers
    params.push(limit);
    const limitPos = params.length;
    params.push(offset);
    const offsetPos = params.length;

    sql += ` ORDER BY id ASC LIMIT $${limitPos} OFFSET $${offsetPos}`;

    // run main query
    const data = await db.query(sql, params);

    // total count (build count SQL similarly)
    let countSql = 'SELECT count(*) FROM resumes';
    if (clauses.length) countSql += ' WHERE ' + clauses.join(' AND ');
    const countParams = q ? [ `%${q}%` ] : [];

    const totalRes = await db.query(countSql, countParams);

    res.json({
      ok: true,
      meta: { limit, offset, total: parseInt(totalRes.rows[0].count, 10) },
      items: data.rows
    });
  } catch (err) {
    console.error('listResumes error', err);
    res.status(500).json({ ok: false, message: err.message || 'internal error' });
  }
};


exports.getResumeById = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const r = await db.query('SELECT id, filename, metadata, raw_text FROM resumes WHERE id=$1', [id]);
  if (!r.rows.length) return res.status(404).json({ ok: false, message: 'Not found' });

  const role = req.header('X-Role') || 'viewer';
  let raw = r.rows[0].raw_text;
  if (role !== 'recruiter') raw = redactPII(raw);

  res.json({ ok: true, resume: { id: r.rows[0].id, filename: r.rows[0].filename, metadata: r.rows[0].metadata, raw_text: raw } });
};
