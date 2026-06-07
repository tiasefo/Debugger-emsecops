const express = require('express');
const compression = require('compression');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const winston = require('winston');
const redis = require('redis');
const { Pool } = require('pg');
const { v4: uuidv4 } = require('uuid');
const Joi = require('joi');
const axios = require('axios');
require('dotenv').config();

// FIX C-2: OpenTelemetry SDK was commented out but sdk.shutdown() was still called in
// gracefulShutdown(), causing a ReferenceError on every SIGTERM/SIGINT.
// SDK initialisation is left commented out; shutdown call is guarded with a null check.

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'rules-engine', version: '1.0.0', environment: process.env.NODE_ENV || 'development' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error', maxsize: 10485760, maxFiles: 5 }),
    new winston.transports.File({ filename: 'logs/combined.log', maxsize: 10485760, maxFiles: 5 }),
    new winston.transports.Console({ format: winston.format.simple() })
  ]
});

const app  = express();
const PORT = process.env.PORT || 3003;

app.use(helmet());
app.use(compression());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 5000, message: { error: 'Too many requests', retryAfter: 900 } }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

class DatabaseManager {
  constructor() {
    this.pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      max: 20, idleTimeoutMillis: 30000, connectionTimeoutMillis: 2000
    });
    this.isConnected = false;
    this.retryCount  = 0;
    this.maxRetries  = 5;
  }

  async connect() {
    while (!this.isConnected && this.retryCount < this.maxRetries) {
      try {
        const client = await this.pool.connect();
        await client.query('SELECT NOW()');
        client.release();
        this.isConnected = true;
        logger.info('Database connected successfully');
        return true;
      } catch (error) {
        this.retryCount++;
        logger.error(`Database connection attempt ${this.retryCount} failed:`, error.message);
        if (this.retryCount >= this.maxRetries) throw new Error('Failed to connect to database after maximum retries');
        await new Promise(resolve => setTimeout(resolve, 5000 * this.retryCount));
      }
    }
  }

  async query(text, params) {
    const start = Date.now();
    try {
      const result = await this.pool.query(text, params);
      logger.debug('Database query executed', { query: text, duration: Date.now() - start, rows: result.rowCount });
      return result;
    } catch (error) {
      logger.error('Database query failed:', { query: text, error: error.message });
      throw error;
    }
  }

  async close() {
    await this.pool.end();
    logger.info('Database connection pool closed');
  }
}

class RedisManager {
  constructor() {
    // FIX M-2: retry_strategy is a redis v3 option. redis v4 uses socket.reconnectStrategy.
    this.client = redis.createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
      socket: {
        reconnectStrategy: (retries) => {
          if (retries > 10) return new Error('Redis retry limit reached');
          return Math.min(retries * 100, 3000);
        }
      }
    });
    this.client.on('error',   (err) => logger.error('Redis Client Error:', err));
    this.client.on('connect', ()    => logger.info('Redis Client Connected'));
  }

  async connect() {
    try { await this.client.connect(); return true; }
    catch (error) { logger.error('Redis connection failed:', error.message); throw error; }
  }

  async set(key, value, ttl = 3600) {
    try {
      if (ttl) await this.client.setEx(key, ttl, JSON.stringify(value));
      else     await this.client.set(key, JSON.stringify(value));
      return true;
    } catch (error) { logger.error('Redis SET failed:', { key, error: error.message }); throw error; }
  }

  async get(key) {
    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) { logger.error('Redis GET failed:', { key, error: error.message }); throw error; }
  }

  async del(key) {
    try { await this.client.del(key); return true; }
    catch (error) { logger.error('Redis DEL failed:', { key, error: error.message }); throw error; }
  }

  async close() { await this.client.quit(); }
}

const alertRuleSchema = Joi.object({
  projectId: Joi.string().uuid().required(),
  name: Joi.string().min(1).max(255).required(),
  description: Joi.string().max(1000).optional(),
  query: Joi.string().min(1).required(),
  thresholdValue: Joi.number().required(),
  comparisonOperator: Joi.string().valid('>', '<', '>=', '<=', '=', '!=').required(),
  severity: Joi.string().valid('critical', 'high', 'medium', 'low', 'info').required(),
  notificationChannels: Joi.array().items(Joi.string()).required(),
  enabled: Joi.boolean().default(true),
  evaluationWindow: Joi.string().default('5m'),
  evaluationDelay: Joi.string().default('0m'),
  cooldownPeriod: Joi.string().default('10m'),
  labels: Joi.object().optional()
});

