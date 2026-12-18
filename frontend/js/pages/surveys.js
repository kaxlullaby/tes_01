import { api, qs } from '../api.js';
import { html, $, $$, loadInto, debounce, toast, confirmDialog, emptyBox, fmtDate, surveyBadge, checkRequired, showApiErrors, clearErrors, setFieldError } from '../ui.js';

const NEXT_ACTIONS = {
  draft: [['open', 'Buka survei']],
  open: [['closed', 'Tutup']],
  closed: [['open', 'Buka kembali'], ['archived', 'Arsipkan']],
  archived: [['closed', 'Pulihkan']],
};

export function renderSurveyList(view) {
  view.innerHTML = html`
    <div class="page-head"><div><h1>Kuesioner</h1><p>Instrumen survei dan periode pengisiannya</p></div>
      <div class="head-actions"><a class="btn" href="#/kuesioner/baru">+ Buat kuesioner</a></div></div>
    <div class="panel">
      <div class="toolbar">
        <input class="grow" id="q" type="search" placeholder="Cari judul kuesioner" aria-label="Cari kuesioner">
        <select id="status" aria-label="Filter status" style="width:170px"><option value="">Semua status</option><option value="draft">Draf</option><option value="open">Dibuka</option><option value="closed">Ditutup</option><option value="archived">Diarsipkan</option></select>
      </div>
      <div id="list"></div>
    </div>`;
  const list = $('#list', view);
  const load = () => loadInto(list,
    () => api.get(`/questionnaires${qs({ q: $('#q', view).value.trim(), status: $('#status', view).value })}`),
    (rows) => {
      list.innerHTML = html`<div class="tablewrap"><table class="data"><thead><tr><th>Judul</th><th>Periode</th><th class="num">Pertanyaan</th><th class="num">Respons</th><th>Status</th><th></th></tr></thead><tbody>
        ${rows.map((s) => html`<tr>
          <td><b>${s.title}</b></td><td>${fmtDate(s.start_date)} - ${fmtDate(s.end_date)}</td>
          <td class="num">${s.question_count}</td><td class="num">${s.response_count}</td><td>${surveyBadge(s.status)}</td>
          <td class="actions">
            ${NEXT_ACTIONS[s.status].map(([st, label]) => html`<button class="btn ghost sm" data-act="status" data-id="${s.id}" data-status="${st}">${label}</button>`)}
            <a class="btn ghost sm" href="#/kuesioner/${s.id}/ubah">Ubah</a>
            <button class="btn danger sm" data-act="delete" data-id="${s.id}" data-title="${s.title}">Hapus</button>
          </td></tr>`)}</tbody></table></div>`;
    },
    (rows) => rows.length === 0,
    emptyBox('Belum ada kuesioner', 'Klik "Buat kuesioner" untuk menyusun survei pertama.'));

  $('#q', view).addEventListener('input', debounce(load));
  $('#status', view).addEventListener('change', load);
  list.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-act]');
    if (!btn) return;
    const id = Number(btn.dataset.id);
    try {
      if (btn.dataset.act === 'status') {
        await api.patch(`/questionnaires/${id}/status`, { status: btn.dataset.status });
        toast('Status kuesioner diperbarui'); load();
      }
      if (btn.dataset.act === 'delete') {
        if (!(await confirmDialog(`Hapus kuesioner "${btn.dataset.title}"?`))) return;
        await api.del(`/questionnaires/${id}`);
        toast('Kuesioner dihapus'); load();
      }
    } catch (err) { toast(err.message, 'bad'); }
  });
  load();
}

let uid = 0;
function questionRow(q = { text: '', type: 'scale', options: [], required: true }, locked = false) {
  const id = ++uid;
  return html`<div class="qrow" data-q>
    <div class="row3">
      <div class="field" style="margin:0"><label for="qt${id}">Pertanyaan</label><input id="qt${id}" name="q_text" maxlength="300" value="${q.text}" ${locked ? 'disabled' : ''}><span class="err"></span></div>
      <div class="field" style="margin:0"><label for="qy${id}">Tipe</label><select id="qy${id}" name="q_type" ${locked ? 'disabled' : ''}>
        <option value="scale" ${q.type === 'scale' ? 'selected' : ''}>Skala 1-5</option><option value="choice" ${q.type === 'choice' ? 'selected' : ''}>Pilihan</option><option value="text" ${q.type === 'text' ? 'selected' : ''}>Teks bebas</option></select></div>
      <div class="field" style="margin:0"><label>&nbsp;</label><label style="font-weight:400"><input type="checkbox" name="q_required" ${q.required ? 'checked' : ''} ${locked ? 'disabled' : ''}> Wajib</label>
        ${locked ? '' : html`<button type="button" class="btn ghost sm" data-remove>Hapus</button>`}</div>
    </div>
    <div class="opts field" ${q.type === 'choice' ? '' : 'hidden'}><label for="qo${id}">Opsi (satu per baris, minimal 2)</label><textarea id="qo${id}" name="q_options" ${locked ? 'disabled' : ''}>${(q.options || []).join('\n')}</textarea><span class="err"></span></div>
  </div>`;
}

