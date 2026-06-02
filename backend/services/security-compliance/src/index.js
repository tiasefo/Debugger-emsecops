'use strict';

const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const AuditLogger = require('./audit/audit-logger');
const EncryptionManager = require('./encryption/encryption-manager');
const IncidentResponse = require('./incident/incident-response');
const SecurityMonitoring = require('./monitoring/security-monitoring');
const SecurityPolicies = require('./policies/security-policies');
const RBACManager = require('./rbac/rbac-manager');
const ComplianceReporting = require('./reporting/compliance-reporting');
const VulnerabilityManager = require('./vulnerability/vulnerability-manager');

const app = express();
const PORT = process.env.PORT || 3005;

app.use(cors());
app.use(express.json({ limit: '10mb' }));

const db = new Pool({
  host: process.env.DB_HOST || 'postgres-service',
  port: process.env.DB_PORT || 5432,
  database: process.env.DB_NAME || 'sentinel',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
});

// ── Health ────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'security-compliance', version: '1.0.0' });
});

// ── Audit ─────────────────────────────────────────────────
app.post('/api/audit/log', async (req, res) => {
  try {
    const logger = new AuditLogger(db);
    const entry = await logger.log(req.body);
    res.json({ success: true, entry });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/audit/logs', async (req, res) => {
  try {
    const logger = new AuditLogger(db);
    const logs = await logger.query(req.query);
    res.json(logs);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Compliance Reporting ─────────────────────────────────
app.get('/api/compliance/report/:framework', async (req, res) => {
  try {
    const reporter = new ComplianceReporting(db);
    const report = await reporter.generate(req.params.framework, req.query);
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Vulnerability ─────────────────────────────────────────
app.get('/api/vulnerabilities', async (req, res) => {
  try {
    const vm = new VulnerabilityManager(db);
    const vulns = await vm.list(req.query);
    res.json(vulns);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── RBAC ──────────────────────────────────────────────────
app.post('/api/rbac/check', async (req, res) => {
  try {
    const rbac = new RBACManager(db);
    const allowed = await rbac.check(req.body);
    res.json({ allowed });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ── Incident ──────────────────────────────────────────────
app.post('/api/incidents', async (req, res) => {
  try {
    const ir = new IncidentResponse(db);
    const incident = await ir.create(req.body);
    res.status(201).json(incident);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Security Compliance service running on http://0.0.0.0:${PORT}`);
});

module.exports = app;