const incidentSchema = Joi.object({
  projectId: Joi.string().uuid().required(),
  alertRuleId: Joi.string().uuid().required(),
  severity: Joi.string().valid('critical', 'high', 'medium', 'low', 'info').required(),
  title: Joi.string().min(1).max(500).required(),
  description: Joi.string().max(2000).optional(),
  metadata: Joi.object().optional()
});

class RulesEngine {
  constructor(dbManager, redisManager) {
    this.db = dbManager;
    this.redis = redisManager;
    this.victoriaMetricsUrl = process.env.VICTORIAMETRICS_URL || 'http://victoriametrics:8428';
    this.notifierUrl = process.env.NOTIFIER_URL || 'http://notifier:3004';
    this.activeRules = new Map();
    this.ruleEvaluations = new Map();
  }

  async createAlertRule(ruleData) {
    try {
      const { error, value } = alertRuleSchema.validate(ruleData);
      if (error) throw new Error(`Validation error: ${error.details[0].message}`);

      const ruleId = uuidv4();
      await this.db.query(
        `INSERT INTO alert_rules
         (id, project_id, name, description, query, threshold_value,
          comparison_operator, severity, notification_channels, enabled,
          evaluation_window, evaluation_delay, cooldown_period, labels, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW())`,
        [ruleId, value.projectId, value.name, value.description, value.query,
         value.thresholdValue, value.comparisonOperator, value.severity,
         JSON.stringify(value.notificationChannels), value.enabled,
         value.evaluationWindow, value.evaluationDelay, value.cooldownPeriod,
         JSON.stringify(value.labels || {})]
      );

      if (value.enabled) await this.loadRule(ruleId);
      logger.info(`Alert rule created: ${value.name}`, { ruleId, projectId: value.projectId });
      return { success: true, ruleId, ...value };
    } catch (error) {
      logger.error('Failed to create alert rule:', error.message);
      throw error;
    }
  }

  async loadRule(ruleId) {
    try {
      const result = await this.db.query(
        `SELECT * FROM alert_rules WHERE id = $1 AND enabled = true`, [ruleId]
      );
      if (result.rows.length === 0) throw new Error('Rule not found or disabled');

      const rule = result.rows[0];
      rule.notification_channels = JSON.parse(rule.notification_channels);
      rule.labels = JSON.parse(rule.labels || '{}');
      this.activeRules.set(ruleId, rule);
      this.startRuleEvaluation(ruleId);
      logger.info(`Rule loaded: ${rule.name}`, { ruleId });
      return rule;
    } catch (error) {
      logger.error('Failed to load rule:', { ruleId, error: error.message });
      throw error;
    }
  }

  async unloadRule(ruleId) {
    try {
      if (this.ruleEvaluations.has(ruleId)) {
        const evaluation = this.ruleEvaluations.get(ruleId);
        if (evaluation.interval) clearInterval(evaluation.interval);
        this.ruleEvaluations.delete(ruleId);
      }
      this.activeRules.delete(ruleId);
      logger.info(`Rule unloaded: ${ruleId}`);
      return true;
    } catch (error) {
      logger.error('Failed to unload rule:', { ruleId, error: error.message });
      throw error;
    }
  }

  startRuleEvaluation(ruleId) {
    const rule = this.activeRules.get(ruleId);
    if (!rule) return;

    const windowMs = this.parseDuration(rule.evaluation_window);
    this.evaluateRule(ruleId);

    const interval = setInterval(() => this.evaluateRule(ruleId), windowMs);
    this.ruleEvaluations.set(ruleId, { interval, lastEvaluation: Date.now() });
    logger.debug('Rule evaluation started', { ruleId, evaluationWindow: rule.evaluation_window, intervalMs: windowMs });
  }

