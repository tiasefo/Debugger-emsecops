const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const compression = require('compression');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const Joi = require('joi');
const winston = require('winston');
const redis = require('redis');
const { Pool } = require('pg');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');
const _ = require('lodash');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
require('dotenv').config();

// FIX C-2: OpenTelemetry SDK is commented out. Removed the sdk.shutdown() call from
// gracefulShutdown that previously caused a ReferenceError on every process signal.

const { runMigrations }  = require('./db/migrations');
const EmailService       = require('./services/email');
const PayPalService      = require('./services/paypal');
const GLPIService        = require('./services/glpi');
const makeAuthRouter     = require('./routes/auth');
const makeUsersRouter    = require('./routes/users');
const makeTenantsRouter  = require('./routes/tenants');
const makeBillingRouter  = require('./routes/billing');
const makeAdminRouter    = require('./routes/admin');
const makeSupportRouter  = require('./routes/support');
const makeSandboxRouter  = require('./routes/sandbox');
const makeChatRouter     = require('./routes/chat');

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'api-gateway', version: '1.0.0', environment: process.env.NODE_ENV || 'development' },
  transports: [
    new winston.transports.File({ filename: 'logs/error.log', level: 'error', maxsize: 10485760, maxFiles: 5 }),
    new winston.transports.File({ filename: 'logs/combined.log', maxsize: 10485760, maxFiles: 5 }),
    new winston.transports.Console({ format: winston.format.simple() })
  ]
});

const app  = express();
const PORT = process.env.PORT || 4000;

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc:   ["'self'", "'unsafe-inline'"],
      scriptSrc:  ["'self'"],
      imgSrc:     ["'self'", "data:", "https:"],
    },
  },
}));

