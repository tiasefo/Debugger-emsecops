const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');
const compression = require('compression');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const Joi = require('joi');
const winston = require('winston');
const redis = require('redis');
const { Pool } = require('pg');
const { v4: uuidv4 } = require('uuid');
const moment = require('moment');
const _ = require('lodash');
const swaggerJsdoc = require('swagger-jsdoc');
const swaggerUi = require('swagger-ui-express');
const { createPrometheusExporter } = require('@opentelemetry/exporter-prometheus');
const { NodeSDK } = require('@opentelemetry/sdk-node');
const { Resource } = require('@opentelemetry/resources');
const { ATTR_SERVICE_NAME, ATTR_SERVICE_VERSION } = require('@opentelemetry/semantic-conventions');
require('dotenv').config();

// ── New service imports ────────────────────────────────────────────────────────
const { runMigrations }   = require('./db/migrations');
const EmailService        = require('./services/email');
const PayPalService       = require('./services/paypal');
const GLPIService         = require('./services/glpi');
const makeAuthRouter      = require('./routes/auth');
const makeUsersRouter     = require('./routes/users');
const makeTenantsRouter   = require('./routes/tenants');
const makeBillingRouter   = require('./routes/billing');
const makeAdminRouter     = require('./routes/admin');
const makeSupportRouter   = require('./routes/support');
const makeSandboxRouter   = require('./routes/sandbox');
const makeChatRouter      = require('./routes/chat');

// Configure OpenTelemetry (disabled for dev - Prometheus exporter API changed)
// const sdk = new NodeSDK({
//   resource: new Resource({
//     [ATTR_SERVICE_NAME]: 'api-gateway',
//     [ATTR_SERVICE_VERSION]: '1.0.0',
//   }),
//   traceExporter: createPrometheusExporter({
//     endpoint: 'http://localhost:9464/metrics',
//   }),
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
    service: 'api-gateway',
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
const PORT = process.env.PORT || 4000;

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

// CORS configuration
const corsOptions = {
  origin: process.env.ALLOWED_ORIGINS ? 
    process.env.ALLOWED_ORIGINS.split(',') : 
    ['http://localhost:3000', 'http://localhost:4000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key']
};

app.use(cors(corsOptions));
app.use(compression());

// Rate limiting
const globalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10000, // Limit each IP to 10000 requests per windowMs
  message: {
    error: 'Too many requests from this IP',
    retryAfter: 900
  },
  standardHeaders: true,
  legacyHeaders: false,
});

