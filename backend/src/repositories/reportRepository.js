const { db } = require('../db/connection');

const countAlumni = () => db.prepare('SELECT COUNT(*) n FROM alumni').get().n;
const countCohorts = () => db.prepare('SELECT COUNT(*) n FROM cohorts WHERE archived = 0').get().n;

const surveyTotals = (surveyId) =>
  db.prepare(`SELECT
      (SELECT COUNT(*) FROM invitations WHERE survey_id = ?) AS invited,
      (SELECT COUNT(*) FROM responses WHERE survey_id = ?) AS responded`).get(surveyId, surveyId);

// Per angkatan: alumni yang diundang pada survei ini dan yang sudah merespons.
const byCohort = (surveyId) =>
  db.prepare(`SELECT c.id AS cohort_id, c.year, c.name,
      (SELECT COUNT(*) FROM alumni a WHERE a.cohort_id = c.id) AS alumni_total,
      (SELECT COUNT(*) FROM invitations i JOIN alumni a ON a.id = i.alumni_id WHERE a.cohort_id = c.id AND i.survey_id = ?) AS invited,
      (SELECT COUNT(*) FROM responses r JOIN alumni a ON a.id = r.alumni_id WHERE a.cohort_id = c.id AND r.survey_id = ?) AS responded
    FROM cohorts c ORDER BY c.year DESC`).all(surveyId, surveyId);

// Per periode: satu baris per survei.
const byPeriod = () =>
  db.prepare(`SELECT s.id AS survey_id, s.title, s.start_date, s.end_date, s.status,
      (SELECT COUNT(*) FROM invitations i WHERE i.survey_id = s.id) AS invited,
      (SELECT COUNT(*) FROM responses r WHERE r.survey_id = s.id) AS responded
    FROM surveys s WHERE s.status != 'draft' ORDER BY s.start_date DESC`).all();

const employmentDistribution = (surveyId) =>
  db.prepare('SELECT employment_status AS status, COUNT(*) AS total FROM responses WHERE survey_id = ? GROUP BY employment_status').all(surveyId);

// Data mentah untuk analisis masa tunggu (perhitungan dilakukan di service).
function waitingRows({ surveyId, cohortId }) {
  const where = ['r.survey_id = ?'];
  const params = [surveyId];
  if (cohortId) { where.push('a.cohort_id = ?'); params.push(cohortId); }
  return db.prepare(`SELECT r.id, r.employment_status, r.job_start_date, a.graduation_date, c.year AS cohort_year
    FROM responses r JOIN alumni a ON a.id = r.alumni_id JOIN cohorts c ON c.id = a.cohort_id
    WHERE ${where.join(' AND ')}`).all(...params);
}

const latestSurveyId = () => {
  const row = db.prepare(`SELECT id FROM surveys WHERE status != 'draft'
    ORDER BY (status = 'open') DESC, start_date DESC, id DESC LIMIT 1`).get();
  return row ? row.id : null;
};

module.exports = { countAlumni, countCohorts, surveyTotals, byCohort, byPeriod, employmentDistribution, waitingRows, latestSurveyId };
