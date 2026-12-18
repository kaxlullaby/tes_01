const service = require('../services/responseService');
const { parseId } = require('../validators/common');
const { ok, optionalId, optionalText, optionalEnum } = require('../utils/http');

exports.list = (req, res) =>
  ok(res, service.list(req.user, {
    surveyId: optionalId(req.query.survey_id, 'survey_id'),
    cohortId: optionalId(req.query.cohort_id, 'cohort_id'),
    status: optionalEnum(req.query.status, ['bekerja', 'wirausaha', 'studi_lanjut', 'mencari_kerja'], 'status'),
    q: optionalText(req.query.q),
  }));
exports.get = (req, res) => ok(res, service.get(req.user, parseId(req.params.id)));
exports.create = (req, res) => ok(res, service.submit(req.user, req.body), 201);
