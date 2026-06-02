/**
 * Database migrations for the policy-service.
 * Creates tables if they don't exist and seeds built-in policies.
 */
const DEFINITIONS = require('../seed/built-in-definitions');
const INITIATIVES = require('../seed/built-in-initiatives');

async function runMigrations(pool, logger) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // ── Tenants (create if not managed by another service) ──────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS tenants (
        id         VARCHAR(50)  PRIMARY KEY,
        name       VARCHAR(255) NOT NULL,
        plan       VARCHAR(100) DEFAULT 'Developer',
        status     VARCHAR(50)  DEFAULT 'active',
        region     VARCHAR(100),
        created_at TIMESTAMPTZ  DEFAULT NOW()
      )
    `);

    // ── Policy Definitions ──────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS policy_definitions (
        id          VARCHAR(50)  PRIMARY KEY DEFAULT ('pol-' || LEFT(gen_random_uuid()::text, 8)),
        tenant_id   VARCHAR(50)  REFERENCES tenants(id) ON DELETE CASCADE,
        forked_from VARCHAR(50),
        name        VARCHAR(255) NOT NULL,
        category    VARCHAR(100) NOT NULL,
        description TEXT,
        rule_id     VARCHAR(100) NOT NULL,
        parameters  JSONB        DEFAULT '{}',
        rule_logic  JSONB        NOT NULL DEFAULT '{}',
        effect      VARCHAR(50)  NOT NULL DEFAULT 'Audit'
                      CHECK (effect IN ('Deny','Audit','Append','Modify','DeployIfNotExists','Disabled')),
        severity    VARCHAR(50)  DEFAULT 'medium'
                      CHECK (severity IN ('critical','high','medium','low','info')),
        mode        VARCHAR(50)  DEFAULT 'All' CHECK (mode IN ('All','Indexed')),
        status      VARCHAR(50)  DEFAULT 'GA' CHECK (status IN ('GA','Preview','Deprecated')),
        version     VARCHAR(20)  DEFAULT '1.0.0',
        is_builtin  BOOLEAN      DEFAULT false,
        frameworks  TEXT[]       DEFAULT ARRAY[]::TEXT[],
        remediation TEXT,
        created_at  TIMESTAMPTZ  DEFAULT NOW(),
        updated_at  TIMESTAMPTZ  DEFAULT NOW(),
        UNIQUE (rule_id, tenant_id)
      )
    `);

    // ── Policy Initiatives ──────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS policy_initiatives (
        id          VARCHAR(50)  PRIMARY KEY DEFAULT ('ini-' || LEFT(gen_random_uuid()::text, 8)),
        tenant_id   VARCHAR(50)  REFERENCES tenants(id) ON DELETE CASCADE,
        forked_from VARCHAR(50),
        name        VARCHAR(255) NOT NULL,
        category    VARCHAR(100) NOT NULL,
        description TEXT,
        is_builtin  BOOLEAN      DEFAULT false,
        status      VARCHAR(50)  DEFAULT 'GA',
        version     VARCHAR(20)  DEFAULT '1.0.0',
        created_at  TIMESTAMPTZ  DEFAULT NOW(),
        updated_at  TIMESTAMPTZ  DEFAULT NOW()
      )
    `);

    // ── Initiative ↔ Definition membership ──────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS initiative_policies (
        id                   VARCHAR(50) PRIMARY KEY DEFAULT ('ip-' || LEFT(gen_random_uuid()::text, 8)),
        initiative_id        VARCHAR(50) NOT NULL REFERENCES policy_initiatives(id) ON DELETE CASCADE,
        policy_definition_id VARCHAR(50) NOT NULL REFERENCES policy_definitions(id) ON DELETE CASCADE,
        parameter_overrides  JSONB       DEFAULT '{}',
        UNIQUE (initiative_id, policy_definition_id)
      )
    `);

    // ── Policy Assignments ───────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS policy_assignments (
        id                   VARCHAR(50)  PRIMARY KEY DEFAULT ('pa-' || LEFT(gen_random_uuid()::text, 8)),
        tenant_id            VARCHAR(50)  NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        scope_type           VARCHAR(50)  NOT NULL
                               CHECK (scope_type IN ('platform','tenant','project','environment')),
        scope_id             VARCHAR(100) NOT NULL,
        policy_definition_id VARCHAR(50)  REFERENCES policy_definitions(id),
        policy_initiative_id VARCHAR(50)  REFERENCES policy_initiatives(id),
        parameters           JSONB        DEFAULT '{}',
        enforcement_mode     VARCHAR(50)  DEFAULT 'Default'
                               CHECK (enforcement_mode IN ('Default','DoNotEnforce')),
        assigned_by          VARCHAR(50),
        assigned_at          TIMESTAMPTZ  DEFAULT NOW(),
        CHECK (
          (policy_definition_id IS NOT NULL AND policy_initiative_id IS NULL) OR
          (policy_definition_id IS NULL AND policy_initiative_id IS NOT NULL)
        )
      )
    `);

    // ── Policy Exemptions ────────────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS policy_exemptions (
        id                 VARCHAR(50)  PRIMARY KEY DEFAULT ('ex-' || LEFT(gen_random_uuid()::text, 8)),
        assignment_id      VARCHAR(50)  NOT NULL REFERENCES policy_assignments(id) ON DELETE CASCADE,
        tenant_id          VARCHAR(50)  NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        scope_id           VARCHAR(100) NOT NULL,
        reason             TEXT         NOT NULL,
        exemption_category VARCHAR(50)  DEFAULT 'Waiver'
                             CHECK (exemption_category IN ('Waiver','Mitigated')),
        expires_at         TIMESTAMPTZ,
        approved_by        VARCHAR(50),
        created_at         TIMESTAMPTZ  DEFAULT NOW()
      )
    `);

    // ── Policy Compliance Records ────────────────────────────────────────────
    await client.query(`
      CREATE TABLE IF NOT EXISTS policy_compliance_records (
        id                   VARCHAR(50)  PRIMARY KEY DEFAULT ('pcr-' || LEFT(gen_random_uuid()::text, 8)),
        scan_id              VARCHAR(50),
        tenant_id            VARCHAR(50)  NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
        assignment_id        VARCHAR(50)  REFERENCES policy_assignments(id),
        policy_definition_id VARCHAR(50)  NOT NULL REFERENCES policy_definitions(id),
        compliance_state     VARCHAR(50)  NOT NULL
                               CHECK (compliance_state IN ('Compliant','NonCompliant','Exempt','Unknown')),
        resource             TEXT,
        violation_count      INTEGER      DEFAULT 0,
        details              JSONB        DEFAULT '{}',
        evaluated_at         TIMESTAMPTZ  DEFAULT NOW()
      )
    `);

    await client.query('COMMIT');
    logger.info('Policy tables migrated successfully');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

