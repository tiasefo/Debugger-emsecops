/**
 * Policy Exemptions
 *
 * GET    /v1/exemptions            — list by tenant
 * GET    /v1/exemptions/:id        — single
 * POST   /v1/exemptions            — create
 * DELETE /v1/exemptions/:id        — revoke
 */
const express = require('express');
const Joi = require('joi');
const { v4: uuidv4 } = require('uuid');

const router = express.Router();

const exemptionSchema = Joi.object({
  assignment_id: Joi.string().required(),
  scope_id: Joi.string().required(),
  reason: Joi.string().min(10).required(),
  exemption_category: Joi.string().valid('Waiver', 'Mitigated').default('Waiver'),
  expires_at: Joi.date().iso().optional().allow(null),
});

module.exports = (pool, logger) => {
  // ── List ──────────────────────────────────────────────────────────────────
  router.get('/', async (req, res) => {
    try {
      const tenantId = req.headers['x-tenant-id'] || req.query.tenant_id;
      if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });

      const result = await pool.query(
        `SELECT e.*,
                a.scope_type, a.scope_id AS assignment_scope,
                d.name AS policy_name, d.rule_id,
                i.name AS initiative_name
         FROM policy_exemptions e
         JOIN policy_assignments a ON a.id = e.assignment_id
         LEFT JOIN policy_definitions d ON d.id = a.policy_definition_id
         LEFT JOIN policy_initiatives  i ON i.id = a.policy_initiative_id
         WHERE e.tenant_id = $1
         ORDER BY e.created_at DESC`,
        [tenantId]
      );
      res.json({ data: result.rows, total: result.rowCount });
    } catch (err) {
      logger.error('GET /exemptions error:', err.message);
      res.status(500).json({ error: 'Failed to fetch exemptions' });
    }
  });

  // ── Single ────────────────────────────────────────────────────────────────
  router.get('/:id', async (req, res) => {
    try {
      const result = await pool.query(
        `SELECT e.*,
                d.name AS policy_name, d.rule_id, d.severity
         FROM policy_exemptions e
         JOIN policy_assignments a ON a.id = e.assignment_id
         LEFT JOIN policy_definitions d ON d.id = a.policy_definition_id
         WHERE e.id = $1`,
        [req.params.id]
      );
      if (result.rowCount === 0) return res.status(404).json({ error: 'Exemption not found' });
      res.json(result.rows[0]);
    } catch (err) {
      logger.error('GET /exemptions/:id error:', err.message);
      res.status(500).json({ error: 'Failed to fetch exemption' });
    }
  });

  // ── Create ────────────────────────────────────────────────────────────────
  router.post('/', async (req, res) => {
    const tenantId = req.headers['x-tenant-id'];
    if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });

    const { error, value } = exemptionSchema.validate(req.body);
    if (error) return res.status(422).json({ error: error.details[0].message });

    try {
      // Verify assignment belongs to tenant
      const check = await pool.query(
        `SELECT id FROM policy_assignments WHERE id=$1 AND tenant_id=$2`,
        [value.assignment_id, tenantId]
      );
      if (check.rowCount === 0)
        return res.status(404).json({ error: 'Assignment not found or not owned by tenant' });

      const result = await pool.query(
        `INSERT INTO policy_exemptions
           (id, assignment_id, tenant_id, scope_id, reason, exemption_category, expires_at, approved_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *`,
        [
          `ex-${uuidv4().substring(0, 8)}`,
          value.assignment_id,
          tenantId,
          value.scope_id,
          value.reason,
          value.exemption_category,
          value.expires_at || null,
          req.headers['x-user-id'] || null,
        ]
      );
      res.status(201).json(result.rows[0]);
    } catch (err) {
      logger.error('POST /exemptions error:', err.message);
      res.status(500).json({ error: 'Failed to create exemption' });
    }
  });

  // ── Revoke ────────────────────────────────────────────────────────────────
  router.delete('/:id', async (req, res) => {
    const tenantId = req.headers['x-tenant-id'];
    if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });
    try {
      const result = await pool.query(
        `DELETE FROM policy_exemptions WHERE id=$1 AND tenant_id=$2`,
        [req.params.id, tenantId]
      );
      if (result.rowCount === 0) return res.status(404).json({ error: 'Exemption not found' });
      res.status(204).end();
    } catch (err) {
      logger.error('DELETE /exemptions/:id error:', err.message);
      res.status(500).json({ error: 'Failed to revoke exemption' });
    }
  });

  return router;
};
