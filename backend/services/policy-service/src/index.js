'use strict';
require('dotenv').config();

const express = require('express');
const helmet  = require('helmet');
const compression = require('compression');
const rateLimit   = require('express-rate-limit');
const { Pool }    = require('pg');
const winston     = require('winston');
const { v4: uuidv4 } = require('uuid');

const { runMigrations, seedBuiltins } = require('./db/migrations');
const definitionsRouter  = require('./routes/definitions');
const initiativesRouter  = require('./routes/initiatives');
const assignmentsRouter  = require('./routes/assignments');
const evaluationRouter   = require('./routes/evaluation');
const exemptionsRouter   = require('./routes/exemptions');

// ── Logger ────────────────────────────────────────────────────────────────────
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: {
    service: 'policy-service',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development',
  },
  transports: [
    new winston.transports.Console({ format: winston.format.simple() }),
  ],
});

// ── Database ──────────────────────────────────────────────────────────────────
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  logger.error('Unexpected DB pool error', { error: err.message });
});

// ── Express ───────────────────────────────────────────────────────────────────
const app  = express();
const PORT = parseInt(process.env.PORT || '3006', 10);

app.use(helmet());
app.use(compression());
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5000,
    message: { error: 'Too many requests', retryAfter: 900 },
  })
);

// Request ID + logger
app.use((req, _res, next) => {
  req.id = uuidv4();
  req.startTime = Date.now();
  logger.debug('Incoming request', { id: req.id, method: req.method, path: req.path });
  next();
});

// ── Routes ────────────────────────────────────────────────────────────────────
app.get('/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({
      status: 'healthy',
      service: 'policy-service',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
    });
  } catch (err) {
    res.status(503).json({ status: 'unhealthy', error: err.message });
  }
});

app.use('/v1/definitions',  definitionsRouter(pool, logger));
app.use('/v1/initiatives',  initiativesRouter(pool, logger));
app.use('/v1/assignments',  assignmentsRouter(pool, logger));
app.use('/v1/exemptions',   exemptionsRouter(pool, logger));
// evaluation lives at /v1 level (routes: POST /v1/evaluate, GET /v1/compliance)
app.use('/v1', evaluationRouter(pool, logger));

// 404
app.use((_req, res) => res.status(404).json({ error: 'Not found' }));

// Global error handler
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  logger.error('Unhandled error', { error: err.message, stack: err.stack });
  res.status(500).json({ error: 'Internal server error' });
});

// ── Bootstrap ─────────────────────────────────────────────────────────────────
async function start() {
  const maxRetries = 10;
  let attempt = 0;

  while (attempt < maxRetries) {
    try {
      await pool.query('SELECT 1');
      logger.info('Database connected');
      break;
    } catch (err) {
      attempt++;
      logger.warn(`DB connection attempt ${attempt}/${maxRetries} failed: ${err.message}`);
      if (attempt >= maxRetries) throw err;
      await new Promise((r) => setTimeout(r, 3000));
    }
  }

  await runMigrations(pool, logger);
  await seedBuiltins(pool, logger);

  app.listen(PORT, '0.0.0.0', () => {
    logger.info(`Policy service listening on port ${PORT}`);
    logger.info(`Routes: /v1/definitions | /v1/initiatives | /v1/assignments | /v1/exemptions | /v1/evaluate | /v1/compliance`);
  });
}

start().catch((err) => {
  logger.error(`Fatal startup error: ${err.message}\n${err.stack}`);
  process.exit(1);
});
