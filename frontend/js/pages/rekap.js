import { api } from '../api.js';
import { html, $, loadInto, bars, progress, fmtDate, fmtPct, emptyBox, surveyBadge, EMPLOYMENT } from '../ui.js';

export async function renderRekap(view) {
  view.innerHTML = html`
    <div class="page-head"><div><h1>Rekap Survei</h1><p>Partisipasi alumni dihitung dari data aktual</p></div>
      <select id="survey" aria-label="Pilih kuesioner" style="width:240px"></select></div><div id="box"></div>`;
  const box = $('#box', view);
  try {
    const surveys = (await api.get('/questionnaires')).filter((s) => s.status !== 'draft');
    $('#survey', view).innerHTML = html`${surveys.map((s) => html`<option value="${s.id}">${s.title}</option>`)}`;
    if (!surveys.length) { box.innerHTML = emptyBox('Belum ada survei yang dibuka'); return; }
    const sel = $('#survey', view);
    sel.value = (surveys.find((s) => s.status === 'open') || surveys[0]).id;
    const load = () => loadInto(box, () => api.get(`/reports/summary?survey_id=${sel.value}`), (d) => draw(box, d));
    sel.addEventListener('change', load);
    load();
  } catch (err) { box.innerHTML = emptyBox('Gagal memuat', err.message); }
}

function draw(box, d) {
  const t = d.totals;
  box.innerHTML = html`
    <div class="stats">
      <div class="stat"><small>Alumni terdaftar</small><b>${t.total_alumni}</b></div>
      <div class="stat"><small>Diundang</small><b>${t.invited}</b></div>
      <div class="stat"><small>Sudah mengisi</small><b>${t.responded}</b></div>
      <div class="stat"><small>Belum mengisi</small><b>${t.not_responded}</b><span>partisipasi ${fmtPct(t.participation_pct)}</span></div>
    </div>
    <div class="panel mt"><h2>Rekap per angkatan</h2><div class="tablewrap"><table class="data"><thead><tr><th>Angkatan</th><th class="num">Alumni</th><th class="num">Diundang</th><th class="num">Sudah mengisi</th><th class="num">Belum</th><th>Partisipasi</th></tr></thead><tbody>
      ${d.by_cohort.map((c) => html`<tr><td><b>${c.year}</b></td><td class="num">${c.alumni_total}</td><td class="num">${c.invited}</td><td class="num">${c.responded}</td><td class="num">${c.not_responded}</td><td>${c.invited ? progress(c.participation_pct) : html`<span class="muted">Belum diundang</span>`}</td></tr>`)}</tbody></table></div></div>
    <div class="grid g2 mt">
      <div class="panel"><h2>Status pekerjaan responden</h2>${d.employment.length ? bars(d.employment.map((e) => ({ label: EMPLOYMENT[e.status], value: e.total, text: `${e.total} (${fmtPct(Math.round((e.total / t.responded) * 1000) / 10)})` }))) : emptyBox('Belum ada respons')}</div>
      <div class="panel"><h2>Rekap per periode</h2><div class="tablewrap"><table class="data"><thead><tr><th>Periode</th><th class="num">Diundang</th><th class="num">Mengisi</th><th>%</th></tr></thead><tbody>
        ${d.by_period.map((p) => html`<tr><td>${p.title}<br><span class="hint">${fmtDate(p.start_date)} - ${fmtDate(p.end_date)}</span></td><td class="num">${p.invited}</td><td class="num">${p.responded}</td><td>${fmtPct(p.participation_pct)}</td></tr>`)}</tbody></table></div></div>
    </div>`;
}
