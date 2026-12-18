const reportService = require('../services/reportService');
const dashboardService = require('../services/dashboardService');
const { ok, optionalId } = require('../utils/http');

exports.summary = (req, res) => ok(res, reportService.summary(optionalId(req.query.survey_id, 'survey_id')));
exports.waitingTime = (req, res) =>
  ok(res, reportService.waitingTime({
    surveyId: optionalId(req.query.survey_id, 'survey_id'),
    cohortId: optionalId(req.query.cohort_id, 'cohort_id'),
  }));
exports.dashboard = (req, res) => ok(res, dashboardService.build(req.user));
