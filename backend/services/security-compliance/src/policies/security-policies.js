const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const logger = require('../utils/logger');

class SecurityPolicyManager {
  constructor() {
    this.policies = new Map();
    this.policyTemplates = new Map();
    this.complianceFrameworks = new Map();
    this.policyViolations = new Map();
    this.initialized = false;
  }

  async initialize() {
    try {
      // Load default security policies
      await this.loadDefaultPolicies();
      
      // Load policy templates
      await this.loadPolicyTemplates();
      
      // Load compliance frameworks
      await this.loadComplianceFrameworks();
      
      this.initialized = true;
      logger.info('Security policy manager initialized successfully');
      
      return true;
    } catch (error) {
      logger.error('Failed to initialize security policy manager:', error.message);
      return false;
    }
  }

  async loadDefaultPolicies() {
    const defaultPolicies = {
      // Authentication and Authorization Policies
      'auth-policy': {
        id: 'auth-policy',
        name: 'Authentication and Authorization Policy',
        version: '1.0.0',
        category: 'identity',
        description: 'Defines authentication and authorization requirements',
        enabled: true,
        severity: 'critical',
        rules: [
          {
            id: 'auth-mfa-required',
            name: 'Multi-Factor Authentication Required',
            description: 'All users must enable MFA for account access',
            enabled: true,
            severity: 'high',
            check: (context) => {
              return context.user?.mfaEnabled === true;
            },
            remediation: 'Enable MFA for user account'
          },
          {
            id: 'auth-session-timeout',
            name: 'Session Timeout Policy',
            description: 'User sessions must timeout after 30 minutes of inactivity',
            enabled: true,
            severity: 'medium',
            parameters: {
              maxSessionDuration: 1800000 // 30 minutes
            },
            check: (context) => {
              const sessionAge = Date.now() - context.session?.createdAt;
              return sessionAge < 1800000;
            },
            remediation: 'Implement session timeout mechanism'
          },
          {
            id: 'auth-password-policy',
            name: 'Password Policy',
            description: 'Passwords must meet complexity requirements',
            enabled: true,
            severity: 'medium',
            parameters: {
              minLength: 12,
              requireUppercase: true,
              requireLowercase: true,
              requireNumbers: true,
              requireSpecialChars: true,
              preventReuse: 5
            },
            check: (context) => {
              const password = context.password;
              if (!password) return false;
              
              return password.length >= 12 &&
                     /[A-Z]/.test(password) &&
                     /[a-z]/.test(password) &&
                     /\d/.test(password) &&
                     /[!@#$%^&*(),.?":{}|<>]/.test(password);
            },
            remediation: 'Update password to meet complexity requirements'
          }
        ],
        complianceFrameworks: ['SOC2', 'ISO27001', 'GDPR']
      },

      // Data Protection Policies
      'data-protection-policy': {
        id: 'data-protection-policy',
        name: 'Data Protection Policy',
        version: '1.0.0',
        category: 'data',
        description: 'Defines data protection and encryption requirements',
        enabled: true,
        severity: 'critical',
        rules: [
          {
            id: 'data-encryption-at-rest',
            name: 'Data Encryption at Rest',
            description: 'All sensitive data must be encrypted at rest',
            enabled: true,
            severity: 'critical',
            check: (context) => {
              return context.data?.encrypted === true;
            },
            remediation: 'Enable encryption for sensitive data storage'
          },
          {
            id: 'data-encryption-in-transit',
            name: 'Data Encryption in Transit',
            description: 'All data in transit must be encrypted using TLS 1.2+',
            enabled: true,
            severity: 'critical',
            check: (context) => {
              return context.connection?.protocol === 'https' || 
                     context.connection?.tlsVersion >= '1.2';
            },
            remediation: 'Enable TLS 1.2+ for all data transmission'
          },
          {
            id: 'data-classification',
            name: 'Data Classification Policy',
            description: 'All data must be classified according to sensitivity',
            enabled: true,
            severity: 'medium',
            check: (context) => {
              return context.data?.classification && 
                     ['public', 'internal', 'confidential', 'restricted'].includes(context.data.classification);
            },
            remediation: 'Classify data according to sensitivity levels'
          },
          {
            id: 'data-retention',
            name: 'Data Retention Policy',
            description: 'Data must be retained according to retention schedules',
            enabled: true,
            severity: 'medium',
            parameters: {
              maxRetentionDays: 2555 // 7 years for audit data
            },
            check: (context) => {
              const dataAge = Date.now() - context.data?.createdAt;
              return dataAge < (2555 * 24 * 60 * 60 * 1000);
            },
            remediation: 'Implement data retention and deletion policies'
          }
        ],
        complianceFrameworks: ['SOC2', 'ISO27001', 'GDPR', 'HIPAA']
      },

      // Access Control Policies
      'access-control-policy': {
        id: 'access-control-policy',
        name: 'Access Control Policy',
        version: '1.0.0',
        category: 'access',
        description: 'Defines access control and privilege management',
        enabled: true,
        severity: 'high',
        rules: [
          {
            id: 'access-least-privilege',
            name: 'Least Privilege Principle',
            description: 'Users must have minimum necessary access',
            enabled: true,
            severity: 'high',
            check: (context) => {
              return context.user?.permissions?.length <= context.user?.requiredPermissions;
            },
            remediation: 'Review and minimize user permissions'
          },
          {
            id: 'access-segregation',
            name: 'Duty Segregation',
            description: 'Critical functions must require multiple approvers',
            enabled: true,
            severity: 'medium',
            check: (context) => {
              return context.action?.approvers?.length >= 2 || 
                     context.action?.riskLevel !== 'high';
            },
            remediation: 'Implement segregation of duties for critical functions'
          },
          {
            id: 'access-review',
            name: 'Access Review Policy',
            description: 'Access rights must be reviewed quarterly',
            enabled: true,
            severity: 'medium',
            parameters: {
              reviewIntervalDays: 90
            },
            check: (context) => {
              const lastReview = context.user?.lastAccessReview;
              const daysSinceReview = (Date.now() - lastReview) / (24 * 60 * 60 * 1000);
              return daysSinceReview <= 90;
            },
            remediation: 'Conduct quarterly access reviews'
          }
        ],
        complianceFrameworks: ['SOC2', 'ISO27001']
      },

      // Network Security Policies
      'network-security-policy': {
        id: 'network-security-policy',
        name: 'Network Security Policy',
        version: '1.0.0',
        category: 'network',
        description: 'Defines network security and firewall requirements',
        enabled: true,
        severity: 'high',
        rules: [
          {
            id: 'network-firewall',
            name: 'Firewall Configuration',
            description: 'All network traffic must pass through firewall',
            enabled: true,
            severity: 'high',
            check: (context) => {
              return context.network?.firewallEnabled === true;
            },
            remediation: 'Configure and enable network firewall'
          },
          {
            id: 'network-vlan-segmentation',
            name: 'VLAN Segmentation',
            description: 'Network must be segmented by security zone',
            enabled: true,
            severity: 'medium',
            check: (context) => {
              return context.network?.segmented === true;
            },
            remediation: 'Implement network segmentation'
          },
          {
            id: 'network-ddos-protection',
            name: 'DDoS Protection',
            description: 'DDoS protection must be enabled',
            enabled: true,
            severity: 'medium',
            check: (context) => {
              return context.network?.ddosProtection === true;
            },
            remediation: 'Enable DDoS protection services'
          }
        ],
        complianceFrameworks: ['SOC2', 'ISO27001']
      },

      // Application Security Policies
      'app-security-policy': {
        id: 'app-security-policy',
        name: 'Application Security Policy',
        version: '1.0.0',
        category: 'application',
        description: 'Defines application security requirements',
        enabled: true,
        severity: 'high',
        rules: [
          {
            id: 'app-security-headers',
            name: 'Security Headers',
            description: 'All applications must implement security headers',
            enabled: true,
            severity: 'medium',
            check: (context) => {
              const headers = context.response?.headers || {};
              return headers['x-frame-options'] && 
                     headers['x-content-type-options'] && 
                     headers['x-xss-protection'];
            },
            remediation: 'Implement required security headers'
          },
          {
            id: 'app-input-validation',
            name: 'Input Validation',
            description: 'All user input must be validated and sanitized',
            enabled: true,
            severity: 'high',
            check: (context) => {
              return context.input?.validated === true && 
                     context.input?.sanitized === true;
            },
            remediation: 'Implement input validation and sanitization'
          },
          {
            id: 'app-error-handling',
            name: 'Secure Error Handling',
            description: 'Error messages must not expose sensitive information',
            enabled: true,
            severity: 'medium',
            check: (context) => {
              const errorMessage = context.error?.message || '';
              return !errorMessage.includes('password') && 
                     !errorMessage.includes('token') && 
                     !errorMessage.includes('key');
            },
            remediation: 'Implement secure error handling'
          }
        ],
        complianceFrameworks: ['SOC2', 'ISO27001', 'OWASP']
      },

      // Logging and Monitoring Policies
      'logging-policy': {
        id: 'logging-policy',
        name: 'Logging and Monitoring Policy',
        version: '1.0.0',
        category: 'monitoring',
        description: 'Defines logging and monitoring requirements',
        enabled: true,
        severity: 'medium',
        rules: [
          {
            id: 'logging-audit-trail',
            name: 'Audit Trail Logging',
            description: 'All significant events must be logged',
            enabled: true,
            severity: 'high',
            check: (context) => {
              return context.event?.logged === true && 
                     context.event?.auditTrail === true;
            },
            remediation: 'Enable comprehensive audit logging'
          },
          {
            id: 'logging-log-retention',
            name: 'Log Retention Policy',
            description: 'Logs must be retained for minimum 1 year',
            enabled: true,
            severity: 'medium',
            parameters: {
              minRetentionDays: 365
            },
            check: (context) => {
              const logAge = Date.now() - context.log?.timestamp;
              return logAge < (365 * 24 * 60 * 60 * 1000);
            },
            remediation: 'Implement log retention policy'
          },
          {
            id: 'logging-real-time-monitoring',
            name: 'Real-time Monitoring',
            description: 'Security events must trigger real-time alerts',
            enabled: true,
            severity: 'medium',
            check: (context) => {
              return context.monitoring?.realTime === true;
            },
            remediation: 'Enable real-time security monitoring'
          }
        ],
        complianceFrameworks: ['SOC2', 'ISO27001', 'PCI-DSS']
      },

      // Vulnerability Management Policies
      'vulnerability-policy': {
        id: 'vulnerability-policy',
        name: 'Vulnerability Management Policy',
        version: '1.0.0',
        category: 'vulnerability',
        description: 'Defines vulnerability management requirements',
        enabled: true,
        severity: 'high',
        rules: [
          {
            id: 'vuln-scan-frequency',
            name: 'Vulnerability Scan Frequency',
            description: 'Systems must be scanned for vulnerabilities weekly',
            enabled: true,
            severity: 'medium',
            parameters: {
              maxScanIntervalDays: 7
            },
            check: (context) => {
              const lastScan = context.system?.lastVulnerabilityScan;
              const daysSinceScan = (Date.now() - lastScan) / (24 * 60 * 60 * 1000);
              return daysSinceScan <= 7;
            },
            remediation: 'Schedule regular vulnerability scans'
          },
          {
            id: 'vuln-patch-timeline',
            name: 'Vulnerability Patch Timeline',
            description: 'Critical vulnerabilities must be patched within 7 days',
            enabled: true,
            severity: 'high',
            parameters: {
              criticalPatchDays: 7,
              highPatchDays: 30,
              mediumPatchDays: 90
            },
            check: (context) => {
              const vulnerability = context.vulnerability;
              const patchTimeline = {
                critical: 7 * 24 * 60 * 60 * 1000,
                high: 30 * 24 * 60 * 60 * 1000,
                medium: 90 * 24 * 60 * 60 * 1000
              };
              
              const timeSinceDiscovery = Date.now() - vulnerability.discoveredAt;
              return timeSinceDiscovery < patchTimeline[vulnerability.severity];
            },
            remediation: 'Patch vulnerabilities according to severity timeline'
          },
          {
            id: 'vuln-risk-assessment',
            name: 'Vulnerability Risk Assessment',
            description: 'All vulnerabilities must be assessed for business impact',
            enabled: true,
            severity: 'medium',
            check: (context) => {
              return context.vulnerability?.riskAssessed === true;
            },
            remediation: 'Conduct vulnerability risk assessment'
          }
        ],
        complianceFrameworks: ['SOC2', 'ISO27001', 'PCI-DSS']
      }
    };

    for (const [policyId, policy] of Object.entries(defaultPolicies)) {
      this.policies.set(policyId, policy);
    }

    logger.info(`Loaded ${defaultPolicies.length} default security policies`);
  }

  async loadPolicyTemplates() {
    const templates = {
      'custom-security-policy': {
        name: 'Custom Security Policy Template',
        description: 'Template for creating custom security policies',
        version: '1.0.0',
        category: 'custom',
        structure: {
          id: 'string',
          name: 'string',
          version: 'string',
          category: 'string',
          description: 'string',
          enabled: 'boolean',
          severity: 'string',
          rules: 'array',
          complianceFrameworks: 'array'
        },
        ruleTemplate: {
          id: 'string',
          name: 'string',
          description: 'string',
          enabled: 'boolean',
          severity: 'string',
          parameters: 'object',
          check: 'function',
          remediation: 'string'
        }
      }
    };

    for (const [templateId, template] of Object.entries(templates)) {
      this.policyTemplates.set(templateId, template);
    }

    logger.info(`Loaded ${templates.length} policy templates`);
  }

  async loadComplianceFrameworks() {
    const frameworks = {
      'SOC2': {
        name: 'SOC 2 Type II',
        description: 'Service Organization Control 2 Type II compliance',
        version: '2018',
        categories: [
          'Security',
          'Availability',
          'Processing Integrity',
          'Confidentiality',
          'Privacy'
        ],
        requirements: [
          'Common Criteria 6.1 - Security',
          'Common Criteria 6.2 - Availability',
          'Common Criteria 6.3 - Processing Integrity',
          'Common Criteria 6.4 - Confidentiality',
          'Common Criteria 6.5 - Privacy'
        ],
        controls: {
          'CC6.1': {
            name: 'Security',
            description: 'The system is protected against unauthorized access',
            relatedPolicies: ['auth-policy', 'access-control-policy', 'network-security-policy']
          },
          'CC6.2': {
            name: 'Availability',
            description: 'The system is available for operation and use',
            relatedPolicies: ['network-security-policy', 'vulnerability-policy']
          },
          'CC6.3': {
            name: 'Processing Integrity',
            description: 'System processing is complete, accurate, timely, and authorized',
            relatedPolicies: ['app-security-policy', 'logging-policy']
          },
          'CC6.4': {
            name: 'Confidentiality',
            description: 'Information is protected from unauthorized disclosure',
            relatedPolicies: ['data-protection-policy', 'access-control-policy']
          },
          'CC6.5': {
            name: 'Privacy',
            description: 'Personal information is collected, used, and disclosed in compliance with privacy commitments',
            relatedPolicies: ['data-protection-policy', 'logging-policy']
          }
        }
      },

      'ISO27001': {
        name: 'ISO/IEC 27001:2022',
        description: 'Information Security Management System',
        version: '2022',
        categories: [
          'Information Security Policies',
          'Organization of Information Security',
          'People Security',
          'Physical Security',
          'Technological Security',
          'Communications Security',
          'System Acquisition and Development',
          'Supplier Relationships',
          'Incident Management',
          'Business Continuity',
          'Compliance'
        ],
        requirements: [
          'Annex A.5 - Information Security Policies',
          'Annex A.6 - Organization of Information Security',
          'Annex A.7 - Human Resource Security',
          'Annex A.8 - Asset Management',
          'Annex A.9 - Access Control',
          'Annex A.10 - Cryptography',
          'Annex A.11 - Physical and Environmental Security',
          'Annex A.12 - Operations Security',
          'Annex A.13 - Communications Security',
          'Annex A.14 - System Acquisition, Development and Maintenance',
          'Annex A.15 - Supplier Relationships',
          'Annex A.16 - Information Security Incident Management',
          'Annex A.17 - Information Security Aspects of Business Continuity',
          'Annex A.18 - Compliance'
        ],
        controls: {
          'A.5.1': {
            name: 'Policies for Information Security',
            description: 'Information security policy shall be defined, approved, and communicated',
            relatedPolicies: ['auth-policy', 'data-protection-policy']
          },
          'A.9.1': {
            name: 'Business Requirements for Access Control',
            description: 'Access control policy shall be established, documented and reviewed',
            relatedPolicies: ['access-control-policy']
          },
          'A.10.1': {
            name: 'Cryptographic Controls',
            description: 'Policy on the use of cryptographic controls shall be developed',
            relatedPolicies: ['data-protection-policy']
          },
          'A.12.1': {
            name: 'Operational Procedures and Responsibilities',
            description: 'Procedures shall be documented and implemented to ensure correct and secure operation',
            relatedPolicies: ['logging-policy', 'vulnerability-policy']
          }
        }
      },

      'GDPR': {
        name: 'General Data Protection Regulation',
        description: 'EU General Data Protection Regulation',
        version: '2016',
        categories: [
          'Lawful Basis',
          'Data Subject Rights',
          'Data Protection',
          'Accountability',
          'International Transfers'
        ],
        requirements: [
          'Article 5 - Principles relating to processing of personal data',
          'Article 6 - Lawfulness of processing',
          'Article 7 - Conditions for consent',
          'Article 15 - Right of access by the data subject',
          'Article 16 - Right to rectification',
          'Article 17 - Right to erasure',
          'Article 18 - Right to restriction of processing',
          'Article 19 - Right to data portability',
          'Article 20 - Right to object',
          'Article 21 - Rights related to automated decision making',
          'Article 25 - Data protection by design and by default',
          'Article 32 - Security of processing',
          'Article 33 - Notification of personal data breach',
          'Article 34 - Communication of personal data breach to data subject'
        ],
        controls: {
          'Article5': {
            name: 'Processing Principles',
            description: 'Personal data shall be processed lawfully, fairly and transparently',
            relatedPolicies: ['data-protection-policy', 'logging-policy']
          },
          'Article25': {
            name: 'Data Protection by Design',
            description: 'Implement appropriate technical and organizational measures',
            relatedPolicies: ['data-protection-policy', 'app-security-policy']
          },
          'Article32': {
            name: 'Security of Processing',
            description: 'Implement appropriate technical and organizational security measures',
            relatedPolicies: ['data-protection-policy', 'auth-policy', 'access-control-policy']
          }
        }
      },

      'HIPAA': {
        name: 'Health Insurance Portability and Accountability Act',
        description: 'HIPAA Security Rule',
        version: '2013',
        categories: [
          'Administrative Safeguards',
          'Physical Safeguards',
          'Technical Safeguards'
        ],
        requirements: [
          '164.308(a) - Security Management Process',
          '164.308(a)(1) - Security Officer',
          '164.308(a)(2) - Workforce Security',
          '164.308(a)(3) - Information Access Management',
          '164.308(a)(4) - Workforce Clearance',
          '164.308(a)(5) - Workforce Training',
          '164.308(a)(6) - Management',
          '164.308(a)(7) - Security Awareness Training',
          '164.308(a)(8) - Security Incident Procedures',
          '164.308(a)(9) - Contingency Planning',
          '164.308(a)(10) - Evaluation',
          '164.308(a)(11) - Business Associate Contracts',
          '164.312(a) - Access Control',
          '164.312(b) - Audit Controls',
          '164.312(c) - Integrity',
          '164.312(d) - Person or Entity Authentication',
          '164.312(e) - Transmission Security'
        ],
        controls: {
          '164.308': {
            name: 'Administrative Safeguards',
            description: 'Administrative actions, policies, and procedures to manage security',
            relatedPolicies: ['auth-policy', 'access-control-policy', 'logging-policy']
          },
          '164.312': {
            name: 'Technical Safeguards',
            description: 'Technical policies and procedures for electronic health information',
            relatedPolicies: ['data-protection-policy', 'auth-policy', 'app-security-policy']
          }
        }
      },

      'PCI-DSS': {
        name: 'Payment Card Industry Data Security Standard',
        description: 'PCI DSS v4.0',
        version: '4.0',
        categories: [
          'Build and Maintain a Secure Network',
          'Protect Cardholder Data',
          'Maintain a Vulnerability Management Program',
          'Implement Strong Access Control Measures',
          'Regularly Monitor and Test Networks',
          'Maintain an Information Security Policy'
        ],
        requirements: [
          'Requirement 1 - Install and maintain network security controls',
          'Requirement 2 - Apply secure configurations to all system components',
          'Requirement 3 - Protect stored account data',
          'Requirement 4 - Protect cardholder data with strong cryptography',
          'Requirement 5 - Protect all systems and networks from malicious software',
          'Requirement 6 - Develop and maintain secure systems and software',
          'Requirement 7 - Restrict access to cardholder data',
          'Requirement 8 - Identify users and authenticate access',
          'Requirement 9 - Restrict physical access to cardholder data',
          'Requirement 10 - Log and monitor all access',
          'Requirement 11 - Test security systems and processes',
          'Requirement 12 - Support information security with organizational policies and programs'
        ],
        controls: {
          'Req3': {
            name: 'Protect Cardholder Data',
            description: 'Protect stored account data',
            relatedPolicies: ['data-protection-policy']
          },
          'Req4': {
            name: 'Strong Cryptography',
            description: 'Protect cardholder data with strong cryptography',
            relatedPolicies: ['data-protection-policy', 'app-security-policy']
          },
          'Req7': {
            name: 'Restrict Access',
            description: 'Restrict access to cardholder data',
            relatedPolicies: ['access-control-policy', 'auth-policy']
          },
          'Req10': {
            name: 'Logging and Monitoring',
            description: 'Log and monitor all access',
            relatedPolicies: ['logging-policy']
          }
        }
      }
    };

    for (const [frameworkId, framework] of Object.entries(frameworks)) {
      this.complianceFrameworks.set(frameworkId, framework);
    }

    logger.info(`Loaded ${frameworks.length} compliance frameworks`);
  }

  async evaluatePolicy(policyId, context) {
    const policy = this.policies.get(policyId);
    if (!policy || !policy.enabled) {
      return { compliant: true, violations: [] };
    }

    const violations = [];
    
    for (const rule of policy.rules) {
      if (!rule.enabled) continue;

      try {
        const result = await rule.check(context);
        if (!result) {
          violations.push({
            ruleId: rule.id,
            ruleName: rule.name,
            severity: rule.severity,
            description: rule.description,
            remediation: rule.remediation,
            timestamp: new Date().toISOString(),
            context: {
              policyId: policy.id,
              policyName: policy.name,
              category: policy.category
            }
          });
        }
      } catch (error) {
        logger.error(`Policy rule evaluation failed:`, {
          policyId,
          ruleId: rule.id,
          error: error.message
        });
        
        violations.push({
          ruleId: rule.id,
          ruleName: rule.name,
          severity: 'high',
          description: `Rule evaluation failed: ${error.message}`,
          remediation: 'Fix rule implementation or configuration',
          timestamp: new Date().toISOString(),
          context: {
            policyId: policy.id,
            policyName: policy.name,
            category: policy.category
          }
        });
      }
    }

    const compliant = violations.length === 0;
    
    // Store violations for reporting
    if (!compliant) {
      const existingViolations = this.policyViolations.get(policyId) || [];
      this.policyViolations.set(policyId, [...existingViolations, ...violations]);
    }

    return {
      compliant,
      violations,
      policy: {
        id: policy.id,
        name: policy.name,
        category: policy.category,
        severity: policy.severity
      }
    };
  }

  async evaluateAllPolicies(context) {
    const results = {};
    const allViolations = [];

    for (const [policyId, policy] of this.policies) {
      if (!policy.enabled) continue;
      
      try {
        const result = await this.evaluatePolicy(policyId, context);
        results[policyId] = result;
        
        if (result.violations) {
          allViolations.push(...result.violations);
        }
      } catch (error) {
        logger.error(`Policy evaluation failed for ${policyId}:`, error.message);
        results[policyId] = {
          compliant: false,
          violations: [{
            ruleId: 'evaluation-error',
            ruleName: 'Policy Evaluation Error',
            severity: 'high',
            description: `Policy evaluation failed: ${error.message}`,
            remediation: 'Fix policy implementation'
          }]
        };
      }
    }

    return {
      overallCompliant: allViolations.length === 0,
      totalViolations: allViolations.length,
      violations: allViolations,
      results
    };
  }

  async createCustomPolicy(policyData) {
    const template = this.policyTemplates.get('custom-security-policy');
    if (!template) {
      throw new Error('Custom policy template not found');
    }

    // Validate policy structure
    const requiredFields = ['id', 'name', 'version', 'category', 'description'];
    for (const field of requiredFields) {
      if (!policyData[field]) {
        throw new Error(`Required field missing: ${field}`);
      }
    }

    // Validate rules
    if (!policyData.rules || !Array.isArray(policyData.rules)) {
      throw new Error('Policy must contain rules array');
    }

    for (const rule of policyData.rules) {
      const requiredRuleFields = ['id', 'name', 'description', 'check', 'remediation'];
      for (const field of requiredRuleFields) {
        if (!rule[field]) {
          throw new Error(`Required rule field missing: ${field}`);
        }
      }
    }

    const policy = {
      ...policyData,
      enabled: policyData.enabled !== false,
      severity: policyData.severity || 'medium',
      complianceFrameworks: policyData.complianceFrameworks || [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    this.policies.set(policy.id, policy);
    
    logger.info(`Created custom policy: ${policy.id}`);
    
    return policy;
  }

  async updatePolicy(policyId, updates) {
    const policy = this.policies.get(policyId);
    if (!policy) {
      throw new Error(`Policy not found: ${policyId}`);
    }

    const updatedPolicy = {
      ...policy,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    this.policies.set(policyId, updatedPolicy);
    
    logger.info(`Updated policy: ${policyId}`);
    
    return updatedPolicy;
  }

  async deletePolicy(policyId) {
    const policy = this.policies.get(policyId);
    if (!policy) {
      throw new Error(`Policy not found: ${policyId}`);
    }

    this.policies.delete(policyId);
    this.policyViolations.delete(policyId);
    
    logger.info(`Deleted policy: ${policyId}`);
    
    return true;
  }

  async enablePolicy(policyId) {
    return await this.updatePolicy(policyId, { enabled: true });
  }

  async disablePolicy(policyId) {
    return await this.updatePolicy(policyId, { enabled: false });
  }

  getPolicy(policyId) {
    return this.policies.get(policyId);
  }

  getAllPolicies() {
    return Array.from(this.policies.values());
  }

  getPoliciesByCategory(category) {
    return Array.from(this.policies.values()).filter(policy => policy.category === category);
  }

  getPoliciesByFramework(frameworkId) {
    return Array.from(this.policies.values()).filter(policy => 
      policy.complianceFrameworks && policy.complianceFrameworks.includes(frameworkId)
    );
  }

  getComplianceFramework(frameworkId) {
    return this.complianceFrameworks.get(frameworkId);
  }

  getAllComplianceFrameworks() {
    return Array.from(this.complianceFrameworks.values());
  }

  async getPolicyViolations(policyId, timeRange = null) {
    const violations = this.policyViolations.get(policyId) || [];
    
    if (!timeRange) {
      return violations;
    }

    const { start, end } = timeRange;
    const startTime = new Date(start).getTime();
    const endTime = new Date(end).getTime();

    return violations.filter(violation => {
      const violationTime = new Date(violation.timestamp).getTime();
      return violationTime >= startTime && violationTime <= endTime;
    });
  }

  async getAllViolations(timeRange = null) {
    const allViolations = [];
    
    for (const [policyId, violations] of this.policyViolations) {
      const policyViolations = await this.getPolicyViolations(policyId, timeRange);
      allViolations.push(...policyViolations);
    }

    return allViolations;
  }

  async generateComplianceReport(frameworkId) {
    const framework = this.complianceFrameworks.get(frameworkId);
    if (!framework) {
      throw new Error(`Compliance framework not found: ${frameworkId}`);
    }

    const relatedPolicies = this.getPoliciesByFramework(frameworkId);
    const report = {
      framework: {
        id: frameworkId,
        name: framework.name,
        version: framework.version,
        description: framework.description
      },
      evaluation: {
        timestamp: new Date().toISOString(),
        totalPolicies: relatedPolicies.length,
        enabledPolicies: relatedPolicies.filter(p => p.enabled).length,
        compliantPolicies: 0,
        totalViolations: 0
      },
      policies: [],
      violations: []
    };

    for (const policy of relatedPolicies) {
      const violations = await this.getPolicyViolations(policy.id);
      const compliant = violations.length === 0;
      
      if (compliant) {
        report.evaluation.compliantPolicies++;
      }
      
      report.evaluation.totalViolations += violations.length;
      
      report.policies.push({
        id: policy.id,
        name: policy.name,
        category: policy.category,
        severity: policy.severity,
        enabled: policy.enabled,
        compliant,
        violations: violations.length
      });
      
      report.violations.push(...violations);
    }

    // Calculate compliance percentage
    const enabledPoliciesCount = report.evaluation.enabledPolicies;
    const compliancePercentage = enabledPoliciesCount > 0 
      ? (report.evaluation.compliantPolicies / enabledPoliciesCount) * 100 
      : 100;

    report.evaluation.compliancePercentage = Math.round(compliancePercentage * 100) / 100;

    return report;
  }

  async exportPolicies(format = 'json') {
    const policies = this.getAllPolicies();
    
    if (format === 'json') {
      return JSON.stringify(policies, null, 2);
    } else if (format === 'csv') {
      // Convert to CSV format
      const headers = ['ID', 'Name', 'Version', 'Category', 'Description', 'Enabled', 'Severity', 'Rules Count', 'Compliance Frameworks'];
      const rows = policies.map(policy => [
        policy.id,
        policy.name,
        policy.version,
        policy.category,
        policy.description,
        policy.enabled,
        policy.severity,
        policy.rules?.length || 0,
        policy.complianceFrameworks?.join(';') || ''
      ]);
      
      return [headers, ...rows].map(row => row.join(',')).join('\n');
    } else {
      throw new Error(`Unsupported export format: ${format}`);
    }
  }

  async importPolicies(policyData, format = 'json') {
    let policies;
    
    if (format === 'json') {
      policies = typeof policyData === 'string' ? JSON.parse(policyData) : policyData;
    } else {
      throw new Error(`Unsupported import format: ${format}`);
    }

    if (!Array.isArray(policies)) {
      throw new Error('Policy data must be an array');
    }

    const importedPolicies = [];
    
    for (const policy of policies) {
      try {
        await this.createCustomPolicy(policy);
        importedPolicies.push(policy.id);
      } catch (error) {
        logger.error(`Failed to import policy ${policy.id}:`, error.message);
      }
    }

    logger.info(`Imported ${importedPolicies.length} policies`);
    
    return importedPolicies;
  }

  async cleanup() {
    this.policies.clear();
    this.policyTemplates.clear();
    this.complianceFrameworks.clear();
    this.policyViolations.clear();
    this.initialized = false;
    
    logger.info('Security policy manager cleaned up');
  }
}

module.exports = new SecurityPolicyManager();