export async function renderSurveyForm(view, id) {
  view.innerHTML = html`<div id="box"></div>`;
  const box = $('#box', view);
  let survey = null;
  if (id) {
    try { survey = await api.get(`/questionnaires/${id}`); } catch (err) { box.innerHTML = html`<div class="state error"><b>${err.message}</b><a href="#/kuesioner">Kembali</a></div>`; return; }
  }
  const locked = !!(survey && survey.response_count > 0);
  const archived = !!(survey && survey.status === 'archived');
  const questions = survey ? survey.questions : [{ text: '', type: 'scale', options: [], required: true }];

  box.innerHTML = html`
    <div class="page-head"><div><h1>${survey ? 'Ubah kuesioner' : 'Buat kuesioner'}</h1><p>Satu kuesioner mewakili satu periode survei.</p></div><a class="btn ghost" href="#/kuesioner">Kembali</a></div>
    ${locked ? html`<div class="alert warn">Kuesioner ini sudah memiliki ${survey.response_count} respons. Pertanyaan dikunci agar jawaban yang tersimpan tidak rusak; judul dan periode masih dapat diubah.</div>` : ''}
    ${archived ? html`<div class="alert warn">Kuesioner diarsipkan dan tidak dapat diubah. Pulihkan statusnya terlebih dahulu.</div>` : ''}
    <form id="survey-form" class="split" novalidate>
      <div class="alert bad" role="alert" hidden id="form-alert" style="grid-column:1/-1;margin:0"></div>
      <div class="panel"><h2>Periode survei</h2>
        <div class="field"><label for="title">Judul</label><input id="title" name="title" required maxlength="150" value="${survey ? survey.title : ''}" ${archived ? 'disabled' : ''}><span class="err"></span></div>
        <div class="field"><label for="description">Deskripsi (opsional)</label><textarea id="description" name="description" maxlength="500" ${archived ? 'disabled' : ''}>${survey ? survey.description || '' : ''}</textarea><span class="err"></span></div>
        <div>
          <div class="field"><label for="start_date">Tanggal mulai</label><input id="start_date" name="start_date" type="date" required value="${survey ? survey.start_date : ''}" ${archived ? 'disabled' : ''}><span class="err"></span></div>
          <div class="field"><label for="end_date">Tanggal selesai</label><input id="end_date" name="end_date" type="date" required value="${survey ? survey.end_date : ''}" ${archived ? 'disabled' : ''}><span class="err"></span></div>
        </div>
        <div class="head-actions">${archived ? '' : html`<button class="btn" type="submit">Simpan kuesioner</button>`}<a class="btn ghost" href="#/kuesioner">Batal</a></div>
      </div>
      <div class="panel"><h2>Pertanyaan</h2>
        <p class="hint" style="margin-bottom:10px">Status pekerjaan, tempat kerja, dan tanggal mulai kerja sudah selalu ditanyakan. Tambahkan pertanyaan lain di sini.</p>
        <div id="questions">${questions.map((q) => questionRow(q, locked || archived))}</div>
        ${locked || archived ? '' : html`<button type="button" class="btn ghost sm" id="add-q">+ Tambah pertanyaan</button>`}
      </div>
    </form>`;

  const form = $('#survey-form', box);
  const qbox = $('#questions', box);
  qbox.addEventListener('change', (e) => {
    if (e.target.name === 'q_type') $('.opts', e.target.closest('[data-q]')).hidden = e.target.value !== 'choice';
  });
  qbox.addEventListener('click', (e) => {
    if (e.target.matches('[data-remove]')) e.target.closest('[data-q]').remove();
  });
  const add = $('#add-q', box);
  if (add) add.addEventListener('click', () => qbox.insertAdjacentHTML('beforeend', questionRow()));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertBox = $('#form-alert', box); alertBox.hidden = true;
    clearErrors(form);
    let valid = checkRequired(form);
    const payload = {
      title: form.elements.title.value, description: form.elements.description.value,
      start_date: form.elements.start_date.value, end_date: form.elements.end_date.value,
    };
    if (payload.start_date && payload.end_date && payload.end_date < payload.start_date) {
      setFieldError(form, 'end_date', 'Tanggal selesai tidak boleh sebelum tanggal mulai'); valid = false;
    }
    if (!locked) {
      payload.questions = $$('[data-q]', qbox).map((row) => ({
        text: $('[name=q_text]', row).value, type: $('[name=q_type]', row).value, required: $('[name=q_required]', row).checked,
        options: $('[name=q_options]', row).value.split('\n').map((s) => s.trim()).filter(Boolean),
      }));
      if (!payload.questions.length) { alertBox.textContent = 'Tambahkan minimal satu pertanyaan.'; alertBox.hidden = false; valid = false; }
      $$('[data-q]', qbox).forEach((row, i) => {
        const p = payload.questions[i];
        const field = $('[name=q_text]', row).closest('.field');
        field.classList.toggle('invalid', !p.text.trim());
        $('.err', field).textContent = p.text.trim() ? '' : 'Wajib diisi';
        if (!p.text.trim()) valid = false;
        if (p.type === 'choice' && p.options.length < 2) {
          const of = $('.opts', row); of.classList.add('invalid'); $('.err', of).textContent = 'Isi minimal 2 opsi'; valid = false;
        }
      });
    }
    if (!valid) return;
    try {
      if (survey) await api.put(`/questionnaires/${survey.id}`, payload); else await api.post('/questionnaires', payload);
      toast(survey ? 'Kuesioner diperbarui' : 'Kuesioner dibuat sebagai draf. Buka survei dari daftar kuesioner.');
      location.hash = '#/kuesioner';
    } catch (err) {
      const msg = showApiErrors(form, err);
      if (msg) { alertBox.textContent = msg; alertBox.hidden = false; }
    }
  });
}
