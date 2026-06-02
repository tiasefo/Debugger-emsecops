const crypto = require('crypto');
const logger = require('../utils/logger');
const auditLogger = require('../audit/audit-logger');
const rbacManager = require('../rbac/rbac-manager');

class IncidentResponseManager {
  constructor() {
    this.incidents = new Map();
    this.playbooks = new Map();
    this.workflows = new Map();
    this.escalationPolicies = new Map();
    this.responseTeams = new Map();
    this.communicationChannels = new Map();
    this.initialized = false;
    this.incidentIdCounter = 1000;
  }

  async initialize() {
    try {
      // Load default playbooks
      await this.loadDefaultPlaybooks();
      
      // Load default workflows
      await this.loadDefaultWorkflows();
      
      // Load escalation policies
      await this.loadEscalationPolicies();
      
      // Load response teams
      await this.loadResponseTeams();
      
      // Load communication channels
      await this.loadCommunicationChannels();
      
      this.initialized = true;
      logger.info('Incident response manager initialized successfully', {
        playbooks: this.playbooks.size,
        workflows: this.workflows.size,
        escalationPolicies: this.escalationPolicies.size,
        responseTeams: this.responseTeams.size
      });
      
      return true;
    } catch (error) {
      logger.error('Failed to initialize incident response manager:', error.message);
      return false;
    }
  }

