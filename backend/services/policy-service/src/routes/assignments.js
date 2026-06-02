/**
 * Policy Assignments
 * Bind a policy definition OR initiative to a scope (platform | tenant | project | environment)
 *
 * GET    /v1/assignments               — list (filtered by tenant + scope)
 * GET    /v1/assignments/:id           — single
 * POST   /v1/assignments               — create
 * PATCH  /v1/assignments/:id           — change enforcement_mode or parameters
 * DELETE /v1/assignments/:id           — delete
 */
const express = require('express');
const Joi = require('joi');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

const assignSchema = Joi.object({
  scope_type: Joi.string().valid('platform', 'tenant', 'project', 'environment').required(),
  scope_id: Joi.string().max(100).required(),
  policy_definition_id: Joi.string().optional(),
  policy_initiative_id: Joi.string().optional(),
  parameters: Joi.object().default({}),
  enforcement_mode: Joi.string().valid('Default', 'DoNotEnforce').default('Default'),
}).or('policy_definition_id', 'policy_initiative_id');

const patchSchema = Joi.object({
  enforcement_mode: Joi.string().valid('Default', 'DoNotEnforce'),
  parameters: Joi.object(),
});

module.exports = (pool, logger) => {
  // ── List ──────────────────────────────────────────────────────────────────
  router.get('/', async (req, res) => {
    try {
      const tenantId = req.headers['x-tenant-id'] || req.query.tenant_id;
      if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });

      const { scope_type, scope_id } = req.query;
      let where = 'WHERE a.tenant_id = $1';
      const params = [tenantId];
      let idx = 2;

      if (scope_type) { where += ` AND a.scope_type = $${idx++}`; params.push(scope_type); }
      if (scope_id)   { where += ` AND a.scope_id = $${idx++}`; params.push(scope_id); }

      const result = await pool.query(
        `SELECT a.*,
                d.name  AS definition_name,  d.rule_id, d.effect, d.severity,
                i.name  AS initiative_name,  i.category AS initiative_category
         FROM policy_assignments a
         LEFT JOIN policy_definitions  d ON d.id = a.policy_definition_id
         LEFT JOIN policy_initiatives  i ON i.id = a.policy_initiative_id
         ${where}
         ORDER BY a.assigned_at DESC`,
        params
      );
      res.json({ data: result.rows, total: result.rowCount });
    } catch (err) {
      logger.error('GET /assignments error:', err.message);
      res.status(500).json({ error: 'Failed to fetch assignments' });
    }
  });

  // ── Single ────────────────────────────────────────────────────────────────
  router.get('/:id', async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT a.*,
                d.name AS definition_name, d.rule_id, d.effect, d.severity, d.rule_logic, d.remediation,
                i.name AS initiative_name
         FROM policy_assignments a
         LEFT JOIN policy_definitions d ON d.id = a.policy_definition_id
         LEFT JOIN policy_initiatives i ON i.id = a.policy_initiative_id
         WHERE a.id = $1`,
        [req.params.id]
      );
      if (result.rowCount === 0) return res.status(404).json({ error: 'Assignment not found' });
      res.json(result.rows[0]);
    } catch (err) {
      logger.error('GET /assignments/:id error:', err.message);
      res.status(500).json({ error: 'Failed to fetch assignment' });
    }
  });

  // ── Create ────────────────────────────────────────────────────────────────
  router.post('/', async (req, res) => {
    const tenantId = req.headers['x-tenant-id'];
    if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });

    const { error, value } = assignSchema.validate(req.body);
    if (error) return res.status(422).json({ error: error.details[0].message });

    try {
      // Validate referenced definition/initiative exists
      if (value.policy_definition_id) {
        const check = await pool.query(`SELECT id FROM policy_definitions WHERE id=$1`, [value.policy_definition_id]);
        if (check.rowCount === 0) return res.status(404).json({ error: 'Policy definition not found' });
      }
      if (value.policy_initiative_id) {
        const check = await pool.query(`SELECT id FROM policy_initiatives WHERE id=$1`, [value.policy_initiative_id]);
        if (check.rowCount === 0) return res.status(404).json({ error: 'Policy initiative not found' });
      }

      const result = await pool.query(
        `INSERT INTO policy_assignments
           (id, tenant_id, scope_type, scope_id, policy_definition_id, policy_initiative_id,
            parameters, enforcement_mode, assigned_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
        [
          `pa-${uuidv4().substring(0, 8)}`,
          tenantId,
          value.scope_type,
          value.scope_id,
          value.policy_definition_id || null,
          value.policy_initiative_id || null,
          JSON.stringify(value.parameters),
          value.enforcement_mode,
          req.headers['x-user-id'] || null,
        ]
      );
      res.status(201).json(result.rows[0]);
    } catch (err) {
      logger.error('POST /assignments error:', err.message);
      res.status(500).json({ error: 'Failed to create assignment' });
    }
  });

  // ── Patch ─────────────────────────────────────────────────────────────────
  router.patch('/:id', async (req, res) => {
    const tenantId = req.headers['x-tenant-id'];
    if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });

    const { error, value } = patchSchema.validate(req.body);
    if (error) return res.status(422).json({ error: error.details[0].message });

    const sets = [];
    const params = [];
    let idx = 1;

    if (value.enforcement_mode) { sets.push(`enforcement_mode = $${idx++}`); params.push(value.enforcement_mode); }
    if (value.parameters)       { sets.push(`parameters = $${idx++}`);       params.push(JSON.stringify(value.parameters)); }
    if (sets.length === 0) return res.status(400).json({ error: 'Nothing to update' });

    params.push(req.params.id, tenantId);

    try {
      const result = await pool.query(
        `UPDATE policy_assignments SET ${sets.join(', ')} WHERE id=$${idx++} AND tenant_id=$${idx} RETURNING *`,
        params
      );
      if (result.rowCount === 0) return res.status(404).json({ error: 'Assignment not found or not owned by tenant' });
      res.json(result.rows[0]);
    } catch (err) {
      logger.error('PATCH /assignments/:id error:', err.message);
      res.status(500).json({ error: 'Failed to update assignment' });
    }
  });

  // ── Delete ────────────────────────────────────────────────────────────────
  router.delete('/:id', async (req, res) => {
    const tenantId = req.headers['x-tenant-id'];
    if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });
    try {
      const result = await pool.query(
        `DELETE FROM policy_assignments WHERE id=$1 AND tenant_id=$2`, [req.params.id, tenantId]
      );
      if (result.rowCount === 0) return res.status(404).json({ error: 'Assignment not found' });
      res.status(204).end();
    } catch (err) {
      logger.error('DELETE /assignments/:id error:', err.message);
      res.status(500).json({ error: 'Failed to delete assignment' });
    }
  });

  return router;
};