app.use(globalLimiter);
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Database connection with retry logic
class DatabaseManager {
  constructor() {
    this.pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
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

// Authentication Service
class AuthService {
  constructor(dbManager, redisManager) {
    this.db = dbManager;
    this.redis = redisManager;
    this.jwtSecret = process.env.JWT_SECRET;
    this.jwtExpiry = process.env.JWT_EXPIRY || '24h';
  }

  async generateApiKey(projectId, name) {
    try {
      const apiKey = `dk_${uuidv4().replace(/-/g, '')}`;
      const hashedKey = await bcrypt.hash(apiKey, 12);
      
      await this.db.query(
        `INSERT INTO api_keys (id, project_id, name, hashed_key, created_at)
         VALUES ($1, $2, $3, $4, NOW())`,
        [uuidv4(), projectId, name, hashedKey]
      );

      logger.info('API key generated', { projectId, name });
      
      return {
        apiKey,
        name,
        projectId,
        createdAt: new Date()
      };

    } catch (error) {
      logger.error('Failed to generate API key:', error.message);
      throw error;
    }
  }

  async validateApiKey(apiKey) {
    try {
      if (!apiKey || !apiKey.startsWith('dk_')) {
        return null;
      }

      // Check cache first
      const cacheKey = `api_key:${apiKey}`;
      let cached = await this.redis.get(cacheKey);
      
      if (cached) {
        return cached;
      }

      // Query database
      const result = await this.db.query(
        `SELECT ak.*, p.name as project_name, p.id as project_id
         FROM api_keys ak
         JOIN projects p ON ak.project_id = p.id
         WHERE ak.active = true`
      );

      for (const row of result.rows) {
        const isValid = await bcrypt.compare(apiKey, row.hashed_key);
        if (isValid) {
          const keyData = {
            id: row.id,
            name: row.name,
            projectId: row.project_id,
            projectName: row.project_name,
            permissions: JSON.parse(row.permissions || '{}'),
            rateLimit: row.rate_limit || 1000
          };

          // Cache for 1 hour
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
      { 
        id: user.id,
        email: user.email,
        role: user.role,
        isOperator: user.is_operator || user.isOperator || false,
        permissions: user.permissions || []
      },
      this.jwtSecret,
      { expiresIn: this.jwtExpiry }
    );
  }

  async validateJWT(token) {
    try {
      const decoded = jwt.verify(token, this.jwtSecret);
      
      // Check if user is still active
      const result = await this.db.query(
        `SELECT id, email, role, permissions, is_operator FROM users WHERE id = $1 AND active = true`,
        [decoded.id]
      );

      if (result.rows.length === 0) {
        return null;
      }

      return {
        ...decoded,
        ...result.rows[0],
        isOperator: result.rows[0].is_operator ?? decoded.isOperator ?? false,
      };

    } catch (error) {
      logger.error('Failed to validate JWT:', error.message);
      return null;
    }
  }

  async revokeApiKey(apiKeyId) {
    try {
      await this.db.query(
        `UPDATE api_keys SET active = false, revoked_at = NOW() WHERE id = $1`,
        [apiKeyId]
      );

      logger.info('API key revoked', { apiKeyId });
      
      return { success: true };

    } catch (error) {
      logger.error('Failed to revoke API key:', error.message);
      throw error;
    }
  }
}

// Rate Limiting Service
class RateLimitService {
  constructor(redisManager) {
    this.redis = redisManager;
  }

  async checkLimit(key, limit, windowMs) {
    try {
      const current = await this.redis.get(key);
      const now = Date.now();
      const windowStart = now - windowMs;

      if (!current) {
        await this.redis.set(key, { count: 1, resetTime: now + windowMs }, Math.ceil(windowMs / 1000));
        return { allowed: true, remaining: limit - 1, resetTime: now + windowMs };
      }

      const data = JSON.parse(current);
      
      if (data.resetTime < now) {
        // Window has reset
        await this.redis.set(key, { count: 1, resetTime: now + windowMs }, Math.ceil(windowMs / 1000));
        return { allowed: true, remaining: limit - 1, resetTime: now + windowMs };
      }

      if (data.count >= limit) {
        return { allowed: false, remaining: 0, resetTime: data.resetTime };
      }

      // Increment counter
      data.count++;
      await this.redis.set(key, data, Math.ceil((data.resetTime - now) / 1000));
      
      return { allowed: true, remaining: limit - data.count, resetTime: data.resetTime };

    } catch (error) {
      logger.error('Rate limit check failed:', error.message);
      // Fail open - allow the request
      return { allowed: true, remaining: limit, resetTime: Date.now() + windowMs };
    }
  }
}

// Initialize managers and services
const dbManager = new DatabaseManager();
const redisManager = new RedisManager();
const authService = new AuthService(dbManager, redisManager);
const rateLimitService = new RateLimitService(redisManager);

// Initialize new service integrations
const emailService  = new EmailService(logger);
const paypalService = new PayPalService(logger);
const glpiService   = new GLPIService(logger);

// Service configuration — NOTE: defaults use correct K8s service DNS names
const services = {
  ingest: {
    target: process.env.INGEST_API_URL || 'http://ingest-api-service:3000',
    pathRewrite: { '^/api/v1': '/v1' },
    timeout: 30000
  },
  security: {
    target: process.env.SECURITY_ANALYZER_URL || 'http://security-analyzer-service:3001',
    pathRewrite: { '^/api/v1': '' },
    timeout: 120000
  },
  observability: {
    target: process.env.OBSERVABILITY_COLLECTOR_URL || 'http://observability-collector-service:3002',
    pathRewrite: { '^/api/v1': '/v1' },
    timeout: 30000
  },
  rules: {
    target: process.env.RULES_ENGINE_URL || 'http://rules-engine-service:3003',
    pathRewrite: { '^/api/v1': '/v1' },
    timeout: 30000
  },
  notifier: {
    target: process.env.NOTIFIER_URL || 'http://notifier-service:3004',
    pathRewrite: { '^/api/v1': '/v1' },
    timeout: 30000
  },
  policy: {
    target: process.env.POLICY_SERVICE_URL || 'http://policy-service:3006',
    pathRewrite: { '^/api/v1': '/v1' },
    timeout: 30000
  },
  compliance: {
    target: process.env.SECURITY_COMPLIANCE_URL || 'http://security-compliance-service:3005',
    pathRewrite: { '^/api/v1/compliance': '/api' },
    timeout: 30000
  },
  chat: {
    target: process.env.OLLAMA_SERVICE_URL || 'http://sentinel-ai-service:11500',
    pathRewrite: { '^/api/v1/chat': '' },
    timeout: 60000
  }
};

// Create proxy middleware for each service
const proxies = {};

Object.entries(services).forEach(([name, config]) => {
  proxies[name] = createProxyMiddleware({
    target: config.target,
    changeOrigin: true,
    pathRewrite: config.pathRewrite,
    timeout: config.timeout,
    onError: (err, req, res) => {
      logger.error(`Proxy error for ${name}:`, err.message);
      if (!res.headersSent) {
        res.status(502).json({
          error: 'Bad Gateway',
          message: `Service ${name} is unavailable`,
          service: name
        });
      }
    },
    onProxyReq: (proxyReq, req, res) => {
      // Add custom headers
      proxyReq.setHeader('X-Gateway-Request-ID', req.id || uuidv4());
      proxyReq.setHeader('X-Gateway-Timestamp', new Date().toISOString());
      
      // Log proxy request
      logger.debug('Proxying request', {
        service: name,
        method: req.method,
        path: req.path,
        target: config.target + req.originalUrl
      });
    },
    onProxyRes: (proxyRes, req, res) => {
      // Add custom response headers
      proxyRes.headers['X-Gateway-Response-Time'] = Date.now() - req.startTime;
      proxyRes.headers['X-Gateway-Service'] = name;
      
      // Log proxy response
      logger.debug('Proxy response received', {
        service: name,
        status: proxyRes.statusCode,
        responseTime: Date.now() - req.startTime
      });
    }
  });
});

// Authentication middleware
const authenticate = async (req, res, next) => {
  try {
    // Skip authentication for health checks and public endpoints
    const publicPaths = [
      '/health', '/api/docs', '/api/auth/login', '/api/auth/register',
      '/api/auth/logout', '/api/v1/billing/plans', '/api/v1/billing/webhooks'
    ];
    if (publicPaths.some(path => req.path.startsWith(path))) {
      return next();
    }

    const authHeader = req.headers.authorization;
    const apiKey = req.headers['x-api-key'];

    let user = null;

    // Try JWT authentication first
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      user = await authService.validateJWT(token);
    }

    // Try API key authentication
    if (!user && apiKey) {
      user = await authService.validateApiKey(apiKey);
    }

    if (!user) {
      return res.status(401).json({
        error: 'Unauthorized',
        message: 'Valid authentication required'
      });
    }

    // Add user to request
    req.user = user;
    req.startTime = Date.now();

    // Apply rate limiting
    const rateLimitKey = `rate_limit:${user.projectId || user.id}:${req.path}`;
    const limit = user.rateLimit || 1000;
    const windowMs = 60 * 1000; // 1 minute

    const rateLimitResult = await rateLimitService.checkLimit(rateLimitKey, limit, windowMs);
    
    if (!rateLimitResult.allowed) {
      return res.status(429).json({
        error: 'Too Many Requests',
        message: 'Rate limit exceeded',
        retryAfter: Math.ceil((rateLimitResult.resetTime - Date.now()) / 1000)
      });
    }

    // Add rate limit headers
    res.set({
      'X-RateLimit-Limit': limit,
      'X-RateLimit-Remaining': rateLimitResult.remaining,
      'X-RateLimit-Reset': Math.ceil(rateLimitResult.resetTime / 1000)
    });

    next();

  } catch (error) {
    logger.error('Authentication error:', error.message);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Authentication failed'
    });
  }
};

// Request logging middleware
const requestLogger = (req, res, next) => {
  req.id = uuidv4();
  req.startTime = Date.now();

  logger.info('Request received', {
    requestId: req.id,
    method: req.method,
    path: req.path,
    ip: req.ip,
    userAgent: req.get('User-Agent'),
    user: req.user?.id || 'anonymous'
  });

  res.on('finish', () => {
    const duration = Date.now() - req.startTime;
    
    logger.info('Request completed', {
      requestId: req.id,
      method: req.method,
      path: req.path,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      user: req.user?.id || 'anonymous'
    });
  });

  next();
};

// Apply middleware
app.use(requestLogger);
app.use(authenticate);

// Swagger documentation
const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'Unified DevSecOps API',
      version: '1.0.0',
      description: 'Enterprise-grade DevSecOps platform API',
      contact: {
        name: 'API Support',
        email: 'api@devsecops.com'
      }
    },
    servers: [
      {
        url: `http://localhost:${PORT}/api`,
        description: 'Development server'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT'
        },
        apiKey: {
          type: 'apiKey',
          in: 'header',
          name: 'X-API-Key'
        }
      }
    }
  },
  apis: ['./src/routes/*.js']
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Route handlers
app.get('/health', async (req, res) => {
  try {
    const health = {
      status: 'healthy',
      service: 'api-gateway',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      memory: process.memoryUsage(),
      database: 'unknown',
      redis: 'unknown',
      services: {}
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

    // Check downstream services
    for (const [name, config] of Object.entries(services)) {
      try {
        const response = await axios.get(`${config.target}/health`, { timeout: 5000 });
        health.services[name] = response.data.status || 'connected';
      } catch (error) {
        health.services[name] = 'disconnected';
        health.status = 'degraded';
      }
    }

    // Only fail readiness if the gateway itself is broken (DB/Redis down = degraded is still OK)
    const statusCode = health.status === 'unhealthy' ? 503 : 200;
    res.status(statusCode).json(health);

  } catch (error) {
    logger.error('Health check failed:', error.message);
    res.status(500).json({
      status: 'unhealthy',
      error: error.message
    });
  }
});

// Service routes
app.use('/api/v1/traces', proxies.ingest);
app.use('/api/v1/metrics', proxies.ingest);
app.use('/api/v1/logs', proxies.ingest);
app.use('/api/v1/batch', proxies.ingest);

// Security analyzer proxy routes (extended with repo/zip/stream/rbac)
app.use('/api/v1/analyze',               proxies.security);
app.use('/api/v1/scan',                  proxies.security);
app.use('/api/v1/fix',                   proxies.security);
app.use('/api/v1/analyzers',             proxies.security);
app.use('/api/v1/rbac/access-review',    proxies.compliance);
app.use('/api/v1/compliance',            proxies.compliance);

app.use('/api/v1/metrics/:projectId',    proxies.observability);
app.use('/api/v1/logs/:projectId',       proxies.observability);
app.use('/api/v1/traces/:projectId',     proxies.observability);

app.use('/api/v1/rules',                 proxies.rules);
app.use('/api/v1/incidents',             proxies.rules);

app.use('/api/v1/notify',                proxies.notifier);
app.use('/api/v1/notifications',         proxies.notifier);
app.use('/api/v1/test',                  proxies.notifier);

// Chat / AI assistant (direct router — injects system prompt)
app.use('/api/v1/chat',                  makeChatRouter(logger));

// Policy service
app.use('/api/v1/policies',              proxies.policy);

// ── New routes wired from route modules ──────────────────────────────────────

app.use('/api/auth',            makeAuthRouter(dbManager, redisManager, emailService, logger));
app.use('/api/v1/users',        makeUsersRouter(dbManager, logger));
app.use('/api/v1/tenants',      makeTenantsRouter(dbManager, logger));
app.use('/api/v1/billing',      makeBillingRouter(dbManager, paypalService, logger));
app.use('/api/v1/admin',        makeAdminRouter(dbManager, logger));
app.use('/api/v1/dashboard',    makeAdminRouter(dbManager, logger));
app.use('/api/v1/audit-log',    makeAdminRouter(dbManager, logger));
app.use('/api/v1/flags',        makeAdminRouter(dbManager, logger));
app.use('/api/v1/support',      makeSupportRouter(dbManager, glpiService, emailService, logger));
app.use('/api/v1/sandbox',      makeSandboxRouter(dbManager, logger));
app.post('/api/v1/api-keys', async (req, res) => {
  try {
    const { projectId, name } = req.body;
    
    if (!projectId || !name) {
      return res.status(400).json({
        error: 'Bad Request',
        message: 'projectId and name are required'
      });
    }

    // Check if user has permission for this project
    if (req.user.projectId && req.user.projectId !== projectId) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Insufficient permissions'
      });
    }

    const apiKey = await authService.generateApiKey(projectId, name);
    res.status(201).json(apiKey);

  } catch (error) {
    logger.error('Failed to generate API key:', error.message);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to generate API key'
    });
  }
});

