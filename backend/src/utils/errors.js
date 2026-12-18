// Galat yang aman ditampilkan ke klien (pesan sudah dirancang, bukan detail internal).
class HttpError extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}
const badRequest = (message, errors) => new HttpError(400, message, errors);
const unauthorized = (message = 'Autentikasi diperlukan') => new HttpError(401, message);
const forbidden = (message = 'Anda tidak berhak mengakses sumber daya ini') => new HttpError(403, message);
const notFound = (message = 'Data tidak ditemukan') => new HttpError(404, message);
const conflict = (message) => new HttpError(409, message);

module.exports = { HttpError, badRequest, unauthorized, forbidden, notFound, conflict };
