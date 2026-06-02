'use strict';
const express = require('express');
const bcrypt  = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const router  = express.Router();

module.exports = function makeUsersRouter(db, logger) {

  // GET /api/v1/users
  router.get('/', async (req, res) => {
    try {
      const { tenantId, role, search, page = 1, limit = 50 } = req.query;
      const conditions = [];
      const params = [];
      let i = 1;

      // Operators see all users; tenants see only their own
      if (!req.user?.isOperator) {
        conditions.push(`u.tenant_id = $${i++}`);
        params.push(req.user?.tenantId);
      } else if (tenantId) {
        conditions.push(`u.tenant_id = $${i++}`);
        params.push(tenantId);
      }

      if (role) { conditions.push(`u.role = $${i++}`); params.push(role); }
      if (search) {
        conditions.push(`(u.email ILIKE $${i} OR u.name ILIKE $${i})`);
        params.push(`%${search}%`); i++;
      }

      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const offset = (parseInt(page) - 1) * parseInt(limit);

      const result = await db.query(
        `SELECT u.id, u.email, u.name, u.role, u.active, u.last_login,
                u.tenant_id, u.is_operator, u.mfa_enabled, u.created_at,
                t.name AS tenant_name, t.plan AS tenant_plan
         FROM users u
         LEFT JOIN tenants t ON t.id = u.tenant_id
         ${where}
         ORDER BY u.created_at DESC
         LIMIT $${i} OFFSET $${i + 1}`,
        [...params, parseInt(limit), offset]
      );

      const countRes = await db.query(
        `SELECT COUNT(*) FROM users u ${where}`, params
      );

      res.json({
        success: true,
        count: result.rows.length,
        total: parseInt(countRes.rows[0].count),
        users: result.rows
      });
    } catch (err) {
      logger.error('GET users failed', err.message);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // GET /api/v1/users/:id
  router.get('/:id', async (req, res) => {
    try {
      const result = await db.query(
        `SELECT u.id, u.email, u.name, u.role, u.active, u.last_login,
                u.tenant_id, u.is_operator, u.mfa_enabled, u.created_at,
                t.name AS tenant_name, t.plan AS tenant_plan
         FROM users u LEFT JOIN tenants t ON t.id = u.tenant_id
         WHERE u.id = $1`,
        [req.params.id]
      );
      if (!result.rows.length) return res.status(404).json({ error: 'Not Found' });
      res.json({ success: true, user: result.rows[0] });
    } catch (err) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // POST /api/v1/users (operator or tenant-admin creates a user)
  router.post('/', async (req, res) => {
    const { email, name, role = 'user', password, tenantId } = req.body;
    if (!email || !name) return res.status(400).json({ error: 'Bad Request', message: 'email and name required' });

    try {
      const existing = await db.query('SELECT id FROM users WHERE email = $1', [email]);
      if (existing.rows.length) return res.status(409).json({ error: 'Conflict', message: 'Email already exists' });

      const pwd = password || uuidv4().slice(0, 12);
      const hash = await bcrypt.hash(pwd, 12);
      const tid = req.user?.isOperator ? (tenantId || req.user.tenantId) : req.user?.tenantId;

      const result = await db.query(
        `INSERT INTO users (email, password_hash, name, role, tenant_id) VALUES ($1, $2, $3, $4, $5) RETURNING id, email, name, role, tenant_id`,
        [email, hash, name, role, tid]
      );

      logger.info('User created', { userId: result.rows[0].id, by: req.user?.email });
      res.status(201).json({ success: true, user: result.rows[0], tempPassword: password ? undefined : pwd });
    } catch (err) {
      logger.error('User create failed', err.message);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // PUT /api/v1/users/:id
  router.put('/:id', async (req, res) => {
    const { name, role, active } = req.body;
    try {
      const result = await db.query(
        `UPDATE users SET
           name = COALESCE($1, name),
           role = COALESCE($2, role),
           active = COALESCE($3, active),
           updated_at = NOW()
         WHERE id = $4 RETURNING id, email, name, role, active`,
        [name, role, active, req.params.id]
      );
      if (!result.rows.length) return res.status(404).json({ error: 'Not Found' });
      res.json({ success: true, user: result.rows[0] });
    } catch (err) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // DELETE /api/v1/users/:id
  router.delete('/:id', async (req, res) => {
    try {
      await db.query(`UPDATE users SET active = false WHERE id = $1`, [req.params.id]);
      res.json({ success: true });
    } catch (err) {
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  return router;
};