  async loadDefaultPlaybooks() {
    const defaultPlaybooks = {
      'security-breach': {
        id: 'security-breach',
        name: 'Security Breach Response',
        description: 'Playbook for responding to security breaches',
        category: 'security',
        severity: 'critical',
        phases: [
          {
            id: 'detection',
            name: 'Detection & Triage',
            description: 'Detect and triage the security breach',
            duration: 15, // minutes
            tasks: [
              {
                id: 'verify-breach',
                name: 'Verify Security Breach',
                description: 'Confirm that a security breach has occurred',
                assignee: 'security-analyst',
                required: true,
                estimatedDuration: 5,
                dependencies: []
              },
              {
                id: 'assess-impact',
                name: 'Assess Impact',
                description: 'Determine the scope and impact of the breach',
                assignee: 'security-analyst',
                required: true,
                estimatedDuration: 10,
                dependencies: ['verify-breach']
              },
              {
                id: 'classify-incident',
                name: 'Classify Incident',
                description: 'Classify the incident type and severity',
                assignee: 'incident-commander',
                required: true,
                estimatedDuration: 5,
                dependencies: ['assess-impact']
              }
            ]
          },
          {
            id: 'containment',
            name: 'Containment',
            description: 'Contain the breach and prevent further damage',
            duration: 60,
            tasks: [
              {
                id: 'isolate-affected-systems',
                name: 'Isolate Affected Systems',
                description: 'Isolate compromised systems from the network',
                assignee: 'security-engineer',
                required: true,
                estimatedDuration: 15,
                dependencies: ['classify-incident']
              },
              {
                id: 'disable-compromised-accounts',
                name: 'Disable Compromised Accounts',
                description: 'Disable compromised user accounts',
                assignee: 'security-engineer',
                required: true,
                estimatedDuration: 10,
                dependencies: ['classify-incident']
              },
              {
                id: 'patch-vulnerabilities',
                name: 'Patch Vulnerabilities',
                description: 'Patch the vulnerabilities that were exploited',
                assignee: 'security-engineer',
                required: true,
                estimatedDuration: 30,
                dependencies: ['isolate-affected-systems']
              },
              {
                id: 'collect-evidence',
                name: 'Collect Evidence',
                description: 'Collect forensic evidence for analysis',
                assignee: 'forensic-analyst',
                required: true,
                estimatedDuration: 20,
                dependencies: ['isolate-affected-systems']
              }
            ]
          },
          {
            id: 'eradication',
            name: 'Eradication',
            description: 'Remove the threat and restore systems',
            duration: 120,
            tasks: [
              {
                id: 'remove-malware',
                name: 'Remove Malware',
                description: 'Remove all malware and malicious code',
                assignee: 'security-engineer',
                required: true,
                estimatedDuration: 30,
                dependencies: ['disable-compromised-accounts', 'patch-vulnerabilities']
              },
              {
                id: 'restore-backups',
                name: 'Restore from Backups',
                description: 'Restore affected systems from clean backups',
                assignee: 'system-administrator',
                required: true,
                estimatedDuration: 60,
                dependencies: ['remove-malware']
              },
              {
                id: 'verify-cleanup',
                name: 'Verify Cleanup',
                description: 'Verify that all threats have been removed',
                assignee: 'security-analyst',
                required: true,
                estimatedDuration: 30,
                dependencies: ['restore-backups']
              }
            ]
          },
          {
            id: 'recovery',
            name: 'Recovery',
            description: 'Restore normal operations',
            duration: 180,
            tasks: [
              {
                id: 'restore-services',
                name: 'Restore Services',
                description: 'Restore all affected services to normal operation',
                assignee: 'system-administrator',
                required: true,
                estimatedDuration: 60,
                dependencies: ['verify-cleanup']
              },
              {
                id: 'monitor-systems',
                name: 'Monitor Systems',
                description: 'Monitor systems for any signs of reinfection',
                assignee: 'security-analyst',
                required: true,
                estimatedDuration: 120,
                dependencies: ['restore-services']
              }
            ]
          },
          {
            id: 'post-incident',
            name: 'Post-Incident Activities',
            description: 'Conduct post-incident analysis and improvements',
            duration: 240,
            tasks: [
              {
                id: 'root-cause-analysis',
                name: 'Root Cause Analysis',
                description: 'Perform thorough root cause analysis',
                assignee: 'security-analyst',
                required: true,
                estimatedDuration: 60,
                dependencies: ['monitor-systems']
              },
              {
                id: 'lessons-learned',
                name: 'Document Lessons Learned',
                description: 'Document lessons learned and improvements',
                assignee: 'incident-commander',
                required: true,
                estimatedDuration: 30,
                dependencies: ['root-cause-analysis']
              },
              {
                id: 'update-controls',
                name: 'Update Security Controls',
                description: 'Update security controls based on findings',
                assignee: 'security-engineer',
                required: true,
                estimatedDuration: 90,
                dependencies: ['lessons-learned']
              },
              {
                id: 'final-report',
                name: 'Create Final Report',
                description: 'Create comprehensive incident report',
                assignee: 'incident-commander',
                required: true,
                estimatedDuration: 60,
                dependencies: ['update-controls']
              }
            ]
          }
        ],
        approvalRequired: ['containment', 'eradication'],
        notificationTriggers: ['detection', 'containment', 'eradication', 'recovery'],
        sla: {
          detection: 15, // minutes
          containment: 60,
          eradication: 120,
          recovery: 180
        }
      },

      'data-breach': {
        id: 'data-breach',
        name: 'Data Breach Response',
        description: 'Playbook for responding to data breaches',
        category: 'privacy',
        severity: 'critical',
        phases: [
          {
            id: 'assessment',
            name: 'Breach Assessment',
            description: 'Assess the data breach scope and impact',
            duration: 30,
            tasks: [
              {
                id: 'identify-data-types',
                name: 'Identify Compromised Data Types',
                description: 'Identify what types of data were compromised',
                assignee: 'privacy-officer',
                required: true,
                estimatedDuration: 15,
                dependencies: []
              },
              {
                id: 'determine-affected-individuals',
                name: 'Determine Affected Individuals',
                description: 'Identify individuals affected by the breach',
                assignee: 'privacy-officer',
                required: true,
                estimatedDuration: 15,
                dependencies: ['identify-data-types']
              }
            ]
          },
          {
            id: 'notification',
            name: 'Breach Notification',
            description: 'Notify affected parties and regulators',
            duration: 72, // hours
            tasks: [
              {
                id: 'assess-notification-requirements',
                name: 'Assess Notification Requirements',
                description: 'Determine legal notification requirements',
                assignee: 'legal-counsel',
                required: true,
                estimatedDuration: 60,
                dependencies: ['determine-affected-individuals']
              },
              {
                id: 'prepare-notifications',
                name: 'Prepare Notifications',
                description: 'Prepare breach notifications',
                assignee: 'privacy-officer',
                required: true,
                estimatedDuration: 120,
                dependencies: ['assess-notification-requirements']
              },
              {
                id: 'send-notifications',
                name: 'Send Notifications',
                description: 'Send notifications to affected parties',
                assignee: 'privacy-officer',
                required: true,
                estimatedDuration: 180,
                dependencies: ['prepare-notifications']
              }
            ]
          },
          {
            id: 'remediation',
            name: 'Breach Remediation',
            description: 'Remediate the data breach',
            duration: 168, // hours
            tasks: [
              {
                id: 'secure-data',
                name: 'Secure Compromised Data',
                description: 'Secure all compromised data',
                assignee: 'security-engineer',
                required: true,
                estimatedDuration: 24,
                dependencies: ['send-notifications']
              },
              {
                id: 'implement-controls',
                name: 'Implement Additional Controls',
                description: 'Implement controls to prevent future breaches',
                assignee: 'security-engineer',
                required: true,
                estimatedDuration: 48,
                dependencies: ['secure-data']
              }
            ]
          }
        ],
        approvalRequired: ['notification'],
        notificationTriggers: ['assessment', 'notification'],
        sla: {
          assessment: 30,
          notification: 72,
          remediation: 168
        }
      },

      'service-outage': {
        id: 'service-outage',
        name: 'Service Outage Response',
        description: 'Playbook for responding to service outages',
        category: 'availability',
        severity: 'high',
        phases: [
          {
            id: 'initial-response',
            name: 'Initial Response',
            description: 'Initial response to service outage',
            duration: 15,
            tasks: [
              {
                id: 'confirm-outage',
                name: 'Confirm Service Outage',
                description: 'Confirm that a service outage is occurring',
                assignee: 'operations-engineer',
                required: true,
                estimatedDuration: 5,
                dependencies: []
              },
              {
                id: 'assess-scope',
                name: 'Assess Outage Scope',
                description: 'Determine the scope of the outage',
                assignee: 'operations-engineer',
                required: true,
                estimatedDuration: 10,
                dependencies: ['confirm-outage']
              }
            ]
          },
          {
            id: 'restoration',
            name: 'Service Restoration',
            description: 'Restore affected services',
            duration: 240,
            tasks: [
              {
                id: 'identify-root-cause',
                name: 'Identify Root Cause',
                description: 'Identify the root cause of the outage',
                assignee: 'operations-engineer',
                required: true,
                estimatedDuration: 30,
                dependencies: ['assess-scope']
              },
              {
                id: 'implement-fix',
                name: 'Implement Fix',
                description: 'Implement fix to restore services',
                assignee: 'operations-engineer',
                required: true,
                estimatedDuration: 60,
                dependencies: ['identify-root-cause']
              },
              {
                id: 'verify-restoration',
                name: 'Verify Service Restoration',
                description: 'Verify that services are restored',
                assignee: 'operations-engineer',
                required: true,
                estimatedDuration: 15,
                dependencies: ['implement-fix']
              }
            ]
          }
        ],
        approvalRequired: [],
        notificationTriggers: ['initial-response', 'restoration'],
        sla: {
          initialResponse: 15,
          restoration: 240
        }
      }
    };

    for (const [playbookId, playbook] of Object.entries(defaultPlaybooks)) {
      this.playbooks.set(playbookId, playbook);
    }

    logger.info(`Loaded ${defaultPlaybooks.length} default playbooks`);
  }

