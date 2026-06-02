const express = require('express');
const compression = require('compression');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { createPrometheusExporter } = require('@opentelemetry/exporter-prometheus');
const { NodeSDK } = require('@opentelemetry/sdk-node');
const { Resource } = require('@opentelemetry/resources');
const { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } = require('@opentelemetry/semantic-conventions');
const winston = require('winston');
const redis = require('redis');
const { Pool } = require('pg');
const cron = require('node-cron');
const moment = require('moment');
const _ = require('lodash');
const { v4: uuidv4 } = require('uuid');
const Joi = require('joi');
const axios = require('axios');
require('dotenv').config();

// Configure OpenTelemetry (disabled - exporter API changed)
// const sdk = new NodeSDK({
//   resource: new Resource({
//     [ATTR_SERVICE_NAME]: 'rules-engine',
//     [ATTR_SERVICE_VERSION]: '1.0.0',
//   }),
//   traceExporter: new PrometheusExporter({ endpoint: 'http://localhost:9464/metrics' }),
// });
// sdk.start();

// Enterprise-grade logging
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { 
    service: 'rules-engine',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  },
  transports: [
    new winston.transports.File({ 
      filename: 'logs/error.log', 
      level: 'error',
      maxsize: 10485760,
      maxFiles: 5
    }),
    new winston.transports.File({ 
      filename: 'logs/combined.log',
      maxsize: 10485760,
      maxFiles: 5
    }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3003;

// Security middleware
app.use(helmet());
app.use(compression());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5000,
  message: {
    error: 'Too many requests',
    retryAfter: 900
  }
});

