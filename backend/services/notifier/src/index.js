const express = require('express');
const compression = require('compression');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const { NodeSDK } = require('@opentelemetry/sdk-node');
const { Resource } = require('@opentelemetry/resources');
const { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } = require('@opentelemetry/semantic-conventions');
const winston = require('winston');
const redis = require('redis');
const { Pool } = require('pg');
const { v4: uuidv4 } = require('uuid');
const Joi = require('joi');
const axios = require('axios');
const nodemailer = require('nodemailer');
const twilio = require('twilio');
const { WebClient } = require('@slack/web-api');
const { REST } = require('@discordjs/rest');
const WebSocket = require('ws');
require('dotenv').config();

// FIX H-9: Removed express-ws — it conflicted with the raw WebSocket.Server upgrade handler.
// Only one WebSocket setup is active: the raw ws library via server.on('upgrade').

const sdk = new NodeSDK({
  resource: new Resource({ [ATTR_SERVICE_NAME]: 'notifier', [ATTR_SERVICE_VERSION]: '1.0.0' }),
});
try { sdk.start(); } catch (e) { /* non-fatal */ }

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(winston.format.timestamp(), winston.format.errors({ stack: true }), winston.format.json()),
  defaultMeta: { service: 'notifier', version: '1.0.0', environment: process.env.NODE_ENV || 'development' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error', maxsize: 10485760, maxFiles: 5 }),
    new winston.transports.File({ filename: 'logs/combined.log', maxsize: 10485760, maxFiles: 5 }),
    new winston.transports.Console({ format: winston.format.simple() })
  ]
});

const app  = express();
const PORT = process.env.PORT || 3004;

app.use(helmet());
app.use(compression());
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 10000, message: { error: 'Too many requests', retryAfter: 900 } }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

class DatabaseManager {
  constructor() {
    this.pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false,
      max: 20, idleTimeoutMillis: 30000, connectionTimeoutMillis: 2000
    });
    this.isConnected = false; this.retryCount = 0; this.maxRetries = 5;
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
    try {
      return await this.pool.query(text, params);
    } catch (error) {
      logger.error('Database query failed:', { error: error.message });
      throw error;
    }
  }

  async close() { await this.pool.end(); }
}

class RedisManager {
  constructor() {
    // FIX M-2: Use redis v4 socket.reconnectStrategy.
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

const notificationSchema = Joi.object({
  incidentId: Joi.string().uuid().required(),
  ruleId:     Joi.string().uuid().required(),
  projectId:  Joi.string().uuid().required(),
  severity:   Joi.string().valid('critical', 'high', 'medium', 'low', 'info').required(),
  title:       Joi.string().min(1).max(500).required(),
  description: Joi.string().max(2000).optional(),
  channels:    Joi.array().items(Joi.string().valid('email', 'slack', 'sms', 'discord', 'webhook')).min(1).required(),
  metadata:    Joi.object().optional()
});

class NotificationService {
  constructor(dbManager, redisManager) {
    this.db = dbManager;
    this.redis = redisManager;
    this.emailTransporter = null;
    this.slackClient  = null;
    this.twilioClient = null;
    this.discordClient = null;
    this.wsClients = new Map();
    this.notificationQueue = [];
    this.isProcessing = false;
  }

  async initialize() {
    if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
      this.emailTransporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST, port: parseInt(process.env.SMTP_PORT) || 587,
        secure: process.env.SMTP_SECURE === 'true',
        auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
      });
      logger.info('Email transporter initialized');
    }

