'use strict';
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const router  = express.Router();

module.exports = function makeSandboxRouter(db, logger) {

  // GET /api/v1/sandbox/info
  router.get('/info', (_req, res) => {
    res.json({
      success: true,
      environment: 'sandbox',
      description: 'Use sandbox API keys (prefix: dss_sb_) to test the Sentinel API without consuming production credits.',
      apiBase: process.env.APP_URL || 'http://localhost:4000',
      limits: {
        creditsPerMonth: 500,
        maxScansPerDay: 10,
        maxFileSize: '5MB',
        supportedScanTypes: ['sast', 'secrets'],
        note: 'Sandbox scans return real results on your code but use isolated credit quota.'
      },
      quickstart: {
        step1: 'Create a sandbox API key below',
        step2: 'Add header: X-API-Key: <your-sandbox-key>',
        step3: 'POST /api/v1/analyze/files — upload files for scanning',
        step4: 'GET /api/v1/scan/:scanId — retrieve results'
      },
      sampleRequest: {
        method: 'POST',
        url: '/api/v1/analyze/files',
        headers: { 'X-API-Key': 'dss_sb_your_key_here' },
        body: 'multipart/form-data with files[]'
      }
    });
  });

  // GET /api/v1/sandbox/keys
  router.get('/keys', async (req, res) => {
    try {
      const result = await db.query(
        `SELECT id, name, environment, active, created_at, last_used_at
         FROM api_keys WHERE tenant_id = $1 AND environment = 'sandbox' AND active = true ORDER BY created_at DESC`,
        [req.user.tenantId]
      );
      res.json({ success: true, count: result.rows.length, keys: result.rows });
    } catch (err) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // POST /api/v1/sandbox/keys
  router.post('/keys', async (req, res) => {
    const { name = 'Sandbox Key' } = req.body;
    try {
      const keyValue = `dss_sb_${uuidv4().replace(/-/g, '')}`;
      const bcrypt   = require('bcryptjs');
      const hashed   = await bcrypt.hash(keyValue, 10);

      const result = await db.query(
        `INSERT INTO api_keys (name, tenant_id, hashed_key, environment, permissions, rate_limit)
         VALUES ($1, $2, $3, 'sandbox', '{"scan": true}', 100) RETURNING id, name, environment, created_at`,
        [name, req.user.tenantId, hashed]
      );

      logger.info('Sandbox key created', { tenantId: req.user.tenantId, name });
      res.status(201).json({
        success: true,
        key: result.rows[0],
        apiKey: keyValue,
        warning: 'Store this key safely — it will not be shown again.'
      });
    } catch (err) {
      logger.error('Sandbox key creation failed', err.message);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // DELETE /api/v1/sandbox/keys/:id
  router.delete('/keys/:id', async (req, res) => {
    try {
      await db.query(
        `UPDATE api_keys SET active = false, revoked_at = NOW() WHERE id = $1 AND tenant_id = $2 AND environment = 'sandbox'`,
        [req.params.id, req.user.tenantId]
      );
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // GET /api/v1/sandbox/credits
  router.get('/credits', async (req, res) => {
    try {
      const result = await db.query(
        `SELECT SUM(amount) AS balance FROM credit_transactions
         WHERE tenant_id = $1 AND description LIKE '%sandbox%'`,
        [req.user.tenantId]
      );
      const balance = parseInt(result.rows[0].balance || 500);
      res.json({ success: true, sandboxCredits: Math.max(0, balance), monthlyAllocation: 500 });
    } catch (err) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  return router;
};
