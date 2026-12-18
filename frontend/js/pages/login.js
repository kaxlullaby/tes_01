import { api, session } from '../api.js';
import { html, $, toast, checkRequired, showApiErrors } from '../ui.js';

export function renderLogin(root) {
  delete root.dataset.user;
  root.innerHTML = html`
    <div class="login">
      <section class="login-id" aria-label="Tentang aplikasi">
        <div>
          <h1>TracerAlumni</h1>
          <p>Survei alumni Program Studi Teknologi Informasi, UIN Antasari Banjarmasin.</p>
        </div>
        <small>Seluruh nama, NIM, dan angka pada aplikasi ini adalah data simulasi.</small>
      </section>
      <main class="login-form">
        <h2>Masuk</h2>
        <div id="login-alert" hidden></div>
        <form id="login-form" novalidate>
          <div class="field"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="username" required><span class="err"></span></div>
          <div class="field"><label for="password">Kata sandi</label><input id="password" name="password" type="password" autocomplete="current-password" required><span class="err"></span></div>
          <button class="btn" style="width:100%" type="submit">Masuk</button>
        </form>
        <div class="demo">Akun simulasi, klik untuk mengisi formulir:<br>
          Prodi: <button type="button" data-fill="prodi@kampus.test|Prodi123!">prodi@kampus.test</button><br>
          Alumni: <button type="button" data-fill="alumni@kampus.test|Alumni123!">alumni@kampus.test</button>
        </div>
      </main>
    </div>`;

  const form = $('#login-form');
  const alertBox = $('#login-alert');
  root.querySelectorAll('[data-fill]').forEach((b) => b.addEventListener('click', () => {
    const [email, password] = b.dataset.fill.split('|');
    form.email.value = email; form.password.value = password;
  }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    alertBox.hidden = true;
    if (!checkRequired(form)) return;
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const data = await api.post('/auth/login', { email: form.email.value, password: form.password.value });
      session.set(data);
      toast(`Selamat datang, ${data.user.name}`);
      location.hash = '#/';
    } catch (err) {
      const msg = showApiErrors(form, err);
      if (msg) { alertBox.hidden = false; alertBox.innerHTML = html`<div class="alert bad" role="alert">${msg}</div>`; }
    } finally { btn.disabled = false; }
  });
}
