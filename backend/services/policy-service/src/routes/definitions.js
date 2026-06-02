/**
 * GET  /v1/definitions          — list (optionally filter by tenant + built-ins)
 * GET  /v1/definitions/:id      — single definition
 * POST /v1/definitions          — create custom definition (tenant-scoped)
 * PUT  /v1/definitions/:id      — update custom definition
 * DELETE /v1/definitions/:id    — delete custom definition (not built-ins)
 * POST /v1/definitions/:id/fork — fork a built-in into a tenant-scoped copy
 */
const express = require('express');
const Joi = require('joi');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

const definitionSchema = Joi.object({
  name: Joi.string().max(255).required(),
  category: Joi.string().max(100).required(),
  description: Joi.string().optional(),
  rule_id: Joi.string().max(100).required(),
  rule_logic: Joi.object({
    match_findings: Joi.array().items(Joi.string()).required(),
    condition: Joi.string()
      .pattern(/^(any|all|count_gte:\d+)$/)
      .default('any'),
  }).required(),
  effect: Joi.string()
    .valid('Deny', 'Audit', 'Append', 'Modify', 'DeployIfNotExists', 'Disabled')
    .default('Audit'),
  severity: Joi.string().valid('critical', 'high', 'medium', 'low', 'info').default('medium'),
  mode: Joi.string().valid('All', 'Indexed').default('All'),
  frameworks: Joi.array().items(Joi.string()).default([]),
  remediation: Joi.string().optional(),
  parameters: Joi.object().default({}),
});

