// Pool compatible with pg. In Vercel use Neon serverless WebSockets; locally use pg.
const isVercel = Boolean(process.env.VERCEL);

if (!process.env.DATABASE_URL) {
  throw new Error('Falta DATABASE_URL. Configúrala en el entorno de ejecución.');
}

let Pool;
if (isVercel) {
  const neon = require('@neondatabase/serverless');
  const ws = require('ws');
  neon.neonConfig.webSocketConstructor = ws;
  neon.neonConfig.useSecureWebSocket = true;
  Pool = neon.Pool;
} else {
  Pool = require('pg').Pool;
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  max: 1,
  idleTimeoutMillis: 10000,
  connectionTimeoutMillis: 8000,
  query_timeout: 10000,
  statement_timeout: 10000,
  allowExitOnIdle: true
});

pool.on('error', (err) => {
  console.error('Error inesperado en PostgreSQL:', err.message);
});

module.exports = { pool };