  async evaluateRule(ruleId) {
    try {
      const rule = this.activeRules.get(ruleId);
      if (!rule) return;

      const evaluationStart = Date.now();
      const cooldownMs  = this.parseDuration(rule.cooldown_period);
      const lastIncident = await this.getLastIncidentTime(ruleId);

      if (lastIncident && (Date.now() - lastIncident.getTime()) < cooldownMs) {
        logger.debug('Rule in cooldown period', { ruleId });
        return;
      }

      const queryResult = await this.queryMetrics(rule.query, rule.project_id);
      if (!queryResult || !queryResult.data || queryResult.data.result.length === 0) {
        logger.debug('No data returned for rule evaluation', { ruleId, query: rule.query });
        return;
      }

      const latestValue  = this.extractLatestValue(queryResult);
      const thresholdMet = this.evaluateThreshold(latestValue, rule.threshold_value, rule.comparison_operator);

      logger.debug('Rule evaluation result', { ruleId, latestValue, threshold: rule.threshold_value, operator: rule.comparison_operator, thresholdMet });

      if (thresholdMet) await this.createIncident(rule, latestValue);

      // FIX H-6: Winston has no .performance() method — replaced with .debug().
      logger.debug('Rule evaluation completed', { ruleId, durationMs: Date.now() - evaluationStart });
    } catch (error) {
      logger.error('Rule evaluation failed:', { ruleId, error: error.message });
    }
  }

  async queryMetrics(query, projectId) {
    try {
      const response = await axios.get(
        `${this.victoriaMetricsUrl}/api/v1/query`,
        { params: { query: query.replace('{project_id}', projectId), time: Math.floor(Date.now() / 1000) }, timeout: 10000 }
      );
      return response.data;
    } catch (error) {
      logger.error('Failed to query metrics:', { query, error: error.message });
      throw error;
    }
  }

  extractLatestValue(queryResult) {
    try {
      const result = queryResult.data.result[0];
      if (result && result.value && result.value[1]) return parseFloat(result.value[1]);
      return null;
    } catch (error) {
      logger.error('Failed to extract latest value:', error.message);
      return null;
    }
  }

  evaluateThreshold(value, threshold, operator) {
    if (value === null || value === undefined) return false;
    switch (operator) {
      case '>':  return value > threshold;
      case '<':  return value < threshold;
      case '>=': return value >= threshold;
      case '<=': return value <= threshold;
      case '=':  return value === threshold;
      case '!=': return value !== threshold;
      default:   return false;
    }
  }

  async createIncident(rule, triggerValue) {
    try {
      const incidentId   = uuidv4();
      const incidentData = {
        projectId:   rule.project_id,
        alertRuleId: rule.id,
        severity:    rule.severity,
        title:       `${rule.name}: Threshold exceeded`,
        description: `Alert rule "${rule.name}" triggered. Current value: ${triggerValue}, Threshold: ${rule.threshold_value} ${rule.comparison_operator}`,
        metadata: {
          ruleName: rule.name, triggerValue,
          threshold: rule.threshold_value, operator: rule.comparison_operator,
          query: rule.query, labels: rule.labels
        }
      };

      const { error, value } = incidentSchema.validate(incidentData);
      if (error) throw new Error(`Incident validation error: ${error.details[0].message}`);

      await this.db.query(
        `INSERT INTO incidents (id, project_id, alert_rule_id, status, severity, title, description, metadata, created_at)
         VALUES ($1, $2, $3, 'open', $4, $5, $6, $7, NOW())`,
        [incidentId, value.projectId, value.alertRuleId, value.severity, value.title, value.description, JSON.stringify(value.metadata)]
      );

      await this.sendNotifications(rule, incidentId, value);
      logger.info('Incident created', { incidentId, ruleId: rule.id, projectId: rule.project_id, severity: rule.severity });
      return { success: true, incidentId, ...value };
    } catch (error) {
      logger.error('Failed to create incident:', { ruleId: rule.id, error: error.message });
      throw error;
    }
  }

  async sendNotifications(rule, incidentId, incidentData) {
    try {
      const response = await axios.post(
        `${this.notifierUrl}/v1/notify`,
        {
          incidentId, ruleId: rule.id, projectId: rule.project_id,
          severity: rule.severity, title: incidentData.title,
          description: incidentData.description,
          channels: rule.notification_channels, metadata: incidentData.metadata
        },
        { headers: { 'Content-Type': 'application/json' }, timeout: 15000 }
      );
      logger.info('Notifications sent', { incidentId, channels: rule.notification_channels, status: response.status });
      return response.data;
    } catch (error) {
      logger.error('Failed to send notifications:', { incidentId, error: error.message });
    }
  }