  async loadDefaultWorkflows() {
    const defaultWorkflows = {
      'automated-escalation': {
        id: 'automated-escalation',
        name: 'Automated Escalation Workflow',
        description: 'Automated escalation workflow for incidents',
        steps: [
          {
            id: 'initial-assignment',
            name: 'Initial Assignment',
            type: 'assignment',
            config: {
              assignTo: 'on-call-security-analyst',
              timeout: 300, // 5 minutes
              autoEscalate: true
            }
          },
          {
            id: 'first-escalation',
            name: 'First Escalation',
            type: 'escalation',
            config: {
              escalateTo: 'security-team-lead',
              timeout: 900, // 15 minutes
              autoEscalate: true
            },
            condition: 'no-response'
          },
          {
            id: 'second-escalation',
            name: 'Second Escalation',
            type: 'escalation',
            config: {
              escalateTo: 'incident-commander',
              timeout: 1800, // 30 minutes
              autoEscalate: false
            },
            condition: 'no-response'
          }
        ]
      },

      'compliance-notification': {
        id: 'compliance-notification',
        name: 'Compliance Notification Workflow',
        description: 'Workflow for compliance-related notifications',
        steps: [
          {
            id: 'compliance-assessment',
            name: 'Compliance Assessment',
            type: 'assessment',
            config: {
              assessFrameworks: ['GDPR', 'SOC2', 'HIPAA'],
              assessRequirements: true
            }
          },
          {
            id: 'legal-review',
            name: 'Legal Review',
            type: 'review',
            config: {
              reviewer: 'legal-counsel',
              timeout: 3600 // 1 hour
            },
            condition: 'compliance-impact'
          },
          {
            id: 'regulatory-notification',
            name: 'Regulatory Notification',
            type: 'notification',
            config: {
              notifyRegulators: true,
              timeframe: '72-hours'
            },
            condition: 'reportable-incident'
          }
        ]
      }
    };

    for (const [workflowId, workflow] of Object.entries(defaultWorkflows)) {
      this.workflows.set(workflowId, workflow);
    }

    logger.info(`Loaded ${defaultWorkflows.length} default workflows`);
  }

  async loadEscalationPolicies() {
    const escalationPolicies = {
      'critical-security': {
        id: 'critical-security',
        name: 'Critical Security Escalation',
        description: 'Escalation policy for critical security incidents',
        conditions: {
          severity: 'critical',
          category: 'security'
        },
        levels: [
          {
            level: 1,
            name: 'Tier 1 Response',
            timeout: 300, // 5 minutes
            assignees: ['on-call-security-analyst'],
            actions: ['initial-assessment', 'immediate-containment']
          },
          {
            level: 2,
            name: 'Tier 2 Response',
            timeout: 900, // 15 minutes
            assignees: ['security-team-lead', 'on-call-engineer'],
            actions: ['detailed-analysis', 'coordination']
          },
          {
            level: 3,
            name: 'Tier 3 Response',
            timeout: 1800, // 30 minutes
            assignees: ['incident-commander', 'security-engineer', 'legal-counsel'],
            actions: ['full-response', 'external-communication']
          }
        ]
      },

      'data-privacy': {
        id: 'data-privacy',
        name: 'Data Privacy Escalation',
        description: 'Escalation policy for data privacy incidents',
        conditions: {
          severity: ['critical', 'high'],
          category: 'privacy'
        },
        levels: [
          {
            level: 1,
            name: 'Privacy Assessment',
            timeout: 600, // 10 minutes
            assignees: ['privacy-officer'],
            actions: ['impact-assessment', 'data-classification']
          },
          {
            level: 2,
            name: 'Legal Review',
            timeout: 1800, // 30 minutes
            assignees: ['privacy-officer', 'legal-counsel'],
            actions: ['legal-assessment', 'notification-planning']
          },
          {
            level: 3,
            name: 'Executive Notification',
            timeout: 3600, // 1 hour
            assignees: ['ciso', 'ceo', 'legal-counsel'],
            actions: ['executive-briefing', 'regulatory-notification']
          }
        ]
      }
    };

    for (const [policyId, policy] of Object.entries(escalationPolicies)) {
      this.escalationPolicies.set(policyId, policy);
    }

    logger.info(`Loaded ${escalationPolicies.length} escalation policies`);
  }

  async loadResponseTeams() {
    const responseTeams = {
      'security-team': {
        id: 'security-team',
        name: 'Security Response Team',
        description: 'Primary security incident response team',
        members: [
          {
            id: 'security-analyst-1',
            name: 'Security Analyst 1',
            role: 'security-analyst',
            contact: { email: 'analyst1@example.com', phone: '+1234567890' },
            skills: ['malware-analysis', 'forensics', 'threat-intelligence']
          },
          {
            id: 'security-analyst-2',
            name: 'Security Analyst 2',
            role: 'security-analyst',
            contact: { email: 'analyst2@example.com', phone: '+1234567891' },
            skills: ['network-security', 'siem', 'incident-response']
          },
          {
            id: 'security-engineer',
            name: 'Security Engineer',
            role: 'security-engineer',
            contact: { email: 'engineer@example.com', phone: '+1234567892' },
            skills: ['system-hardening', 'patching', 'containment']
          }
        ],
        onCallSchedule: {
          primary: 'security-analyst-1',
          secondary: 'security-analyst-2',
          backup: 'security-engineer'
        }
      },

      'privacy-team': {
        id: 'privacy-team',
        name: 'Privacy Response Team',
        description: 'Privacy and data protection response team',
        members: [
          {
            id: 'privacy-officer',
            name: 'Privacy Officer',
            role: 'privacy-officer',
            contact: { email: 'privacy@example.com', phone: '+1234567893' },
            skills: ['gdpr', 'data-protection', 'risk-assessment']
          },
          {
            id: 'legal-counsel',
            name: 'Legal Counsel',
            role: 'legal-counsel',
            contact: { email: 'legal@example.com', phone: '+1234567894' },
            skills: ['compliance', 'regulatory-law', 'contract-review']
          }
        ],
        onCallSchedule: {
          primary: 'privacy-officer',
          secondary: 'legal-counsel'
        }
      },

      'executive-team': {
        id: 'executive-team',
        name: 'Executive Response Team',
        description: 'Executive level incident response team',
        members: [
          {
            id: 'ciso',
            name: 'Chief Information Security Officer',
            role: 'ciso',
            contact: { email: 'ciso@example.com', phone: '+1234567895' },
            skills: ['security-strategy', 'risk-management', 'governance']
          },
          {
            id: 'cto',
            name: 'Chief Technology Officer',
            role: 'cto',
            contact: { email: 'cto@example.com', phone: '+1234567896' },
            skills: ['technology-strategy', 'architecture', 'operations']
          }
        ]
      }
    };

    for (const [teamId, team] of Object.entries(responseTeams)) {
      this.responseTeams.set(teamId, team);
    }

    logger.info(`Loaded ${responseTeams.length} response teams`);
  }