    // FIX M-17: docker-compose now passes SLACK_BOT_TOKEN (was incorrectly SLACK_WEBHOOK_URL).
    if (process.env.SLACK_BOT_TOKEN) {
      this.slackClient = new WebClient(process.env.SLACK_BOT_TOKEN);
      logger.info('Slack client initialized');
    }

    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
      this.twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
      logger.info('Twilio client initialized');
    }

    if (process.env.DISCORD_BOT_TOKEN) {
      this.discordClient = new REST({ version: '10' }).setToken(process.env.DISCORD_BOT_TOKEN);
      logger.info('Discord client initialized');
    }

    this.startNotificationProcessor();
  }

  async sendNotification(notificationData) {
    try {
      const { error, value } = notificationSchema.validate(notificationData);
      if (error) throw new Error(`Validation error: ${error.details[0].message}`);

      const notificationId = uuidv4();
      const notification = { id: notificationId, ...value, createdAt: new Date(), status: 'queued', attempts: 0, maxAttempts: 3 };

      this.notificationQueue.push(notification);

      await this.db.query(
        `INSERT INTO notifications (id, incident_id, project_id, channels, status, created_at) VALUES ($1, $2, $3, $4, $5, NOW())`,
        [notificationId, value.incidentId, value.projectId, JSON.stringify(value.channels), 'queued']
      );

      logger.info('Notification queued', { notificationId, incidentId: value.incidentId, channels: value.channels });

      if (!this.isProcessing) this.processNotifications();

      return { success: true, notificationId, status: 'queued' };
    } catch (error) {
      logger.error('Failed to queue notification:', error.message);
      throw error;
    }
  }

  startNotificationProcessor() {
    setInterval(() => {
      if (!this.isProcessing && this.notificationQueue.length > 0) this.processNotifications();
    }, 5000);
  }

  async processNotifications() {
    if (this.isProcessing) return;
    this.isProcessing = true;
    try {
      while (this.notificationQueue.length > 0) {
        const notification = this.notificationQueue.shift();
        try {
          await this.processSingleNotification(notification);
        } catch (error) {
          logger.error('Failed to process notification:', { notificationId: notification.id, error: error.message });
          notification.attempts++;
          if (notification.attempts < notification.maxAttempts) {
            setTimeout(() => this.notificationQueue.push(notification), Math.pow(2, notification.attempts) * 1000);
          } else {
            await this.updateNotificationStatus(notification.id, 'failed', error.message);
          }
        }
      }
    } finally {
      this.isProcessing = false;
    }
  }

  async processSingleNotification(notification) {
    const { id, channels, projectId, title, description, metadata } = notification;
    const projectSettings = await this.getProjectNotificationSettings(projectId);
    const results = [];

    for (const channel of channels) {
      try {
        const result = await this.sendToChannel(channel, { projectId, title, description, metadata, settings: projectSettings[channel] });
        results.push({ channel, success: true, result });
        logger.info(`Notification sent via ${channel}`, { notificationId: id, channel });
      } catch (error) {
        logger.error(`Failed to send notification via ${channel}:`, { notificationId: id, channel, error: error.message });
        results.push({ channel, success: false, error: error.message });
      }
    }

    const allSuccessful = results.every(r => r.success);
    await this.updateNotificationStatus(id, allSuccessful ? 'sent' : 'partial', JSON.stringify(results));
    return results;
  }

  async sendToChannel(channel, data) {
    switch (channel) {
      case 'email':   return await this.sendEmail(data);
      case 'slack':   return await this.sendSlack(data);
      case 'sms':     return await this.sendSMS(data);
      case 'discord': return await this.sendDiscord(data);
      case 'webhook': return await this.sendWebhook(data);
      default: throw new Error(`Unsupported channel: ${channel}`);
    }
  }

  async sendEmail(data) {
    if (!this.emailTransporter) throw new Error('Email transporter not configured');
    const { title, description, metadata, settings } = data;
    const result = await this.emailTransporter.sendMail({
      from: process.env.SMTP_FROM || 'noreply@devsecops.com',
      to: settings?.recipients || [],
      subject: `[DevSecOps Alert] ${title}`,
      html: this.generateEmailTemplate(title, description, metadata)
    });
    return result;
  }

  async sendSlack(data) {
    if (!this.slackClient) throw new Error('Slack client not configured');
    const { title, description, metadata, settings } = data;
    const message = {
      channel: settings?.channel || '#alerts',
      text: title,
      blocks: [
        { type: 'section', text: { type: 'mrkdwn', text: `🚨 *${title}*` } },
        { type: 'section', text: { type: 'mrkdwn', text: description || 'No description provided' } }
      ]
    };
    if (metadata && Object.keys(metadata).length > 0) {
      message.blocks.push({ type: 'section', fields: Object.entries(metadata).map(([key, value]) => ({ type: 'mrkdwn', text: `*${key}*: ${value}` })) });
    }
    return await this.slackClient.chat.postMessage(message);
  }

  async sendSMS(data) {
    if (!this.twilioClient) throw new Error('Twilio client not configured');
    const { title, settings } = data;
    return await this.twilioClient.messages.create({ body: `DevSecOps Alert: ${title}`, from: process.env.TWILIO_PHONE_NUMBER, to: settings?.phoneNumber });
  }

  // FIX H-5: `metadata` was not destructured from `data`, making it undefined.
  // Discord embed color was always the default gray; any other metadata access would throw.
  async sendDiscord(data) {
    if (!this.discordClient) throw new Error('Discord client not configured');
    const { title, description, metadata, settings } = data;
    const embed = {
      title: `🚨 ${title}`,
      description: description || 'No description provided',
      color: this.getSeverityColor(metadata?.severity),
      timestamp: new Date().toISOString()
    };
    return await this.discordClient.post(`/channels/${settings?.channelId}/messages`, { embeds: [embed] });
  }

  async sendWebhook(data) {
    const { title, description, metadata, settings } = data;
    const response = await axios.post(settings?.url, { title, description, metadata, timestamp: new Date().toISOString(), service: 'devsecops-notifier' }, { headers: { 'Content-Type': 'application/json', 'User-Agent': 'DevSecOps-Notifier/1.0.0' }, timeout: 10000 });
    return response.data;
  }

  generateEmailTemplate(title, description, metadata) {
    const severityColors = { critical: '#ff0000', high: '#ff6600', medium: '#ffaa00', low: '#0066cc', info: '#0099cc' };
    const severityColor = severityColors[metadata?.severity] || '#666666';
    return `<!DOCTYPE html><html><body style="font-family:Arial,sans-serif;background:#f5f5f5;padding:20px">
      <div style="max-width:600px;margin:0 auto;background:#fff;border-radius:8px;overflow:hidden">
        <div style="background:${severityColor};color:#fff;padding:20px;text-align:center"><h1>🚨 DevSecOps Alert</h1></div>
        <div style="padding:20px"><h2>${title}</h2><p>${description || 'No description provided'}</p>
          ${metadata && Object.keys(metadata).length > 0 ? `<div style="background:#f8f9fa;padding:15px;border-radius:5px">${Object.entries(metadata).map(([k, v]) => `<p><strong>${k}:</strong> ${v}</p>`).join('')}</div>` : ''}
        </div>
        <div style="background:#f8f9fa;padding:15px;text-align:center;font-size:12px;color:#666">This alert was generated by the Unified DevSecOps Platform</div>
      </div></body></html>`;
  }

  getSeverityColor(severity) {
    const colors = { critical: 0xff0000, high: 0xff6600, medium: 0xffaa00, low: 0x0066cc, info: 0x0099cc };
    return colors[severity] || 0x666666;
  }

  async getProjectNotificationSettings(projectId) {
    try {
      const cacheKey = `notification_settings:${projectId}`;
      let settings = await this.redis.get(cacheKey);
      if (!settings) {
        const result = await this.db.query(`SELECT notification_settings FROM projects WHERE id = $1`, [projectId]);
        settings = result.rows.length > 0 ? JSON.parse(result.rows[0].notification_settings || '{}') : {};
        await this.redis.set(cacheKey, settings, 300);
      }
      return settings;
    } catch (error) {
      logger.error('Failed to get project notification settings:', error.message);
      return {};
    }
  }

  async updateNotificationStatus(notificationId, status, details = null) {
    try {
      await this.db.query(`UPDATE notifications SET status = $1, details = $2, updated_at = NOW() WHERE id = $3`, [status, details, notificationId]);
    } catch (error) {
      logger.error('Failed to update notification status:', error.message);
    }
  }

  async getNotificationHistory(projectId = null, limit = 100) {
    try {
      let query  = `SELECT n.*, i.title as incident_title, i.severity as incident_severity FROM notifications n LEFT JOIN incidents i ON n.incident_id = i.id WHERE 1=1`;
      let params = [];
      let idx    = 1;
      if (projectId) { query += ` AND n.project_id = $${idx++}`; params.push(projectId); }
      query += ` ORDER BY n.created_at DESC LIMIT $${idx}`;
      params.push(limit);
      const result = await this.db.query(query, params);
      return result.rows;
    } catch (error) {
      logger.error('Failed to get notification history:', error.message);
      throw error;
    }
  }

  addWebSocketClient(ws, projectId) {
    const clientId = uuidv4();
    this.wsClients.set(clientId, { ws, projectId, connectedAt: new Date() });
    ws.on('close',   ()        => this.wsClients.delete(clientId));
    ws.on('message', (message) => { try { JSON.parse(message); } catch (error) { logger.error('Invalid WebSocket message:', error.message); } });
    return clientId;
  }

  async broadcastToProject(projectId, message) {
    for (const client of this.wsClients.values()) {
      if (client.projectId === projectId && client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(JSON.stringify(message));
      }
    }
  }
}

