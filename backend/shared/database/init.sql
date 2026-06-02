-- Unified DevSecOps Platform Database Schema
-- Version: 1.1.0  (tables added 2026-06-02)
-- 3-DC ready: US West → Ghana → Hetzner EU

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================
-- TENANTS
-- ============================================================
CREATE TABLE IF NOT EXISTS tenants (
    id           VARCHAR(50)  PRIMARY KEY DEFAULT ('t-' || LEFT(gen_random_uuid()::text, 8)),
    name         VARCHAR(255) NOT NULL,
    domain       VARCHAR(255),
    plan         VARCHAR(50)  NOT NULL DEFAULT 'free'
                   CHECK (plan IN ('free','developer','business','enterprise')),
    seats        INTEGER      DEFAULT 0,
    region       VARCHAR(50)  DEFAULT 'us-west-2',
    health       VARCHAR(50)  DEFAULT 'Healthy',
    mrr          INTEGER      DEFAULT 0,
    status       VARCHAR(50)  DEFAULT 'active'
                   CHECK (status IN ('active','trial','suspended','cancelled')),
    owner_id     VARCHAR(50),
    created_at   TIMESTAMPTZ  DEFAULT NOW(),
    updated_at   TIMESTAMPTZ  DEFAULT NOW()
);

-- ============================================================
-- USERS
-- ============================================================
CREATE TABLE IF NOT EXISTS users (
    id            VARCHAR(50)  PRIMARY KEY DEFAULT ('u-' || LEFT(gen_random_uuid()::text, 8)),
    tenant_id     VARCHAR(50)  REFERENCES tenants(id) ON DELETE CASCADE,
    email         VARCHAR(255) NOT NULL UNIQUE,
    name          VARCHAR(255) NOT NULL,
    password_hash TEXT         NOT NULL DEFAULT '',
    role          VARCHAR(50)  NOT NULL DEFAULT 'developer'
                    CHECK (role IN ('admin','security-engineer','developer','operator','compliance-officer','viewer')),
    status        VARCHAR(50)  DEFAULT 'active'
                    CHECK (status IN ('active','inactive','pending')),
    permissions   TEXT[]       DEFAULT ARRAY['read'],
    last_login    TIMESTAMPTZ,
    created_at    TIMESTAMPTZ  DEFAULT NOW(),
    updated_at    TIMESTAMPTZ  DEFAULT NOW()
);

-- ============================================================
-- API KEYS
-- ============================================================
CREATE TABLE IF NOT EXISTS api_keys (
    id           VARCHAR(50)  PRIMARY KEY DEFAULT ('key-' || LEFT(gen_random_uuid()::text, 8)),
    tenant_id    VARCHAR(50)  REFERENCES tenants(id) ON DELETE CASCADE,
    project_id   VARCHAR(50),
    name         VARCHAR(255) NOT NULL,
    key_hash     TEXT         NOT NULL,
    key_prefix   VARCHAR(20)  NOT NULL,
    active       BOOLEAN      DEFAULT true,
    last_used_at TIMESTAMPTZ,
    created_at   TIMESTAMPTZ  DEFAULT NOW(),
    updated_at   TIMESTAMPTZ  DEFAULT NOW()
);

-- ============================================================
-- PROJECTS
-- ============================================================
CREATE TABLE IF NOT EXISTS projects (
    id                     VARCHAR(50)  PRIMARY KEY DEFAULT ('proj-' || LEFT(gen_random_uuid()::text, 8)),
    tenant_id              VARCHAR(50)  REFERENCES tenants(id) ON DELETE CASCADE,
    name                   VARCHAR(255) NOT NULL,
    repository_url         TEXT,
    environment            VARCHAR(50)  DEFAULT 'production'
                             CHECK (environment IN ('production','staging','development','testing')),
    language               VARCHAR(50),
    api_key                VARCHAR(255) UNIQUE,
    notification_settings  JSONB,
    created_at             TIMESTAMPTZ  DEFAULT NOW(),
    updated_at             TIMESTAMPTZ  DEFAULT NOW()
);

