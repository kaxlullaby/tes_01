const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const config = require('./config');
const routes = require('./routes');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '100kb' }));

app.use('/api', routes);
app.use('/api', notFoundHandler);

// Frontend statis dilayani dari folder yang sama agar demo cukup satu perintah.
app.use(express.static(config.frontendDir));

app.use(errorHandler);

module.exports = app;
