import { api, qs } from '../api.js';
import { html, $, loadInto, debounce, emptyBox, fmtDate, EMPLOYMENT, waitText } from '../ui.js';

export async function renderResponses(view, _m, user) {
  const isProdi = user.role === 'prodi';
  view.innerHTML = html`
    <div class="page-head"><div><h1>${isProdi ? 'Respons Survei' : 'Riwayat Respons'}</h1><p>${isProdi ? 'Jawaban alumni per angkatan dan periode' : 'Survei yang sudah Anda isi'}</p></div></div>
    <div class="panel">
      ${isProdi ? html`<div class="toolbar">
        <input class="grow" id="q" type="search" placeholder="Cari nama atau NIM" aria-label="Cari alumni">
        <select id="f-survey" aria-label="Filter kuesioner" style="width:200px"></select>
        <select id="f-cohort" aria-label="Filter angkatan" style="width:160px"></select>
        <select id="f-status" aria-label="Filter status" style="width:170px"><option value="">Semua status</option>${Object.entries(EMPLOYMENT).map(([k, v]) => html`<option value="${k}">${v}</option>`)}</select>
      </div>` : ''}
      <div id="list"></div>
    </div>`;
  const list = $('#list', view);

  if (isProdi) {
    try {
      const [surveys, cohorts] = await Promise.all([api.get('/questionnaires'), api.get('/cohorts')]);
      $('#f-survey', view).innerHTML = html`<option value="">Semua kuesioner</option>${surveys.filter((s) => s.status !== 'draft').map((s) => html`<option value="${s.id}">${s.title}</option>`)}`;
      $('#f-cohort', view).innerHTML = html`<option value="">Semua angkatan</option>${cohorts.map((c) => html`<option value="${c.id}">${c.name}</option>`)}`;
    } catch (err) { list.innerHTML = emptyBox('Gagal memuat filter', err.message); return; }
  }

  const params = () => isProdi
    ? { q: $('#q', view).value.trim(), survey_id: $('#f-survey', view).value, cohort_id: $('#f-cohort', view).value, status: $('#f-status', view).value }
    : {};
  const load = () => loadInto(list, () => api.get(`/responses${qs(params())}`), (rows) => {
    list.innerHTML = html`<div class="tablewrap"><table class="data"><thead><tr>${isProdi ? html`<th>Alumni</th><th>NIM</th><th>Angkatan</th>` : ''}<th>Kuesioner</th><th>Status</th><th>Masa tunggu</th><th>Dikirim</th><th></th></tr></thead><tbody>
      ${rows.map((r) => html`<tr>${isProdi ? html`<td>${r.alumni_name}</td><td>${r.nim}</td><td>${r.cohort_year}</td>` : ''}
        <td>${r.survey_title}</td><td><span class="badge">${EMPLOYMENT[r.employment_status]}</span></td><td>${waitText(r)}</td><td>${fmtDate(r.submitted_at)}</td>
        <td class="actions"><a class="btn ghost sm" href="#/respons/${r.id}">Detail</a></td></tr>`)}</tbody></table></div>`;
  }, (rows) => rows.length === 0, emptyBox('Belum ada respons', isProdi ? 'Ubah filter atau tunggu alumni mengisi survei.' : 'Anda belum mengirim respons survei apa pun.'));

  if (isProdi) {
    $('#q', view).addEventListener('input', debounce(load));
    ['#f-survey', '#f-cohort', '#f-status'].forEach((s) => $(s, view).addEventListener('change', load));
  }
  load();
}

export function renderResponseDetail(view, id) {
  view.innerHTML = html`<div id="box"></div>`;
  const box = $('#box', view);
  loadInto(box, () => api.get(`/responses/${id}`), (r) => {
    box.innerHTML = html`
      <div class="page-head"><div><h1>Detail respons</h1><p>${r.survey_title}</p></div><a class="btn ghost" href="#/respons">Kembali</a></div>
      <div class="panel"><h2>Alumni</h2><dl class="kv">
        <dt>Nama</dt><dd>${r.alumni_name}</dd><dt>NIM</dt><dd>${r.nim}</dd><dt>Angkatan</dt><dd>${r.cohort_year}</dd><dt>Tanggal lulus</dt><dd>${fmtDate(r.graduation_date)}</dd>
        <dt>Status saat ini</dt><dd>${EMPLOYMENT[r.employment_status]}</dd><dt>Tempat kerja</dt><dd>${r.employer || '-'}</dd>
        <dt>Mulai kerja pertama</dt><dd>${fmtDate(r.job_start_date)}</dd><dt>Masa tunggu</dt><dd>${waitText(r)}</dd><dt>Dikirim</dt><dd>${fmtDate(r.submitted_at)}</dd></dl></div>
      <div class="panel"><h2>Jawaban</h2>${r.answers.length
        ? html`<div class="tablewrap"><table class="data"><thead><tr><th>Pertanyaan</th><th>Jawaban</th></tr></thead><tbody>${r.answers.map((a) => html`<tr><td>${a.question_text}</td><td>${a.value}</td></tr>`)}</tbody></table></div>`
        : emptyBox('Tidak ada jawaban tambahan')}</div>`;
  });
}
