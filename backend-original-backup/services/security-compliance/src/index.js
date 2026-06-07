'use strict';

const express = require('express');
const cors    = require('cors');
const { Pool } = require('pg');

const AuditLogger       = require('./audit/audit-logger');
const EncryptionManager = require('./encryption/encryption-manager');
const IncidentResponse  = require('./incident/incident-response');
const SecurityMonitoring = require('./monitoring/security-monitoring');
const SecurityPolicies  = require('./policies/security-policies');
const RBACManager       = require('./rbac/rbac-manager');
const ComplianceReporting = require('./reporting/compliance-reporting');
const VulnerabilityManager = require('./vulnerability/vulnerability-manager');

const app  = express();
const PORT = process.env.PORT || 3005;

// FIX M-16: Restrict CORS to known origins instead of wildcard.
const allowedOrigins = process.env.ALLOWED_ORIGINS
  ? process.env.ALLOWED_ORIGINS.split(',').map(o => o.trim())
  : ['http://localhost:3000', 'http://localhost:4000', 'http://localhost:5173'];

app.use(cors({
  origin: allowedOrigins,
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-API-Key', 'X-Internal-Token']
}));

app.use(express.json({ limit: '10mb' }));

// FIX M-15: All other services use DATABASE_URL. Honour that here too,
// with separate-variable fallback for backward compatibility.
const db = new Pool(
  process.env.DATABASE_URL
    ? {
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : false
      }
    : {
        host:     process.env.DB_HOST     || 'postgres',
        port:     process.env.DB_PORT     || 5432,
        database: process.env.DB_NAME     || 'devsecops',
        user:     process.env.DB_USER     || 'devsecops',
        password: process.env.DB_PASSWORD
      }
);

// FIX C-7: Internal service auth middleware.
// The gateway and other services must send the X-Internal-Token header.
// Set INTERNAL_SERVICE_TOKEN to a shared secret in all service environments.
const requireInternalAuth = (req, res, next) => {
  const token = req.headers['x-internal-token'];
  const expected = process.env.INTERNAL_SERVICE_TOKEN;
  if (!expected) {
    // Token not configured — fail closed in production, warn and pass in dev.
    if (process.env.NODE_ENV === 'production') {
      return res.status(503).json({ error: 'Service misconfigured: INTERNAL_SERVICE_TOKEN not set' });
    }
    console.warn('[security-compliance] INTERNAL_SERVICE_TOKEN not set — auth skipped (dev mode)');
    return next();
  }
  if (!token || token !== expected) {
    return res.status(401).json({ error: 'Unauthorized', message: 'Valid internal token required' });
  }
  next();
};

// ── Health (no auth — used by Kubernetes probes) ──────────────
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'security-compliance', version: '1.0.0' });
});

// All data endpoints require internal auth.
app.use(requireInternalAuth);

// ── Audit ─────────────────────────────────────────────────────
app.post('/api/audit/log', async (req, res) => {
  try {
    const entry = await AuditLogger.logEvent(req.body.eventType || 'audit', req.body);
    res.json({ success: true, entry });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/audit/logs', async (req, res) => {
  try {
    const logs = await AuditLogger.searchAuditLogs(req.query);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Compliance Reporting ─────────────────────────────────────
app.get('/api/report/:framework', async (req, res) => {
  try {
    const frameworkMap = {
      'SOC2':    'soc2-type2-annual',
      'ISO27001': 'iso27001-annual',
      'GDPR':    'gdpr-accountability-report',
      'HIPAA':   'hipaa-security-assessment',
      'PCI-DSS': 'pci-dss-roc'
    };
    const templateId = frameworkMap[req.params.framework.toUpperCase()] || req.params.framework;
    const report = await ComplianceReporting.generateReport(templateId, req.query);
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Vulnerability ─────────────────────────────────────────────
app.get('/api/vulnerabilities', async (req, res) => {
  try {
    const vulns = VulnerabilityManager.getAllVulnerabilities();
    res.json({ count: vulns.length, vulnerabilities: vulns });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── RBAC ──────────────────────────────────────────────────────
app.post('/api/rbac/check', async (req, res) => {
  try {
    const { userId, permission, resourceId } = req.body;
    const allowed = await RBACManager.checkPermission(userId, permission, resourceId);
    res.json({ allowed });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Incident ──────────────────────────────────────────────────
app.post('/api/incidents', async (req, res) => {
  try {
    const incident = await IncidentResponse.createIncident(req.body);
    res.status(201).json(incident);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Security Compliance service running on http://0.0.0.0:${PORT}`);
});

module.exports = app;
