const config = require('./config');
const app = require('./app');

app.listen(config.port, () => {
  console.log(`TracerAlumni berjalan di http://localhost:${config.port}`);
});
