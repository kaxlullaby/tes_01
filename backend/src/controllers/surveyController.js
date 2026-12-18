const service = require('../services/surveyService');
const { validateSurvey, validateStatus } = require('../validators/surveyValidator');
const { parseId } = require('../validators/common');
const { ok, optionalText, optionalEnum } = require('../utils/http');

exports.list = (req, res) =>
  ok(res, service.list(req.user, {
    q: optionalText(req.query.q),
    status: optionalEnum(req.query.status, ['draft', 'open', 'closed', 'archived'], 'status'),
  }));
exports.get = (req, res) => ok(res, service.get(req.user, parseId(req.params.id)));
exports.create = (req, res) => ok(res, service.create(validateSurvey(req.body, { withQuestions: true })), 201);
exports.update = (req, res) => ok(res, service.update(parseId(req.params.id), validateSurvey(req.body, { withQuestions: false })));
exports.setStatus = (req, res) => ok(res, service.setStatus(parseId(req.params.id), validateStatus(req.body)));
exports.remove = (req, res) => { service.remove(parseId(req.params.id)); res.status(204).end(); };