app.use(limiter);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Database connection with retry logic
class DatabaseManager {
  constructor() {
    this.pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });
    
    this.isConnected = false;
    this.retryCount = 0;
    this.maxRetries = 5;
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
        if (this.retryCount >= this.maxRetries) {
          throw new Error('Failed to connect to database after maximum retries');
        }
        await new Promise(resolve => setTimeout(resolve, 5000 * this.retryCount));
      }
    }
  }

  async query(text, params) {
    const start = Date.now();
    try {
      const result = await this.pool.query(text, params);
      const duration = Date.now() - start;
      logger.debug('Database query executed', { query: text, duration, rows: result.rowCount });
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

// Redis connection
class RedisManager {
  constructor() {
    this.client = redis.createClient({
      url: process.env.REDIS_URL || 'redis://localhost:6379',
      retry_strategy: (options) => {
        if (options.error && options.error.code === 'ECONNREFUSED') {
          return new Error('The server cannot be connected');
        }
        if (options.total_retry_time > 1000 * 60 * 60) {
          return new Error('Retry time exhausted');
        }
        if (options.attempt > 10) {
          return undefined;
        }
        return Math.min(options.attempt * 100, 3000);
      }
    });

    this.client.on('error', (err) => logger.error('Redis Client Error:', err));
    this.client.on('connect', () => logger.info('Redis Client Connected'));
  }

  async connect() {
    try {
      await this.client.connect();
      return true;
    } catch (error) {
      logger.error('Redis connection failed:', error.message);
      throw error;
    }
  }

  async set(key, value, ttl = 3600) {
    try {
      if (ttl) {
        await this.client.setEx(key, ttl, JSON.stringify(value));
      } else {
        await this.client.set(key, JSON.stringify(value));
      }
      return true;
    } catch (error) {
      logger.error('Redis SET failed:', { key, error: error.message });
      throw error;
    }
  }

  async get(key) {
    try {
      const value = await this.client.get(key);
      return value ? JSON.parse(value) : null;
    } catch (error) {
      logger.error('Redis GET failed:', { key, error: error.message });
      throw error;
    }
  }

  async del(key) {
    try {
      await this.client.del(key);
      return true;
    } catch (error) {
      logger.error('Redis DEL failed:', { key, error: error.message });
      throw error;
    }
  }

  async close() {
    await this.client.quit();
  }
}

// Validation schemas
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

// Rules Engine Service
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
      // Validate input
      const { error, value } = alertRuleSchema.validate(ruleData);
      if (error) {
        throw new Error(`Validation error: ${error.details[0].message}`);
      }

      const ruleId = uuidv4();
      
      // Insert into database
      await this.db.query(
        `INSERT INTO alert_rules 
         (id, project_id, name, description, query, threshold_value, 
          comparison_operator, severity, notification_channels, enabled, 
          evaluation_window, evaluation_delay, cooldown_period, labels, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW())`,
        [
          ruleId, value.projectId, value.name, value.description, value.query,
          value.thresholdValue, value.comparisonOperator, value.severity,
          JSON.stringify(value.notificationChannels), value.enabled,
          value.evaluationWindow, value.evaluationDelay, value.cooldownPeriod,
          JSON.stringify(value.labels || {})
        ]
      );

      // Load rule into active rules if enabled
      if (value.enabled) {
        await this.loadRule(ruleId);
      }

      logger.info(`Alert rule created: ${value.name}`, { ruleId, projectId: value.projectId });

      return {
        success: true,
        ruleId,
        ...value
      };

    } catch (error) {
      logger.error('Failed to create alert rule:', error.message);
      throw error;
    }
  }

  async loadRule(ruleId) {
    try {
      const result = await this.db.query(
        `SELECT * FROM alert_rules WHERE id = $1 AND enabled = true`,
        [ruleId]
      );

      if (result.rows.length === 0) {
        throw new Error('Rule not found or disabled');
      }

      const rule = result.rows[0];
      rule.notification_channels = JSON.parse(rule.notification_channels);
      rule.labels = JSON.parse(rule.labels || '{}');

      this.activeRules.set(ruleId, rule);
      
      // Start evaluation for this rule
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
      // Stop evaluation
      if (this.ruleEvaluations.has(ruleId)) {
        const evaluation = this.ruleEvaluations.get(ruleId);
        if (evaluation.interval) {
          clearInterval(evaluation.interval);
        }
        this.ruleEvaluations.delete(ruleId);
      }

      // Remove from active rules
      this.activeRules.delete(ruleId);

      logger.info(`Rule unloaded: ${ruleId}`, { ruleId });

      return true;

    } catch (error) {
      logger.error('Failed to unload rule:', { ruleId, error: error.message });
      throw error;
    }
  }

  startRuleEvaluation(ruleId) {
    const rule = this.activeRules.get(ruleId);
    if (!rule) return;

    // Parse evaluation window (e.g., "5m" -> 5 minutes)
    const windowMs = this.parseDuration(rule.evaluation_window);
    
    // Evaluate immediately, then set interval
    this.evaluateRule(ruleId);
    
    const interval = setInterval(() => {
      this.evaluateRule(ruleId);
    }, windowMs);

    this.ruleEvaluations.set(ruleId, {
      interval,
      lastEvaluation: Date.now()
    });

    logger.debug(`Rule evaluation started`, { 
      ruleId, 
      evaluationWindow: rule.evaluation_window,
      intervalMs: windowMs 
    });
  }

  async evaluateRule(ruleId) {
    try {
      const rule = this.activeRules.get(ruleId);
      if (!rule) return;

      const evaluationStart = Date.now();
      
      // Check cooldown period
      const cooldownMs = this.parseDuration(rule.cooldown_period);
      const lastIncident = await this.getLastIncidentTime(ruleId);
      
      if (lastIncident && (Date.now() - lastIncident.getTime()) < cooldownMs) {
        logger.debug('Rule in cooldown period', { ruleId });
        return;
      }

      // Query metrics
      const queryResult = await this.queryMetrics(rule.query, rule.project_id);
      
      if (!queryResult || !queryResult.data || queryResult.data.result.length === 0) {
        logger.debug('No data returned for rule evaluation', { ruleId, query: rule.query });
        return;
      }

      // Evaluate threshold
      const latestValue = this.extractLatestValue(queryResult);
      const thresholdMet = this.evaluateThreshold(
        latestValue,
        rule.threshold_value,
        rule.comparison_operator
      );

      logger.debug('Rule evaluation result', {
        ruleId,
        query: rule.query,
        latestValue,
        threshold: rule.threshold_value,
        operator: rule.comparison_operator,
        thresholdMet
      });

      if (thresholdMet) {
        await this.createIncident(rule, latestValue);
      }

      const evaluationDuration = Date.now() - evaluationStart;
      logger.performance('rule_evaluation', evaluationDuration, { ruleId });

    } catch (error) {
      logger.error('Rule evaluation failed:', { ruleId, error: error.message });
    }
  }

  async queryMetrics(query, projectId) {
    try {
      const response = await axios.get(
        `${this.victoriaMetricsUrl}/api/v1/query`,
        {
          params: {
            query: query.replace('{project_id}', projectId),
            time: Math.floor(Date.now() / 1000)
          },
          timeout: 10000
        }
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
      if (result && result.value && result.value[1]) {
        return parseFloat(result.value[1]);
      }
      return null;
    } catch (error) {
      logger.error('Failed to extract latest value:', error.message);
      return null;
    }
  }

  evaluateThreshold(value, threshold, operator) {
    if (value === null || value === undefined) return false;

    switch (operator) {
      case '>':
        return value > threshold;
      case '<':
        return value < threshold;
      case '>=':
        return value >= threshold;
      case '<=':
        return value <= threshold;
      case '=':
        return value === threshold;
      case '!=':
        return value !== threshold;
      default:
        return false;
    }
  }

  async createIncident(rule, triggerValue) {
    try {
      const incidentId = uuidv4();
      
      const incidentData = {
        projectId: rule.project_id,
        alertRuleId: rule.id,
        severity: rule.severity,
        title: `${rule.name}: Threshold exceeded`,
        description: `Alert rule "${rule.name}" triggered. Current value: ${triggerValue}, Threshold: ${rule.threshold_value} ${rule.comparison_operator}`,
        metadata: {
          ruleName: rule.name,
          triggerValue,
          threshold: rule.threshold_value,
          operator: rule.comparison_operator,
          query: rule.query,
          labels: rule.labels
        }
      };

      // Validate incident data
      const { error, value } = incidentSchema.validate(incidentData);
      if (error) {
        throw new Error(`Incident validation error: ${error.details[0].message}`);
      }

      // Insert incident into database
      await this.db.query(
        `INSERT INTO incidents 
         (id, project_id, alert_rule_id, status, severity, title, description, metadata, created_at)
         VALUES ($1, $2, $3, 'open', $4, $5, $6, $7, NOW())`,
        [
          incidentId, value.projectId, value.alertRuleId, value.severity,
          value.title, value.description, JSON.stringify(value.metadata)
        ]
      );

      // Send notifications
      await this.sendNotifications(rule, incidentId, value);

      logger.info('Incident created', {
        incidentId,
        ruleId: rule.id,
        projectId: rule.project_id,
        severity: rule.severity
      });

      return {
        success: true,
        incidentId,
        ...value
      };

    } catch (error) {
      logger.error('Failed to create incident:', { ruleId: rule.id, error: error.message });
      throw error;
    }
  }

  async sendNotifications(rule, incidentId, incidentData) {
    try {
      const notificationPayload = {
        incidentId,
        ruleId: rule.id,
        projectId: rule.project_id,
        severity: rule.severity,
        title: incidentData.title,
        description: incidentData.description,
        channels: rule.notification_channels,
        metadata: incidentData.metadata
      };

      const response = await axios.post(
        `${this.notifierUrl}/v1/notify`,
        notificationPayload,
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: 15000
        }
      );

      logger.info('Notifications sent', {
        incidentId,
        ruleId: rule.id,
        channels: rule.notification_channels,
        response: response.status
      });

      return response.data;

    } catch (error) {
      logger.error('Failed to send notifications:', {
        incidentId,
        ruleId: rule.id,
        error: error.message
      });
      // Don't throw - notification failure shouldn't break incident creation
    }
  }

  async getLastIncidentTime(ruleId) {
    try {
      const result = await this.db.query(
        `SELECT created_at FROM incidents 
         WHERE alert_rule_id = $1 AND status = 'open'
         ORDER BY created_at DESC LIMIT 1`,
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
    if (!match) {
      throw new Error(`Invalid duration format: ${duration}`);
    }

    const [, value, unit] = match;
    const multipliers = {
      s: 1000,
      m: 60 * 1000,
      h: 60 * 60 * 1000,
      d: 24 * 60 * 60 * 1000
    };

    return parseInt(value) * multipliers[unit];
  }

  async getActiveRules(projectId = null) {
    try {
      let query = 'SELECT * FROM alert_rules WHERE enabled = true';
      let params = [];
      
      if (projectId) {
        query += ' AND project_id = $1';
        params = [projectId];
      }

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
      let paramIndex = 1;

      if (projectId) {
        query += ` AND i.project_id = $${paramIndex++}`;
        params.push(projectId);
      }

      if (status) {
        query += ` AND i.status = $${paramIndex++}`;
        params.push(status);
      }

      query += ` ORDER BY i.created_at DESC LIMIT $${paramIndex}`;
      params.push(limit);

      const result = await this.db.query(query, params);
      
      return result.rows.map(incident => ({
        ...incident,
        metadata: JSON.parse(incident.metadata || '{}')
      }));

    } catch (error) {
      logger.error('Failed to get incidents:', error.message);
      throw error;
    }
  }

  async updateIncidentStatus(incidentId, status, resolvedBy = null) {
    try {
      const updateFields = ['status = $2'];
      const params = [incidentId, status];
      let paramIndex = 3;

      if (status === 'resolved') {
        updateFields.push(`resolved_at = NOW()`);
        if (resolvedBy) {
          updateFields.push(`resolved_by = $${paramIndex++}`);
          params.push(resolvedBy);
        }
      }

      const result = await this.db.query(
        `UPDATE incidents SET ${updateFields.join(', ')} WHERE id = $1`,
        params
      );

      if (result.rowCount === 0) {
        throw new Error('Incident not found');
      }

      logger.info('Incident status updated', { incidentId, status, resolvedBy });

      return { success: true };

    } catch (error) {
      logger.error('Failed to update incident status:', { incidentId, error: error.message });
      throw error;
    }
  }
}

// Initialize managers and services
const dbManager = new DatabaseManager();
const redisManager = new RedisManager();
const rulesEngine = new RulesEngine(dbManager, redisManager);

// API Routes

// Health check
app.get('/health', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      service: 'rules-engine',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      activeRules: rulesEngine.activeRules.size,
      database: 'unknown',
      redis: 'unknown'
    };

    // Check database
    try {
      await dbManager.query('SELECT NOW()');
      health.database = 'connected';
    } catch (error) {
      health.database = 'disconnected';
      health.status = 'degraded';
    }

    // Check Redis
    try {
      await redisManager.client.ping();
      health.redis = 'connected';
    } catch (error) {
      health.redis = 'disconnected';
      health.status = 'degraded';
    }

    const statusCode = health.status === 'healthy' ? 200 : 503;
    res.status(statusCode).json(health);

  } catch (error) {
    logger.error('Health check failed:', error.message);
    res.status(500).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});