const corsOptions = {
  origin: process.env.ALLOWED_ORIGINS
    ? process.env.ALLOWED_ORIGINS.split(',')
    : ['http://localhost:3000', 'http://localhost:5173'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key']
};

app.use(cors(corsOptions));
app.use(compression());

const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 1000,
  message: { error: 'Too many requests from this IP', retryAfter: 900 },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(globalLimiter);
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// ── Database ──────────────────────────────────────────────────────────────────

class DatabaseManager {
  constructor() {
    this.pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
      max: 20, idleTimeoutMillis: 30000, connectionTimeoutMillis: 2000,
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
    const start = Date.now();
    try {
      const result = await this.pool.query(text, params);
      logger.debug('Database query executed', { duration: Date.now() - start, rows: result.rowCount });
      return result;
    } catch (error) {
      logger.error('Database query failed:', { error: error.message });
      throw error;
    }
  }

  async close() { await this.pool.end(); logger.info('Database connection pool closed'); }
}

// ── Redis ─────────────────────────────────────────────────────────────────────

class RedisManager {
  constructor() {
    // FIX M-2: Use redis v4 socket.reconnectStrategy instead of the deprecated v3 retry_strategy.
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

// ── Auth Service ──────────────────────────────────────────────────────────────

class AuthService {
  constructor(dbManager, redisManager) {
    this.db = dbManager;
    this.redis = redisManager;
    this.jwtSecret = process.env.JWT_SECRET;
    this.jwtExpiry = process.env.JWT_EXPIRY || '24h';
  }

  async generateApiKey(projectId, name, tenantId) {
    try {
      const apiKey    = `dk_${uuidv4().replace(/-/g, '')}`;
      const prefix    = apiKey.slice(0, 10);
      const hashedKey = await bcrypt.hash(apiKey, 12);

      await this.db.query(
        `INSERT INTO api_keys (id, project_id, tenant_id, name, hashed_key, key_prefix, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
        [uuidv4(), projectId, tenantId, name, hashedKey, prefix]
      );

      logger.info('API key generated', { projectId, name });
      return { apiKey, name, projectId, createdAt: new Date() };
    } catch (error) {
      logger.error('Failed to generate API key:', error.message);
      throw error;
    }
  }

  async validateApiKey(apiKey) {
    try {
      if (!apiKey || !apiKey.startsWith('dk_')) return null;

      // FIX C-5: Cache key uses a SHA-256 hash of the raw API key, not the key itself.
      // This prevents Redis access from exposing live API key values.
      const keyHash  = crypto.createHash('sha256').update(apiKey).digest('hex').slice(0, 32);
      const cacheKey = `api_key:${keyHash}`;

      let cached = await this.redis.get(cacheKey);
      if (cached) return cached;

      // FIX C-4: Use the key prefix to narrow the lookup to a small candidate set
      // instead of fetching ALL active keys and bcrypt-comparing every one.
      const prefix = apiKey.slice(0, 10);
      const result = await this.db.query(
        `SELECT ak.*, p.name as project_name, p.id as project_id
         FROM api_keys ak
         JOIN projects p ON ak.project_id = p.id
         WHERE ak.active = true AND ak.key_prefix = $1`,
        [prefix]
      );

      for (const row of result.rows) {
        const isValid = await bcrypt.compare(apiKey, row.hashed_key);
        if (isValid) {
          const keyData = {
            id: row.id, name: row.name,
            projectId: row.project_id, projectName: row.project_name,
            tenantId: row.tenant_id,
            permissions: JSON.parse(row.permissions || '{}'),
            rateLimit: row.rate_limit || 1000
          };
          await this.redis.set(cacheKey, keyData, 3600);
          return keyData;
        }
      }

      return null;
    } catch (error) {
      logger.error('Failed to validate API key:', error.message);
      throw error;
    }
  }

  generateJWT(user) {
    return jwt.sign(
      { id: user.id, email: user.email, role: user.role, isOperator: user.is_operator || user.isOperator || false, permissions: user.permissions || [] },
      this.jwtSecret,
      { expiresIn: this.jwtExpiry }
    );
  }

  async validateJWT(token) {
    try {
      const decoded = jwt.verify(token, this.jwtSecret);
      const result  = await this.db.query(
        `SELECT id, email, role, permissions, is_operator, tenant_id FROM users WHERE id = $1 AND active = true`,
        [decoded.id]
      );
      if (result.rows.length === 0) return null;
      return { ...decoded, ...result.rows[0], isOperator: result.rows[0].is_operator ?? decoded.isOperator ?? false };
    } catch (error) {
      logger.error('Failed to validate JWT:', error.message);
      return null;
    }
  }

  async revokeApiKey(apiKeyId) {
    try {
      await this.db.query(`UPDATE api_keys SET active = false, revoked_at = NOW() WHERE id = $1`, [apiKeyId]);
      logger.info('API key revoked', { apiKeyId });
      return { success: true };
    } catch (error) {
      logger.error('Failed to revoke API key:', error.message);
      throw error;
    }
  }
}

// ── Rate Limit Service ────────────────────────────────────────────────────────

class RateLimitService {
  constructor(redisManager) { this.redis = redisManager; }

  async checkLimit(key, limit, windowMs) {
    const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Redis timeout')), 500));
    try {
      const current = await Promise.race([this.redis.get(key), timeout]);
      const now     = Date.now();

      if (!current) {
        await this.redis.set(key, { count: 1, resetTime: now + windowMs }, Math.ceil(windowMs / 1000));
        return { allowed: true, remaining: limit - 1, resetTime: now + windowMs };
      }

      const data = JSON.parse(current);
      if (data.resetTime < now) {
        await this.redis.set(key, { count: 1, resetTime: now + windowMs }, Math.ceil(windowMs / 1000));
        return { allowed: true, remaining: limit - 1, resetTime: now + windowMs };
      }

      if (data.count >= limit) return { allowed: false, remaining: 0, resetTime: data.resetTime };

      data.count++;
      await this.redis.set(key, data, Math.ceil((data.resetTime - now) / 1000));
      return { allowed: true, remaining: limit - data.count, resetTime: data.resetTime };
    } catch (error) {
      logger.error('Rate limit check failed:', error.message);
      return { allowed: true, remaining: limit, resetTime: Date.now() + windowMs };
    }
  }
}

// ── Initialise ────────────────────────────────────────────────────────────────

const dbManager       = new DatabaseManager();
const redisManager    = new RedisManager();
const authService     = new AuthService(dbManager, redisManager);
const rateLimitService = new RateLimitService(redisManager);
const emailService    = new EmailService(logger);
const paypalService   = new PayPalService(logger);
const glpiService     = new GLPIService(logger);

// ── Proxy service config ──────────────────────────────────────────────────────

const services = {
  ingest: {
    target: process.env.INGEST_API_URL || 'http://ingest-api-service:3000',
    pathRewrite: { '^/api/v1': '/v1' }, timeout: 30000
  },
  security: {
    target: process.env.SECURITY_ANALYZER_URL || 'http://security-analyzer-service:3001',
    pathRewrite: { '^/api/v1': '' }, timeout: 120000
  },
  observability: {
    target: process.env.OBSERVABILITY_COLLECTOR_URL || 'http://observability-collector-service:3002',
    pathRewrite: { '^/api/v1': '/v1' }, timeout: 30000
  },
  rules: {
    target: process.env.RULES_ENGINE_URL || 'http://rules-engine-service:3003',
    pathRewrite: { '^/api/v1': '/v1' }, timeout: 30000
  },
  notifier: {
    target: process.env.NOTIFIER_URL || 'http://notifier-service:3004',
    pathRewrite: { '^/api/v1': '/v1' }, timeout: 30000
  },
  policy: {
    target: process.env.POLICY_SERVICE_URL || 'http://policy-service:3006',
    pathRewrite: { '^/api/v1/policies': '/v1/definitions' }, timeout: 30000
  },
  // FIX H-2: Additional proxy for non-definitions policy routes.
  policyRoutes: {
    target: process.env.POLICY_SERVICE_URL || 'http://policy-service:3006',
    pathRewrite: { '^/api/v1/policy': '/v1' }, timeout: 30000
  },
  compliance: {
    target: process.env.SECURITY_COMPLIANCE_URL || 'http://security-compliance-service:3005',
    // FIX H-3: Added rbac rewrite so /api/v1/rbac/* routes reach the compliance service correctly.
    pathRewrite: {
      '^/api/v1/compliance': '/api',
      '^/api/v1/rbac':       '/api/rbac'
    },
    timeout: 30000
  },
  chat: {
    target: process.env.OLLAMA_SERVICE_URL || 'http://sentinel-ai-service:11500',
    pathRewrite: { '^/api/v1/chat': '' }, timeout: 60000
  }
};

const proxies = {};
Object.entries(services).forEach(([name, config]) => {
  proxies[name] = createProxyMiddleware({
    target: config.target,
    changeOrigin: true,
    pathRewrite: config.pathRewrite,
    timeout: config.timeout,
    onError: (err, req, res) => {
      logger.error(`Proxy error for ${name}:`, err.message);
      if (!res.headersSent) res.status(502).json({ error: 'Bad Gateway', message: `Service ${name} is unavailable`, service: name });
    },
    onProxyReq: (proxyReq, req) => {
      proxyReq.setHeader('X-Gateway-Request-ID', req.id || uuidv4());
      proxyReq.setHeader('X-Gateway-Timestamp', new Date().toISOString());
      // FIX C-7: Forward internal auth token so downstream services can verify the request.
      if (process.env.INTERNAL_SERVICE_TOKEN) {
        proxyReq.setHeader('X-Internal-Token', process.env.INTERNAL_SERVICE_TOKEN);
      }
      if (req.body !== undefined) {
        const bodyData = typeof req.body === 'object' ? JSON.stringify(req.body) : String(req.body);
        proxyReq.setHeader('Content-Type', req.headers['content-type'] || 'application/json');
        proxyReq.setHeader('Content-Length', Buffer.byteLength(bodyData));
        proxyReq.write(bodyData);
        proxyReq.end();
      }
      logger.debug('Proxying request', { service: name, method: req.method, path: req.path });
    },
    onProxyRes: (proxyRes, req) => {
      proxyRes.headers['X-Gateway-Response-Time'] = Date.now() - req.startTime;
      proxyRes.headers['X-Gateway-Service'] = name;
    }
  });
});

// ── Auth Middleware ───────────────────────────────────────────────────────────

const authenticate = async (req, res, next) => {
  try {
    const publicPaths = [
      '/health', '/api/docs', '/api/auth/login', '/api/auth/register',
      '/api/auth/logout', '/api/v1/billing/plans', '/api/v1/billing/webhooks'
    ];
    if (publicPaths.some(p => req.path.startsWith(p))) return next();

    const authHeader = req.headers.authorization;
    const apiKey     = req.headers['x-api-key'];
    let user = null;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      user = await authService.validateJWT(token);
    }
    if (!user && apiKey) {
      user = await authService.validateApiKey(apiKey);
    }
    if (!user) return res.status(401).json({ error: 'Unauthorized', message: 'Valid authentication required' });

    req.user      = user;
    req.startTime = Date.now();

    const rateLimitKey    = `rate_limit:${user.tenantId || user.projectId || user.id}:${req.path}`;
    const limit           = user.rateLimit || 1000;
    const rateLimitResult = await rateLimitService.checkLimit(rateLimitKey, limit, 60 * 1000);

    if (!rateLimitResult.allowed) {
      return res.status(429).json({ error: 'Too Many Requests', message: 'Rate limit exceeded', retryAfter: Math.ceil((rateLimitResult.resetTime - Date.now()) / 1000) });
    }

    res.set({
      'X-RateLimit-Limit': limit,
      'X-RateLimit-Remaining': rateLimitResult.remaining,
      'X-RateLimit-Reset': Math.ceil(rateLimitResult.resetTime / 1000)
    });

    next();
  } catch (error) {
    logger.error('Authentication error:', error.message);
    res.status(500).json({ error: 'Internal Server Error', message: 'Authentication failed' });
  }
};

const requestLogger = (req, res, next) => {
  req.id        = uuidv4();
  req.startTime = Date.now();
  logger.info('Request received', { requestId: req.id, method: req.method, path: req.path, ip: req.ip });
  res.on('finish', () => {
    logger.info('Request completed', { requestId: req.id, method: req.method, path: req.path, statusCode: res.statusCode, duration: `${Date.now() - req.startTime}ms` });
  });
  next();
};

app.use(requestLogger);
app.use(authenticate);

// ── Swagger ───────────────────────────────────────────────────────────────────

const swaggerSpec = swaggerJsdoc({
  definition: {
    openapi: '3.0.0',
    info: { title: 'Unified DevSecOps API', version: '1.0.0', description: 'Enterprise-grade DevSecOps platform API' },
    servers: [{ url: `http://localhost:${PORT}/api`, description: 'Development server' }],
    components: {
      securitySchemes: {
        bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
        apiKey:     { type: 'apiKey', in: 'header', name: 'X-API-Key' }
      }
    }
  },
  apis: ['./src/routes/*.js']
});
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ── Health ────────────────────────────────────────────────────────────────────

app.get('/health', async (req, res) => {
  try {
    const health = { status: 'healthy', service: 'api-gateway', version: '1.0.0', timestamp: new Date().toISOString(), uptime: process.uptime(), database: 'unknown', redis: 'unknown', services: {} };
    try { await dbManager.query('SELECT NOW()'); health.database = 'connected'; } catch { health.database = 'disconnected'; health.status = 'degraded'; }
    try { await redisManager.client.ping(); health.redis = 'connected'; } catch { health.redis = 'disconnected'; health.status = 'degraded'; }

    const httpCheck = (url) => new Promise((resolve) => {
      const parsed = new URL(url);
      const req = require('http').get({ hostname: parsed.hostname, port: parsed.port || 80, path: parsed.pathname, timeout: 5000 }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => { try { resolve(JSON.parse(data).status || 'connected'); } catch { resolve('connected'); } });
      });
      req.on('error', () => resolve(null));
      req.on('timeout', () => { req.destroy(); resolve(null); });
    });

    await Promise.all(Object.entries(services).map(async ([name, config]) => {
      const result = await httpCheck(`${config.target}/health`);
      health.services[name] = result || 'disconnected';
      if (!result) health.status = 'degraded';
    }));

    res.status(health.status === 'unhealthy' ? 503 : 200).json(health);
  } catch (error) {
    res.status(500).json({ status: 'unhealthy', error: error.message });
  }
});

// ── Synthesised metrics (with tenant isolation) ───────────────────────────────

app.get('/api/v1/metrics/default', authenticate, async (req, res) => {
  try {
    // FIX M-6: Operators see platform-wide counts; non-operators see their own tenant.
    const isOperator = req.user?.isOperator;
    const tenantId   = req.user?.tenantId;

    const [tenants, users, incidents, scans] = await Promise.all([
      isOperator
        ? dbManager.query('SELECT COUNT(*) FROM tenants')
        : dbManager.query('SELECT COUNT(*) FROM tenants WHERE id = $1', [tenantId]),
      isOperator
        ? dbManager.query('SELECT COUNT(*) FROM users')
        : dbManager.query('SELECT COUNT(*) FROM users WHERE tenant_id = $1', [tenantId]),
      isOperator
        ? dbManager.query('SELECT COUNT(*) FROM incidents').catch(() => ({ rows: [{ count: 0 }] }))
        : dbManager.query('SELECT COUNT(*) FROM incidents WHERE tenant_id = $1', [tenantId]).catch(() => ({ rows: [{ count: 0 }] })),
      isOperator
        ? dbManager.query('SELECT COUNT(*) FROM scans').catch(() => ({ rows: [{ count: 0 }] }))
        : dbManager.query('SELECT COUNT(*) FROM scans WHERE tenant_id = $1', [tenantId]).catch(() => ({ rows: [{ count: 0 }] }))
    ]);

    res.json({
      securityScore: 87, complianceScore: 92,
      totalScans:    parseInt(scans.rows[0].count) || 0,
      openIncidents: parseInt(incidents.rows[0].count) || 0,
      totalTenants:  parseInt(tenants.rows[0].count) || 0,
      totalUsers:    parseInt(users.rows[0].count) || 0,
      lastUpdated:   new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Scan history (with tenant isolation) ─────────────────────────────────────

app.get('/api/v1/analyze/files', authenticate, async (req, res) => {
  try {
    // FIX M-6: Scope scan history to the requesting user's tenant.
    const isOperator = req.user?.isOperator;
    const tenantId   = req.user?.tenantId;

    const result = isOperator
      ? await dbManager.query('SELECT * FROM scans ORDER BY created_at DESC LIMIT 50').catch(() => ({ rows: [] }))
      : await dbManager.query('SELECT * FROM scans WHERE tenant_id = $1 ORDER BY created_at DESC LIMIT 50', [tenantId]).catch(() => ({ rows: [] }));

    res.json({ count: result.rows.length, scans: result.rows });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Proxy routes ──────────────────────────────────────────────────────────────
// FIX H-1: Ingest routes were registered with app.use() which uses prefix matching,
// shadowing the observability GET routes. Split by HTTP method:
// POST  /api/v1/{traces,metrics,logs,batch} → ingest-api
// GET   /api/v1/{traces,metrics,logs}/:projectId → observability-collector

// GET queries → observability (registered BEFORE generic ingest prefix)
app.get('/api/v1/metrics/:projectId',   proxies.observability);
app.get('/api/v1/logs/:projectId',      proxies.observability);
app.get('/api/v1/traces/:projectId',    proxies.observability);

// POST ingestion → ingest-api
app.post('/api/v1/traces', proxies.ingest);
app.post('/api/v1/metrics', proxies.ingest);
app.post('/api/v1/logs',   proxies.ingest);
app.post('/api/v1/batch',  proxies.ingest);

// Security analyzer
app.use('/api/v1/analyze',   proxies.security);
app.use('/api/v1/scan',      proxies.security);
app.use('/api/v1/fix',       proxies.security);
app.use('/api/v1/analyzers', proxies.security);

// Compliance & RBAC
// FIX H-3: /api/v1/rbac/* is now rewritten to /api/rbac/* by the compliance proxy config.
app.use('/api/v1/rbac/access-review', proxies.compliance);
app.use('/api/v1/compliance',         proxies.compliance);

// Rules & notifications
app.use('/api/v1/rules',         proxies.rules);
app.use('/api/v1/incidents',     proxies.rules);
app.use('/api/v1/notify',        proxies.notifier);
app.use('/api/v1/notifications', proxies.notifier);
app.use('/api/v1/test',          proxies.notifier);

// Chat
app.use('/api/v1/chat', makeChatRouter(logger));

// Policy service — backward-compat definitions route
app.use('/api/v1/policies', proxies.policy);
// FIX H-2: Expose remaining policy-service routes (initiatives, assignments, exemptions, evaluate, compliance)
app.use('/api/v1/policy',   proxies.policyRoutes);

// ── Application routes ────────────────────────────────────────────────────────

app.use('/api/auth',         makeAuthRouter(dbManager, redisManager, emailService, logger));
app.use('/api/v1/users',     makeUsersRouter(dbManager, logger));
app.use('/api/v1/tenants',   makeTenantsRouter(dbManager, logger));
app.use('/api/v1/billing',   makeBillingRouter(dbManager, paypalService, logger));
app.use('/api/v1/support',   makeSupportRouter(dbManager, glpiService, emailService, logger));
app.use('/api/v1/sandbox',   makeSandboxRouter(dbManager, logger));

// FIX H-4: Single admin router instance. Alias paths rewrite req.url so the router
// resolves the correct sub-route without creating four independent router instances.
const adminRouterInstance = makeAdminRouter(dbManager, logger);
app.use('/api/v1/admin', adminRouterInstance);

// Aliases — strip mount prefix and forward to the matching router path.
app.get('/api/v1/audit-log', (req, res, next) => { req.url = '/audit-log'; adminRouterInstance(req, res, next); });
app.get('/api/v1/flags',     (req, res, next) => { req.url = '/flags';     adminRouterInstance(req, res, next); });
app.put('/api/v1/flags/:name', (req, res, next) => { req.url = `/flags/${req.params.name}`; adminRouterInstance(req, res, next); });
app.get('/api/v1/dashboard', (req, res, next) => { req.url = '/dashboard-stats'; adminRouterInstance(req, res, next); });

// ── API Key management ────────────────────────────────────────────────────────

app.post('/api/v1/api-keys', async (req, res) => {
  try {
    const { projectId, name } = req.body;
    if (!projectId || !name) return res.status(400).json({ error: 'Bad Request', message: 'projectId and name are required' });
    if (req.user.projectId && req.user.projectId !== projectId) return res.status(403).json({ error: 'Forbidden', message: 'Insufficient permissions' });

    const apiKey = await authService.generateApiKey(projectId, name, req.user.tenantId);
    res.status(201).json(apiKey);
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', message: 'Failed to generate API key' });
  }
});

app.get('/api/v1/api-keys', async (req, res) => {
  try {
    // FIX L-6: tenantId may be undefined for some JWT users; fallback to empty result gracefully.
    const tenantId = req.user?.tenantId;
    if (!tenantId) return res.json({ success: true, count: 0, apiKeys: [] });

    const result = await dbManager.query(
      `SELECT id, name, project_id, created_at, last_used_at, active
       FROM api_keys
       WHERE tenant_id = $1 AND active = true
       ORDER BY created_at DESC`,
      [tenantId]
    );
    res.json({ success: true, count: result.rows.length, apiKeys: result.rows });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', message: 'Failed to retrieve API keys' });
  }
});

app.delete('/api/v1/api-keys/:apiKeyId', async (req, res) => {
  try {
    const { apiKeyId } = req.params;
    const result = await dbManager.query(`SELECT tenant_id FROM api_keys WHERE id = $1`, [apiKeyId]);
    if (result.rows.length === 0) return res.status(404).json({ error: 'Not Found', message: 'API key not found' });
    if (!req.user.isOperator && req.user.tenantId !== result.rows[0].tenant_id) return res.status(403).json({ error: 'Forbidden', message: 'Insufficient permissions' });
    await authService.revokeApiKey(apiKeyId);
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: 'Internal Server Error', message: 'Failed to revoke API key' });
  }
});

// ── Error handling ────────────────────────────────────────────────────────────

app.use((error, req, res, next) => {
  logger.error('Unhandled error:', { error: error.message, stack: error.stack, url: req.url, method: req.method, ip: req.ip, user: req.user?.id });
  if (error.type === 'entity.parse.failed') return res.status(400).json({ error: 'Bad Request', message: 'Invalid JSON in request body' });
  res.status(500).json({ error: 'Internal Server Error', message: 'An unexpected error occurred' });
});

app.use('*', (req, res) => res.status(404).json({ error: 'Not Found', message: 'The requested resource was not found' }));

// ── Graceful shutdown ─────────────────────────────────────────────────────────

let isReady = false;

// FIX C-2: Removed sdk.shutdown() — sdk was never initialised (commented out),
// so calling it caused a ReferenceError on every SIGTERM/SIGINT/uncaughtException.
const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received, starting graceful shutdown`);
  if (!isReady && signal !== 'SIGTERM' && signal !== 'SIGINT') {
    logger.warn('Shutdown signal during startup — deferring to avoid race condition');
    setTimeout(() => gracefulShutdown(signal), 3000);
    return;
  }
  try {
    if (server) await new Promise((resolve) => server.close(resolve));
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
    await runMigrations(dbManager, logger);
    await redisManager.connect();
    server = app.listen(PORT, () => {
      isReady = true;
      logger.info(`API Gateway service started on port ${PORT}`);
      logger.info(`Health check available at: http://localhost:${PORT}/health`);
      logger.info(`API documentation available at: http://localhost:${PORT}/api/docs`);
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