const dbManager           = new DatabaseManager();
const redisManager        = new RedisManager();
const notificationService = new NotificationService(dbManager, redisManager);

app.get('/health', async (req, res) => {
  try {
    const health = { status: 'healthy', service: 'notifier', version: '1.0.0', timestamp: new Date().toISOString(), uptime: process.uptime(), queueSize: notificationService.notificationQueue.length, isProcessing: notificationService.isProcessing, wsClients: notificationService.wsClients.size, database: 'unknown', redis: 'unknown' };
    try { await dbManager.query('SELECT NOW()'); health.database = 'connected'; } catch { health.database = 'disconnected'; health.status = 'degraded'; }
    try { await redisManager.client.ping(); health.redis = 'connected'; } catch { health.redis = 'disconnected'; health.status = 'degraded'; }
    res.status(health.status === 'healthy' ? 200 : 503).json(health);
  } catch (error) {
    res.status(500).json({ status: 'unhealthy', error: error.message });
  }
});

app.post('/v1/notify', async (req, res) => {
  try {
    const result = await notificationService.sendNotification(req.body);
    res.status(201).json(result);
  } catch (error) {
    res.status(400).json({ error: 'Bad Request', message: error.message });
  }
});

app.get('/v1/notifications', async (req, res) => {
  try {
    const { projectId, limit = 100 } = req.query;
    const history = await notificationService.getNotificationHistory(projectId, parseInt(limit));
    res.json({ success: true, count: history.length, notifications: history });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', message: 'Failed to retrieve notification history' });
  }
});