-- ============================================================
-- SCANS
-- ============================================================
CREATE TABLE IF NOT EXISTS scans (
    id              VARCHAR(50)  PRIMARY KEY DEFAULT ('scan-' || LEFT(gen_random_uuid()::text, 8)),
    tenant_id       VARCHAR(50)  REFERENCES tenants(id) ON DELETE CASCADE,
    project_id      VARCHAR(50)  REFERENCES projects(id) ON DELETE SET NULL,
    name            VARCHAR(255) NOT NULL,
    scan_type       VARCHAR(50)  NOT NULL
                      CHECK (scan_type IN ('SAST','DAST','SCA','IaC','Container','Secrets','combined')),
    status          VARCHAR(50)  DEFAULT 'queued'
                      CHECK (status IN ('queued','pending','processing','running','completed','failed','cancelled')),
    total_files     INTEGER      DEFAULT 0,
    findings_count  INTEGER      DEFAULT 0,
    severity        VARCHAR(50)  DEFAULT 'info'
                      CHECK (severity IN ('critical','high','medium','low','info')),
    duration        VARCHAR(50),
    started_at      TIMESTAMPTZ,
    completed_at    TIMESTAMPTZ,
    created_at      TIMESTAMPTZ  DEFAULT NOW()
);

-- ============================================================
-- FINDINGS
-- ============================================================
CREATE TABLE IF NOT EXISTS findings (
    id             VARCHAR(50)  PRIMARY KEY DEFAULT ('f-' || LEFT(gen_random_uuid()::text, 8)),
    scan_id        VARCHAR(50)  REFERENCES scans(id) ON DELETE CASCADE,
    tenant_id      VARCHAR(50)  REFERENCES tenants(id) ON DELETE CASCADE,
    file_path      TEXT,
    line_number    INTEGER,
    severity       VARCHAR(50)  NOT NULL
                     CHECK (severity IN ('critical','high','medium','low','info')),
    category       VARCHAR(100),
    rule_id        VARCHAR(100),
    message        TEXT         NOT NULL,
    tool           VARCHAR(50),
    can_auto_fix   BOOLEAN      DEFAULT false,
    fix_suggestion TEXT,
    cwe_id         VARCHAR(20),
    owasp          VARCHAR(50),
    fixed          BOOLEAN      DEFAULT false,
    fixed_at       TIMESTAMPTZ,
    code_snippet   TEXT,
    created_at     TIMESTAMPTZ  DEFAULT NOW()
);

-- ============================================================
-- INCIDENTS
-- ============================================================
CREATE TABLE IF NOT EXISTS incidents (
    id             VARCHAR(50)  PRIMARY KEY DEFAULT ('inc-' || LEFT(gen_random_uuid()::text, 8)),
    tenant_id      VARCHAR(50)  REFERENCES tenants(id) ON DELETE CASCADE,
    project_id     VARCHAR(50)  REFERENCES projects(id) ON DELETE SET NULL,
    title          VARCHAR(500) NOT NULL,
    severity       VARCHAR(50)  NOT NULL
                     CHECK (severity IN ('critical','high','medium','low')),
    status         VARCHAR(50)  DEFAULT 'open'
                     CHECK (status IN ('open','acknowledged','in_progress','resolved','closed')),
    description    TEXT,
    assigned_to    VARCHAR(50),
    resolved_by    VARCHAR(50),
    glpi_ticket_id VARCHAR(100),
    created_at     TIMESTAMPTZ  DEFAULT NOW(),
    updated_at     TIMESTAMPTZ  DEFAULT NOW(),
    resolved_at    TIMESTAMPTZ
);

-- ============================================================
-- COMPLIANCE RULES
-- ============================================================
CREATE TABLE IF NOT EXISTS compliance_rules (
    id              VARCHAR(50)   PRIMARY KEY DEFAULT ('rule-' || LEFT(gen_random_uuid()::text, 8)),
    tenant_id       VARCHAR(50)   REFERENCES tenants(id) ON DELETE CASCADE,
    project_id      VARCHAR(50),
    name            VARCHAR(255)  NOT NULL,
    framework       VARCHAR(50)   NOT NULL
                      CHECK (framework IN ('SOC 2','ISO 27001','GDPR','HIPAA','PCI DSS','NIST','CIS')),
    description     TEXT,
    status          VARCHAR(50)   DEFAULT 'active'
                      CHECK (status IN ('active','inactive','draft')),
    compliance_pct  DECIMAL(5,2)  DEFAULT 0.00,
    loaded          BOOLEAN       DEFAULT false,
    created_at      TIMESTAMPTZ   DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   DEFAULT NOW()
);

