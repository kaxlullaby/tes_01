const surveyRepo = require('../repositories/surveyRepository');
const invitationRepo = require('../repositories/invitationRepository');
const { transaction } = require('../db/connection');
const { notFound, conflict } = require('../utils/errors');
const { today } = require('../utils/dates');

// Transisi status yang diizinkan.
const TRANSITIONS = {
  draft: ['open'],
  open: ['closed'],
  closed: ['open', 'archived'],
  archived: ['closed'],
};

function withQuestions(survey) {
  return { ...survey, questions: surveyRepo.questionsOf(survey.id) };
}

function list(user, filters) {
  if (user.role === 'alumni') {
    const t = today();
    return surveyRepo.listForAlumni(user.alumniId).map((s) => ({
      ...s,
      responded: !!s.responded,
      available: s.status === 'open' && s.start_date <= t && t <= s.end_date && !s.responded,
    }));
  }
  return surveyRepo.list(filters);
}

function get(user, id) {
  const survey = surveyRepo.findById(id);
  if (!survey) throw notFound('Kuesioner tidak ditemukan');
  if (user.role === 'alumni') {
    // Alumni hanya boleh membuka kuesioner yang diundangkan kepadanya.
    if (survey.status === 'draft' || !invitationRepo.exists(id, user.alumniId)) {
      throw notFound('Kuesioner tidak ditemukan');
    }
  }
  return withQuestions(survey);
}

function create(data) {
  const id = transaction(() => {
    const surveyId = surveyRepo.create(data);
    surveyRepo.replaceQuestions(surveyId, data.questions);
    return surveyId;
  });
  return withQuestions(surveyRepo.findById(id));
}

function update(id, data) {
  const survey = surveyRepo.findById(id);
  if (!survey) throw notFound('Kuesioner tidak ditemukan');
  if (survey.status === 'archived') throw conflict('Kuesioner yang diarsipkan tidak dapat diubah');
  if (data.questions && survey.response_count > 0) {
    // Mengubah pertanyaan akan merusak jawaban yang sudah tersimpan.
    throw conflict('Pertanyaan tidak dapat diubah karena kuesioner sudah memiliki respons. Judul dan periode masih bisa diubah.');
  }
  transaction(() => {
    surveyRepo.update(id, data);
    if (data.questions) surveyRepo.replaceQuestions(id, data.questions);
  });
  return withQuestions(surveyRepo.findById(id));
}

function setStatus(id, status) {
  const survey = surveyRepo.findById(id);
  if (!survey) throw notFound('Kuesioner tidak ditemukan');
  if (!(TRANSITIONS[survey.status] || []).includes(status)) {
    throw conflict(`Status tidak dapat diubah dari "${survey.status}" ke "${status}"`);
  }
  if (status === 'open' && survey.question_count === 0) {
    throw conflict('Tambahkan minimal satu pertanyaan sebelum survei dibuka');
  }
  surveyRepo.setStatus(id, status);
  return withQuestions(surveyRepo.findById(id));
}

function remove(id) {
  const survey = surveyRepo.findById(id);
  if (!survey) throw notFound('Kuesioner tidak ditemukan');
  if (survey.response_count > 0) {
    throw conflict('Kuesioner sudah memiliki respons dan tidak dapat dihapus. Arsipkan kuesioner ini.');
  }
  transaction(() => surveyRepo.remove(id));
}

module.exports = { list, get, create, update, setStatus, remove };
