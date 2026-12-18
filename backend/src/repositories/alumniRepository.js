const { db } = require('../db/connection');

const SELECT = `
  SELECT a.id, a.user_id, a.nim, a.name, a.graduation_date, a.cohort_id, c.year AS cohort_year, u.email
  FROM alumni a JOIN cohorts c ON c.id = a.cohort_id LEFT JOIN users u ON u.id = a.user_id`;

function list({ cohortId, q }) {
  const where = [];
  const params = [];
  if (cohortId) { where.push('a.cohort_id = ?'); params.push(cohortId); }
  if (q) { where.push('(a.name LIKE ? OR a.nim LIKE ?)'); params.push(`%${q}%`, `%${q}%`); }
  return db.prepare(`${SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY c.year DESC, a.name`).all(...params);
}

const findById = (id) => db.prepare(`${SELECT} WHERE a.id = ?`).get(id);
const nimExists = (nim) => !!db.prepare('SELECT 1 FROM alumni WHERE nim = ?').get(nim);

const create = ({ userId, cohortId, nim, name, graduationDate }) =>
  Number(db.prepare('INSERT INTO alumni (user_id, cohort_id, nim, name, graduation_date) VALUES (?,?,?,?,?)')
    .run(userId, cohortId, nim, name, graduationDate).lastInsertRowid);

const idsByCohort = (cohortId) => db.prepare('SELECT id FROM alumni WHERE cohort_id = ?').all(cohortId).map((r) => r.id);

module.exports = { list, findById, nimExists, create, idsByCohort };