// Alert Rules Management
app.post('/v1/rules', async (req, res) => {
  try {
    const result = await rulesEngine.createAlertRule(req.body);
    res.status(201).json(result);
  } catch (error) {
    logger.error('Failed to create alert rule:', error.message);
    res.status(400).json({
      error: 'Bad Request',
      message: error.message
    });
  }
});

app.get('/v1/rules', async (req, res) => {
  try {
    const { projectId } = req.query;
    const rules = await rulesEngine.getActiveRules(projectId);
    res.json({
      success: true,
      count: rules.length,
      rules
    });
  } catch (error) {
    logger.error('Failed to get alert rules:', error.message);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve alert rules'
    });
  }
});

app.post('/v1/rules/:ruleId/load', async (req, res) => {
  try {
    const { ruleId } = req.params;
    const rule = await rulesEngine.loadRule(ruleId);
    res.json({
      success: true,
      rule
    });
  } catch (error) {
    logger.error('Failed to load rule:', error.message);
    res.status(404).json({
      error: 'Not Found',
      message: error.message
    });
  }
});

app.post('/v1/rules/:ruleId/unload', async (req, res) => {
  try {
    const { ruleId } = req.params;
    await rulesEngine.unloadRule(ruleId);
    res.json({
      success: true,
      message: 'Rule unloaded successfully'
    });
  } catch (error) {
    logger.error('Failed to unload rule:', error.message);
    res.status(404).json({
      error: 'Not Found',
      message: error.message
    });
  }
});

