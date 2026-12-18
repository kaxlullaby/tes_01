const service = require('../services/cohortService');
const { validateCohort, validateArchive } = require('../validators/cohortValidator');
const { validateAlumni } = require('../validators/alumniValidator');
const { parseId } = require('../validators/common');
const { ok, optionalId, optionalText, optionalEnum } = require('../utils/http');

exports.list = (req, res) =>
  ok(res, service.list({ q: optionalText(req.query.q), status: optionalEnum(req.query.status, ['active', 'archived', 'all'], 'status') }));
exports.get = (req, res) => ok(res, service.get(parseId(req.params.id)));
exports.create = (req, res) => ok(res, service.create(validateCohort(req.body)), 201);
exports.update = (req, res) => ok(res, service.update(parseId(req.params.id), validateCohort(req.body)));
exports.archive = (req, res) => ok(res, service.setArchived(parseId(req.params.id), validateArchive(req.body)));
exports.remove = (req, res) => { service.remove(parseId(req.params.id)); res.status(204).end(); };

exports.listAlumni = (req, res) =>
  ok(res, service.listAlumni({ cohortId: optionalId(req.query.cohort_id, 'cohort_id'), q: optionalText(req.query.q) }));
exports.createAlumni = (req, res) => ok(res, service.addAlumni(validateAlumni(req.body)), 201);
