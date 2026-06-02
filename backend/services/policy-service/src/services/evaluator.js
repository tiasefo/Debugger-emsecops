/**
 * Policy Evaluator Service
 *
 * Given a list of scan findings (from security-analyzer) and the active
 * policy assignments for a tenant/project, computes a compliance record
 * for each definition.
 *
 * Evaluation logic:
 *   rule_logic.condition = 'any'           — NonCompliant if ≥ 1 finding matches
 *   rule_logic.condition = 'count_gte:<n>' — NonCompliant if count ≥ n
 *   rule_logic.condition = 'all'           — NonCompliant only if every finding_id matched
 */

const { v4: uuidv4 } = require('uuid');

/**
 * @param {object[]} findings   - rows from the findings table (or inline finding objects)
 * @param {object[]} assignments - active policy_assignments with joined definition data
 * @param {object}   options
 * @param {string}   options.scanId
 * @param {string}   options.tenantId
 * @returns {object[]} compliance records (not yet persisted)
 */
function evaluate(findings, assignments, { scanId, tenantId }) {
  const records = [];

  for (const assignment of assignments) {
    const def = assignment.definition;
    if (!def) continue;

    // Skip disabled policies
    if (def.effect === 'Disabled') continue;

    // Skip DoNotEnforce in enforcement_mode (still record but mark Unknown)
    const enforce = assignment.enforcement_mode !== 'DoNotEnforce';

    const matchedFindings = matchFindings(findings, def.rule_logic);
    const violationCount = matchedFindings.length;
    const isNonCompliant = enforce && isViolated(matchedFindings, def.rule_logic);

    records.push({
      id: `pcr-${uuidv4().substring(0, 8)}`,
      scan_id: scanId,
      tenant_id: tenantId,
      assignment_id: assignment.id,
      policy_definition_id: def.id,
      compliance_state: !enforce
        ? 'Unknown'
        : isNonCompliant
        ? 'NonCompliant'
        : 'Compliant',
      resource: scanId ? `scan:${scanId}` : null,
      violation_count: violationCount,
      details: {
        policy_name: def.name,
        rule_id: def.rule_id,
        effect: def.effect,
        matched_findings: matchedFindings.map((f) => ({
          id: f.id,
          rule_id: f.rule_id,
          severity: f.severity,
          file_path: f.file_path,
          line_number: f.line_number,
          message: f.message,
        })),
        remediation: def.remediation,
      },
      evaluated_at: new Date().toISOString(),
    });
  }

  return records;
}

function matchFindings(findings, ruleLogic) {
  if (!ruleLogic || !Array.isArray(ruleLogic.match_findings)) return [];
  const matchSet = new Set(ruleLogic.match_findings.map((r) => r.toLowerCase()));
  return findings.filter((f) => {
    const ruleId = (f.rule_id || '').toLowerCase();
    const category = (f.category || '').toLowerCase();
    return matchSet.has(ruleId) || matchSet.has(category);
  });
}

function isViolated(matchedFindings, ruleLogic) {
  if (matchedFindings.length === 0) return false;
  const condition = ruleLogic.condition || 'any';
  if (condition === 'any') return matchedFindings.length >= 1;
  if (condition === 'all') return true; // all match_findings found
  if (condition.startsWith('count_gte:')) {
    const n = parseInt(condition.split(':')[1], 10);
    return matchedFindings.length >= n;
  }
  return matchedFindings.length >= 1;
}

/**
 * Summarise records into a per-initiative compliance percentage
 */
function summariseByInitiative(records, initiativeMap) {
  const summary = {};
  for (const [iniId, iniName] of Object.entries(initiativeMap)) {
    const iniRecords = records.filter((r) => r._initiative_id === iniId);
    if (iniRecords.length === 0) continue;
    const compliant = iniRecords.filter((r) => r.compliance_state === 'Compliant').length;
    summary[iniId] = {
      initiative_id: iniId,
      initiative_name: iniName,
      total_policies: iniRecords.length,
      compliant,
      non_compliant: iniRecords.filter((r) => r.compliance_state === 'NonCompliant').length,
      compliance_pct: Math.round((compliant / iniRecords.length) * 100),
    };
  }
  return Object.values(summary);
}

module.exports = { evaluate, summariseByInitiative };
