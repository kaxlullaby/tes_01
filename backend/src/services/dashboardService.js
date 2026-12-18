const reportService = require('./reportService');
const reportRepo = require('../repositories/reportRepository');
const surveyService = require('./surveyService');
const responseRepo = require('../repositories/responseRepository');
const userRepo = require('../repositories/userRepository');

function forProdi() {
  const s = reportService.summary();
  const wt = reportService.waitingTime({});
  return {
    role: 'prodi',
    survey: s.survey,
    totals: s.totals && { ...s.totals, cohorts: reportRepo.countCohorts() },
    by_cohort: s.by_cohort,
    employment: s.employment,
    waiting_average: wt.summary ? wt.summary.average : null,
  };
}

function forAlumni(user) {
  const profile = userRepo.findAlumniByUserId(user.id);
  const surveys = surveyService.list(user);
  return {
    role: 'alumni',
    profile: profile && { name: profile.name, nim: profile.nim, cohort_year: profile.cohort_year },
    surveys,
    pending: surveys.filter((s) => s.available),
    response_count: user.alumniId ? responseRepo.list({ alumniId: user.alumniId }).length : 0,
  };
}

const build = (user) => (user.role === 'prodi' ? forProdi() : forAlumni(user));

module.exports = { build };