// Incidents Management
app.get('/v1/incidents', async (req, res) => {
  try {
    const { projectId, status, limit = 100 } = req.query;
    const incidents = await rulesEngine.getIncidents(projectId, status, parseInt(limit));
    res.json({
      success: true,
      count: incidents.length,
      incidents
    });
  } catch (error) {
    logger.error('Failed to get incidents:', error.message);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve incidents'
    });
  }
});

app.patch('/v1/incidents/:incidentId/status', async (req, res) => {
  try {
    const { incidentId } = req.params;
    const { status, resolvedBy } = req.body;

    if (!['open', 'acknowledged', 'resolved'].includes(status)) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'Invalid status. Must be one of: open, acknowledged, resolved'
      });
    }

    const result = await rulesEngine.updateIncidentStatus(incidentId, status, resolvedBy);
    res.json(result);

  } catch (error) {
    logger.error('Failed to update incident status:', error.message);
    res.status(404).json({
      error: 'Not Found',
      message: error.message
    });
  }
});

// Manual rule evaluation
app.post('/v1/rules/:ruleId/evaluate', async (req, res) => {
  try {
    const { ruleId } = req.params;
    await rulesEngine.evaluateRule(ruleId);
    res.json({
      success: true,
      message: 'Rule evaluation triggered'
    });
  } catch (error) {
    logger.error('Failed to trigger rule evaluation:', error.message);
    res.status(404).json({
      error: 'Not Found',
      message: error.message
    });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  logger.error('Unhandled error:', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip
  });

  if (error.type === 'entity.parse.failed') {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'Invalid JSON in request body'
    });
  }

  res.status(500).json({
    error: 'Internal Server Error',
    message: 'An unexpected error occurred'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: 'The requested resource was not found'
  });
});

