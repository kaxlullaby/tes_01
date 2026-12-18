const reportRepo = require('../repositories/reportRepository');
const surveyRepo = require('../repositories/surveyRepository');
const { classify, summarize, BUCKETS, round1 } = require('./waitingTimeRules');
const { notFound } = require('../utils/errors');

// Persentase dibulatkan 1 desimal; null bila penyebut 0 (bukan 0%).
const pct = (part, whole) => (whole > 0 ? round1((part / whole) * 100) : null);

function resolveSurvey(surveyId) {
  const id = surveyId || reportRepo.latestSurveyId();
  if (!id) return null;
  const survey = surveyRepo.findById(id);
  if (!survey) throw notFound('Kuesioner tidak ditemukan');
  return survey;
}

// Rekap partisipasi. "Belum mengisi" dihitung dari alumni yang DIUNDANG pada survei tersebut.
function summary(surveyId) {
  const survey = resolveSurvey(surveyId);
  if (!survey) return { survey: null, totals: null, by_cohort: [], by_period: reportRepo.byPeriod(), employment: [] };

  const { invited, responded } = reportRepo.surveyTotals(survey.id);
  return {
    survey: { id: survey.id, title: survey.title, start_date: survey.start_date, end_date: survey.end_date, status: survey.status },
    totals: {
      total_alumni: reportRepo.countAlumni(),
      invited,
      responded,
      not_responded: invited - responded,
      participation_pct: pct(responded, invited),
    },
    by_cohort: reportRepo.byCohort(survey.id).map((c) => ({
      ...c, not_responded: c.invited - c.responded, participation_pct: pct(c.responded, c.invited),
    })),
    by_period: reportRepo.byPeriod().map((p) => ({ ...p, not_responded: p.invited - p.responded, participation_pct: pct(p.responded, p.invited) })),
    employment: reportRepo.employmentDistribution(survey.id),
  };
}

function waitingTime({ surveyId, cohortId }) {
  const survey = resolveSurvey(surveyId);
  if (!survey) return { survey: null, summary: null, categories: {}, distribution: [], by_cohort: [] };

  const items = reportRepo.waitingRows({ surveyId: survey.id, cohortId }).map((r) => ({
    ...classify(r, r.graduation_date), cohort_year: r.cohort_year,
  }));

  const categories = { menunggu: 0, sebelum_lulus: 0, belum_bekerja: 0, studi_lanjut: 0, tidak_ada_data: 0 };
  for (const i of items) categories[i.category] += 1;

  const distribution = BUCKETS.map((b) => ({
    key: b.key, label: b.label,
    total: items.filter((i) => b.test(i.category, i.months)).length,
  }));

  const years = [...new Set(items.map((i) => i.cohort_year))].sort((a, b) => b - a);
  const byCohort = years.map((year) => {
    const group = items.filter((i) => i.cohort_year === year);
    return { year, responses: group.length, ...summarize(group), belum_bekerja: group.filter((i) => i.category === 'belum_bekerja').length };
  });

  return {
    survey: { id: survey.id, title: survey.title },
    total_responses: items.length,
    summary: summarize(items),
    categories,
    distribution,
    by_cohort: byCohort,
  };
}

module.exports = { summary, waitingTime };