app.post('/v1/test', async (req, res) => {
  try {
    const { channels = ['email'], projectId } = req.body;
    const testNotification = {
      incidentId: uuidv4(), ruleId: uuidv4(),
      projectId: projectId || uuidv4(),
      severity: 'info', title: 'Test Notification',
      description: 'This is a test notification from the DevSecOps platform',
      channels, metadata: { test: true, timestamp: new Date().toISOString() }
    };
    const result = await notificationService.sendNotification(testNotification);
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: 'Bad Request', message: error.message });
  }
});

app.use((error, req, res, next) => {
  logger.error('Unhandled error:', { error: error.message, url: req.url, method: req.method });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Bad Request', message: 'Invalid JSON in request body' });
  res.status(500).json({ error: 'Internal Server Error', message: 'An unexpected error occurred' });
});

app.use('*', (req, res) => res.status(404).json({ error: 'Not Found', message: 'The requested resource was not found' }));

const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received, starting graceful shutdown`);
  try {
    for (const [, client] of notificationService.wsClients) client.ws.close(1001, 'Server shutting down');
    notificationService.wsClients.clear();
    await dbManager.close();
    await redisManager.close();
    sdk.shutdown().then(() => logger.info('OpenTelemetry SDK shutdown')).catch(() => {});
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
    await notificationService.initialize();

    // FIX H-9: Only one WebSocket server. Removed express-ws which conflicted with this handler.
    const wss = new WebSocket.Server({ noServer: true });

    server = app.listen(PORT, () => {
      logger.info(`Notifier service started on port ${PORT}`);
      logger.info(`WebSocket endpoint: ws://localhost:${PORT}/ws`);
    });

    server.on('upgrade', (request, socket, head) => {
      if (request.url.startsWith('/ws')) {
        wss.handleUpgrade(request, socket, head, (ws) => wss.emit('connection', ws, request));
      } else {
        socket.destroy();
      }
    });

    wss.on('connection', (ws, request) => {
      const params    = new URLSearchParams(request.url.split('?')[1] || '');
      const projectId = params.get('projectId');
      if (!projectId) { ws.close(1008, 'Project ID required'); return; }
      const clientId = notificationService.addWebSocketClient(ws, projectId);
      logger.info('WebSocket client connected', { clientId, projectId });
      ws.send(JSON.stringify({ type: 'connected', clientId, timestamp: new Date().toISOString() }));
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