  async loadCommunicationChannels() {
    const communicationChannels = {
      'slack': {
        id: 'slack',
        name: 'Slack',
        type: 'chat',
        enabled: true,
        config: {
          webhookUrl: process.env.SLACK_WEBHOOK_URL,
          channels: {
            'incidents': '#incidents',
            'security': '#security-alerts',
            'executive': '#executive-updates'
          }
        }
      },

      'email': {
        id: 'email',
        name: 'Email',
        type: 'email',
        enabled: true,
        config: {
          smtp: {
            host: process.env.SMTP_HOST,
            port: process.env.SMTP_PORT,
            secure: true
          },
          templates: {
            'incident-creation': 'templates/incident-creation.html',
            'incident-update': 'templates/incident-update.html',
            'escalation': 'templates/escalation.html'
          }
        }
      },

      'sms': {
        id: 'sms',
        name: 'SMS',
        type: 'sms',
        enabled: true,
        config: {
          provider: 'twilio',
          accountSid: process.env.TWILIO_ACCOUNT_SID,
          authToken: process.env.TWILIO_AUTH_TOKEN
        }
      },

      'pagerduty': {
        id: 'pagerduty',
        name: 'PagerDuty',
        type: 'incident-management',
        enabled: true,
        config: {
          apiKey: process.env.PAGERDUTY_API_KEY,
          serviceKey: process.env.PAGERDUTY_SERVICE_KEY
        }
      }
    };

    for (const [channelId, channel] of Object.entries(communicationChannels)) {
      this.communicationChannels.set(channelId, channel);
    }

    logger.info(`Loaded ${communicationChannels.length} communication channels`);
  }

  async createIncident(incidentData) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      const incidentId = `INC-${this.incidentIdCounter++}`;
      const now = new Date().toISOString();

      const incident = {
        id: incidentId,
        title: incidentData.title,
        description: incidentData.description,
        severity: incidentData.severity || 'medium',
        category: incidentData.category || 'general',
        status: 'open',
        phase: 'detection',
        playbookId: incidentData.playbookId,
        assignee: incidentData.assignee,
        reporter: incidentData.reporter,
        createdAt: now,
        updatedAt: now,
        timeline: [
          {
            timestamp: now,
            event: 'incident-created',
            description: 'Incident created',
            user: incidentData.reporter
          }
        ],
        tasks: [],
        approvals: [],
        communications: [],
        metadata: {
          source: incidentData.source || 'manual',
          tags: incidentData.tags || [],
          affectedSystems: incidentData.affectedSystems || [],
          impact: incidentData.impact || {},
          risk: incidentData.risk || 'medium'
        }
      };

      this.incidents.set(incidentId, incident);

      // Initialize playbook tasks
      if (incident.playbookId) {
        await this.initializePlaybookTasks(incident);
      }

      // Determine escalation policy
      const escalationPolicy = this.determineEscalationPolicy(incident);
      if (escalationPolicy) {
        incident.escalationPolicy = escalationPolicy.id;
        await this.startEscalation(incident);
      }

      // Send initial notifications
      await this.sendIncidentNotifications(incident, 'created');

      // Log incident creation
      await this.logIncidentEvent('incident-created', incident, {
        playbookId: incident.playbookId,
        escalationPolicy: incident.escalationPolicy
      });

      logger.info('Incident created', {
        incidentId,
        title: incident.title,
        severity: incident.severity,
        category: incident.category
      });

