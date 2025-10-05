const { Pool } = require('pg');
const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgres://myuser:Mischief@2411@localhost:5432/resumerag'
});

module.exports = {
  query: (text, params) => pool.query(text, params),
  pool
};