-- ============================================================
-- NOTIFICATIONS
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
    id          VARCHAR(50)  PRIMARY KEY DEFAULT ('notif-' || LEFT(gen_random_uuid()::text, 8)),
    tenant_id   VARCHAR(50)  REFERENCES tenants(id) ON DELETE CASCADE,
    project_id  VARCHAR(50),
    user_id     VARCHAR(50),
    title       VARCHAR(255) NOT NULL,
    message     TEXT         NOT NULL,
    severity    VARCHAR(50)  DEFAULT 'info'
                  CHECK (severity IN ('critical','high','medium','low','info','warning')),
    read        BOOLEAN      DEFAULT false,
    status      VARCHAR(50)  DEFAULT 'unread',
    channel     VARCHAR(50)  DEFAULT 'in_app',
    created_at  TIMESTAMPTZ  DEFAULT NOW()
);

-- ============================================================
-- METRICS / LOGS / TRACES (time-series, kept short-term in PG)
-- ============================================================
CREATE TABLE IF NOT EXISTS metrics (
    id           BIGSERIAL    PRIMARY KEY,
    project_id   VARCHAR(50),
    tenant_id    VARCHAR(50),
    metric_name  VARCHAR(255) NOT NULL,
    value        DOUBLE PRECISION NOT NULL,
    labels       JSONB,
    timestamp    TIMESTAMPTZ  DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS logs (
    id          BIGSERIAL    PRIMARY KEY,
    project_id  VARCHAR(50),
    tenant_id   VARCHAR(50),
    level       VARCHAR(20)  NOT NULL DEFAULT 'INFO',
    message     TEXT         NOT NULL,
    service     VARCHAR(100),
    trace_id    VARCHAR(100),
    context     JSONB,
    timestamp   TIMESTAMPTZ  DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS traces (
    id          BIGSERIAL    PRIMARY KEY,
    project_id  VARCHAR(50),
    tenant_id   VARCHAR(50),
    trace_id    VARCHAR(100) NOT NULL,
    span_id     VARCHAR(100),
    service     VARCHAR(100),
    operation   VARCHAR(255),
    duration_ms INTEGER,
    status      VARCHAR(20)  DEFAULT 'OK',
    start_time  TIMESTAMPTZ  DEFAULT NOW()
);

-- ============================================================
-- ALERT RULES
-- ============================================================
CREATE TABLE IF NOT EXISTS alert_rules (
    id          VARCHAR(50)  PRIMARY KEY DEFAULT ('ar-' || LEFT(gen_random_uuid()::text, 8)),
    tenant_id   VARCHAR(50)  REFERENCES tenants(id) ON DELETE CASCADE,
    project_id  VARCHAR(50),
    name        VARCHAR(255) NOT NULL,
    description TEXT,
    condition   JSONB        NOT NULL DEFAULT '{}',
    severity    VARCHAR(50)  DEFAULT 'medium',
    channels    TEXT[]       DEFAULT ARRAY['in_app'],
    enabled     BOOLEAN      DEFAULT true,
    last_fired  TIMESTAMPTZ,
    created_at  TIMESTAMPTZ  DEFAULT NOW(),
    updated_at  TIMESTAMPTZ  DEFAULT NOW()
);

-- ============================================================
-- FEATURE FLAGS
-- ============================================================
CREATE TABLE IF NOT EXISTS feature_flags (
    id              SERIAL       PRIMARY KEY,
    name            VARCHAR(100) NOT NULL UNIQUE,
    description     TEXT,
    enabled_dev     BOOLEAN      DEFAULT true,
    enabled_staging BOOLEAN      DEFAULT true,
    enabled_prod    BOOLEAN      DEFAULT false,
    rollout_pct     INTEGER      DEFAULT 100 CHECK (rollout_pct BETWEEN 0 AND 100),
    updated_at      TIMESTAMPTZ  DEFAULT NOW()
);

-- ============================================================
-- AUDIT LOG
-- ============================================================
CREATE TABLE IF NOT EXISTS audit_log (
    id         BIGSERIAL    PRIMARY KEY,
    tenant_id  VARCHAR(50),
    actor      VARCHAR(255) NOT NULL,
    action     VARCHAR(255) NOT NULL,
    target     TEXT,
    ip_address INET,
    user_agent TEXT,
    metadata   JSONB,
    created_at TIMESTAMPTZ  DEFAULT NOW()
);

-- ============================================================
-- PLATFORM POLICIES  (managed by policy-service on startup)
-- ============================================================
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
);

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
);