      return incident;
    } catch (error) {
      logger.error('Failed to create incident:', error.message);
      throw error;
    }
  }

  async initializePlaybookTasks(incident) {
    try {
      const playbook = this.playbooks.get(incident.playbookId);
      if (!playbook) {
        logger.warn(`Playbook not found: ${incident.playbookId}`);
        return;
      }

      const firstPhase = playbook.phases[0];
      if (!firstPhase) {
        logger.warn(`No phases found in playbook: ${incident.playbookId}`);
        return;
      }

      // Initialize tasks for the first phase
      for (const task of firstPhase.tasks) {
        const incidentTask = {
          id: `${incident.id}-${task.id}`,
          playbookTaskId: task.id,
          title: task.name,
          description: task.description,
          assignee: task.assignee,
          status: 'pending',
          required: task.required,
          estimatedDuration: task.estimatedDuration,
          actualDuration: null,
          dependencies: task.dependencies,
          createdAt: new Date().toISOString(),
          startedAt: null,
          completedAt: null
        };

        incident.tasks.push(incidentTask);
      }

      // Update incident phase
      incident.phase = firstPhase.id;
      incident.phaseStartedAt = new Date().toISOString();

      logger.debug(`Initialized playbook tasks for incident ${incident.id}`);
    } catch (error) {
      logger.error('Failed to initialize playbook tasks:', error.message);
    }
  }

  determineEscalationPolicy(incident) {
    for (const policy of this.escalationPolicies.values()) {
      const conditions = policy.conditions;
      
      // Check severity
      if (conditions.severity) {
        if (Array.isArray(conditions.severity)) {
          if (!conditions.severity.includes(incident.severity)) continue;
        } else {
          if (incident.severity !== conditions.severity) continue;
        }
      }
      
      // Check category
      if (conditions.category) {
        if (Array.isArray(conditions.category)) {
          if (!conditions.category.includes(incident.category)) continue;
        } else {
          if (incident.category !== conditions.category) continue;
        }
      }
      
      return policy;
    }
    
    return null;
  }

  async startEscalation(incident) {
    try {
      const policy = this.escalationPolicies.get(incident.escalationPolicy);
      if (!policy) {
        logger.warn(`Escalation policy not found: ${incident.escalationPolicy}`);
        return;
      }

      const firstLevel = policy.levels[0];
      if (!firstLevel) return;

      // Assign to first level
      await this.assignIncident(incident.id, firstLevel.assignees[0]);

      // Set escalation timer
      incident.escalationTimer = {
        level: 1,
        timeout: firstLevel.timeout * 1000,
        startedAt: Date.now()
      };

      logger.info(`Escalation started for incident ${incident.id}`, {
        policy: incident.escalationPolicy,
        level: 1,
        timeout: firstLevel.timeout
      });
    } catch (error) {
      logger.error('Failed to start escalation:', error.message);
    }
  }

  async updateIncident(incidentId, updates) {
    try {
      const incident = this.incidents.get(incidentId);
      if (!incident) {
        throw new Error(`Incident not found: ${incidentId}`);
      }

      const previousStatus = incident.status;
      const previousPhase = incident.phase;

      // Update incident
      const updatedIncident = {
        ...incident,
        ...updates,
        updatedAt: new Date().toISOString()
      };

      // Add timeline entry
      updatedIncident.timeline.push({
        timestamp: new Date().toISOString(),
        event: 'incident-updated',
        description: 'Incident updated',
        user: updates.updatedBy || 'system',
        changes: Object.keys(updates)
      });

      this.incidents.set(incidentId, updatedIncident);

      // Handle status changes
      if (updates.status && updates.status !== previousStatus) {
        await this.handleStatusChange(updatedIncident, previousStatus);
      }

      // Handle phase changes
      if (updates.phase && updates.phase !== previousPhase) {
        await this.handlePhaseChange(updatedIncident, previousPhase);
      }

      // Send notifications for significant changes
      if (updates.status || updates.phase || updates.severity) {
        await this.sendIncidentNotifications(updatedIncident, 'updated');
      }

      // Log incident update
      await this.logIncidentEvent('incident-updated', updatedIncident, {
        changes: Object.keys(updates),
        previousStatus,
        previousPhase
      });

      logger.info('Incident updated', {
        incidentId,
        changes: Object.keys(updates)
      });

      return updatedIncident;
    } catch (error) {
      logger.error('Failed to update incident:', error.message);
      throw error;
    }
  }

  async handleStatusChange(incident, previousStatus) {
    if (incident.status === 'resolved' && previousStatus !== 'resolved') {
      // Incident resolved - trigger post-incident activities
      await this.handleIncidentResolution(incident);
    } else if (incident.status === 'closed' && previousStatus !== 'closed') {
      // Incident closed - cleanup and archive
      await this.handleIncidentClosure(incident);
    }
  }

  async handlePhaseChange(incident, previousPhase) {
    const playbook = this.playbooks.get(incident.playbookId);
    if (!playbook) return;

    const newPhase = playbook.phases.find(p => p.id === incident.phase);
    if (!newPhase) return;

    // Initialize tasks for new phase
    for (const task of newPhase.tasks) {
      const incidentTask = {
        id: `${incident.id}-${task.id}`,
        playbookTaskId: task.id,
        title: task.name,
        description: task.description,
        assignee: task.assignee,
        status: 'pending',
        required: task.required,
        estimatedDuration: task.estimatedDuration,
        actualDuration: null,
        dependencies: task.dependencies,
        createdAt: new Date().toISOString(),
        startedAt: null,
        completedAt: null
      };

      incident.tasks.push(incidentTask);
    }

    incident.phaseStartedAt = new Date().toISOString();

    // Check if phase requires approval
    if (playbook.approvalRequired && playbook.approvalRequired.includes(incident.phase)) {
      await this.requestPhaseApproval(incident);
    }

    // Send phase notifications
    if (playbook.notificationTriggers && playbook.notificationTriggers.includes(incident.phase)) {
      await this.sendIncidentNotifications(incident, 'phase-change');
    }
  }

  async handleIncidentResolution(incident) {
    try {
      // Start post-incident phase if using playbook
      const playbook = this.playbooks.get(incident.playbookId);
      if (playbook) {
        const postIncidentPhase = playbook.phases.find(p => p.id === 'post-incident');
        if (postIncidentPhase) {
          await this.updateIncident(incident.id, {
            phase: 'post-incident',
            updatedBy: 'system'
          });
        }
      }

      // Send resolution notifications
      await this.sendIncidentNotifications(incident, 'resolved');

      // Log resolution
      await this.logIncidentEvent('incident-resolved', incident, {
        resolvedAt: new Date().toISOString()
      });

    } catch (error) {
      logger.error('Failed to handle incident resolution:', error.message);
    }
  }

  async handleIncidentClosure(incident) {
    try {
      // Archive incident
      incident.status = 'archived';
      incident.archivedAt = new Date().toISOString();

      // Send closure notifications
      await this.sendIncidentNotifications(incident, 'closed');

      // Log closure
      await this.logIncidentEvent('incident-closed', incident, {
        closedAt: new Date().toISOString()
      });

    } catch (error) {
      logger.error('Failed to handle incident closure:', error.message);
    }
  }

  async assignIncident(incidentId, assignee) {
    try {
      const incident = this.incidents.get(incidentId);
      if (!incident) {
        throw new Error(`Incident not found: ${incidentId}`);
      }

      const previousAssignee = incident.assignee;

      incident.assignee = assignee;
      incident.assignedAt = new Date().toISOString();
      incident.updatedAt = new Date().toISOString();

      // Add timeline entry
      incident.timeline.push({
        timestamp: new Date().toISOString(),
        event: 'incident-assigned',
        description: `Incident assigned to ${assignee}`,
        user: 'system'
      });

      this.incidents.set(incidentId, incident);

      // Send assignment notification
      await this.sendAssignmentNotification(incident, assignee);

      // Log assignment
      await this.logIncidentEvent('incident-assigned', incident, {
        assignee,
        previousAssignee
      });

      logger.info('Incident assigned', {
        incidentId,
        assignee
      });

      return incident;
    } catch (error) {
      logger.error('Failed to assign incident:', error.message);
      throw error;
    }
  }

  async updateTask(incidentId, taskId, updates) {
    try {
      const incident = this.incidents.get(incidentId);
      if (!incident) {
        throw new Error(`Incident not found: ${incidentId}`);
      }

      const task = incident.tasks.find(t => t.id === taskId);
      if (!task) {
        throw new Error(`Task not found: ${taskId}`);
      }

      const previousStatus = task.status;

      // Update task
      Object.assign(task, updates);
      task.updatedAt = new Date().toISOString();

      // Handle task completion
      if (updates.status === 'completed' && previousStatus !== 'completed') {
        task.completedAt = new Date().toISOString();
        if (task.startedAt) {
          task.actualDuration = Date.now() - new Date(task.startedAt).getTime();
        }

        // Check if phase is complete
        await this.checkPhaseCompletion(incident);
      }

      // Handle task start
      if (updates.status === 'in-progress' && previousStatus !== 'in-progress') {
        task.startedAt = new Date().toISOString();
      }

      // Add timeline entry
      incident.timeline.push({
        timestamp: new Date().toISOString(),
        event: 'task-updated',
        description: `Task ${task.title} updated`,
        user: updates.updatedBy || 'system',
        taskId: taskId,
        changes: Object.keys(updates)
      });

      incident.updatedAt = new Date().toISOString();
      this.incidents.set(incidentId, incident);

      // Log task update
      await this.logIncidentEvent('task-updated', incident, {
        taskId,
        taskTitle: task.title,
        changes: Object.keys(updates),
        previousStatus
      });

      return task;
    } catch (error) {
      logger.error('Failed to update task:', error.message);
      throw error;
    }
  }

  async checkPhaseCompletion(incident) {
    try {
      const playbook = this.playbooks.get(incident.playbookId);
      if (!playbook) return;

      const currentPhase = playbook.phases.find(p => p.id === incident.phase);
      if (!currentPhase) return;

      // Check if all required tasks in current phase are completed
      const phaseTasks = incident.tasks.filter(t => 
        currentPhase.tasks.some(pt => pt.id === t.playbookTaskId)
      );

      const requiredTasks = phaseTasks.filter(t => t.required);
      const completedRequiredTasks = requiredTasks.filter(t => t.status === 'completed');

      if (completedRequiredTasks.length === requiredTasks.length && requiredTasks.length > 0) {
        // Phase is complete, move to next phase
        const currentPhaseIndex = playbook.phases.findIndex(p => p.id === incident.phase);
        const nextPhase = playbook.phases[currentPhaseIndex + 1];

        if (nextPhase) {
          await this.updateIncident(incident.id, {
            phase: nextPhase.id,
            updatedBy: 'system'
          });
        } else {
          // All phases complete
          await this.updateIncident(incident.id, {
            status: 'resolved',
            updatedBy: 'system'
          });
        }
      }
    } catch (error) {
      logger.error('Failed to check phase completion:', error.message);
    }
  }

  async requestPhaseApproval(incident) {
    try {
      const approval = {
        id: crypto.randomUUID(),
        incidentId: incident.id,
        phase: incident.phase,
        status: 'pending',
        requestedAt: new Date().toISOString(),
        requestedBy: 'system',
        approvers: ['incident-commander'],
        approvals: []
      };

      incident.approvals.push(approval);

      // Send approval request notification
      await this.sendApprovalRequest(incident, approval);

      // Log approval request
      await this.logIncidentEvent('approval-requested', incident, {
        approvalId: approval.id,
        phase: incident.phase
      });

    } catch (error) {
      logger.error('Failed to request phase approval:', error.message);
    }
  }

  async approvePhase(incidentId, approvalId, approver, approved = true) {
    try {
      const incident = this.incidents.get(incidentId);
      if (!incident) {
        throw new Error(`Incident not found: ${incidentId}`);
      }

      const approval = incident.approvals.find(a => a.id === approvalId);
      if (!approval) {
        throw new Error(`Approval not found: ${approvalId}`);
      }

      const approvalRecord = {
        approver,
        approved,
        timestamp: new Date().toISOString(),
        comments: approved ? 'Phase approved' : 'Phase rejected'
      };

      approval.approvals.push(approvalRecord);

      // Check if all approvers have approved
      const allApproved = approval.approvers.every(approver =>
        approval.approvals.some(a => a.approver === approver && a.approved)
      );

      if (allApproved) {
        approval.status = 'approved';
        approval.approvedAt = new Date().toISOString();

        // Continue with phase execution
        await this.executeApprovedPhase(incident);
      } else {
        approval.status = 'partial';
      }

      // Add timeline entry
      incident.timeline.push({
        timestamp: new Date().toISOString(),
        event: 'phase-approval',
        description: `Phase ${incident.phase} ${approved ? 'approved' : 'rejected'} by ${approver}`,
        user: approver
      });

      incident.updatedAt = new Date().toISOString();
      this.incidents.set(incidentId, incident);

      // Log approval
      await this.logIncidentEvent('phase-approval', incident, {
        approvalId,
        approver,
        approved,
        phase: incident.phase
      });

      return approval;
    } catch (error) {
      logger.error('Failed to approve phase:', error.message);
      throw error;
    }
  }

  async executeApprovedPhase(incident) {
    try {
      // Phase is approved, continue with task execution
      // This would typically trigger automated tasks or notify assignees
      await this.sendIncidentNotifications(incident, 'phase-approved');

      // Log phase execution
      await this.logIncidentEvent('phase-executed', incident, {
        phase: incident.phase
      });

    } catch (error) {
      logger.error('Failed to execute approved phase:', error.message);
    }
  }

  async sendIncidentNotifications(incident, eventType) {
    try {
      const notifications = [];

      // Determine recipients based on event type
      let recipients = [];
      let channels = [];

      switch (eventType) {
        case 'created':
          recipients = ['security-team', 'incident-commander'];
          channels = ['slack', 'email', 'pagerduty'];
          break;
        case 'updated':
          recipients = [incident.assignee, 'security-team'];
          channels = ['slack'];
          break;
        case 'resolved':
          recipients = ['security-team', 'executive-team'];
          channels = ['slack', 'email'];
          break;
        case 'escalated':
          recipients = ['security-team', 'executive-team'];
          channels = ['slack', 'email', 'sms'];
          break;
        default:
          recipients = [incident.assignee];
          channels = ['slack'];
      }

      // Send notifications through each channel
      for (const channelId of channels) {
        const channel = this.communicationChannels.get(channelId);
        if (!channel || !channel.enabled) continue;

        try {
          await this.sendChannelNotification(channel, incident, eventType, recipients);
        } catch (error) {
          logger.error(`Failed to send notification via ${channelId}:`, error.message);
        }
      }

      // Store communication record
      incident.communications.push({
        id: crypto.randomUUID(),
        type: 'notification',
        eventType,
        channels,
        recipients,
        timestamp: new Date().toISOString(),
        status: 'sent'
      });

    } catch (error) {
      logger.error('Failed to send incident notifications:', error.message);
    }
  }

  async sendChannelNotification(channel, incident, eventType, recipients) {
    // This is a placeholder for actual channel integration
    // In a real implementation, you would integrate with actual notification services
    
    logger.debug(`Sending ${eventType} notification via ${channel.name}`, {
      incidentId: incident.id,
      recipients
    });

    // Example Slack notification
    if (channel.type === 'chat' && channel.id === 'slack') {
      const message = {
        text: `Incident ${eventType}: ${incident.title}`,
        attachments: [
          {
            color: this.getSeverityColor(incident.severity),
            fields: [
              { title: 'ID', value: incident.id, short: true },
              { title: 'Severity', value: incident.severity, short: true },
              { title: 'Status', value: incident.status, short: true },
              { title: 'Assignee', value: incident.assignee || 'Unassigned', short: true }
            ],
            actions: [
              {
                type: 'button',
                text: 'View Incident',
                url: `${process.env.BASE_URL}/incidents/${incident.id}`
              }
            ]
          }
        ]
      };

      // Send to Slack webhook
      // await this.sendSlackMessage(channel.config.webhookUrl, message);
    }

    // Example email notification
    if (channel.type === 'email') {
      const email = {
        to: recipients.map(r => `${r}@example.com`),
        subject: `Incident ${eventType}: ${incident.title}`,
        template: 'incident-update',
        data: { incident, eventType }
      };

      // Send email
      // await this.sendEmail(email);
    }
  }

  getSeverityColor(severity) {
    const colors = {
      critical: 'danger',
      high: 'warning',
      medium: 'good',
      low: 'good'
    };
    return colors[severity] || 'good';
  }

  async sendAssignmentNotification(incident, assignee) {
    try {
      const notification = {
        type: 'assignment',
        incidentId: incident.id,
        assignee,
        message: `You have been assigned to incident ${incident.id}: ${incident.title}`,
        timestamp: new Date().toISOString()
      };

      // Send through appropriate channels
      const channel = this.communicationChannels.get('slack');
      if (channel && channel.enabled) {
        await this.sendChannelNotification(channel, incident, 'assigned', [assignee]);
      }

      logger.info('Assignment notification sent', {
        incidentId: incident.id,
        assignee
      });

    } catch (error) {
      logger.error('Failed to send assignment notification:', error.message);
    }
  }

  async sendApprovalRequest(incident, approval) {
    try {
      // Send approval request to designated approvers
      for (const approver of approval.approvers) {
        const notification = {
          type: 'approval-request',
          incidentId: incident.id,
          approvalId: approval.id,
          phase: incident.phase,
          approver,
          message: `Approval required for ${incident.phase} phase of incident ${incident.id}`,
          timestamp: new Date().toISOString()
        };

        // Send notification
        const channel = this.communicationChannels.get('email');
        if (channel && channel.enabled) {
          // await this.sendChannelNotification(channel, incident, 'approval-request', [approver]);
        }
      }

      logger.info('Approval request sent', {
        incidentId: incident.id,
        approvalId: approval.id,
        approvers: approval.approvers
      });

    } catch (error) {
      logger.error('Failed to send approval request:', error.message);
    }
  }

  async logIncidentEvent(eventType, incident, details = {}) {
    try {
      await auditLogger.logSecurityEvent(eventType, {
        user: { id: incident.assignee || 'system' },
        resource: {
          type: 'incident',
          id: incident.id,
          action: eventType
        },
        outcome: 'success',
        incident: {
          id: incident.id,
          title: incident.title,
          severity: incident.severity,
          status: incident.status,
          phase: incident.phase
        },
        ...details
      });
    } catch (error) {
      logger.error('Failed to log incident event:', error.message);
    }
  }

  // Getters and utility methods
  getIncident(incidentId) {
    return this.incidents.get(incidentId);
  }

  getAllIncidents() {
    return Array.from(this.incidents.values());
  }

  getIncidentsByStatus(status) {
    return Array.from(this.incidents.values()).filter(incident => incident.status === status);
  }

  getIncidentsBySeverity(severity) {
    return Array.from(this.incidents.values()).filter(incident => incident.severity === severity);
  }

  getIncidentsByAssignee(assignee) {
    return Array.from(this.incidents.values()).filter(incident => incident.assignee === assignee);
  }

  getPlaybook(playbookId) {
    return this.playbooks.get(playbookId);
  }

  getAllPlaybooks() {
    return Array.from(this.playbooks.values());
  }

  async generateIncidentReport(timeRange) {
    try {
      const incidents = this.getAllIncidents();
      const filteredIncidents = incidents.filter(incident => {
        const incidentDate = new Date(incident.createdAt);
        return incidentDate >= new Date(timeRange.start) && incidentDate <= new Date(timeRange.end);
      });

      const report = {
        timeRange,
        summary: {
          totalIncidents: filteredIncidents.length,
          byStatus: this.groupBy(filteredIncidents, 'status'),
          bySeverity: this.groupBy(filteredIncidents, 'severity'),
          byCategory: this.groupBy(filteredIncidents, 'category'),
          averageResolutionTime: this.calculateAverageResolutionTime(filteredIncidents),
          slaCompliance: this.calculateSLACompliance(filteredIncidents)
        },
        trends: this.calculateIncidentTrends(filteredIncidents),
        topAssignees: this.getTopAssignees(filteredIncidents),
        playbookEffectiveness: this.calculatePlaybookEffectiveness(filteredIncidents)
      };

      return report;
    } catch (error) {
      logger.error('Failed to generate incident report:', error.message);
      throw error;
    }
  }

  groupBy(items, field) {
    return items.reduce((groups, item) => {
      const key = item[field];
      groups[key] = (groups[key] || 0) + 1;
      return groups;
    }, {});
  }

  calculateAverageResolutionTime(incidents) {
    const resolvedIncidents = incidents.filter(i => i.status === 'resolved' && i.resolvedAt);
    if (resolvedIncidents.length === 0) return 0;

    const totalTime = resolvedIncidents.reduce((sum, incident) => {
      const created = new Date(incident.createdAt).getTime();
      const resolved = new Date(incident.resolvedAt).getTime();
      return sum + (resolved - created);
    }, 0);

    return totalTime / resolvedIncidents.length;
  }

  calculateSLACompliance(incidents) {
    const compliantIncidents = incidents.filter(i => i.slaMet === true);
    return incidents.length > 0 ? (compliantIncidents.length / incidents.length) * 100 : 100;
  }

  calculateIncidentTrends(incidents) {
    // Simple trend calculation - could be enhanced with more sophisticated analysis
    const dailyIncidents = this.groupBy(incidents, 'createdAt');
    const days = Object.keys(dailyIncidents).sort();
    
    if (days.length < 2) return { trend: 'stable', change: 0 };

    const recentDays = days.slice(-7); // Last 7 days
    const previousDays = days.slice(-14, -7); // Previous 7 days

    const recentCount = recentDays.reduce((sum, day) => sum + dailyIncidents[day], 0);
    const previousCount = previousDays.reduce((sum, day) => sum + dailyIncidents[day], 0);

    const change = previousCount > 0 ? ((recentCount - previousCount) / previousCount) * 100 : 0;
    const trend = change > 10 ? 'increasing' : change < -10 ? 'decreasing' : 'stable';

    return { trend, change, recentCount, previousCount };
  }

  getTopAssignees(incidents) {
    const assigneeCounts = this.groupBy(incidents, 'assignee');
    return Object.entries(assigneeCounts)
      .map(([assignee, count]) => ({ assignee, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }

  calculatePlaybookEffectiveness(incidents) {
    const playbookStats = {};
    
    for (const incident of incidents) {
      if (!incident.playbookId) continue;
      
      if (!playbookStats[incident.playbookId]) {
        playbookStats[incident.playbookId] = {
          incidents: 0,
          resolved: 0,
          averageTime: 0
        };
      }
      
      const stats = playbookStats[incident.playbookId];
      stats.incidents++;
      
      if (incident.status === 'resolved') {
        stats.resolved++;
        
        if (incident.createdAt && incident.resolvedAt) {
          const resolutionTime = new Date(incident.resolvedAt).getTime() - new Date(incident.createdAt).getTime();
          stats.averageTime = (stats.averageTime * (stats.resolved - 1) + resolutionTime) / stats.resolved;
        }
      }
    }
    
    // Calculate effectiveness percentages
    for (const playbookId in playbookStats) {
      const stats = playbookStats[playbookId];
      stats.effectiveness = stats.incidents > 0 ? (stats.resolved / stats.incidents) * 100 : 0;
    }
    
    return playbookStats;
  }

  async cleanup() {
    this.incidents.clear();
    this.playbooks.clear();
    this.workflows.clear();
    this.escalationPolicies.clear();
    this.responseTeams.clear();
    this.communicationChannels.clear();
    this.initialized = false;

    logger.info('Incident response manager cleaned up');
  }
}

module.exports = new IncidentResponseManager();
