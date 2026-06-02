/**
 * Built-in Policy Definitions
 * Covers: OWASP Top 10 (2021), CIS Benchmarks (K8s/Docker),
 *         NIST CSF 2.0, PCI DSS v4, GDPR/Data Privacy, Supply-Chain / SLSA
 *
 * rule_logic.match_findings  — array of rule_id values from the security-analyzer
 *                              (mapped to findings.rule_id in the DB)
 * rule_logic.condition       — 'any' (at least 1 match = NonCompliant)
 *                            | 'count_gte:<n>' (n or more = NonCompliant)
 */

const DEFINITIONS = [
  // ─── OWASP Top 10 : 2021 ───────────────────────────────────────────────────
  {
    rule_id: 'OWASP-A01-2021',
    name: 'Broken Access Control',
    category: 'OWASP Top 10',
    description:
      'Detects missing or incorrect authorization checks, IDOR patterns, and path-traversal that bypass access restrictions.',
    effect: 'Audit',
    severity: 'critical',
    frameworks: ['OWASP', 'SOC2', 'ISO27001'],
    rule_logic: {
      match_findings: ['broken-access-control', 'idor', 'path-traversal', 'missing-auth'],
      condition: 'any',
    },
    remediation:
      'Enforce server-side access checks on every resource request. Use an allowlist rather than blocklist approach.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'OWASP-A02-2021',
    name: 'Cryptographic Failures',
    category: 'OWASP Top 10',
    description:
      'Identifies use of weak/deprecated algorithms (MD5, SHA-1, DES, RC4), missing encryption, and cleartext transmission of sensitive data.',
    effect: 'Deny',
    severity: 'critical',
    frameworks: ['OWASP', 'PCI-DSS', 'HIPAA', 'SOC2'],
    rule_logic: {
      match_findings: ['insecure-crypto', 'weak-hash', 'cleartext-credentials', 'no-tls'],
      condition: 'any',
    },
    remediation:
      'Use AES-256-GCM or ChaCha20-Poly1305 for encryption, bcrypt/argon2 for passwords. Enforce TLS 1.2+ everywhere.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'OWASP-A03-2021',
    name: 'Injection',
    category: 'OWASP Top 10',
    description:
      'Detects SQL injection, command injection, LDAP injection, XSS, and template injection vulnerabilities.',
    effect: 'Deny',
    severity: 'critical',
    frameworks: ['OWASP', 'SOC2', 'PCI-DSS'],
    rule_logic: {
      match_findings: ['sql-injection', 'command-injection', 'xss', 'template-injection', 'ldap-injection'],
      condition: 'any',
    },
    remediation:
      'Use parameterized queries, ORM libraries, strict output encoding, and Content-Security-Policy headers.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'OWASP-A04-2021',
    name: 'Insecure Design',
    category: 'OWASP Top 10',
    description:
      'Flags hardcoded secrets, credentials in source, and missing threat-modelling mitigations such as rate-limit bypass.',
    effect: 'Deny',
    severity: 'high',
    frameworks: ['OWASP', 'SOC2'],
    rule_logic: {
      match_findings: ['hardcoded-secret', 'hardcoded-credential', 'hardcoded-api-key', 'hardcoded-password'],
      condition: 'any',
    },
    remediation:
      'Externalise all secrets to a vault (e.g., HashiCorp Vault, AWS Secrets Manager). Rotate immediately on detection.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'OWASP-A05-2021',
    name: 'Security Misconfiguration',
    category: 'OWASP Top 10',
    description:
      'Detects debug mode enabled in production, directory listing, default credentials, and verbose error pages.',
    effect: 'Audit',
    severity: 'high',
    frameworks: ['OWASP', 'CIS', 'SOC2'],
    rule_logic: {
      match_findings: ['debug-enabled-prod', 'default-credentials', 'verbose-errors', 'directory-listing'],
      condition: 'any',
    },
    remediation:
      'Disable debug mode, remove default accounts, suppress detailed error messages in production.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'OWASP-A06-2021',
    name: 'Vulnerable & Outdated Components',
    category: 'OWASP Top 10',
    description:
      'Identifies known-CVE dependencies via SCA scans. Triggers when a dependency has a CVSS score ≥ 7.0.',
    effect: 'Audit',
    severity: 'high',
    frameworks: ['OWASP', 'SLSA', 'SOC2'],
    rule_logic: {
      match_findings: ['vulnerable-dependency', 'outdated-dependency', 'cve-dependency'],
      condition: 'any',
    },
    remediation: 'Update to a patched version or apply vendor mitigations. Track via SCA scanning on every commit.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'OWASP-A07-2021',
    name: 'Identification & Authentication Failures',
    category: 'OWASP Top 10',
    description:
      'Detects missing MFA enforcement, weak session tokens, insecure password storage, and no account lockout.',
    effect: 'Deny',
    severity: 'high',
    frameworks: ['OWASP', 'SOC2', 'ISO27001'],
    rule_logic: {
      match_findings: ['missing-mfa', 'weak-session-token', 'no-account-lockout', 'insecure-password-storage'],
      condition: 'any',
    },
    remediation:
      'Enforce MFA, use secure random session IDs, store passwords with bcrypt/argon2, implement account lockout.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'OWASP-A08-2021',
    name: 'Software & Data Integrity Failures',
    category: 'OWASP Top 10',
    description:
      'Flags insecure deserialization, unsigned CI/CD pipelines, missing subresource integrity, and untrusted plugin loading.',
    effect: 'Audit',
    severity: 'high',
    frameworks: ['OWASP', 'SLSA'],
    rule_logic: {
      match_findings: ['insecure-deserialization', 'missing-sri', 'untrusted-plugin', 'unsafe-reflection'],
      condition: 'any',
    },
    remediation:
      'Enable SRI for CDN assets, sign pipeline artifacts, avoid deserialising untrusted data, apply SLSA provenance.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'OWASP-A09-2021',
    name: 'Security Logging & Monitoring Failures',
    category: 'OWASP Top 10',
    description:
      'Detects absence of audit logging on authentication events, failed access, and admin operations.',
    effect: 'Audit',
    severity: 'medium',
    frameworks: ['OWASP', 'SOC2', 'PCI-DSS'],
    rule_logic: {
      match_findings: ['missing-audit-log', 'no-login-logging', 'silent-auth-failure'],
      condition: 'any',
    },
    remediation: 'Ensure all auth and admin events produce structured logs forwarded to a SIEM.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'OWASP-A10-2021',
    name: 'Server-Side Request Forgery (SSRF)',
    category: 'OWASP Top 10',
    description: 'Identifies code patterns where user-supplied URLs are fetched server-side without validation.',
    effect: 'Deny',
    severity: 'high',
    frameworks: ['OWASP'],
    rule_logic: {
      match_findings: ['ssrf', 'open-redirect', 'unvalidated-redirect'],
      condition: 'any',
    },
    remediation:
      'Allowlist permitted external hosts. Validate and sanitize all URLs before server-side fetch operations.',
    version: '1.0.0',
    is_builtin: true,
  },

  // ─── CIS Benchmarks — Kubernetes / Docker ─────────────────────────────────
  {
    rule_id: 'CIS-K8S-5.1',
    name: 'No containers running as root',
    category: 'CIS Kubernetes',
    description: 'Pods must set runAsNonRoot=true and runAsUser > 0 in their security context.',
    effect: 'Audit',
    severity: 'high',
    frameworks: ['CIS', 'SOC2'],
    rule_logic: { match_findings: ['container-runs-as-root', 'missing-run-as-non-root'], condition: 'any' },
    remediation: 'Set securityContext.runAsNonRoot: true and securityContext.runAsUser: <non-zero-uid>.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'CIS-K8S-5.2',
    name: 'No privileged pod capabilities (hostPID/hostIPC/hostNetwork)',
    category: 'CIS Kubernetes',
    description: 'Pods must not use hostPID, hostIPC, or hostNetwork unless explicitly exempted.',
    effect: 'Deny',
    severity: 'critical',
    frameworks: ['CIS'],
    rule_logic: { match_findings: ['host-pid', 'host-ipc', 'host-network', 'privileged-container'], condition: 'any' },
    remediation: 'Remove hostPID/hostIPC/hostNetwork from pod spec. Use PodSecurity admission to enforce.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'CIS-K8S-5.4',
    name: 'No secrets in environment variables',
    category: 'CIS Kubernetes',
    description: 'Secrets must not be passed as plain-text env vars; use secretKeyRef or mounted secret volumes.',
    effect: 'Audit',
    severity: 'high',
    frameworks: ['CIS', 'SOC2'],
    rule_logic: { match_findings: ['secret-in-env-var', 'plaintext-secret-env'], condition: 'any' },
    remediation: 'Mount secrets as volumes or use secretKeyRef. Consider HashiCorp Vault agent injection.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'CIS-DOCKER-4.1',
    name: 'No root user in container image',
    category: 'CIS Docker',
    description: 'Dockerfile must not use USER root or omit a USER instruction (defaults to root).',
    effect: 'Deny',
    severity: 'high',
    frameworks: ['CIS', 'SOC2'],
    rule_logic: { match_findings: ['dockerfile-root-user', 'missing-user-instruction'], condition: 'any' },
    remediation: 'Add a non-root USER instruction in your Dockerfile after installing dependencies.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'CIS-DOCKER-4.6',
    name: 'Container image has HEALTHCHECK',
    category: 'CIS Docker',
    description: 'Dockerfile must include a HEALTHCHECK instruction to enable liveness tracking.',
    effect: 'Audit',
    severity: 'low',
    frameworks: ['CIS'],
    rule_logic: { match_findings: ['missing-healthcheck'], condition: 'any' },
    remediation: 'Add HEALTHCHECK --interval=30s CMD curl -f http://localhost:<port>/health || exit 1.',
    version: '1.0.0',
    is_builtin: true,
  },

  // ─── NIST CSF 2.0 ─────────────────────────────────────────────────────────
  {
    rule_id: 'NIST-PR-AC-1',
    name: 'Access Control — Least Privilege',
    category: 'NIST CSF 2.0',
    description: 'Identifies overly permissive IAM policies, wildcard permissions, and missing role boundaries.',
    effect: 'Audit',
    severity: 'high',
    frameworks: ['NIST', 'SOC2', 'ISO27001'],
    rule_logic: { match_findings: ['wildcard-iam', 'overpermissive-role', 'missing-least-privilege'], condition: 'any' },
    remediation: 'Apply least-privilege principle: grant only required permissions per role.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'NIST-DE-CM-1',
    name: 'Continuous Monitoring — Alerting Coverage',
    category: 'NIST CSF 2.0',
    description: 'Requires that all services expose /metrics and /health endpoints consumed by the observability stack.',
    effect: 'Audit',
    severity: 'medium',
    frameworks: ['NIST', 'SOC2'],
    rule_logic: { match_findings: ['missing-metrics-endpoint', 'missing-health-endpoint'], condition: 'any' },
    remediation: 'Expose Prometheus /metrics and /health HTTP endpoints on every microservice.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'NIST-PR-DS-1',
    name: 'Data Security — Encryption at Rest',
    category: 'NIST CSF 2.0',
    description: 'Flags storage resources without server-side encryption or unencrypted backup configurations.',
    effect: 'Deny',
    severity: 'critical',
    frameworks: ['NIST', 'HIPAA', 'PCI-DSS'],
    rule_logic: { match_findings: ['unencrypted-storage', 'unencrypted-backup', 'no-kms'], condition: 'any' },
    remediation: 'Enable SSE-KMS or SSE-AES256 on all storage. Enforce via IaC policy.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'NIST-RS-RP-1',
    name: 'Response Planning — Incident Runbooks',
    category: 'NIST CSF 2.0',
    description: 'Validates that critical-severity findings automatically trigger incident creation in the rules-engine.',
    effect: 'Audit',
    severity: 'medium',
    frameworks: ['NIST', 'SOC2'],
    rule_logic: { match_findings: ['no-incident-on-critical'], condition: 'any' },
    remediation:
      'Configure rules-engine to auto-create incidents for all critical-severity findings without an existing open incident.',
    version: '1.0.0',
    is_builtin: true,
  },

  // ─── PCI DSS v4 ───────────────────────────────────────────────────────────
  {
    rule_id: 'PCI-R6.2',
    name: 'No known vulnerabilities in payment-processing code',
    category: 'PCI DSS v4',
    description:
      'SCA scan must produce zero critical/high CVEs in libraries used by payment processing components.',
    effect: 'Deny',
    severity: 'critical',
    frameworks: ['PCI-DSS'],
    rule_logic: { match_findings: ['cve-critical', 'cve-high'], condition: 'any' },
    remediation: 'Upgrade affected dependencies. If no patch is available, apply vendor mitigation and document.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'PCI-R8.2',
    name: 'Strong authentication for all users',
    category: 'PCI DSS v4',
    description: 'MFA must be enforced for all user accounts with access to cardholder data environment.',
    effect: 'Deny',
    severity: 'critical',
    frameworks: ['PCI-DSS'],
    rule_logic: { match_findings: ['missing-mfa', 'weak-password-policy'], condition: 'any' },
    remediation: 'Enable MFA for all accounts. Enforce password complexity ≥ 12 chars with mixed character types.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'PCI-R10.2',
    name: 'Audit logging for all access to cardholder data',
    category: 'PCI DSS v4',
    description:
      'All read, write, and delete operations on cardholder data must produce immutable audit log entries.',
    effect: 'Audit',
    severity: 'high',
    frameworks: ['PCI-DSS'],
    rule_logic: { match_findings: ['missing-audit-log', 'mutable-audit-log', 'no-login-logging'], condition: 'any' },
    remediation: 'Implement append-only audit logs forwarded to a tamper-evident log aggregator.',
    version: '1.0.0',
    is_builtin: true,
  },

  // ─── GDPR / Data Privacy ─────────────────────────────────────────────────
  {
    rule_id: 'GDPR-ART32',
    name: 'Encryption of Personal Data',
    category: 'GDPR',
    description:
      'All fields containing PII (email, name, phone, address) must be encrypted at rest and in transit.',
    effect: 'Deny',
    severity: 'critical',
    frameworks: ['GDPR', 'ISO27001'],
    rule_logic: { match_findings: ['pii-in-cleartext', 'unencrypted-pii', 'pii-in-logs'], condition: 'any' },
    remediation:
      'Encrypt PII columns at rest using pgcrypto or application-layer encryption. Strip PII from log output.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'GDPR-ART25',
    name: 'Privacy by Design',
    category: 'GDPR',
    description:
      'Data minimisation check: APIs must not expose more personal data fields than explicitly required by their stated purpose.',
    effect: 'Audit',
    severity: 'medium',
    frameworks: ['GDPR'],
    rule_logic: { match_findings: ['excessive-data-exposure', 'unnecessary-pii-field'], condition: 'any' },
    remediation: 'Apply response projection to return only required fields. Review API contracts against data-purpose docs.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'GDPR-ART17',
    name: 'Right to Erasure Support',
    category: 'GDPR',
    description:
      'Platform must provide a verifiable data-deletion endpoint per tenant. Flags if no deletion handler is found.',
    effect: 'Audit',
    severity: 'high',
    frameworks: ['GDPR'],
    rule_logic: { match_findings: ['missing-data-deletion-endpoint', 'no-right-to-erasure'], condition: 'any' },
    remediation: 'Implement DELETE /tenants/:id/data endpoint that cascades deletion across all user records.',
    version: '1.0.0',
    is_builtin: true,
  },

  // ─── Supply Chain Security / SLSA ────────────────────────────────────────
  {
    rule_id: 'SLSA-L1-PROVENANCE',
    name: 'Build Provenance Required',
    category: 'Supply Chain Security',
    description: 'All container images must be built by a verifiable CI pipeline with signed provenance attestation.',
    effect: 'Audit',
    severity: 'medium',
    frameworks: ['SLSA', 'SOC2'],
    rule_logic: { match_findings: ['missing-build-provenance', 'unsigned-image'], condition: 'any' },
    remediation: 'Use GitHub Actions with Sigstore/cosign to generate and attach SLSA provenance attestation.',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'SLSA-L2-NO-HARDCODED-CREDS',
    name: 'No Hardcoded Credentials in Source or CI',
    category: 'Supply Chain Security',
    description: 'Secrets scans must pass with zero findings across source code and CI pipeline configuration files.',
    effect: 'Deny',
    severity: 'critical',
    frameworks: ['SLSA', 'OWASP', 'SOC2'],
    rule_logic: {
      match_findings: ['hardcoded-secret', 'hardcoded-credential', 'hardcoded-api-key', 'hardcoded-password', 'secret-in-ci'],
      condition: 'any',
    },
    remediation: 'Rotate all exposed credentials immediately. Use CI secret stores (e.g., GitHub Secrets, Vault).',
    version: '1.0.0',
    is_builtin: true,
  },
  {
    rule_id: 'SLSA-DEP-PINNING',
    name: 'Dependencies must use exact version pinning',
    category: 'Supply Chain Security',
    description:
      'package.json, requirements.txt, and CI actions must not use floating version ranges or "latest" tags.',
    effect: 'Audit',
    severity: 'medium',
    frameworks: ['SLSA'],
    rule_logic: { match_findings: ['unpinned-dependency', 'floating-version-range', 'latest-image-tag'], condition: 'any' },
    remediation:
      'Pin all dependencies to exact versions. Use lock files (package-lock.json, poetry.lock) committed to source.',
    version: '1.0.0',
    is_builtin: true,
  },
];

module.exports = DEFINITIONS;