app.get('/api/v1/api-keys', async (req, res) => {
  try {
    const result = await dbManager.query(
      `SELECT id, name, project_id, created_at, last_used_at, active 
       FROM api_keys 
       WHERE project_id = $1 AND active = true
       ORDER BY created_at DESC`,
      [req.user.projectId]
    );

    res.json({
      success: true,
      count: result.rows.length,
      apiKeys: result.rows
    });

  } catch (error) {
    logger.error('Failed to get API keys:', error.message);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to retrieve API keys'
    });
  }
});

app.delete('/api/v1/api-keys/:apiKeyId', async (req, res) => {
  try {
    const { apiKeyId } = req.params;
    
    // Check if user owns this API key
    const result = await dbManager.query(
      `SELECT project_id FROM api_keys WHERE id = $1`,
      [apiKeyId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        error: 'Not Found',
        message: 'API key not found'
      });
    }

    if (req.user.projectId && req.user.projectId !== result.rows[0].project_id) {
      return res.status(403).json({
        error: 'Forbidden',
        message: 'Insufficient permissions'
      });
    }

    await authService.revokeApiKey(apiKeyId);
    res.json({ success: true });

  } catch (error) {
    logger.error('Failed to revoke API key:', error.message);
    res.status(500).json({
      error: 'Internal Server Error',
      message: 'Failed to revoke API key'
    });
  }
});

