const { db } = require('../db/connection');

const findByEmail = (email) => db.prepare('SELECT * FROM users WHERE email = ?').get(email);
const findById = (id) => db.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get(id);

const findAlumniByUserId = (userId) =>
  db.prepare(`SELECT a.id, a.nim, a.name, a.graduation_date, a.cohort_id, c.year AS cohort_year
              FROM alumni a JOIN cohorts c ON c.id = a.cohort_id WHERE a.user_id = ?`).get(userId);

const create = ({ name, email, passwordHash, role }) =>
  Number(db.prepare('INSERT INTO users (name, email, password_hash, role) VALUES (?,?,?,?)')
    .run(name, email, passwordHash, role).lastInsertRowid);

const emailExists = (email) => !!db.prepare('SELECT 1 FROM users WHERE email = ?').get(email);

const revokeToken = (jti, exp) =>
  db.prepare('INSERT OR IGNORE INTO revoked_tokens (jti, expires_at) VALUES (?,?)').run(jti, exp);
const isTokenRevoked = (jti) => !!db.prepare('SELECT 1 FROM revoked_tokens WHERE jti = ?').get(jti);
const purgeExpiredTokens = () =>
  db.prepare('DELETE FROM revoked_tokens WHERE expires_at < ?').run(Math.floor(Date.now() / 1000));

module.exports = { findByEmail, findById, findAlumniByUserId, create, emailExists, revokeToken, isTokenRevoked, purgeExpiredTokens };