CREATE TABLE IF NOT EXISTS initiative_policies (
    id                   VARCHAR(50) PRIMARY KEY DEFAULT ('ip-' || LEFT(gen_random_uuid()::text, 8)),
    initiative_id        VARCHAR(50) NOT NULL REFERENCES policy_initiatives(id) ON DELETE CASCADE,
    policy_definition_id VARCHAR(50) NOT NULL REFERENCES policy_definitions(id) ON DELETE CASCADE,
    parameter_overrides  JSONB       DEFAULT '{}',
    UNIQUE (initiative_id, policy_definition_id)
);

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
);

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
);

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
);

-- ============================================================
-- SEED DATA
-- ============================================================
INSERT INTO tenants (id, name, domain, plan, seats, region, health, mrr, status)
VALUES
  ('t-prod',   'Ascendion — Production', 'ascendion.com',         'enterprise', 412, 'us-west-2', 'Healthy',  5990, 'active'),
  ('t-eu',     'Ascendion — EU Tenant',  'eu.ascendion.com',      'enterprise', 178, 'eu-west-1', 'Degraded', 5990, 'active'),
  ('t-stg',    'Ascendion — Staging',    'staging.ascendion.com', 'business',    86, 'us-west-2', 'Healthy',  1490, 'active'),
  ('t-orion',  'Orion Labs',             'orionlabs.io',          'enterprise', 248, 'us-east-1', 'Healthy',  5990, 'active'),
  ('t-sandbox','Ascendion — Sandbox',    NULL,                    'developer',   12, 'us-east-1', 'Trial',       0, 'trial')
ON CONFLICT (id) DO NOTHING;

INSERT INTO users (id, tenant_id, email, name, role, status, permissions)
VALUES
  ('u-001','t-prod','emorrison@ascendion.com', 'Emmanuel Morrison','admin',              'active',ARRAY['read','write','admin']),
  ('u-002','t-prod','s.gregory@ascendion.com', 'Steven Gregory',   'security-engineer',  'active',ARRAY['read','write']),
  ('u-003','t-stg', 'd.fegans@ascendion.com',  'David Fegans',     'developer',          'active',ARRAY['read','write']),
  ('u-004','t-prod','t.atanda@ascendion.com',  'Temitope Atanda',  'operator',           'active',ARRAY['read','admin']),
  ('u-005','t-eu',  'twajid@ascendion.com',    'Tasneem Wajid',    'compliance-officer', 'active',ARRAY['read'])
ON CONFLICT (id) DO NOTHING;