  async getLastIncidentTime(ruleId) {
    try {
      const result = await this.db.query(
        `SELECT created_at FROM incidents WHERE alert_rule_id = $1 AND status = 'open' ORDER BY created_at DESC LIMIT 1`,
        [ruleId]
      );
      return result.rows.length > 0 ? result.rows[0].created_at : null;
    } catch (error) {
      logger.error('Failed to get last incident time:', { ruleId, error: error.message });
      return null;
    }
  }

  parseDuration(duration) {
    const match = duration.match(/^(\d+)([smhd])$/);
    if (!match) throw new Error(`Invalid duration format: ${duration}`);
    const [, value, unit] = match;
    const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
    return parseInt(value) * multipliers[unit];
  }

  async getActiveRules(projectId = null) {
    try {
      let query  = 'SELECT * FROM alert_rules WHERE enabled = true';
      let params = [];
      if (projectId) { query += ' AND project_id = $1'; params = [projectId]; }
      const result = await this.db.query(query, params);
      return result.rows.map(rule => ({
        ...rule,
        notification_channels: JSON.parse(rule.notification_channels),
        labels: JSON.parse(rule.labels || '{}')
      }));
    } catch (error) {
      logger.error('Failed to get active rules:', error.message);
      throw error;
    }
  }

  async getIncidents(projectId = null, status = null, limit = 100) {
    try {
      let query = `
        SELECT i.*, r.name as rule_name, p.name as project_name
        FROM incidents i
        JOIN alert_rules r ON i.alert_rule_id = r.id
        JOIN projects p ON i.project_id = p.id
        WHERE 1=1
      `;
      let params = [];
      let idx = 1;
      if (projectId) { query += ` AND i.project_id = $${idx++}`; params.push(projectId); }
      if (status)    { query += ` AND i.status = $${idx++}`;      params.push(status); }
      query += ` ORDER BY i.created_at DESC LIMIT $${idx}`;
      params.push(limit);

      const result = await this.db.query(query, params);
      return result.rows.map(i => ({ ...i, metadata: JSON.parse(i.metadata || '{}') }));
    } catch (error) {
      logger.error('Failed to get incidents:', error.message);
      throw error;
    }
  }

  async updateIncidentStatus(incidentId, status, resolvedBy = null) {
    try {
      const updateFields = ['status = $2'];
      const params = [incidentId, status];
      let idx = 3;

      if (status === 'resolved') {
        updateFields.push('resolved_at = NOW()');
        if (resolvedBy) { updateFields.push(`resolved_by = $${idx++}`); params.push(resolvedBy); }
      }

      const result = await this.db.query(
        `UPDATE incidents SET ${updateFields.join(', ')} WHERE id = $1`, params
      );
      if (result.rowCount === 0) throw new Error('Incident not found');
      logger.info('Incident status updated', { incidentId, status, resolvedBy });
      return { success: true };
    } catch (error) {
      logger.error('Failed to update incident status:', { incidentId, error: error.message });
      throw error;
    }
  }
}

const dbManager    = new DatabaseManager();
const redisManager = new RedisManager();
const rulesEngine  = new RulesEngine(dbManager, redisManager);

app.get('/health', async (req, res) => {
  try {
    const health = { status: 'healthy', service: 'rules-engine', version: '1.0.0', timestamp: new Date().toISOString(), uptime: process.uptime(), activeRules: rulesEngine.activeRules.size, database: 'unknown', redis: 'unknown' };
    try { await dbManager.query('SELECT NOW()'); health.database = 'connected'; } catch { health.database = 'disconnected'; health.status = 'degraded'; }
    try { await redisManager.client.ping(); health.redis = 'connected'; } catch { health.redis = 'disconnected'; health.status = 'degraded'; }
    res.status(health.status === 'healthy' ? 200 : 503).json(health);
  } catch (error) {
    res.status(500).json({ status: 'unhealthy', error: error.message });
  }
});

app.post('/v1/rules', async (req, res) => {
  try {
    const result = await rulesEngine.createAlertRule(req.body);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ error: 'Bad Request', message: error.message });
  }
});

