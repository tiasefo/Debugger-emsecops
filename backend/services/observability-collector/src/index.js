const express = require('express');
const compression = require('compression');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
// OpenTelemetry — no Prometheus exporter (createPrometheusExporter API removed)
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
require('dotenv').config();

// Configure OpenTelemetry (trace only)
const sdk = new NodeSDK({
  resource: new Resource({
    [ATTR_SERVICE_NAME]: 'observability-collector',
    [ATTR_SERVICE_VERSION]: '1.0.0',
  }),
});

try { sdk.start(); } catch (e) { /* non-fatal */ }

// Enterprise-grade logging configuration
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { 
    service: 'observability-collector',
    version: '1.0.0',
    environment: process.env.NODE_ENV || 'development'
  },
  transports: [
    new winston.transports.File({ 
      filename: 'logs/error.log', 
      level: 'error',
      maxsize: 10485760, // 10MB
      maxFiles: 5
    }),
    new winston.transports.File({ 
      filename: 'logs/combined.log',
      maxsize: 10485760, // 10MB
      maxFiles: 5
    }),
    new winston.transports.Console({
      format: winston.format.simple()
    })
  ]
});

// Initialize Express app
const app = express();
const PORT = process.env.PORT || 3002;

// Security middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      scriptSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "https:"],
    },
  },
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10000, // Limit each IP to 10000 requests per windowMs
  message: {
    error: 'Too many requests from this IP, please try again later.',
    retryAfter: 900
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(limiter);
app.use(compression());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Database connection with retry logic
class DatabaseManager {
  constructor() {
    this.pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      max: 20, // Maximum number of clients in the pool
      idleTimeoutMillis: 30000, // How long a client is allowed to remain idle before being closed
      connectionTimeoutMillis: 2000, // How long to wait when connecting a new client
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
        await new Promise(resolve => setTimeout(resolve, 5000 * this.retryCount)); // Exponential backoff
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

// Redis connection with reconnection logic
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
    this.client.on('ready', () => logger.info('Redis Client Ready'));
    this.client.on('end', () => logger.info('Redis Client Ended'));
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

// Initialize managers
const dbManager = new DatabaseManager();
const redisManager = new RedisManager();

// Metrics storage service
class MetricsService {
  constructor(dbManager, redisManager) {
    this.db = dbManager;
    this.redis = redisManager;
    this.victoriaMetricsUrl = process.env.VICTORIAMETRICS_URL || 'http://victoriametrics:8428';
  }

  async storeMetrics(projectId, metrics) {
    const batchId = uuidv4();
    const storedMetrics = [];

    try {
      for (const metric of metrics) {
        const metricData = {
          project_id: projectId,
          metric_name: metric.name,
          metric_value: parseFloat(metric.value),
          labels: JSON.stringify(metric.labels || {}),
          timestamp: metric.timestamp || new Date(),
          batch_id: batchId
        };

        // Store in PostgreSQL
        await this.db.query(
          `INSERT INTO metrics (project_id, metric_name, metric_value, labels, timestamp, batch_id)
           VALUES ($1, $2, $3, $4, $5, $6)`,
          [metricData.project_id, metricData.metric_name, metricData.metric_value, 
           metricData.labels, metricData.timestamp, metricData.batch_id]
        );

        // Send to VictoriaMetrics
        await this.sendToVictoriaMetrics(metric);

        storedMetrics.push(metricData);
      }

      // Cache batch summary
      await this.redis.set(`metrics_batch:${batchId}`, {
        projectId,
        count: metrics.length,
        timestamp: new Date()
      }, 3600);

      logger.info(`Stored ${metrics.length} metrics for project ${projectId}`, { batchId });

      return {
        success: true,
        batchId,
        count: metrics.length,
        metrics: storedMetrics
      };

    } catch (error) {
      logger.error('Failed to store metrics:', { projectId, error: error.message });
      throw error;
    }
  }

  async sendToVictoriaMetrics(metric) {
    try {
      const labels = Object.entries(metric.labels || {})
        .map(([key, value]) => `${key}="${value}"`)
        .join(',');

      const metricLine = `${metric.name}{${labels}} ${metric.value} ${Date.now()}`;
      
      const response = await axios.post(
        `${this.victoriaMetricsUrl}/api/v1/import`,
        metricLine,
        {
          headers: {
            'Content-Type': 'text/plain'
          },
          timeout: 5000
        }
      );

      return response.data;
    } catch (error) {
      logger.error('Failed to send metric to VictoriaMetrics:', { 
        metric: metric.name, 
        error: error.message 
      });
      // Don't throw - we want to continue even if VictoriaMetrics fails
      return null;
    }
  }

  async queryMetrics(projectId, query, timeRange = '1h') {
    try {
      // Query VictoriaMetrics
      const response = await axios.get(
        `${this.victoriaMetricsUrl}/api/v1/query`,
        {
          params: {
            query: query.replace('{project_id}', projectId),
            time: timeRange
          },
          timeout: 10000
        }
      );

      return response.data;
    } catch (error) {
      logger.error('Failed to query metrics:', { projectId, query, error: error.message });
      throw error;
    }
  }

  async getMetricsSummary(projectId, timeRange = '24h') {
    try {
      const cacheKey = `metrics_summary:${projectId}:${timeRange}`;
      const cached = await this.redis.get(cacheKey);
      
      if (cached) {
        return cached;
      }

      // Get summary from database
      const result = await this.db.query(
        `SELECT 
           metric_name,
           COUNT(*) as count,
           AVG(metric_value) as avg_value,
           MIN(metric_value) as min_value,
           MAX(metric_value) as max_value,
           MAX(timestamp) as last_timestamp
         FROM metrics 
         WHERE project_id = $1 
           AND timestamp >= NOW() - INTERVAL '${timeRange}'
         GROUP BY metric_name
         ORDER BY count DESC`,
        [projectId]
      );

      const summary = {
        projectId,
        timeRange,
        totalMetrics: result.rows.length,
        lastUpdated: new Date(),
        metrics: result.rows.map(row => ({
          name: row.metric_name,
          count: parseInt(row.count),
          avg: parseFloat(row.avg_value),
          min: parseFloat(row.min_value),
          max: parseFloat(row.max_value),
          lastTimestamp: row.last_timestamp
        }))
      };

      // Cache for 5 minutes
      await this.redis.set(cacheKey, summary, 300);

      return summary;
    } catch (error) {
      logger.error('Failed to get metrics summary:', { projectId, error: error.message });
      throw error;
    }
  }
}

// Logs storage service
class LogsService {
  constructor(dbManager, redisManager) {
    this.db = dbManager;
    this.redis = redisManager;
    this.lokiUrl = process.env.LOKI_URL || 'http://loki:3100';
  }

  async storeLogs(projectId, logs) {
    const batchId = uuidv4();
    const storedLogs = [];

    try {
      for (const log of logs) {
        const logData = {
          project_id: projectId,
          level: log.level || 'info',
          message: log.message,
          context: JSON.stringify(log.context || {}),
          trace_id: log.trace_id || null,
          timestamp: log.timestamp || new Date(),
          batch_id: batchId
        };

        // Store in PostgreSQL
        await this.db.query(
          `INSERT INTO logs (project_id, level, message, context, trace_id, timestamp, batch_id)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [logData.project_id, logData.level, logData.message, 
           logData.context, logData.trace_id, logData.timestamp, logData.batch_id]
        );

        // Send to Loki
        await this.sendToLoki(log);

        storedLogs.push(logData);
      }

      // Cache batch summary
      await this.redis.set(`logs_batch:${batchId}`, {
        projectId,
        count: logs.length,
        timestamp: new Date()
      }, 3600);

      logger.info(`Stored ${logs.length} logs for project ${projectId}`, { batchId });

      return {
        success: true,
        batchId,
        count: logs.length,
        logs: storedLogs
      };

    } catch (error) {
      logger.error('Failed to store logs:', { projectId, error: error.message });
      throw error;
    }
  }

  async sendToLoki(log) {
    try {
      const lokiLog = {
        stream: {
          project_id: log.project_id,
          level: log.level,
          service: log.context?.service || 'unknown'
        },
        values: [
          [
            (new Date(log.timestamp).getTime() * 1000000).toString(),
            log.message
          ]
        ]
      };

      const response = await axios.post(
        `${this.lokiUrl}/loki/api/v1/push`,
        { streams: [lokiLog] },
        {
          headers: {
            'Content-Type': 'application/json'
          },
          timeout: 5000
        }
      );

      return response.data;
    } catch (error) {
      logger.error('Failed to send log to Loki:', { 
        projectId: log.project_id, 
        error: error.message 
      });
      // Don't throw - we want to continue even if Loki fails
      return null;
    }
  }

  async queryLogs(projectId, query, timeRange = '1h') {
    try {
      const response = await axios.get(
        `${this.lokiUrl}/loki/api/v1/query`,
        {
          params: {
            query: `{project_id="${projectId}"} ${query}`,
            limit: 1000,
            time: moment().subtract(1, timeRange).toISOString()
          },
          timeout: 10000
        }
      );

      return response.data;
    } catch (error) {
      logger.error('Failed to query logs:', { projectId, query, error: error.message });
      throw error;
    }
  }
}

// Traces storage service
class TracesService {
  constructor(dbManager, redisManager) {
    this.db = dbManager;
    this.redis = redisManager;
    this.tempoUrl = process.env.TEMPO_URL || 'http://tempo:3200';
  }

  async storeTraces(projectId, traces) {
    const batchId = uuidv4();
    const storedTraces = [];

    try {
      for (const trace of traces) {
        for (const span of trace.spans) {
          const spanData = {
            project_id: projectId,
            trace_id: trace.trace_id,
            span_id: span.span_id,
            parent_span_id: span.parent_span_id || null,
            operation_name: span.operation_name,
            start_time: span.start_time,
            end_time: span.end_time,
            duration_ms: span.duration_ms,
            status_code: span.status_code || 0,
            tags: JSON.stringify(span.tags || {}),
            batch_id: batchId
          };

          // Store in PostgreSQL
          await this.db.query(
            `INSERT INTO traces 
             (project_id, trace_id, span_id, parent_span_id, operation_name, 
              start_time, end_time, duration_ms, status_code, tags, batch_id)
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
            [spanData.project_id, spanData.trace_id, spanData.span_id, spanData.parent_span_id,
             spanData.operation_name, spanData.start_time, spanData.end_time, spanData.duration_ms,
             spanData.status_code, spanData.tags, spanData.batch_id]
          );

          storedTraces.push(spanData);
        }
      }

      // Cache batch summary
      await this.redis.set(`traces_batch:${batchId}`, {
        projectId,
        count: traces.length,
        timestamp: new Date()
      }, 3600);

      logger.info(`Stored ${traces.length} traces for project ${projectId}`, { batchId });

      return {
        success: true,
        batchId,
        count: traces.length,
        traces: storedTraces
      };

    } catch (error) {
      logger.error('Failed to store traces:', { projectId, error: error.message });
      throw error;
    }
  }

  async queryTraces(projectId, query, timeRange = '1h') {
    try {
      const response = await axios.get(
        `${this.tempoUrl}/api/traces`,
        {
          params: {
            service: projectId,
            span: query,
            start: moment().subtract(1, timeRange).toISOString(),
            end: moment().toISOString()
          },
          timeout: 15000
        }
      );

      return response.data;
    } catch (error) {
      logger.error('Failed to query traces:', { projectId, query, error: error.message });
      throw error;
    }
  }
}

// Initialize services
const metricsService = new MetricsService(dbManager, redisManager);
const logsService = new LogsService(dbManager, redisManager);
const tracesService = new TracesService(dbManager, redisManager);

// API Routes

// Liveness probe — always 200 if process is running
app.get('/live', (req, res) => res.json({ status: 'alive' }));

// Health check with detailed status
app.get('/health', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      service: 'observability-collector',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      database: 'unknown',
      redis: 'unknown',
      victoriaMetrics: 'unknown',
      loki: 'unknown',
      tempo: 'unknown'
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

    // Check external services (informational only — do not affect readiness)
    const externalServices = [
      { name: 'victoriaMetrics', url: `${process.env.VICTORIAMETRICS_URL || 'http://victoriametrics:8428'}/health` },
      { name: 'loki', url: `${process.env.LOKI_URL || 'http://loki:3100'}/ready` },
      { name: 'tempo', url: `${process.env.TEMPO_URL || 'http://tempo:3200'}/ready` }
    ];

    await Promise.all(externalServices.map(async (service) => {
      try {
        await axios.get(service.url, { timeout: 5000 });
        health[service.name] = 'connected';
      } catch (error) {
        health[service.name] = 'degraded';
        // External observability backends being unavailable does not block readiness
      }
    }));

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

// Metrics endpoints
app.post('/v1/metrics', async (req, res) => {
  const { projectId, metrics } = req.body;

  if (!projectId || !metrics || !Array.isArray(metrics)) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'projectId and metrics array are required'
    });
  }

  try {
    const result = await metricsService.storeMetrics(projectId, metrics);
    res.status(201).json(result);
  } catch (error) {
    logger.error('Failed to store metrics:', error.message);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to store metrics'
    });
  }
});

