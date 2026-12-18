const invitationRepo = require('../repositories/invitationRepository');
const surveyRepo = require('../repositories/surveyRepository');
const cohortRepo = require('../repositories/cohortRepository');
const alumniRepo = require('../repositories/alumniRepository');
const { transaction } = require('../db/connection');
const { notFound, conflict } = require('../utils/errors');

function list(user, filters) {
  // Alumni hanya melihat undangan miliknya, apa pun filter yang dikirim.
  if (user.role === 'alumni') return invitationRepo.list({ ...filters, alumniId: user.alumniId });
  return invitationRepo.list(filters);
}

// Undangan internal: setiap alumni pada angkatan terpilih mendapat satu undangan per survei.
function sendToCohort({ surveyId, cohortId }) {
  const survey = surveyRepo.findById(surveyId);
  if (!survey) throw notFound('Kuesioner tidak ditemukan');
  if (survey.status === 'closed' || survey.status === 'archived') {
    throw conflict('Survei yang sudah ditutup atau diarsipkan tidak dapat diundangkan');
  }
  const cohort = cohortRepo.findById(cohortId);
  if (!cohort) throw notFound('Angkatan tidak ditemukan');

  const alumniIds = alumniRepo.idsByCohort(cohortId);
  if (alumniIds.length === 0) throw conflict('Angkatan ini belum memiliki alumni');

  const created = transaction(() => invitationRepo.createMany(surveyId, alumniIds));
  return { survey_id: surveyId, cohort_id: cohortId, total_alumni: alumniIds.length, created, skipped: alumniIds.length - created };
}

module.exports = { list, sendToCohort };