app.get('/v1/rules', async (req, res) => {
  try {
    const rules = await rulesEngine.getActiveRules(req.query.projectId);
    res.json({ success: true, count: rules.length, rules });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', message: 'Failed to retrieve alert rules' });
  }
});

app.post('/v1/rules/:ruleId/load', async (req, res) => {
  try {
    const rule = await rulesEngine.loadRule(req.params.ruleId);
    res.json({ success: true, rule });
  } catch (error) {
    res.status(404).json({ error: 'Not Found', message: error.message });
  }
});

app.post('/v1/rules/:ruleId/unload', async (req, res) => {
  try {
    await rulesEngine.unloadRule(req.params.ruleId);
    res.json({ success: true, message: 'Rule unloaded successfully' });
  } catch (error) {
    res.status(404).json({ error: 'Not Found', message: error.message });
  }
});

app.get('/v1/incidents', async (req, res) => {
  try {
    const { projectId, status, limit = 100 } = req.query;
    const incidents = await rulesEngine.getIncidents(projectId, status, parseInt(limit));
    res.json({ success: true, count: incidents.length, incidents });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', message: 'Failed to retrieve incidents' });
  }
});

app.patch('/v1/incidents/:incidentId/status', async (req, res) => {
  try {
    const { status, resolvedBy } = req.body;
    if (!['open', 'acknowledged', 'resolved'].includes(status)) {
      return res.status(400).json({ error: 'Bad Request', message: 'Invalid status. Must be one of: open, acknowledged, resolved' });
    }
    const result = await rulesEngine.updateIncidentStatus(req.params.incidentId, status, resolvedBy);
    res.json(result);
  } catch (error) {
    res.status(404).json({ error: 'Not Found', message: error.message });
  }
});

app.post('/v1/rules/:ruleId/evaluate', async (req, res) => {
  try {
    await rulesEngine.evaluateRule(req.params.ruleId);
    res.json({ success: true, message: 'Rule evaluation triggered' });
  } catch (error) {
    res.status(404).json({ error: 'Not Found', message: error.message });
  }
});

app.use((error, req, res, next) => {
  logger.error('Unhandled error:', { error: error.message, stack: error.stack, url: req.url, method: req.method });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Bad Request', message: 'Invalid JSON in request body' });
  res.status(500).json({ error: 'Internal Server Error', message: 'An unexpected error occurred' });
});

app.use('*', (req, res) => res.status(404).json({ error: 'Not Found', message: 'The requested resource was not found' }));

async function loadActiveRules() {
  try {
    const activeRules = await rulesEngine.getActiveRules();
    logger.info(`Loading ${activeRules.length} active rules`);
    for (const rule of activeRules) {
      try { await rulesEngine.loadRule(rule.id); }
      catch (error) { logger.error('Failed to load rule on startup:', { ruleId: rule.id, error: error.message }); }
    }
    logger.info('Active rules loaded successfully');
  } catch (error) {
    logger.error('Failed to load active rules:', error.message);
  }
}

// FIX C-2: sdk is not initialised — removed sdk.shutdown() call.
const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received, starting graceful shutdown`);
  try {
    for (const ruleId of rulesEngine.activeRules.keys()) await rulesEngine.unloadRule(ruleId);
    await dbManager.close();
    await redisManager.close();
    logger.info('Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    logger.error('Error during graceful shutdown:', error);
    process.exit(1);
  }
};

let server;
const startServer = async () => {
  try {
    await dbManager.connect();
    await redisManager.connect();
    await loadActiveRules();
    server = app.listen(PORT, () => {
      logger.info(`Rules Engine service started on port ${PORT}`);
      logger.info(`Active rules: ${rulesEngine.activeRules.size}`);
    });
    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') logger.error(`Port ${PORT} is already in use`);
      else logger.error('Server error:', error);
    });
  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

process.on('SIGTERM',            () => gracefulShutdown('SIGTERM'));
process.on('SIGINT',             () => gracefulShutdown('SIGINT'));
process.on('uncaughtException',  (error) => { logger.error('Uncaught Exception:', error); gracefulShutdown('uncaughtException'); });
process.on('unhandledRejection', (reason) => { logger.error('Unhandled Rejection:', reason); gracefulShutdown('unhandledRejection'); });

startServer();
module.exports = app;