// Load active rules on startup
async function loadActiveRules() {
  try {
    const activeRules = await rulesEngine.getActiveRules();
    logger.info(`Loading ${activeRules.length} active rules`);

    for (const rule of activeRules) {
      try {
        await rulesEngine.loadRule(rule.id);
      } catch (error) {
        logger.error('Failed to load rule on startup:', { ruleId: rule.id, error: error.message });
      }
    }

    logger.info('Active rules loaded successfully');

  } catch (error) {
    logger.error('Failed to load active rules:', error.message);
  }
}

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received, starting graceful shutdown`);
  
  try {
    // Unload all rules
    for (const ruleId of rulesEngine.activeRules.keys()) {
      await rulesEngine.unloadRule(ruleId);
    }

    // Close database connections
    await dbManager.close();
    
    // Close Redis connection
    await redisManager.close();
    
    // Shutdown OpenTelemetry SDK
    sdk.shutdown()
      .then(() => logger.info('OpenTelemetry SDK shutdown'))
      .catch(error => logger.error('Error shutting down OpenTelemetry SDK:', error));
    
    logger.info('Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    logger.error('Error during graceful shutdown:', error);
    process.exit(1);
  }
};

// Start server
let server;
const startServer = async () => {
  try {
    // Connect to database
    await dbManager.connect();
    
    // Connect to Redis
    await redisManager.connect();
    
    // Load active rules
    await loadActiveRules();
    
    // Start HTTP server
    server = app.listen(PORT, () => {
      logger.info(`Rules Engine service started on port ${PORT}`);
      logger.info(`Active rules: ${rulesEngine.activeRules.size}`);
      logger.info(`Health check available at: http://localhost:${PORT}/health`);
    });

    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        logger.error(`Port ${PORT} is already in use`);
      } else {
        logger.error('Server error:', error);
      }
    });

  } catch (error) {
    logger.error('Failed to start server:', error);
    process.exit(1);
  }
};

// Handle shutdown signals
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception:', error);
  gracefulShutdown('uncaughtException');
});

process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection at:', promise, 'reason:', reason);
  gracefulShutdown('unhandledRejection');
});

// Start the application
startServer();

module.exports = app;
