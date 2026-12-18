const responseRepo = require('../repositories/responseRepository');
const surveyRepo = require('../repositories/surveyRepository');
const invitationRepo = require('../repositories/invitationRepository');
const { transaction } = require('../db/connection');
const { validateResponse } = require('../validators/responseValidator');
const { classify } = require('./waitingTimeRules');
const { notFound, conflict, forbidden } = require('../utils/errors');
const { today } = require('../utils/dates');

const withWait = (r) => {
  const { category, months } = classify(r, r.graduation_date);
  return { ...r, wait_category: category, wait_months: months };
};

function list(user, filters) {
  const rows = user.role === 'alumni'
    ? responseRepo.list({ ...filters, alumniId: user.alumniId })
    : responseRepo.list(filters);
  return rows.map(withWait);
}

function get(user, id) {
  const response = responseRepo.findById(id);
  if (!response) throw notFound('Respons tidak ditemukan');
  if (user.role === 'alumni' && response.alumni_id !== user.alumniId) {
    throw forbidden('Anda tidak berhak melihat respons alumni lain');
  }
  return { ...withWait(response), answers: responseRepo.answersOf(id) };
}

// Identitas alumni selalu diambil dari token (user.alumniId), tidak pernah dari isi permintaan.
function submit(user, body) {
  if (!user.alumniId) throw forbidden('Akun ini belum terhubung dengan data alumni');

  const surveyId = Number(body && body.survey_id);
  const survey = Number.isInteger(surveyId) ? surveyRepo.findById(surveyId) : null;
  if (Number.isInteger(surveyId) && !survey) throw notFound('Kuesioner tidak ditemukan');

  const data = validateResponse(body, survey ? surveyRepo.questionsOf(surveyId) : null);

  const t = today();
  if (survey.status !== 'open' || t < survey.start_date || t > survey.end_date) {
    throw conflict('Survei tidak sedang aktif. Pengisian hanya dapat dilakukan pada periode survei yang dibuka.');
  }
  if (!invitationRepo.exists(surveyId, user.alumniId)) throw forbidden('Anda tidak diundang pada survei ini');

  // Pemeriksaan di dalam transaksi + UNIQUE (survey_id, alumni_id) sebagai pengaman terakhir di basis data.
  const id = transaction(() => {
    if (responseRepo.exists(surveyId, user.alumniId)) throw conflict('Anda sudah mengisi survei ini pada periode yang sama');
    return responseRepo.insert({ ...data, alumniId: user.alumniId });
  });
  return get(user, id);
}

module.exports = { list, get, submit };
