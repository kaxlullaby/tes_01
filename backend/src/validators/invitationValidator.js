const { assertValid, requireBody } = require('./common');

function validateInvitation(body) {
  requireBody(body);
  const errors = {};
  const surveyId = Number(body.survey_id);
  const cohortId = Number(body.cohort_id);
  if (!Number.isInteger(surveyId) || surveyId < 1) errors.survey_id = 'Survei wajib dipilih';
  if (!Number.isInteger(cohortId) || cohortId < 1) errors.cohort_id = 'Angkatan wajib dipilih';
  assertValid(errors);
  return { surveyId, cohortId };
}

module.exports = { validateInvitation };