module.exports = (pool, logger) => {
  // ── List ──────────────────────────────────────────────────────────────────
  router.get('/', async (req, res) => {
    try {
      const tenantId = req.headers['x-tenant-id'] || req.query.tenant_id;
      const { category, effect, severity, is_builtin, q } = req.query;

      let where = 'WHERE (tenant_id IS NULL OR tenant_id = $1)';
      const params = [tenantId || null];
      let idx = 2;

      if (category) { where += ` AND category ILIKE $${idx++}`; params.push(`%${category}%`); }
      if (effect)   { where += ` AND effect = $${idx++}`; params.push(effect); }
      if (severity) { where += ` AND severity = $${idx++}`; params.push(severity); }
      if (is_builtin !== undefined) { where += ` AND is_builtin = $${idx++}`; params.push(is_builtin === 'true'); }
      if (q)        { where += ` AND (name ILIKE $${idx} OR description ILIKE $${idx})`; params.push(`%${q}%`); idx++; }

      const result = await pool.query(
        `SELECT * FROM policy_definitions ${where} ORDER BY is_builtin DESC, category, name`,
        params
      );
      res.json({ data: result.rows, total: result.rowCount });
    } catch (err) {
      logger.error('GET /definitions error:', err.message);
      res.status(500).json({ error: 'Failed to fetch policy definitions' });
    }
  });

  // ── Single ────────────────────────────────────────────────────────────────
  router.get('/:id', async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT d.*, 
                array_agg(json_build_object('initiative_id', ip.initiative_id, 'initiative_name', i.name)) 
                  FILTER (WHERE ip.initiative_id IS NOT NULL) AS member_of_initiatives
         FROM policy_definitions d
         LEFT JOIN initiative_policies ip ON ip.policy_definition_id = d.id
         LEFT JOIN policy_initiatives i ON i.id = ip.initiative_id
         WHERE d.id = $1
         GROUP BY d.id`,
        [req.params.id]
      );
      if (result.rowCount === 0) return res.status(404).json({ error: 'Policy definition not found' });
      res.json(result.rows[0]);
    } catch (err) {
      logger.error('GET /definitions/:id error:', err.message);
      res.status(500).json({ error: 'Failed to fetch policy definition' });
    }
  });

  // ── Create (tenant-custom) ────────────────────────────────────────────────
  router.post('/', async (req, res) => {
    const tenantId = req.headers['x-tenant-id'];
    if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });

    const { error, value } = definitionSchema.validate(req.body);
    if (error) return res.status(422).json({ error: error.details[0].message });

    try {
      const result = await pool.query(
        `INSERT INTO policy_definitions
           (id, tenant_id, name, category, description, rule_id, rule_logic, effect, severity,
            mode, frameworks, remediation, parameters, is_builtin, version)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,false,'1.0.0')
         RETURNING *`,
        [
          `pol-${uuidv4().substring(0, 8)}`,
          tenantId,
          value.name, value.category, value.description || null, value.rule_id,
          JSON.stringify(value.rule_logic), value.effect, value.severity,
          value.mode, value.frameworks, value.remediation || null,
          JSON.stringify(value.parameters),
        ]
      );
      res.status(201).json(result.rows[0]);
    } catch (err) {
      if (err.code === '23505') return res.status(409).json({ error: 'A definition with this rule_id already exists for this tenant' });
      logger.error('POST /definitions error:', err.message);
      res.status(500).json({ error: 'Failed to create policy definition' });
    }
  });

  // ── Update (tenant-custom only) ───────────────────────────────────────────
  router.put('/:id', async (req, res) => {
    const tenantId = req.headers['x-tenant-id'];
    if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });

    const { error, value } = definitionSchema.validate(req.body);
    if (error) return res.status(422).json({ error: error.details[0].message });

    try {
      const result = await pool.query(
        `UPDATE policy_definitions
         SET name=$1, category=$2, description=$3, rule_logic=$4, effect=$5, severity=$6,
             mode=$7, frameworks=$8, remediation=$9, parameters=$10, updated_at=NOW()
         WHERE id=$11 AND tenant_id=$12 AND is_builtin=false
         RETURNING *`,
        [
          value.name, value.category, value.description || null,
          JSON.stringify(value.rule_logic), value.effect, value.severity,
          value.mode, value.frameworks, value.remediation || null,
          JSON.stringify(value.parameters), req.params.id, tenantId,
        ]
      );
      if (result.rowCount === 0)
        return res.status(404).json({ error: 'Definition not found, not owned by tenant, or is built-in (use /fork)' });
      res.json(result.rows[0]);
    } catch (err) {
      logger.error('PUT /definitions/:id error:', err.message);
      res.status(500).json({ error: 'Failed to update policy definition' });
    }
  });

  // ── Delete (tenant-custom only) ───────────────────────────────────────────
  router.delete('/:id', async (req, res) => {
    const tenantId = req.headers['x-tenant-id'];
    if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });
    try {
      const result = await pool.query(
        `DELETE FROM policy_definitions WHERE id=$1 AND tenant_id=$2 AND is_builtin=false`,
        [req.params.id, tenantId]
      );
      if (result.rowCount === 0)
        return res.status(404).json({ error: 'Definition not found, not owned by tenant, or is a built-in' });
      res.status(204).end();
    } catch (err) {
      logger.error('DELETE /definitions/:id error:', err.message);
      res.status(500).json({ error: 'Failed to delete policy definition' });
    }
  });

  // ── Fork a built-in ───────────────────────────────────────────────────────
  router.post('/:id/fork', async (req, res) => {
    const tenantId = req.headers['x-tenant-id'];
    if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });
    try {
      const src = await pool.query(`SELECT * FROM policy_definitions WHERE id=$1`, [req.params.id]);
      if (src.rowCount === 0) return res.status(404).json({ error: 'Source definition not found' });
      const s = src.rows[0];

      const overrides = req.body || {};
      const result = await pool.query(
        `INSERT INTO policy_definitions
           (id, tenant_id, forked_from, name, category, description, rule_id, rule_logic,
            effect, severity, mode, frameworks, remediation, parameters, is_builtin, version)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,false,$15)
         RETURNING *`,
        [
          `pol-${uuidv4().substring(0, 8)}`,
          tenantId,
          s.id,
          overrides.name        || s.name,
          overrides.category    || s.category,
          overrides.description || s.description,
          overrides.rule_id     || `${s.rule_id}-${tenantId.substring(0, 6)}`,
          JSON.stringify(overrides.rule_logic || s.rule_logic),
          overrides.effect      || s.effect,
          overrides.severity    || s.severity,
          overrides.mode        || s.mode,
          overrides.frameworks  || s.frameworks,
          overrides.remediation || s.remediation,
          JSON.stringify(overrides.parameters || s.parameters || {}),
          s.version,
        ]
      );
      res.status(201).json(result.rows[0]);
    } catch (err) {
      if (err.code === '23505') return res.status(409).json({ error: 'A fork of this definition already exists for this tenant' });
      logger.error('POST /definitions/:id/fork error:', err.message);
      res.status(500).json({ error: 'Failed to fork policy definition' });
    }
  });

  return router;
};
