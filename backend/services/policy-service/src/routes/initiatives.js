/**
 * GET  /v1/initiatives           — list
 * GET  /v1/initiatives/:id       — single (with member definitions)
 * POST /v1/initiatives           — create
 * PUT  /v1/initiatives/:id       — update
 * DELETE /v1/initiatives/:id     — delete (not built-ins)
 * POST /v1/initiatives/:id/fork  — fork built-in
 * POST /v1/initiatives/:id/policies        — add definition to initiative
 * DELETE /v1/initiatives/:id/policies/:pid — remove definition
 */
const express = require('express');
const Joi = require('joi');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

const initiativeSchema = Joi.object({
  name: Joi.string().max(255).required(),
  category: Joi.string().max(100).required(),
  description: Joi.string().optional(),
  policy_definition_ids: Joi.array().items(Joi.string()).default([]),
});

module.exports = (pool, logger) => {
  // ── List ──────────────────────────────────────────────────────────────────
  router.get('/', async (req, res) => {
    try {
      const tenantId = req.headers['x-tenant-id'] || req.query.tenant_id;
      const { category, q } = req.query;

      let where = 'WHERE (i.tenant_id IS NULL OR i.tenant_id = $1)';
      const params = [tenantId || null];
      let idx = 2;

      if (category) { where += ` AND i.category ILIKE $${idx++}`; params.push(`%${category}%`); }
      if (q)        { where += ` AND (i.name ILIKE $${idx} OR i.description ILIKE $${idx})`; params.push(`%${q}%`); idx++; }

      const result = await pool.query(
        `SELECT i.*,
                COUNT(ip.id)::int AS policy_count
         FROM policy_initiatives i
         LEFT JOIN initiative_policies ip ON ip.initiative_id = i.id
         ${where}
         GROUP BY i.id
         ORDER BY i.is_builtin DESC, i.category, i.name`,
        params
      );
      res.json({ data: result.rows, total: result.rowCount });
    } catch (err) {
      logger.error('GET /initiatives error:', err.message);
      res.status(500).json({ error: 'Failed to fetch initiatives' });
    }
  });

  // ── Single with members ───────────────────────────────────────────────────
  router.get('/:id', async (req, res) => {
    try {
      const ini = await pool.query(`SELECT * FROM policy_initiatives WHERE id=$1`, [req.params.id]);
      if (ini.rowCount === 0) return res.status(404).json({ error: 'Initiative not found' });

      const members = await pool.query(
        `SELECT d.*, ip.parameter_overrides
         FROM initiative_policies ip
         JOIN policy_definitions d ON d.id = ip.policy_definition_id
         WHERE ip.initiative_id = $1
         ORDER BY d.category, d.name`,
        [req.params.id]
      );

      res.json({ ...ini.rows[0], policies: members.rows });
    } catch (err) {
      logger.error('GET /initiatives/:id error:', err.message);
      res.status(500).json({ error: 'Failed to fetch initiative' });
    }
  });

  // ── Create ────────────────────────────────────────────────────────────────
  router.post('/', async (req, res) => {
    const tenantId = req.headers['x-tenant-id'];
    if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });
    const { error, value } = initiativeSchema.validate(req.body);
    if (error) return res.status(422).json({ error: error.details[0].message });

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const iniId = `ini-${uuidv4().substring(0, 8)}`;
      const result = await client.query(
        `INSERT INTO policy_initiatives (id, tenant_id, name, category, description, is_builtin)
         VALUES ($1,$2,$3,$4,$5,false) RETURNING *`,
        [iniId, tenantId, value.name, value.category, value.description || null]
      );
      for (const defId of value.policy_definition_ids) {
        await client.query(
          `INSERT INTO initiative_policies (initiative_id, policy_definition_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
          [iniId, defId]
        );
      }
      await client.query('COMMIT');
      res.status(201).json(result.rows[0]);
    } catch (err) {
      await client.query('ROLLBACK');
      logger.error('POST /initiatives error:', err.message);
      res.status(500).json({ error: 'Failed to create initiative' });
    } finally { client.release(); }
  });

  // ── Update ────────────────────────────────────────────────────────────────
  router.put('/:id', async (req, res) => {
    const tenantId = req.headers['x-tenant-id'];
    if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });
    const { error, value } = initiativeSchema.validate(req.body);
    if (error) return res.status(422).json({ error: error.details[0].message });

    try {
      const result = await pool.query(
        `UPDATE policy_initiatives SET name=$1, category=$2, description=$3, updated_at=NOW()
         WHERE id=$4 AND tenant_id=$5 AND is_builtin=false RETURNING *`,
        [value.name, value.category, value.description || null, req.params.id, tenantId]
      );
      if (result.rowCount === 0)
        return res.status(404).json({ error: 'Initiative not found or is built-in (use /fork)' });
      res.json(result.rows[0]);
    } catch (err) {
      logger.error('PUT /initiatives/:id error:', err.message);
      res.status(500).json({ error: 'Failed to update initiative' });
    }
  });

  // ── Delete ────────────────────────────────────────────────────────────────
  router.delete('/:id', async (req, res) => {
    const tenantId = req.headers['x-tenant-id'];
    if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });
    try {
      const result = await pool.query(
        `DELETE FROM policy_initiatives WHERE id=$1 AND tenant_id=$2 AND is_builtin=false`,
        [req.params.id, tenantId]
      );
      if (result.rowCount === 0)
        return res.status(404).json({ error: 'Initiative not found or is a built-in' });
      res.status(204).end();
    } catch (err) {
      logger.error('DELETE /initiatives/:id error:', err.message);
      res.status(500).json({ error: 'Failed to delete initiative' });
    }
  });

  // ── Fork built-in ─────────────────────────────────────────────────────────
  router.post('/:id/fork', async (req, res) => {
    const tenantId = req.headers['x-tenant-id'];
    if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });

    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const src = await client.query(`SELECT * FROM policy_initiatives WHERE id=$1`, [req.params.id]);
      if (src.rowCount === 0) return res.status(404).json({ error: 'Source initiative not found' });
      const s = src.rows[0];
      const overrides = req.body || {};
      const newId = `ini-${uuidv4().substring(0, 8)}`;

      const result = await client.query(
        `INSERT INTO policy_initiatives
           (id, tenant_id, forked_from, name, category, description, is_builtin, version)
         VALUES ($1,$2,$3,$4,$5,$6,false,$7) RETURNING *`,
        [newId, tenantId, s.id,
         overrides.name || `${s.name} (fork)`,
         overrides.category || s.category,
         overrides.description || s.description,
         s.version]
      );

      // Copy membership
      const members = await client.query(
        `SELECT policy_definition_id, parameter_overrides FROM initiative_policies WHERE initiative_id=$1`,
        [s.id]
      );
      for (const m of members.rows) {
        await client.query(
          `INSERT INTO initiative_policies (initiative_id, policy_definition_id, parameter_overrides)
           VALUES ($1,$2,$3) ON CONFLICT DO NOTHING`,
          [newId, m.policy_definition_id, m.parameter_overrides]
        );
      }

      await client.query('COMMIT');
      res.status(201).json({ ...result.rows[0], policy_count: members.rowCount });
    } catch (err) {
      await client.query('ROLLBACK');
      logger.error('POST /initiatives/:id/fork error:', err.message);
      res.status(500).json({ error: 'Failed to fork initiative' });
    } finally { client.release(); }
  });

  // ── Add policy to initiative ───────────────────────────────────────────────
  router.post('/:id/policies', async (req, res) => {
    const tenantId = req.headers['x-tenant-id'];
    if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });
    const { policy_definition_id, parameter_overrides } = req.body;
    if (!policy_definition_id) return res.status(400).json({ error: 'policy_definition_id required' });

    try {
      // Verify tenant owns the initiative
      const check = await pool.query(
        `SELECT id FROM policy_initiatives WHERE id=$1 AND tenant_id=$2`, [req.params.id, tenantId]
      );
      if (check.rowCount === 0) return res.status(403).json({ error: 'Initiative not owned by tenant' });

      await pool.query(
        `INSERT INTO initiative_policies (initiative_id, policy_definition_id, parameter_overrides)
         VALUES ($1,$2,$3) ON CONFLICT (initiative_id, policy_definition_id)
         DO UPDATE SET parameter_overrides = EXCLUDED.parameter_overrides`,
        [req.params.id, policy_definition_id, JSON.stringify(parameter_overrides || {})]
      );
      res.status(201).json({ message: 'Policy added to initiative' });
    } catch (err) {
      logger.error('POST /initiatives/:id/policies error:', err.message);
      res.status(500).json({ error: 'Failed to add policy' });
    }
  });

  // ── Remove policy from initiative ─────────────────────────────────────────
  router.delete('/:id/policies/:pid', async (req, res) => {
    const tenantId = req.headers['x-tenant-id'];
    if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });
    try {
      const check = await pool.query(
        `SELECT id FROM policy_initiatives WHERE id=$1 AND tenant_id=$2`, [req.params.id, tenantId]
      );
      if (check.rowCount === 0) return res.status(403).json({ error: 'Initiative not owned by tenant' });

      await pool.query(
        `DELETE FROM initiative_policies WHERE initiative_id=$1 AND policy_definition_id=$2`,
        [req.params.id, req.params.pid]
      );
      res.status(204).end();
    } catch (err) {
      logger.error('DELETE /initiatives/:id/policies/:pid error:', err.message);
      res.status(500).json({ error: 'Failed to remove policy' });
    }
  });

  return router;
};
