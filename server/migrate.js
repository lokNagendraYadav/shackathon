// server/migrate.js
// Simple migration runner: executes server/db/init.sql against DATABASE_URL
const fs = require('fs');
const path = require('path');
const db = require('./db');

async function run() {
  try {
    const sqlPath = path.join(__dirname, 'db', 'init.sql');
    if (!fs.existsSync(sqlPath)) {
      console.error('init.sql not found at', sqlPath);
      process.exit(1);
    }
    const sql = fs.readFileSync(sqlPath, 'utf8');
    console.log('Running migrations from', sqlPath);
    await db.query(sql);
    console.log('Migrations executed successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err.message || err);
    process.exit(1);
  }
}

run();
