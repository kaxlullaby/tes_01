import { api } from '../api.js';
import { html, $, $$, fmtDate, toast, loadInto, clearErrors, setFieldError } from '../ui.js';

export function renderFillSurvey(view, surveyId) {
  view.innerHTML = html`<div id="box"></div>`;
  const box = $('#box', view);
  loadInto(box, () => api.get(`/questionnaires/${surveyId}`), (s) => form(box, s));
}

function questionField(q) {
  const label = html`<label class="q" for="q${q.id}-0">${q.text}${q.required ? html` <span class="muted">(wajib)</span>` : ''}</label>`;
  let input;
  if (q.type === 'scale') {
    input = html`<div class="choices" role="radiogroup" aria-label="${q.text}">${[1, 2, 3, 4, 5].map((n, i) => html`<label><input type="radio" id="q${q.id}-${i}" name="question_${q.id}" value="${n}"> ${n}</label>`)}</div><span class="hint">1 = sangat rendah, 5 = sangat tinggi</span>`;
  } else if (q.type === 'choice') {
    input = html`<div class="choices" role="radiogroup" aria-label="${q.text}">${q.options.map((o, i) => html`<label><input type="radio" id="q${q.id}-${i}" name="question_${q.id}" value="${o}"> ${o}</label>`)}</div>`;
  } else {
    input = html`<textarea id="q${q.id}-0" name="question_${q.id}" maxlength="1000"></textarea>`;
  }
  return html`<div class="qcard field" data-qid="${q.id}">${label}${input}<span class="err"></span></div>`;
}

function form(box, s) {
  box.innerHTML = html`
    <div class="page-head"><div><h1>${s.title}</h1><p>${s.description || ''} Periode ${fmtDate(s.start_date)} - ${fmtDate(s.end_date)}.</p></div><a class="btn ghost" href="#/undangan">Kembali</a></div>
    <div class="alert narrow">Setiap alumni hanya dapat mengirim satu respons untuk setiap periode survei.</div>
    <form id="fill-form" class="narrow" novalidate>
      <div class="alert bad" role="alert" id="fill-alert" hidden></div>
      <div class="panel"><h2>Kondisi setelah lulus</h2>
        <div class="field"><label for="employment_status">Status Anda saat ini</label>
          <select id="employment_status" name="employment_status" required><option value="">Pilih status</option><option value="bekerja">Bekerja</option><option value="wirausaha">Wirausaha</option><option value="studi_lanjut">Studi lanjut</option><option value="mencari_kerja">Mencari kerja</option></select><span class="err"></span></div>
        <div id="work-fields" hidden>
          <div class="row2">
            <div class="field"><label for="employer">Tempat kerja / usaha</label><input id="employer" name="employer" maxlength="150"><span class="err"></span></div>
            <div class="field"><label for="job_start_date">Tanggal mulai pekerjaan pertama</label><input id="job_start_date" name="job_start_date" type="date"><span class="err"></span><span class="hint">Dipakai untuk menghitung masa tunggu kerja. Kosongkan bila tidak ingat.</span></div>
          </div>
        </div>
      </div>
      <div class="panel"><h2>Pertanyaan survei</h2>${s.questions.map(questionField)}</div>
      <div class="mt"><button class="btn" type="submit">Kirim jawaban</button></div>
    </form>`;

  const f = $('#fill-form', box);
  const status = f.elements.employment_status;
  const toggle = () => { $('#work-fields', box).hidden = !['bekerja', 'wirausaha'].includes(status.value); };
  status.addEventListener('change', toggle);

  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const alertBox = $('#fill-alert', box); alertBox.hidden = true;
    clearErrors(f);

    let valid = true;
    if (!status.value) { setFieldError(f, 'employment_status', 'Pilih status Anda saat ini'); valid = false; }
    const answers = [];
    for (const q of s.questions) {
      const els = f.elements[`question_${q.id}`];
      const value = els.value !== undefined ? els.value : ($$('input:checked', f).find((i) => i.name === `question_${q.id}`) || {}).value || '';
      if (!String(value).trim() && q.required) {
        const field = $(`[data-qid="${q.id}"]`, f); field.classList.add('invalid'); $('.err', field).textContent = 'Pertanyaan ini wajib dijawab'; valid = false;
      }
      if (String(value).trim()) answers.push({ question_id: q.id, value });
    }
    if (!valid) { const first = $('.invalid', f); if (first) first.scrollIntoView({ block: 'center' }); return; }

    const btn = $('button[type=submit]', f); btn.disabled = true;
    try {
      const r = await api.post('/responses', {
        survey_id: s.id, employment_status: status.value,
        employer: f.elements.employer.value, job_start_date: f.elements.job_start_date.value, answers,
      });
      toast('Terima kasih, jawaban Anda tersimpan');
      location.hash = `#/respons/${r.id}`;
    } catch (err) {
      btn.disabled = false;
      Object.entries(err.errors || {}).forEach(([name, msg]) => {
        if (!setFieldError(f, name, msg)) { const field = $(`[data-qid="${name.replace('question_', '')}"]`, f); if (field) { field.classList.add('invalid'); $('.err', field).textContent = msg; } }
      });
      alertBox.textContent = err.message; alertBox.hidden = false;
      alertBox.scrollIntoView({ block: 'center' });
    }
  });
}
