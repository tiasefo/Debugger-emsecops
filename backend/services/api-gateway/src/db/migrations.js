'use strict';
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

async function runMigrations(db, logger) {
  logger.info('Running database migrations...');

  // Enable pgcrypto for gen_random_uuid() just in case
  await db.query(`CREATE EXTENSION IF NOT EXISTS "pgcrypto"`).catch(() => {});

  // ── Core tables ──────────────────────────────────────────────────────────────

  await db.query(`
    CREATE TABLE IF NOT EXISTS tenants (
      id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      name         VARCHAR(255) NOT NULL,
      slug         VARCHAR(100) UNIQUE NOT NULL,
      plan         VARCHAR(50)  NOT NULL DEFAULT 'free',
      status       VARCHAR(50)  NOT NULL DEFAULT 'active',
      region       VARCHAR(50)  DEFAULT 'us-east-1',
      owner_id     UUID,
      mrr          DECIMAL(10,2) DEFAULT 0,
      seats        INTEGER DEFAULT 0,
      created_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
      updated_at   TIMESTAMPTZ  NOT NULL DEFAULT NOW()
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      email         VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      name          VARCHAR(255) NOT NULL,
      role          VARCHAR(50)  NOT NULL DEFAULT 'user',
      permissions   JSONB        NOT NULL DEFAULT '[]',
      tenant_id     UUID REFERENCES tenants(id) ON DELETE SET NULL,
      active        BOOLEAN      NOT NULL DEFAULT true,
      mfa_enabled   BOOLEAN      NOT NULL DEFAULT false,
      is_operator   BOOLEAN      NOT NULL DEFAULT false,
      last_login    TIMESTAMPTZ,
      created_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW(),
      updated_at    TIMESTAMPTZ  NOT NULL DEFAULT NOW()
    )
  `);

  // ── Billing ───────────────────────────────────────────────────────────────────

  await db.query(`
    CREATE TABLE IF NOT EXISTS billing_plans (
      id              VARCHAR(50)  PRIMARY KEY,
      name            VARCHAR(100) NOT NULL,
      price_monthly   DECIMAL(10,2) DEFAULT 0,
      price_annual    DECIMAL(10,2) DEFAULT 0,
      monthly_credits INTEGER      NOT NULL DEFAULT 300,
      max_projects    INTEGER      DEFAULT 3,
      features        JSONB        DEFAULT '[]',
      is_active       BOOLEAN      DEFAULT true
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS subscriptions (
      id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      tenant_id                UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      plan_id                  VARCHAR(50) NOT NULL REFERENCES billing_plans(id),
      status                   VARCHAR(50) NOT NULL DEFAULT 'active',
      credits_remaining        INTEGER NOT NULL DEFAULT 0,
      credits_total            INTEGER NOT NULL DEFAULT 0,
      provider                 VARCHAR(20) DEFAULT 'free',
      paypal_subscription_id   VARCHAR(255),
      stripe_subscription_id   VARCHAR(255),
      paypal_order_id          VARCHAR(255),
      current_period_start     TIMESTAMPTZ DEFAULT NOW(),
      current_period_end       TIMESTAMPTZ,
      cancel_at_period_end     BOOLEAN DEFAULT false,
      created_at               TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at               TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  await db.query(`
    CREATE TABLE IF NOT EXISTS credit_transactions (
      id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
      subscription_id UUID REFERENCES subscriptions(id),
      amount          INTEGER NOT NULL,
      type            VARCHAR(50) NOT NULL,
      description     TEXT,
      scan_id         VARCHAR(255),
      created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // ── Projects ──────────────────────────────────────────────────────────────────

  await db.query(`
    CREATE TABLE IF NOT EXISTS projects (
      id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      tenant_id      UUID REFERENCES tenants(id) ON DELETE CASCADE,
      name           VARCHAR(255) NOT NULL,
      repo_url       TEXT,
      default_branch VARCHAR(100) DEFAULT 'main',
      language       VARCHAR(100),
      is_active      BOOLEAN DEFAULT true,
      created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // ── API Keys ──────────────────────────────────────────────────────────────────

  await db.query(`
    CREATE TABLE IF NOT EXISTS api_keys (
      id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      project_id  UUID,
      tenant_id   UUID REFERENCES tenants(id) ON DELETE CASCADE,
      name        VARCHAR(255) NOT NULL,
      hashed_key  VARCHAR(255) NOT NULL,
      permissions JSONB DEFAULT '{}',
      rate_limit  INTEGER DEFAULT 1000,
      environment VARCHAR(20) DEFAULT 'production',
      active      BOOLEAN DEFAULT true,
      created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      last_used_at TIMESTAMPTZ,
      revoked_at  TIMESTAMPTZ
    )
  `);

  // ── Audit log ─────────────────────────────────────────────────────────────────

  await db.query(`
    CREATE TABLE IF NOT EXISTS audit_log (
      id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      tenant_id     UUID,
      actor_id      UUID,
      actor_email   VARCHAR(255),
      action        VARCHAR(100) NOT NULL,
      resource_type VARCHAR(100),
      resource_id   VARCHAR(255),
      details       JSONB DEFAULT '{}',
      ip_address    INET,
      user_agent    TEXT,
      created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // ── Feature flags ─────────────────────────────────────────────────────────────

  await db.query(`
    CREATE TABLE IF NOT EXISTS feature_flags (
      name        VARCHAR(100) PRIMARY KEY,
      dev         BOOLEAN DEFAULT false,
      staging     BOOLEAN DEFAULT false,
      prod        BOOLEAN DEFAULT false,
      description TEXT,
      updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // ── Support tickets ───────────────────────────────────────────────────────────

  await db.query(`
    CREATE TABLE IF NOT EXISTS support_tickets (
      id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
      tenant_id      UUID REFERENCES tenants(id),
      user_id        UUID,
      glpi_ticket_id INTEGER,
      title          VARCHAR(255) NOT NULL,
      description    TEXT,
      status         VARCHAR(50) DEFAULT 'open',
      priority       VARCHAR(50) DEFAULT 'medium',
      category       VARCHAR(100),
      created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
    )
  `);

  // ── Indexes ───────────────────────────────────────────────────────────────────

  await db.query(`CREATE INDEX IF NOT EXISTS idx_users_email ON users(email)`);
  await db.query(`CREATE INDEX IF NOT EXISTS idx_users_tenant ON users(tenant_id)`);
  await db.query(`CREATE INDEX IF NOT EXISTS idx_subscriptions_tenant ON subscriptions(tenant_id)`);
  await db.query(`CREATE INDEX IF NOT EXISTS idx_credit_tx_tenant ON credit_transactions(tenant_id)`);
  await db.query(`CREATE INDEX IF NOT EXISTS idx_audit_log_tenant ON audit_log(tenant_id)`);
  await db.query(`CREATE INDEX IF NOT EXISTS idx_audit_log_created ON audit_log(created_at DESC)`);
  await db.query(`CREATE INDEX IF NOT EXISTS idx_projects_tenant ON projects(tenant_id)`);

  // ── Seed billing plans ────────────────────────────────────────────────────────

  await db.query(`
    INSERT INTO billing_plans (id, name, price_monthly, price_annual, monthly_credits, max_projects, features) VALUES
    ('free',       'Free',       0,    0,    300,    3,  '["sast","secrets","file_upload","3_scans_monthly"]'),
    ('developer',  'Developer',  29,   290,  2500,   10, '["sast","secrets","sca","git_url","zip_upload","25_scans_monthly","api_access"]'),
    ('business',   'Business',   149,  1490, 15000,  50, '["sast","secrets","sca","iac","k8s_rbac","git_url","zip_upload","200_scans_monthly","webhook_cicd","api_access","priority_support"]'),
    ('enterprise', 'Enterprise', 599,  5990, 100000, -1, '["sast","secrets","sca","iac","k8s_rbac","api_security","rbac_review","container_scan","unlimited_scans","git_url","zip_upload","webhook_cicd","api_access","sso","dedicated_support","sla"]')
    ON CONFLICT (id) DO NOTHING
  `);

  // ── Seed feature flags ────────────────────────────────────────────────────────

  await db.query(`
    INSERT INTO feature_flags (name, dev, staging, prod, description) VALUES
    ('ai.copilot.streaming',       true,  true,  true,  'Enable AI streaming responses'),
    ('billing.annual-discount',    true,  true,  false, 'Show annual pricing discount'),
    ('rbac.custom-roles',          true,  true,  true,  'Allow custom role definitions'),
    ('scanner.trivy',              true,  true,  true,  'Enable Trivy SCA/IaC scanning'),
    ('scanner.codeql',             true,  false, false, 'Enable CodeQL deep analysis'),
    ('scanner.secrets',            true,  true,  true,  'Enable secrets detection'),
    ('sandbox.developer-mode',     true,  true,  false, 'Enable developer sandbox environment'),
    ('policies.deploy-if-not-exists', true, false, false, 'Auto-deploy missing policies')
    ON CONFLICT (name) DO NOTHING
  `);

  // ── Seed operator tenant + admin users ───────────────────────────────────────

  // Create sentinel operator tenant first
  const tenantRes = await db.query(`
    INSERT INTO tenants (id, name, slug, plan, status, region)
    VALUES ('00000000-0000-0000-0000-000000000001', 'Sentinel Operations', 'sentinel-ops', 'enterprise', 'active', 'us-east-1')
    ON CONFLICT (id) DO NOTHING
    RETURNING id
  `);

  // Seed subscription for operator tenant
  await db.query(`
    INSERT INTO subscriptions (tenant_id, plan_id, status, credits_remaining, credits_total, current_period_end)
    VALUES ('00000000-0000-0000-0000-000000000001', 'enterprise', 'active', 100000, 100000, NOW() + INTERVAL '100 years')
    ON CONFLICT DO NOTHING
  `).catch(() => {});

  // Seed operator accounts (only if not already present)
  const operators = [
    { email: 'operator@sentinel.io', name: 'Platform Operator', role: 'super-admin', pwd: 'Trang243' },
    { email: 'admin@sentinel.io',    name: 'Platform Admin',    role: 'admin',       pwd: 'Trang243' }
  ];

  for (const op of operators) {
    const exists = await db.query(`SELECT id FROM users WHERE email = $1`, [op.email]);
    if (exists.rows.length === 0) {
      const hash = await bcrypt.hash(op.pwd, 12);
      await db.query(`
        INSERT INTO users (email, password_hash, name, role, permissions, tenant_id, active, is_operator)
        VALUES ($1, $2, $3, $4, $5, '00000000-0000-0000-0000-000000000001', true, true)
      `, [op.email, hash, op.name, op.role, JSON.stringify(['*'])]);
      logger.info(`Seeded operator account: ${op.email}`);
    }
  }

  logger.info('Database migrations completed successfully');
}

module.exports = { runMigrations };