app.get('/v1/metrics/:projectId', async (req, res) => {
  const { projectId } = req.params;
  const { query, timeRange = '1h' } = req.query;

  try {
    if (query) {
      const result = await metricsService.queryMetrics(projectId, query, timeRange);
      res.json(result);
    } else {
      const summary = await metricsService.getMetricsSummary(projectId, timeRange);
      res.json(summary);
    }
  } catch (error) {
    logger.error('Failed to get metrics:', error.message);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve metrics'
    });
  }
});

// Logs endpoints
app.post('/v1/logs', async (req, res) => {
  const { projectId, logs } = req.body;

  if (!projectId || !logs || !Array.isArray(logs)) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'projectId and logs array are required'
    });
  }

  try {
    const result = await logsService.storeLogs(projectId, logs);
    res.status(201).json(result);
  } catch (error) {
    logger.error('Failed to store logs:', error.message);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to store logs'
    });
  }
});

app.get('/v1/logs/:projectId', async (req, res) => {
  const { projectId } = req.params;
  const { query = '', timeRange = '1h' } = req.query;

  try {
    const result = await logsService.queryLogs(projectId, query, timeRange);
    res.json(result);
  } catch (error) {
    logger.error('Failed to get logs:', error.message);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve logs'
    });
  }
});