// User authentication is handled by the auth router above
// (legacy direct login route removed — use /api/auth/login via auth router)

// Error handling middleware
app.use((error, req, res, next) => {
  logger.error('Unhandled error:', {
    error: error.message,
    stack: error.stack,
    url: req.url,
    method: req.method,
    ip: req.ip,
    user: req.user?.id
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
let isReady = false;  // set true after server starts and DB/Redis connected

const gracefulShutdown = async (signal) => {
  logger.info(`${signal} received, starting graceful shutdown`);

  // If server hasn't started yet, skip shutdown to avoid closing DB pool before it's used
  if (!isReady && signal !== 'SIGTERM' && signal !== 'SIGINT') {
    logger.warn('Shutdown signal during startup — deferring to avoid race condition');
    setTimeout(() => gracefulShutdown(signal), 3000);
    return;
  }

  try {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
    await dbManager.close();
    await redisManager.close();
    sdk.shutdown().then(() => {}).catch(() => {});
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

    // Run DB migrations (creates tables + seeds data)
    await runMigrations(dbManager, logger);

    // Connect to Redis
    await redisManager.connect();
    
    // Start HTTP server
    server = app.listen(PORT, () => {
      isReady = true;
      logger.info(`API Gateway service started on port ${PORT}`);
      logger.info(`Health check available at: http://localhost:${PORT}/health`);
      logger.info(`API documentation available at: http://localhost:${PORT}/api/docs`);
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