INSERT INTO compliance_rules (id, tenant_id, name, framework, description, status, compliance_pct, loaded)
VALUES
  ('rule-001','t-prod','SOC 2 Type II - Access Controls', 'SOC 2',     'Logical and physical access controls',   'active',98.00,true),
  ('rule-002','t-prod','ISO 27001 - Risk Assessment',     'ISO 27001', 'InfoSec risk assessment process',        'active',94.00,true),
  ('rule-003','t-eu', 'GDPR - Data Protection',          'GDPR',      'Personal data processing requirements',  'active',100.0,true),
  ('rule-004','t-prod','HIPAA - PHI Security',           'HIPAA',     'PHI safeguards',                         'active',91.00,false),
  ('rule-005','t-prod','PCI DSS - Payment Security',     'PCI DSS',   'Payment card security standards',        'active',87.00,true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO feature_flags (name, description, enabled_dev, enabled_staging, enabled_prod)
VALUES
  ('ai.copilot.streaming',        'Enable AI streaming responses',       true,  true,  true),
  ('billing.annual-discount',     'Show annual pricing discount',        true,  true,  false),
  ('rbac.custom-roles',           'Allow custom role definitions',       true,  true,  true),
  ('observability.opentelemetry-v2','Use OTel v2 protocol',             true,  true,  false),
  ('security.auto-fix',           'Enable automated security fixes',     true,  false, false),
  ('policies.deploy-if-not-exists','Auto-deploy missing policies',      true,  false, false)
ON CONFLICT (name) DO NOTHING;

-- ============================================================
-- Original extensions (kept for compatibility)
-- ============================================================
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_tenants_created_at ON tenants(created_at);
CREATE INDEX IF NOT EXISTS idx_projects_tenant_id ON projects(tenant_id);
CREATE INDEX IF NOT EXISTS idx_projects_api_key ON projects(api_key);
CREATE INDEX IF NOT EXISTS idx_api_keys_project_id ON api_keys(project_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_active ON api_keys(active);
CREATE INDEX IF NOT EXISTS idx_scans_project_id ON scans(project_id);
CREATE INDEX IF NOT EXISTS idx_scans_status ON scans(status);
CREATE INDEX IF NOT EXISTS idx_scans_created_at ON scans(created_at);
CREATE INDEX IF NOT EXISTS idx_findings_scan_id ON findings(scan_id);
CREATE INDEX IF NOT EXISTS idx_findings_severity ON findings(severity);
CREATE INDEX IF NOT EXISTS idx_findings_category ON findings(category);
CREATE INDEX IF NOT EXISTS idx_findings_can_auto_fix ON findings(can_auto_fix);
CREATE INDEX IF NOT EXISTS idx_metrics_project_time ON metrics(project_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_metrics_name ON metrics(metric_name);
CREATE INDEX IF NOT EXISTS idx_logs_project_time ON logs(project_id, timestamp);
CREATE INDEX IF NOT EXISTS idx_logs_level ON logs(level);
CREATE INDEX IF NOT EXISTS idx_traces_project_time ON traces(project_id, start_time);
CREATE INDEX IF NOT EXISTS idx_traces_trace_id ON traces(trace_id);
CREATE INDEX IF NOT EXISTS idx_alert_rules_project_id ON alert_rules(project_id);
CREATE INDEX IF NOT EXISTS idx_alert_rules_enabled ON alert_rules(enabled);
CREATE INDEX IF NOT EXISTS idx_incidents_project_id ON incidents(project_id);
CREATE INDEX IF NOT EXISTS idx_incidents_status ON incidents(status);
CREATE INDEX IF NOT EXISTS idx_incidents_severity ON incidents(severity);
CREATE INDEX IF NOT EXISTS idx_notifications_project_id ON notifications(project_id);
CREATE INDEX IF NOT EXISTS idx_notifications_status ON notifications(status);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_active ON users(active);

-- Create trigger for updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply updated_at trigger to relevant tables
CREATE TRIGGER update_tenants_updated_at BEFORE UPDATE ON tenants
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_api_keys_updated_at BEFORE UPDATE ON api_keys
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_alert_rules_updated_at BEFORE UPDATE ON alert_rules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Create trigger for automatic notification_settings JSON
CREATE OR REPLACE FUNCTION set_default_notification_settings()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.notification_settings IS NULL THEN
        NEW.notification_settings = '{
            "email": {
                "enabled": true,
                "recipients": []
            },
            "slack": {
                "enabled": false,
                "channel": "#alerts"
            },
            "sms": {
                "enabled": false,
                "phoneNumber": ""
            },
            "discord": {
                "enabled": false,
                "channelId": ""
            },
            "webhook": {
                "enabled": false,
                "url": ""
            }
        }';
    END IF;
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER set_default_notification_settings_trigger BEFORE INSERT ON projects
    FOR EACH ROW EXECUTE FUNCTION set_default_notification_settings();

-- Create function for generating API keys
CREATE OR REPLACE FUNCTION generate_api_key()
RETURNS TRIGGER AS $$
BEGIN
    NEW.api_key = 'dk_' || replace(uuid_generate_v4()::text, '-', '');
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER generate_api_key_trigger BEFORE INSERT ON projects
    FOR EACH ROW EXECUTE FUNCTION generate_api_key();

-- Create view for active scans with statistics
CREATE OR REPLACE VIEW active_scans AS
SELECT 
    s.id,
    s.project_id,
    p.name as project_name,
    s.scan_type,
    s.status,
    s.total_files,
    s.findings_count,
    s.started_at,
    s.completed_at,
    CASE 
        WHEN s.status = 'processing' THEN NOW() - s.started_at
        WHEN s.status = 'completed' THEN s.completed_at - s.started_at
        ELSE NULL
    END as duration
FROM scans s
JOIN projects p ON s.project_id = p.id
WHERE s.status IN ('pending', 'processing')
ORDER BY s.started_at DESC;

-- Create view for project statistics
CREATE OR REPLACE VIEW project_statistics AS
SELECT 
    p.id as project_id,
    p.name as project_name,
    COUNT(DISTINCT s.id) as total_scans,
    COUNT(DISTINCT CASE WHEN s.status = 'completed' THEN s.id END) as completed_scans,
    COUNT(DISTINCT CASE WHEN s.status = 'failed' THEN s.id END) as failed_scans,
    COUNT(DISTINCT f.id) as total_findings,
    COUNT(DISTINCT CASE WHEN f.severity = 'critical' THEN f.id END) as critical_findings,
    COUNT(DISTINCT CASE WHEN f.severity = 'high' THEN f.id END) as high_findings,
    COUNT(DISTINCT CASE WHEN f.severity = 'medium' THEN f.id END) as medium_findings,
    COUNT(DISTINCT CASE WHEN f.severity = 'low' THEN f.id END) as low_findings,
    MAX(s.created_at) as last_scan_at,
    MAX(s.completed_at) as last_completed_at
FROM projects p
LEFT JOIN scans s ON p.id = s.project_id
LEFT JOIN findings f ON s.id = f.scan_id
GROUP BY p.id, p.name;

-- Create view for incident statistics
CREATE OR REPLACE VIEW incident_statistics AS
SELECT 
    i.project_id,
    p.name as project_name,
    COUNT(DISTINCT i.id) as total_incidents,
    COUNT(DISTINCT CASE WHEN i.status = 'open' THEN i.id END) as open_incidents,
    COUNT(DISTINCT CASE WHEN i.status = 'acknowledged' THEN i.id END) as acknowledged_incidents,
    COUNT(DISTINCT CASE WHEN i.status = 'resolved' THEN i.id END) as resolved_incidents,
    COUNT(DISTINCT CASE WHEN i.severity = 'critical' THEN i.id END) as critical_incidents,
    COUNT(DISTINCT CASE WHEN i.severity = 'high' THEN i.id END) as high_incidents,
    COUNT(DISTINCT CASE WHEN i.severity = 'medium' THEN i.id END) as medium_incidents,
    COUNT(DISTINCT CASE WHEN i.severity = 'low' THEN i.id END) as low_incidents,
    MAX(i.created_at) as last_incident_at
FROM incidents i
JOIN projects p ON i.project_id = p.id
GROUP BY i.project_id, p.name;

-- Create function for cleaning up old data
CREATE OR REPLACE FUNCTION cleanup_old_data()
RETURNS void AS $$
BEGIN
    -- Delete old metrics (keep 30 days)
    DELETE FROM metrics WHERE timestamp < NOW() - INTERVAL '30 days';
    
    -- Delete old logs (keep 7 days)
    DELETE FROM logs WHERE timestamp < NOW() - INTERVAL '7 days';
    
    -- Delete old traces (keep 7 days)
    DELETE FROM traces WHERE start_time < NOW() - INTERVAL '7 days';
    
    -- Delete old notifications (keep 30 days)
    DELETE FROM notifications WHERE created_at < NOW() - INTERVAL '30 days';
    
    -- Delete old failed scans (keep 90 days)
    DELETE FROM scans WHERE status = 'failed' AND created_at < NOW() - INTERVAL '90 days';
    
    RAISE NOTICE 'Old data cleanup completed';
END;
$$ language 'plpgsql';

-- Create function for project health score
CREATE OR REPLACE FUNCTION calculate_project_health_score(project_uuid UUID)
RETURNS NUMERIC AS $$
DECLARE
    total_scans INTEGER;
    completed_scans INTEGER;
    total_findings INTEGER;
    critical_findings INTEGER;
    high_findings INTEGER;
    medium_findings INTEGER;
    low_findings INTEGER;
    health_score NUMERIC;
BEGIN
    -- Get scan statistics
    SELECT COUNT(*) INTO total_scans
    FROM scans 
    WHERE project_id = project_uuid AND created_at > NOW() - INTERVAL '30 days';
    
    SELECT COUNT(*) INTO completed_scans
    FROM scans 
    WHERE project_id = project_uuid AND status = 'completed' AND created_at > NOW() - INTERVAL '30 days';
    
    -- Get finding statistics
    SELECT COUNT(*) INTO total_findings
    FROM findings f
    JOIN scans s ON f.scan_id = s.id
    WHERE s.project_id = project_uuid AND s.created_at > NOW() - INTERVAL '30 days';
    
    SELECT COUNT(*) INTO critical_findings
    FROM findings f
    JOIN scans s ON f.scan_id = s.id
    WHERE s.project_id = project_uuid AND f.severity = 'critical' AND s.created_at > NOW() - INTERVAL '30 days';
    
    SELECT COUNT(*) INTO high_findings
    FROM findings f
    JOIN scans s ON f.scan_id = s.id
    WHERE s.project_id = project_uuid AND f.severity = 'high' AND s.created_at > NOW() - INTERVAL '30 days';
    
    SELECT COUNT(*) INTO medium_findings
    FROM findings f
    JOIN scans s ON f.scan_id = s.id
    WHERE s.project_id = project_uuid AND f.severity = 'medium' AND s.created_at > NOW() - INTERVAL '30 days';
    
    SELECT COUNT(*) INTO low_findings
    FROM findings f
    JOIN scans s ON f.scan_id = s.id
    WHERE s.project_id = project_uuid AND f.severity = 'low' AND s.created_at > NOW() - INTERVAL '30 days';
    
    -- Calculate health score (0-100)
    -- Base score: 100
    -- Deductions: critical (-20 each), high (-10 each), medium (-5 each), low (-2 each)
    -- Bonus: completed scans (+1 each)
    health_score := 100.0;
    
    health_score := health_score - (critical_findings * 20.0);
    health_score := health_score - (high_findings * 10.0);
    health_score := health_score - (medium_findings * 5.0);
    health_score := health_score - (low_findings * 2.0);
    health_score := health_score + (completed_scans * 1.0);
    
    -- Ensure score is between 0 and 100
    health_score := GREATEST(0.0, LEAST(100.0, health_score));
    
    RETURN health_score;
END;
$$ language 'plpgsql';

-- Create stored procedure for generating project reports
CREATE OR REPLACE FUNCTION generate_project_report(project_uuid UUID, report_type TEXT DEFAULT 'summary')
RETURNS JSON AS $$
DECLARE
    report JSON;
    project_info RECORD;
    scan_stats RECORD;
    finding_stats RECORD;
    incident_stats RECORD;
    health_score NUMERIC;
BEGIN
    -- Get project information
    SELECT * INTO project_info
    FROM projects 
    WHERE id = project_uuid;
    
    -- Get scan statistics
    SELECT 
        COUNT(*) as total_scans,
        COUNT(CASE WHEN status = 'completed' THEN 1 END) as completed_scans,
        COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_scans,
        AVG(CASE WHEN status = 'completed' THEN EXTRACT(EPOCH FROM (completed_at - started_at)) END) as avg_duration
    INTO scan_stats
    FROM scans 
    WHERE project_id = project_uuid AND created_at > NOW() - INTERVAL '30 days';
    
    -- Get finding statistics
    SELECT 
        COUNT(*) as total_findings,
        COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_findings,
        COUNT(CASE WHEN severity = 'high' THEN 1 END) as high_findings,
        COUNT(CASE WHEN severity = 'medium' THEN 1 END) as medium_findings,
        COUNT(CASE WHEN severity = 'low' THEN 1 END) as low_findings,
        COUNT(CASE WHEN can_auto_fix = true THEN 1 END) as fixable_findings
    INTO finding_stats
    FROM findings f
    JOIN scans s ON f.scan_id = s.id
    WHERE s.project_id = project_uuid AND s.created_at > NOW() - INTERVAL '30 days';
    
    -- Get incident statistics
    SELECT 
        COUNT(*) as total_incidents,
        COUNT(CASE WHEN status = 'open' THEN 1 END) as open_incidents,
        COUNT(CASE WHEN status = 'resolved' THEN 1 END) as resolved_incidents,
        AVG(EXTRACT(EPOCH FROM (resolved_at - created_at))) FILTER (WHERE status = 'resolved') as avg_resolution_time
    INTO incident_stats
    FROM incidents 
    WHERE project_id = project_uuid AND created_at > NOW() - INTERVAL '30 days';
    
    -- Calculate health score
    health_score := calculate_project_health_score(project_uuid);
    
    -- Build report JSON
    report := json_build_object(
        'project', json_build_object(
            'id', project_info.id,
            'name', project_info.name,
            'created_at', project_info.created_at,
            'environment', project_info.environment
        ),
        'period', '30 days',
        'generated_at', NOW(),
        'scans', json_build_object(
            'total', COALESCE(scan_stats.total_scans, 0),
            'completed', COALESCE(scan_stats.completed_scans, 0),
            'failed', COALESCE(scan_stats.failed_scans, 0),
            'success_rate', CASE 
                WHEN scan_stats.total_scans > 0 THEN 
                    ROUND((scan_stats.completed_scans::NUMERIC / scan_stats.total_scans) * 100, 2)
                ELSE 0 
            END,
            'avg_duration_seconds', COALESCE(scan_stats.avg_duration, 0)
        ),
        'findings', json_build_object(
            'total', COALESCE(finding_stats.total_findings, 0),
            'critical', COALESCE(finding_stats.critical_findings, 0),
            'high', COALESCE(finding_stats.high_findings, 0),
            'medium', COALESCE(finding_stats.medium_findings, 0),
            'low', COALESCE(finding_stats.low_findings, 0),
            'fixable', COALESCE(finding_stats.fixable_findings, 0)
        ),
        'incidents', json_build_object(
            'total', COALESCE(incident_stats.total_incidents, 0),
            'open', COALESCE(incident_stats.open_incidents, 0),
            'resolved', COALESCE(incident_stats.resolved_incidents, 0),
            'avg_resolution_time_seconds', COALESCE(incident_stats.avg_resolution_time, 0)
        ),
        'health_score', ROUND(health_score, 2)
    );
    
    RETURN report;
END;
$$ language 'plpgsql';

-- Insert default admin user (password: admin123)
INSERT INTO users (id, email, password_hash, role, permissions, active, created_at)
VALUES (
    uuid_generate_v4(),
    'admin@devsecops.com',
    '$2b$12$rQK8Z8Z8Z8Z8Z8Z8Z8Z8ZO9Z8Z8Z8Z8Z8Z8Z8Z8Z8Z8Z8Z8Z8Z8Z8Z8Z8Z8',
    'admin',
    '["*"]',
    true,
    NOW()
) ON CONFLICT (email) DO NOTHING;

-- Create sample tenant and project for testing
INSERT INTO tenants (id, name, domain, plan, created_at)
VALUES (
    uuid_generate_v4(),
    'Default Organization',
    'devsecops.com',
    'enterprise',
    NOW()
) ON CONFLICT DO NOTHING;

-- Grant necessary permissions
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO devsecops;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO devsecops;
GRANT ALL PRIVILEGES ON ALL FUNCTIONS IN SCHEMA public TO devsecops;

-- Log initialization
DO $$
BEGIN
    RAISE NOTICE 'Unified DevSecOps Platform database initialized successfully';
    RAISE NOTICE 'Schema version: 1.0.0';
    RAISE NOTICE 'Created at: %', NOW();
END $$;
