const service = require('../services/invitationService');
const { validateInvitation } = require('../validators/invitationValidator');
const { ok, optionalId, optionalText, optionalEnum } = require('../utils/http');

exports.list = (req, res) =>
  ok(res, service.list(req.user, {
    surveyId: optionalId(req.query.survey_id, 'survey_id'),
    cohortId: optionalId(req.query.cohort_id, 'cohort_id'),
    status: optionalEnum(req.query.status, ['terkirim', 'selesai'], 'status'),
    q: optionalText(req.query.q),
  }));
exports.create = (req, res) => ok(res, service.sendToCohort(validateInvitation(req.body)), 201);
