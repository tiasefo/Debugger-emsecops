/**
 * Built-in Policy Initiatives
 * Each initiative groups built-in policy definitions by their rule_id.
 * Seeded at startup; tenants may fork these to create custom initiatives.
 */

const INITIATIVES = [
  {
    id: 'ini-builtin-owasp-top10',
    name: 'OWASP Top 10 — 2021',
    category: 'Application Security',
    description:
      'The OWASP Top 10 is the industry-standard list of the most critical web application security risks. ' +
      'Assigning this initiative audits or blocks the 10 most prevalent vulnerability categories on every scan.',
    is_builtin: true,
    status: 'GA',
    version: '2021.1.0',
    policy_rule_ids: [
      'OWASP-A01-2021',
      'OWASP-A02-2021',
      'OWASP-A03-2021',
      'OWASP-A04-2021',
      'OWASP-A05-2021',
      'OWASP-A06-2021',
      'OWASP-A07-2021',
      'OWASP-A08-2021',
      'OWASP-A09-2021',
      'OWASP-A10-2021',
    ],
  },
  {
    id: 'ini-builtin-cis-containers',
    name: 'CIS Container & Kubernetes Security',
    category: 'Infrastructure Security',
    description:
      'CIS Benchmark controls for Docker and Kubernetes workloads. Covers container image hygiene, ' +
      'pod security context, and secret management best practices.',
    is_builtin: true,
    status: 'GA',
    version: '1.8.0',
    policy_rule_ids: [
      'CIS-K8S-5.1',
      'CIS-K8S-5.2',
      'CIS-K8S-5.4',
      'CIS-DOCKER-4.1',
      'CIS-DOCKER-4.6',
    ],
  },
  {
    id: 'ini-builtin-nist-csf',
    name: 'NIST CSF 2.0 — Core Controls',
    category: 'Risk Management',
    description:
      'NIST Cybersecurity Framework 2.0 core controls mapped to the Sentinel platform. ' +
      'Covers access control, data security, continuous monitoring, and incident response planning.',
    is_builtin: true,
    status: 'GA',
    version: '2.0.0',
    policy_rule_ids: [
      'NIST-PR-AC-1',
      'NIST-DE-CM-1',
      'NIST-PR-DS-1',
      'NIST-RS-RP-1',
    ],
  },
  {
    id: 'ini-builtin-pci-dss-v4',
    name: 'PCI DSS v4 — Software Security',
    category: 'Compliance',
    description:
      'PCI DSS v4 requirements focused on software security, strong authentication, and audit logging ' +
      'for organisations handling payment card data.',
    is_builtin: true,
    status: 'GA',
    version: '4.0.1',
    policy_rule_ids: [
      'PCI-R6.2',
      'PCI-R8.2',
      'PCI-R10.2',
    ],
  },
  {
    id: 'ini-builtin-gdpr',
    name: 'GDPR — Data Privacy Baseline',
    category: 'Compliance',
    description:
      'Essential GDPR controls: encryption of personal data, privacy-by-design, and right-to-erasure ' +
      'support. Designed for SaaS platforms operating in or serving EU residents.',
    is_builtin: true,
    status: 'GA',
    version: '1.0.0',
    policy_rule_ids: [
      'GDPR-ART32',
      'GDPR-ART25',
      'GDPR-ART17',
    ],
  },
  {
    id: 'ini-builtin-supply-chain',
    name: 'Supply Chain Security (SLSA Level 1-2)',
    category: 'Supply Chain',
    description:
      'SLSA framework controls targeting build provenance, elimination of hardcoded credentials, ' +
      'and deterministic dependency pinning to protect the software supply chain.',
    is_builtin: true,
    status: 'GA',
    version: '1.1.0',
    policy_rule_ids: [
      'SLSA-L1-PROVENANCE',
      'SLSA-L2-NO-HARDCODED-CREDS',
      'SLSA-DEP-PINNING',
    ],
  },
  {
    id: 'ini-builtin-soc2-security',
    name: 'SOC 2 Type II — Security Trust Criteria',
    category: 'Compliance',
    description:
      'Maps to the SOC 2 Security (CC) trust service criteria. Bundles the most impactful controls ' +
      'across access management, encryption, logging, and vulnerability management.',
    is_builtin: true,
    status: 'GA',
    version: '2017.1.0',
    policy_rule_ids: [
      'OWASP-A02-2021',  // Cryptographic failures
      'OWASP-A03-2021',  // Injection
      'OWASP-A04-2021',  // Hardcoded secrets
      'OWASP-A07-2021',  // Auth failures
      'NIST-PR-AC-1',    // Least privilege
      'NIST-PR-DS-1',    // Encryption at rest
      'NIST-DE-CM-1',    // Monitoring
      'CIS-K8S-5.1',     // Non-root containers
      'SLSA-L2-NO-HARDCODED-CREDS',
    ],
  },
];

module.exports = INITIATIVES;
