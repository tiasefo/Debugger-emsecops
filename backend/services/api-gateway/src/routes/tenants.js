'use strict';
const express = require('express');
const { v4: uuidv4 } = require('uuid');
const router  = express.Router();

module.exports = function makeTenantsRouter(db, logger) {

  // FIX M-4: All tenant list/mutation routes guarded to operators only.

  // GET /api/v1/tenants
  router.get('/', async (req, res) => {
    if (!req.user?.isOperator) {
      return res.status(403).json({ error: 'Forbidden', message: 'Operator access required' });
    }
    try {
      const result = await db.query(
        `SELECT t.*, s.plan_id AS subscription_plan, s.credits_remaining, s.status AS subscription_status,
                (SELECT COUNT(*) FROM users u WHERE u.tenant_id = t.id AND u.active = true) AS user_count
         FROM tenants t
         LEFT JOIN subscriptions s ON s.tenant_id = t.id AND s.status = 'active'
         ORDER BY t.created_at DESC`
      );
      res.json({ success: true, count: result.rows.length, tenants: result.rows });
    } catch (err) {
      logger.error('GET tenants failed', err.message);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // GET /api/v1/tenants/:id
  router.get('/:id', async (req, res) => {
    // Non-operators may only view their own tenant.
    if (!req.user?.isOperator && req.params.id !== req.user?.tenantId) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    try {
      const result = await db.query(
        `SELECT t.*, s.plan_id, s.credits_remaining, s.credits_total, s.status AS subscription_status,
                s.current_period_end,
                (SELECT COUNT(*) FROM users u WHERE u.tenant_id = t.id AND u.active = true) AS user_count,
                (SELECT COUNT(*) FROM projects p WHERE p.tenant_id = t.id AND p.is_active = true) AS project_count
         FROM tenants t
         LEFT JOIN subscriptions s ON s.tenant_id = t.id AND s.status = 'active'
         WHERE t.id = $1`,
        [req.params.id]
      );
      if (!result.rows.length) return res.status(404).json({ error: 'Not Found' });
      res.json({ success: true, tenant: result.rows[0] });
    } catch (err) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // POST /api/v1/tenants — operator only
  router.post('/', async (req, res) => {
    if (!req.user?.isOperator) {
      return res.status(403).json({ error: 'Forbidden', message: 'Operator access required' });
    }
    const { name, plan = 'free', region = 'us-east-1' } = req.body;
    if (!name) return res.status(400).json({ error: 'Bad Request', message: 'name required' });

    try {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50) + '-' + uuidv4().slice(0, 6);

      const tenantRes = await db.query(
        `INSERT INTO tenants (name, slug, plan, region, status) VALUES ($1, $2, $3, $4, 'active') RETURNING *`,
        [name, slug, plan, region]
      );
      const tenant = tenantRes.rows[0];

      const planRes  = await db.query(`SELECT * FROM billing_plans WHERE id = $1`, [plan]);
      const planData = planRes.rows[0] || { monthly_credits: 300, id: 'free' };

      await db.query(
        `INSERT INTO subscriptions (tenant_id, plan_id, status, credits_remaining, credits_total, current_period_end)
         VALUES ($1, $2, 'active', $3, $3, NOW() + INTERVAL '1 month')`,
        [tenant.id, planData.id, planData.monthly_credits]
      );

      logger.info('Tenant created', { tenantId: tenant.id, by: req.user?.email });
      res.status(201).json({ success: true, tenant });
    } catch (err) {
      logger.error('Tenant create failed', err.message);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // PUT /api/v1/tenants/:id — operator only
  router.put('/:id', async (req, res) => {
    if (!req.user?.isOperator) {
      return res.status(403).json({ error: 'Forbidden', message: 'Operator access required' });
    }
    const { name, plan, status, region, seats } = req.body;
    try {
      const result = await db.query(
        `UPDATE tenants SET
           name   = COALESCE($1, name),
           plan   = COALESCE($2, plan),
           status = COALESCE($3, status),
           region = COALESCE($4, region),
           seats  = COALESCE($5, seats),
           updated_at = NOW()
         WHERE id = $6 RETURNING *`,
        [name, plan, status, region, seats, req.params.id]
      );
      if (!result.rows.length) return res.status(404).json({ error: 'Not Found' });
      res.json({ success: true, tenant: result.rows[0] });
    } catch (err) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // DELETE /api/v1/tenants/:id — operator only
  router.delete('/:id', async (req, res) => {
    if (!req.user?.isOperator) {
      return res.status(403).json({ error: 'Forbidden', message: 'Operator access required' });
    }
    try {
      await db.query(`UPDATE tenants SET status = 'suspended', updated_at = NOW() WHERE id = $1`, [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  return router;
};
