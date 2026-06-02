/**
 * Policy Evaluation
 *
 * POST /v1/evaluate
 *   Body: { scan_id, tenant_id, project_id, findings: [...] }
 *   Returns compliance records for all active assignments on the tenant/project scope.
 *
 * GET  /v1/compliance
 *   Query: tenant_id, project_id, scan_id
 *   Returns persisted compliance records.
 *
 * GET  /v1/compliance/summary
 *   Aggregated compliance % per initiative.
 */
const express = require('express');
const Joi = require('joi');
const { evaluate } = require('../services/evaluator');

const router = express.Router();

const evaluateSchema = Joi.object({
  scan_id: Joi.string().required(),
  tenant_id: Joi.string().required(),
  project_id: Joi.string().optional(),
  findings: Joi.array().items(Joi.object()).required(),
  persist: Joi.boolean().default(true),
});

module.exports = (pool, logger) => {
  // ── Evaluate ──────────────────────────────────────────────────────────────
  router.post('/evaluate', async (req, res) => {
    const { error, value } = evaluateSchema.validate(req.body);
    if (error) return res.status(422).json({ error: error.details[0].message });

    try {
      const { scan_id, tenant_id, project_id, findings, persist } = value;

      // Load active assignments for this tenant + platform scope
      const scopeIds = [tenant_id];
      if (project_id) scopeIds.push(project_id);

      const assignmentsResult = await pool.query(
        `SELECT a.*,
                d.id       AS def_id,
                d.name     AS def_name,
                d.rule_id  AS def_rule_id,
                d.effect   AS def_effect,
                d.severity AS def_severity,
                d.rule_logic AS def_rule_logic,
                d.remediation AS def_remediation
         FROM policy_assignments a
         JOIN policy_definitions d ON d.id = a.policy_definition_id
         WHERE a.tenant_id = $1
           AND a.scope_id = ANY($2::text[])
           AND a.enforcement_mode != 'DoNotEnforce'
        UNION ALL
        -- assignments via initiative: expand to individual definitions
        SELECT a.*,
               d.id, d.name, d.rule_id, d.effect, d.severity, d.rule_logic, d.remediation
         FROM policy_assignments a
         JOIN initiative_policies ip ON ip.initiative_id = a.policy_initiative_id
         JOIN policy_definitions  d  ON d.id = ip.policy_definition_id
         WHERE a.tenant_id = $1
           AND a.scope_id = ANY($2::text[])`,
        [tenant_id, scopeIds]
      );

      // Shape assignments for the evaluator
      const assignments = assignmentsResult.rows.map((row) => ({
        id: row.id,
        enforcement_mode: row.enforcement_mode,
        definition: {
          id: row.def_id,
          name: row.def_name,
          rule_id: row.def_rule_id,
          effect: row.def_effect,
          severity: row.def_severity,
          rule_logic: row.def_rule_logic,
          remediation: row.def_remediation,
        },
      }));

      // Run evaluation
      const records = evaluate(findings, assignments, { scanId: scan_id, tenantId: tenant_id });

      // Persist compliance records
      if (persist && records.length > 0) {
        const client = await pool.connect();
        try {
          await client.query('BEGIN');
          for (const r of records) {
            await client.query(
              `INSERT INTO policy_compliance_records
                 (id, scan_id, tenant_id, assignment_id, policy_definition_id,
                  compliance_state, resource, violation_count, details, evaluated_at)
               VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
               ON CONFLICT (id) DO NOTHING`,
              [
                r.id, r.scan_id, r.tenant_id, r.assignment_id,
                r.policy_definition_id, r.compliance_state,
                r.resource, r.violation_count,
                JSON.stringify(r.details), r.evaluated_at,
              ]
            );
          }
          await client.query('COMMIT');
        } catch (e) {
          await client.query('ROLLBACK');
          logger.warn('Failed to persist compliance records:', e.message);
        } finally {
          client.release();
        }
      }

      const nonCompliant = records.filter((r) => r.compliance_state === 'NonCompliant');
      const compliant    = records.filter((r) => r.compliance_state === 'Compliant');

      res.json({
        scan_id,
        tenant_id,
        evaluated_at: new Date().toISOString(),
        summary: {
          total_policies_evaluated: records.length,
          compliant: compliant.length,
          non_compliant: nonCompliant.length,
          compliance_pct: records.length
            ? Math.round((compliant.length / records.length) * 100)
            : 100,
        },
        records,
        // Surface deny-effect violations prominently for gating decisions
        blocked: nonCompliant.filter((r) => r.details?.effect === 'Deny'),
      });
    } catch (err) {
      logger.error('POST /evaluate error:', err.message);
      res.status(500).json({ error: 'Evaluation failed' });
    }
  });

  // ── Compliance history ────────────────────────────────────────────────────
  router.get('/compliance', async (req, res) => {
    try {
      const { tenant_id, scan_id, state, limit = 100, offset = 0 } = req.query;
      const tenantId = req.headers['x-tenant-id'] || tenant_id;
      if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });

      let where = 'WHERE pcr.tenant_id = $1';
      const params = [tenantId];
      let idx = 2;

      if (scan_id) { where += ` AND pcr.scan_id = $${idx++}`; params.push(scan_id); }
      if (state)   { where += ` AND pcr.compliance_state = $${idx++}`; params.push(state); }

      params.push(parseInt(limit), parseInt(offset));

      const result = await pool.query(
        `SELECT pcr.*, d.name AS policy_name, d.rule_id, d.severity, d.effect, d.category
         FROM policy_compliance_records pcr
         JOIN policy_definitions d ON d.id = pcr.policy_definition_id
         ${where}
         ORDER BY pcr.evaluated_at DESC
         LIMIT $${idx++} OFFSET $${idx}`,
        params
      );
      res.json({ data: result.rows, total: result.rowCount });
    } catch (err) {
      logger.error('GET /compliance error:', err.message);
      res.status(500).json({ error: 'Failed to fetch compliance records' });
    }
  });

  // ── Summary ───────────────────────────────────────────────────────────────
  router.get('/compliance/summary', async (req, res) => {
    try {
      const tenantId = req.headers['x-tenant-id'] || req.query.tenant_id;
      if (!tenantId) return res.status(400).json({ error: 'x-tenant-id header required' });

      const result = await pool.query(
        `SELECT
           d.category,
           COUNT(*) FILTER (WHERE pcr.compliance_state = 'Compliant')    AS compliant,
           COUNT(*) FILTER (WHERE pcr.compliance_state = 'NonCompliant') AS non_compliant,
           COUNT(*) AS total,
           ROUND(
             COUNT(*) FILTER (WHERE pcr.compliance_state = 'Compliant')::numeric / NULLIF(COUNT(*),0) * 100,
             1
           ) AS compliance_pct
         FROM policy_compliance_records pcr
         JOIN policy_definitions d ON d.id = pcr.policy_definition_id
         WHERE pcr.tenant_id = $1
           AND pcr.evaluated_at > NOW() - INTERVAL '30 days'
         GROUP BY d.category
         ORDER BY compliance_pct ASC`,
        [tenantId]
      );

      const overall = await pool.query(
        `SELECT
           COUNT(*) FILTER (WHERE compliance_state = 'Compliant')    AS compliant,
           COUNT(*) FILTER (WHERE compliance_state = 'NonCompliant') AS non_compliant,
           COUNT(*) AS total
         FROM policy_compliance_records
         WHERE tenant_id = $1
           AND evaluated_at > NOW() - INTERVAL '30 days'`,
        [tenantId]
      );

      const o = overall.rows[0];
      res.json({
        overall: {
          compliant: parseInt(o.compliant || 0),
          non_compliant: parseInt(o.non_compliant || 0),
          total: parseInt(o.total || 0),
          compliance_pct: o.total > 0
            ? Math.round((o.compliant / o.total) * 100)
            : 100,
        },
        by_category: result.rows,
      });
    } catch (err) {
      logger.error('GET /compliance/summary error:', err.message);
      res.status(500).json({ error: 'Failed to fetch compliance summary' });
    }
  });

  return router;
};
