import { api, qs } from '../api.js';
import { html, $, loadInto, bars, fmtNum, emptyBox } from '../ui.js';

export async function renderWaiting(view) {
  view.innerHTML = html`
    <div class="page-head"><div><h1>Analisis Masa Tunggu</h1><p>Bulan dari tanggal lulus hingga pekerjaan pertama</p></div>
      <div class="head-actions"><select id="survey" aria-label="Pilih kuesioner" style="width:210px"></select><select id="cohort" aria-label="Pilih angkatan" style="width:160px"></select></div></div>
    <div id="box"></div>`;
  const box = $('#box', view);
  try {
    const [surveys, cohorts] = await Promise.all([api.get('/questionnaires'), api.get('/cohorts')]);
    const usable = surveys.filter((s) => s.status !== 'draft');
    if (!usable.length) { box.innerHTML = emptyBox('Belum ada survei yang dibuka'); return; }
    $('#survey', view).innerHTML = html`${usable.map((s) => html`<option value="${s.id}">${s.title}</option>`)}`;
    $('#cohort', view).innerHTML = html`<option value="">Semua angkatan</option>${cohorts.map((c) => html`<option value="${c.id}">${c.name}</option>`)}`;
    $('#survey', view).value = (usable.find((s) => s.status === 'open') || usable[0]).id;
    const load = () => loadInto(box, () => api.get(`/analytics/waiting-time${qs({ survey_id: $('#survey', view).value, cohort_id: $('#cohort', view).value })}`), (d) => draw(box, d));
    $('#survey', view).addEventListener('change', load);
    $('#cohort', view).addEventListener('change', load);
    load();
  } catch (err) { box.innerHTML = emptyBox('Gagal memuat', err.message); }
}

function draw(box, d) {
  if (!d.total_responses) { box.innerHTML = emptyBox('Belum ada respons', 'Analisis muncul setelah alumni mengisi survei.'); return; }
  const s = d.summary, c = d.categories;
  box.innerHTML = html`
    <div class="stats">
      <div class="stat"><small>Rata-rata masa tunggu</small><b>${fmtNum(s.average, ' bln')}</b><span>dari ${s.count} alumni yang bekerja</span></div>
      <div class="stat"><small>Median</small><b>${fmtNum(s.median, ' bln')}</b><span>min ${fmtNum(s.min)} - maks ${fmtNum(s.max)}</span></div>
      <div class="stat"><small>Belum bekerja</small><b>${c.belum_bekerja}</b><span>tidak dihitung sebagai 0 bulan</span></div>
      <div class="stat"><small>Data belum tersedia</small><b>${c.tidak_ada_data}</b><span>bekerja, tanggal mulai kosong</span></div>
    </div>
    <div class="grid g2 mt">
      <div class="panel"><h2>Distribusi masa tunggu</h2>${bars(d.distribution.map((b) => ({ label: b.label, value: b.total, text: String(b.total) })), { max: Math.max(1, ...d.distribution.map((b) => b.total)) })}</div>
      <div class="panel"><h2>Per angkatan</h2><div class="tablewrap"><table class="data"><thead><tr><th>Angkatan</th><th class="num">Respons</th><th class="num">Dihitung</th><th class="num">Rata-rata</th><th class="num">Belum bekerja</th></tr></thead><tbody>
        ${d.by_cohort.map((r) => html`<tr><td><b>${r.year}</b></td><td class="num">${r.responses}</td><td class="num">${r.count}</td><td class="num">${fmtNum(r.average, ' bln')}</td><td class="num">${r.belum_bekerja}</td></tr>`)}</tbody></table></div></div>
    </div>
    <div class="panel mt"><h2>Aturan perhitungan</h2><ul class="muted" style="margin:0;padding-left:20px">
      <li>Masa tunggu = selisih bulan penuh antara tanggal lulus dan tanggal mulai pekerjaan pertama.</li>
      <li>Bekerja sebelum atau saat lulus (${c.sebelum_lulus} alumni) dihitung 0 bulan dan ditampilkan terpisah.</li>
      <li>Alumni yang mencari kerja (${c.belum_bekerja}) dan studi lanjut (${c.studi_lanjut}) tidak masuk perhitungan rata-rata.</li>
      <li>Alumni bekerja tanpa tanggal mulai (${c.tidak_ada_data}) dicatat sebagai data belum tersedia.</li></ul></div>`;
}
