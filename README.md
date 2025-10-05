# ResumeRAG - Starter Project
This archive contains a starter implementation of ResumeRAG (Resumé Search & Job Match)
using Node.js + Express + PostgreSQL and a minimal static frontend.

## Contents
- server/: backend (Express)
- public/: static pages (upload, search, jobs, candidate)
- src/js/: small client helper
- server/db/init.sql : database schema
- .env.example : environment variables
- .gitignore

## Quick start (local)
1. Set up PostgreSQL and run `server/db/init.sql`.
2. Fill `.env` (see .env.example) or set `DATABASE_URL`.
3. Install server deps:
   ```
   cd server
   npm install
   npm run dev
   ```
4. Open `public/upload.html`, `public/search.html` etc in a browser (server serves static files).
