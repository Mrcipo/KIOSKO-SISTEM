require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const express = require('express');
const cors = require('cors');
const path = require('path');
const { getBusinessConfig, getCorsOrigins, getJwtSecret } = require('./config');
const { initDatabase } = require('./database/init');
const logger = require('./logger');

const app = express();
const PORT = process.env.PORT || 3001;
const corsOrigins = getCorsOrigins();

app.use(cors({
  origin(origin, callback) {
    if (!origin || corsOrigins.includes(origin)) return callback(null, true);
    return callback(new Error('Origen no permitido por CORS'));
  },
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

app.use((req, res, next) => {
  const started = Date.now();
  res.on('finish', () => {
    if (res.statusCode >= 500) {
      logger.error('HTTP error', { method: req.method, path: req.path, status: res.statusCode, ms: Date.now() - started });
    }
  });
  next();
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/products', require('./routes/products'));
app.use('/api/orders', require('./routes/orders'));
app.use('/api/stock', require('./routes/stock'));
app.use('/api/metrics', require('./routes/metrics'));

app.get('/api/health', (_, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
app.get('/api/config', (_, res) => res.json(getBusinessConfig()));

function startServer(port = PORT) {
  getJwtSecret();
  initDatabase();
  return app.listen(port, () => console.log(`Servidor kiosko corriendo en http://localhost:${port}`));
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
