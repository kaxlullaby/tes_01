const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '..', '.env'), quiet: true });

const backendDir = path.join(__dirname, '..', '..');
const secret = process.env.JWT_SECRET || '';
if (secret.length < 16) {
  throw new Error('JWT_SECRET belum diatur atau terlalu pendek. Salin .env.example menjadi .env lalu isi JWT_SECRET.');
}

const dbFile = process.env.DB_FILE || './data/tracer.db';

module.exports = {
  port: Number(process.env.PORT) || 3000,
  jwtSecret: secret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  dbFile: dbFile === ':memory:' ? dbFile : path.resolve(backendDir, dbFile),
  corsOrigin: process.env.CORS_ORIGIN || 'http://localhost:3000',
  loginRateLimit: Number(process.env.LOGIN_RATE_LIMIT) || 30,
  schemaFile: path.join(backendDir, '..', 'database', 'schema.sql'),
  frontendDir: path.join(backendDir, '..', 'frontend'),
};
