'use strict';
const express  = require('express');
const bcrypt   = require('bcryptjs');
const jwt      = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const router   = express.Router();

module.exports = function makeAuthRouter(db, redis, email, logger) {

  // ── POST /api/auth/register ─────────────────────────────────────────────────
  router.post('/register', async (req, res) => {
    const { email: userEmail, password, name, plan = 'free' } = req.body;
    if (!userEmail || !password || !name) {
      return res.status(400).json({ error: 'Bad Request', message: 'email, password and name are required' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Bad Request', message: 'Password must be at least 8 characters' });
    }

    try {
      // Check duplicate
      const existing = await db.query('SELECT id FROM users WHERE email = $1', [userEmail]);
      if (existing.rows.length > 0) {
        return res.status(409).json({ error: 'Conflict', message: 'Email already registered' });
      }

      // Create tenant slug from name
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50) + '-' + uuidv4().slice(0, 6);

      // Create tenant
      const tenantRes = await db.query(
        `INSERT INTO tenants (name, slug, plan, status) VALUES ($1, $2, $3, 'active') RETURNING id`,
        [name + "'s Organization", slug, plan]
      );
      const tenantId = tenantRes.rows[0].id;

      // Fetch plan details
      const planRes = await db.query(`SELECT * FROM billing_plans WHERE id = $1`, [plan]);
      const planData = planRes.rows[0] || { monthly_credits: 300, id: 'free' };

      // Create subscription
      const subRes = await db.query(
        `INSERT INTO subscriptions (tenant_id, plan_id, status, credits_remaining, credits_total, current_period_end)
         VALUES ($1, $2, 'active', $3, $3, NOW() + INTERVAL '1 month') RETURNING id`,
        [tenantId, planData.id, planData.monthly_credits]
      );

      // Hash password
      const hash = await bcrypt.hash(password, 12);

      // Create user
      const userRes = await db.query(
        `INSERT INTO users (email, password_hash, name, role, permissions, tenant_id, active, is_operator)
         VALUES ($1, $2, $3, 'admin', '["*"]', $4, true, false) RETURNING id, email, name, role`,
        [userEmail, hash, name, tenantId]
      );
      const user = userRes.rows[0];

      // Log audit
      await db.query(
        `INSERT INTO audit_log (tenant_id, actor_email, action, resource_type, resource_id, details)
         VALUES ($1, $2, 'user.register', 'user', $3, $4)`,
        [tenantId, userEmail, user.id, JSON.stringify({ plan, tenantId })]
      ).catch(() => {});

      // Send welcome email (non-blocking)
      email.sendWelcome({ name, email: userEmail, plan: planData.id }).catch(() => {});

      const token = jwt.sign(
        { id: user.id, email: user.email, role: user.role, tenantId, subscriptionPlan: planData.id },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRY || '12h' }
      );

      logger.info('User registered', { userId: user.id, tenantId, plan });

      res.status(201).json({
        success: true,
        token,
        user: { id: user.id, email: user.email, name: user.name, role: user.role, tenantId },
        tenant: { id: tenantId, plan: planData.id },
        subscription: { id: subRes.rows[0].id, creditsRemaining: planData.monthly_credits }
      });

    } catch (err) {
      logger.error('Registration failed', err.message);
      res.status(500).json({ error: 'Internal Server Error', message: 'Registration failed' });
    }
  });

  // ── POST /api/auth/login ────────────────────────────────────────────────────
  router.post('/login', async (req, res) => {
    const { email: userEmail, password } = req.body;
    if (!userEmail || !password) {
      return res.status(400).json({ error: 'Bad Request', message: 'Email and password are required' });
    }
    try {
      const result = await db.query(
        `SELECT u.id, u.email, u.password_hash, u.name, u.role, u.permissions,
                u.tenant_id, u.active, u.is_operator,
                s.plan_id, s.credits_remaining, s.id AS subscription_id
         FROM users u
         LEFT JOIN subscriptions s ON s.tenant_id = u.tenant_id AND s.status = 'active'
         WHERE u.email = $1 AND u.active = true
         LIMIT 1`,
        [userEmail]
      );

      if (result.rows.length === 0) {
        return res.status(401).json({ error: 'Unauthorized', message: 'Invalid credentials' });
      }

      const user = result.rows[0];
      const valid = await bcrypt.compare(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Unauthorized', message: 'Invalid credentials' });
      }

      // Update last login
      await db.query(`UPDATE users SET last_login = NOW() WHERE id = $1`, [user.id]).catch(() => {});

      // Audit log
      await db.query(
        `INSERT INTO audit_log (tenant_id, actor_id, actor_email, action, resource_type, resource_id)
         VALUES ($1, $2, $3, 'user.login', 'user', $2)`,
        [user.tenant_id, user.id, user.email]
      ).catch(() => {});

      const token = jwt.sign(
        {
          id: user.id,
          email: user.email,
          role: user.role,
          tenantId: user.tenant_id,
          isOperator: user.is_operator,
          subscriptionPlan: user.plan_id || 'free',
          creditsRemaining: user.credits_remaining || 0
        },
        process.env.JWT_SECRET,
        { expiresIn: process.env.JWT_EXPIRY || '12h' }
      );

      // Cache session in Redis (12h TTL)
      await redis.set(`session:${user.id}`, {
        id: user.id, email: user.email, role: user.role,
        tenantId: user.tenant_id, isOperator: user.is_operator
      }, 43200).catch(() => {});

      logger.info('User logged in', { userId: user.id, email: userEmail });

      res.json({
        success: true,
        token,
        user: {
          id: user.id, email: user.email, name: user.name,
          role: user.role, tenantId: user.tenant_id,
          isOperator: user.is_operator,
          subscriptionPlan: user.plan_id || 'free',
          creditsRemaining: user.credits_remaining || 0
        }
      });

    } catch (err) {
      logger.error('Login failed', err.message);
      res.status(500).json({ error: 'Internal Server Error', message: 'Login failed' });
    }
  });

  // ── POST /api/auth/logout ───────────────────────────────────────────────────
  router.post('/logout', async (req, res) => {
    const authHeader = req.headers.authorization;
    if (authHeader?.startsWith('Bearer ')) {
      const token = authHeader.slice(7);
      try {
        const decoded = jwt.decode(token);
        if (decoded?.id) {
          await redis.del(`session:${decoded.id}`).catch(() => {});
        }
      } catch (_) {}
    }
    res.json({ success: true });
  });

  return router;
};
