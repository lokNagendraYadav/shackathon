-- init.sql
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE IF NOT EXISTS resumes (
  id SERIAL PRIMARY KEY,
  filename TEXT,
  uploader TEXT,
  raw_text TEXT,
  extracted_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  metadata JSONB DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS resume_chunks (
  id SERIAL PRIMARY KEY,
  resume_id INTEGER REFERENCES resumes(id) ON DELETE CASCADE,
  chunk_text TEXT NOT NULL,
  chunk_order INTEGER NOT NULL,
  tfidf_vector JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS jobs (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT,
  requirements TEXT[],
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

CREATE TABLE IF NOT EXISTS job_matches (
  id SERIAL PRIMARY KEY,
  job_id INTEGER REFERENCES jobs(id),
  resume_id INTEGER REFERENCES resumes(id),
  score NUMERIC,
  matched_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  details JSONB
);