async function seedBuiltins(pool, logger) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    // ── Seed definitions ────────────────────────────────────────────────────
    for (const def of DEFINITIONS) {
      await client.query(
        `INSERT INTO policy_definitions
           (tenant_id, forked_from, name, category, description, rule_id,
            rule_logic, effect, severity, frameworks, remediation, is_builtin, version, status)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
         ON CONFLICT (rule_id, tenant_id) DO UPDATE SET
           name        = EXCLUDED.name,
           description = EXCLUDED.description,
           rule_logic  = EXCLUDED.rule_logic,
           effect      = EXCLUDED.effect,
           severity    = EXCLUDED.severity,
           frameworks  = EXCLUDED.frameworks,
           remediation = EXCLUDED.remediation,
           updated_at  = NOW()`,
        [
          null,            // tenant_id = NULL → built-in
          null,            // forked_from
          def.name,
          def.category,
          def.description,
          def.rule_id,
          JSON.stringify(def.rule_logic),
          def.effect,
          def.severity,
          def.frameworks,
          def.remediation,
          true,
          def.version,
          'GA',
        ]
      );
    }
    logger.info(`Seeded ${DEFINITIONS.length} built-in policy definitions`);

    // ── Seed initiatives ────────────────────────────────────────────────────
    for (const ini of INITIATIVES) {
      await client.query(
        `INSERT INTO policy_initiatives
           (id, tenant_id, forked_from, name, category, description, is_builtin, status, version)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         ON CONFLICT (id) DO UPDATE SET
           name        = EXCLUDED.name,
           description = EXCLUDED.description,
           status      = EXCLUDED.status,
           updated_at  = NOW()`,
        [
          ini.id,
          null,
          null,
          ini.name,
          ini.category,
          ini.description,
          true,
          ini.status,
          ini.version,
        ]
      );

      // Link definitions to this initiative
      for (const ruleId of ini.policy_rule_ids) {
        const defRow = await client.query(
          `SELECT id FROM policy_definitions WHERE rule_id = $1 AND tenant_id IS NULL`,
          [ruleId]
        );
        if (defRow.rows.length === 0) continue;
        const defId = defRow.rows[0].id;

        await client.query(
          `INSERT INTO initiative_policies (initiative_id, policy_definition_id)
           VALUES ($1, $2)
           ON CONFLICT (initiative_id, policy_definition_id) DO NOTHING`,
          [ini.id, defId]
        );
      }
    }
    logger.info(`Seeded ${INITIATIVES.length} built-in policy initiatives`);

    await client.query('COMMIT');
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = { runMigrations, seedBuiltins };
