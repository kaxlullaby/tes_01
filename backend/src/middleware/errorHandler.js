const { HttpError } = require('../utils/errors');

function notFoundHandler(req, res) {
  res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan' });
}

// Semua galat berakhir di sini. Detail internal hanya dicatat di log server, tidak dikirim ke klien.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    const body = { success: false, message: err.message };
    if (err.errors) body.errors = err.errors;
    return res.status(err.status).json(body);
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Isi permintaan bukan JSON yang valid' });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ success: false, message: 'Isi permintaan terlalu besar' });
  }
  if (err.code === 'ERR_SQLITE_ERROR' && /UNIQUE constraint failed/.test(err.message || '')) {
    return res.status(409).json({ success: false, message: 'Data bertentangan dengan data yang sudah ada' });
  }
  console.error('[galat tak terduga]', err.message);
  res.status(500).json({ success: false, message: 'Terjadi kesalahan pada server' });
}

module.exports = { errorHandler, notFoundHandler };
