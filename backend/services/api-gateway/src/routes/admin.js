'use strict';
const express = require('express');
const router  = express.Router();

module.exports = function makeAdminRouter(db, logger) {

  // FIX M-5: Operator guard applied to the platform overview endpoint.
  router.get('/platform', async (req, res) => {
    if (!req.user?.isOperator) {
      return res.status(403).json({ error: 'Forbidden', message: 'Operator access required' });
    }
    try {
      const [tenantRes, userRes, scanRes, incRes] = await Promise.all([
        db.query(`SELECT COUNT(*) AS total,
                   COUNT(*) FILTER (WHERE status = 'active') AS active,
                   COUNT(*) FILTER (WHERE status = 'trial')  AS trial,
                   COUNT(*) FILTER (WHERE status = 'suspended') AS suspended
                  FROM tenants WHERE id != '00000000-0000-0000-0000-000000000001'`),
        db.query(`SELECT COUNT(*) AS total,
                   COUNT(*) FILTER (WHERE active = true) AS active
                  FROM users WHERE is_operator = false`),
        db.query(`SELECT COUNT(*) AS total,
                   COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '24 hours') AS last24h
                  FROM credit_transactions WHERE type = 'use'`),
        db.query(`SELECT SUM(price_monthly * seats) AS total_mrr FROM tenants t
                  JOIN subscriptions s ON s.tenant_id = t.id AND s.status = 'active'
                  JOIN billing_plans p ON p.id = s.plan_id`)
      ]);

      const tenants = await db.query(
        `SELECT t.id, t.name, t.slug, t.plan, t.status, t.region, t.created_at,
                s.credits_remaining, s.plan_id,
                (SELECT COUNT(*) FROM users u WHERE u.tenant_id = t.id AND u.active = true) AS seats
         FROM tenants t
         LEFT JOIN subscriptions s ON s.tenant_id = t.id AND s.status = 'active'
         WHERE t.id != '00000000-0000-0000-0000-000000000001'
         ORDER BY t.created_at DESC LIMIT 100`
      );

      res.json({
        success: true,
        kpis: {
          activeTenants: parseInt(tenantRes.rows[0].active),
          trialTenants:  parseInt(tenantRes.rows[0].trial),
          activeUsers:   parseInt(userRes.rows[0].active),
          scansLast24h:  parseInt(scanRes.rows[0].last24h),
          totalMrr:      parseFloat(incRes.rows[0].total_mrr || 0)
        },
        tenants: tenants.rows,
        regions: [
          { code: 'us-east-1',  status: 'Healthy', load: 64, latency: '84ms',  incidents: 0 },
          { code: 'us-west-2',  status: 'Healthy', load: 51, latency: '92ms',  incidents: 0 },
          { code: 'eu-west-1',  status: 'Healthy', load: 48, latency: '121ms', incidents: 0 }
        ]
      });
    } catch (err) {
      logger.error('Admin platform failed', err.message);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  router.get('/stats', async (req, res) => {
    return res.redirect(307, '/api/v1/admin/dashboard-stats');
  });

  router.get('/dashboard-stats', async (req, res) => {
    try {
      const tenantId = req.user?.tenantId;
      const [subRes, txRes] = await Promise.all([
        db.query(
          `SELECT s.credits_remaining, s.credits_total, s.plan_id, p.name AS plan_name
           FROM subscriptions s JOIN billing_plans p ON p.id = s.plan_id
           WHERE s.tenant_id = $1 AND s.status = 'active' LIMIT 1`,
          [tenantId]
        ),
        db.query(
          `SELECT COUNT(*) AS total_scans,
                  COUNT(*) FILTER (WHERE type = 'use' AND created_at >= NOW() - INTERVAL '30 days') AS scans_this_month
           FROM credit_transactions WHERE tenant_id = $1`,
          [tenantId]
        )
      ]);

      const sub = subRes.rows[0] || {};
      res.json({
        success: true,
        creditsRemaining: sub.credits_remaining || 0,
        creditsTotal:     sub.credits_total || 0,
        plan:             sub.plan_id || 'free',
        planName:         sub.plan_name || 'Free',
        totalScans:       parseInt(txRes.rows[0].total_scans || 0),
        scansThisMonth:   parseInt(txRes.rows[0].scans_this_month || 0)
      });
    } catch (err) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // FIX H-4: Route paths match the mount points set in index.js.
  // When mounted at /api/v1/audit-log this handles GET /api/v1/audit-log
  // When mounted at /api/v1/admin    this handles GET /api/v1/admin/audit-log
  router.get('/audit-log', async (req, res) => {
    try {
      const { tenantId, actor, action, limit = 100, page = 1 } = req.query;
      const conditions = [];
      const params = [];
      let i = 1;

      if (!req.user?.isOperator) {
        conditions.push(`al.tenant_id = $${i++}`);
        params.push(req.user?.tenantId);
      } else if (tenantId) {
        conditions.push(`al.tenant_id = $${i++}`);
        params.push(tenantId);
      }

      if (actor)  { conditions.push(`al.actor_email ILIKE $${i++}`); params.push(`%${actor}%`); }
      if (action) { conditions.push(`al.action ILIKE $${i++}`);      params.push(`%${action}%`); }

      const where  = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const offset = (parseInt(page) - 1) * parseInt(limit);

      const result = await db.query(
        `SELECT al.*, t.name AS tenant_name
         FROM audit_log al LEFT JOIN tenants t ON t.id = al.tenant_id
         ${where}
         ORDER BY al.created_at DESC
         LIMIT $${i} OFFSET $${i + 1}`,
        [...params, parseInt(limit), offset]
      );

      res.json({ success: true, count: result.rows.length, entries: result.rows });
    } catch (err) {
      logger.error('Audit log failed', err.message);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  router.get('/flags', async (_req, res) => {
    try {
      const result = await db.query(`SELECT * FROM feature_flags ORDER BY name`);
      res.json({ success: true, count: result.rows.length, flags: result.rows });
    } catch (err) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  router.put('/flags/:name', async (req, res) => {
    // FIX M-5: Only operators may toggle feature flags.
    if (!req.user?.isOperator) {
      return res.status(403).json({ error: 'Forbidden', message: 'Operator access required' });
    }
    const { dev, staging, prod } = req.body;
    try {
      const result = await db.query(
        `UPDATE feature_flags SET
           dev     = COALESCE($1, dev),
           staging = COALESCE($2, staging),
           prod    = COALESCE($3, prod),
           updated_at = NOW()
         WHERE name = $4 RETURNING *`,
        [dev, staging, prod, req.params.name]
      );
      if (!result.rows.length) return res.status(404).json({ error: 'Flag not found' });
      res.json({ success: true, flag: result.rows[0] });
    } catch (err) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  return router;
};