// Traces endpoints
app.post('/v1/traces', async (req, res) => {
  const { projectId, traces } = req.body;

  if (!projectId || !traces || !Array.isArray(traces)) {
    return res.status(400).json({
      error: 'Bad Request',
      message: 'projectId and traces array are required'
    });
  }

  try {
    const result = await tracesService.storeTraces(projectId, traces);
    res.status(201).json(result);
  } catch (error) {
    logger.error('Failed to store traces:', error.message);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to store traces'
    });
  }
});

app.get('/v1/traces/:projectId', async (req, res) => {
  const { projectId } = req.params;
  const { query = '', timeRange = '1h' } = req.query;

  try {
    const result = await tracesService.queryTraces(projectId, query, timeRange);
    res.json(result);
  } catch (error) {
    logger.error('Failed to get traces:', error.message);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve traces'
    });
  }
});

// Data retention job
cron.schedule('0 2 * * *', async () => {
  logger.info('Starting data retention job');
  
  try {
    // Delete old metrics (keep 30 days)
    await dbManager.query(
      `DELETE FROM metrics WHERE timestamp < NOW() - INTERVAL '30 days'`
    );
    
    // Delete old logs (keep 7 days)
    await dbManager.query(
      `DELETE FROM logs WHERE timestamp < NOW() - INTERVAL '7 days'`
    );
    
    // Delete old traces (keep 7 days)
    await dbManager.query(
      `DELETE FROM traces WHERE start_time < NOW() - INTERVAL '7 days'`
    );
    
    logger.info('Data retention job completed successfully');
  } catch (error) {
    logger.error('Data retention job failed:', error.message);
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

// Graceful shutdown
const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received, starting graceful shutdown`);
  
  try {
    // Close HTTP server
    server.close(() => {
      logger.info('HTTP server closed');
    });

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
    
    // Start HTTP server
    server = app.listen(PORT, () => {
      logger.info(`Observability Collector service started on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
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
