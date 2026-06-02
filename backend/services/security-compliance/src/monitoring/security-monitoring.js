const EventEmitter = require('events');
const crypto = require('crypto');
const logger = require('../utils/logger');
const auditLogger = require('../audit/audit-logger');
const rbacManager = require('../rbac/rbac-manager');

class SecurityMonitoringEngine extends EventEmitter {
  constructor() {
    super();
    this.alerts = new Map();
    this.rules = new Map();
    this.thresholds = new Map();
    this.dashboards = new Map();
    this.metrics = new Map();
    this.anomalies = new Map();
    this.threatIndicators = new Map();
    this.initialized = false;
    this.monitoringInterval = 60000; // 1 minute
    this.alertCooldown = new Map();
    this.baselineMetrics = new Map();
  }

  async initialize() {
    try {
      // Load monitoring rules
      await this.loadMonitoringRules();
      
      // Load alert thresholds
      await this.loadAlertThresholds();
      
      // Load dashboards
      await this.loadDashboards();
      
      // Initialize threat indicators
      await this.initializeThreatIndicators();
      
      // Start monitoring engine
      this.startMonitoringEngine();
      
      this.initialized = true;
      logger.info('Security monitoring engine initialized successfully', {
        rules: this.rules.size,
        thresholds: this.thresholds.size,
        dashboards: this.dashboards.size,
        threatIndicators: this.threatIndicators.size
      });
      
      return true;
    } catch (error) {
      logger.error('Failed to initialize security monitoring engine:', error.message);
      return false;
    }
  }

  async loadMonitoringRules() {
    const rules = {
      'failed-login-attempts': {
        id: 'failed-login-attempts',
        name: 'Failed Login Attempts',
        description: 'Monitor for excessive failed login attempts',
        enabled: true,
        category: 'authentication',
        severity: 'high',
        condition: {
          type: 'threshold',
          metric: 'failed-login-count',
          operator: '>',
          threshold: 5,
          timeWindow: 300, // 5 minutes
          aggregation: 'count'
        },
        actions: ['alert', 'lock-account', 'notify-security-team'],
        cooldown: 900000, // 15 minutes
        tags: ['authentication', 'brute-force', 'security']
      },

      'unusual-access-patterns': {
        id: 'unusual-access-patterns',
        name: 'Unusual Access Patterns',
        description: 'Detect unusual access patterns',
        enabled: true,
        category: 'behavior',
        severity: 'medium',
        condition: {
          type: 'anomaly',
          metric: 'access-pattern',
          baselinePeriod: 86400000, // 24 hours
          deviationThreshold: 2.0, // 2 standard deviations
          features: ['time-of-day', 'location', 'resource-type', 'frequency']
        },
        actions: ['alert', 'require-mfa', 'log-incident'],
        cooldown: 1800000, // 30 minutes
        tags: ['behavior', 'anomaly', 'access']
      },

      'privilege-escalation': {
        id: 'privilege-escalation',
        name: 'Privilege Escalation',
        description: 'Monitor for privilege escalation attempts',
        enabled: true,
        category: 'authorization',
        severity: 'critical',
        condition: {
          type: 'pattern',
          events: [
            { type: 'role-assignment', newRole: 'admin' },
            { type: 'permission-grant', permission: '*' },
            { type: 'config-change', category: 'security' }
          ],
          timeWindow: 3600000, // 1 hour
          matchCount: 2
        },
        actions: ['alert', 'immediate-notification', 'require-approval', 'audit'],
        cooldown: 3600000, // 1 hour
        tags: ['authorization', 'privilege', 'critical']
      },

      'data-exfiltration': {
        id: 'data-exfiltration',
        name: 'Data Exfiltration',
        description: 'Detect potential data exfiltration',
        enabled: true,
        category: 'data',
        severity: 'critical',
        condition: {
          type: 'threshold',
          metric: 'data-export-volume',
          operator: '>',
          threshold: 1073741824, // 1GB
          timeWindow: 3600000, // 1 hour
          aggregation: 'sum'
        },
        actions: ['alert', 'block-access', 'notify-compliance', 'preserve-evidence'],
        cooldown: 1800000, // 30 minutes
        tags: ['data', 'exfiltration', 'compliance', 'critical']
      },

      'malicious-ip-access': {
        id: 'malicious-ip-access',
        name: 'Malicious IP Access',
        description: 'Detect access from known malicious IPs',
        enabled: true,
        category: 'network',
        severity: 'high',
        condition: {
          type: 'blacklist',
          field: 'source-ip',
          blacklistSource: 'threat-intelligence',
          updateInterval: 3600000 // 1 hour
        },
        actions: ['alert', 'block-ip', 'update-firewall', 'log-incident'],
        cooldown: 900000, // 15 minutes
        tags: ['network', 'threat-intelligence', 'malicious']
      },

      'security-policy-violations': {
        id: 'security-policy-violations',
        name: 'Security Policy Violations',
        description: 'Monitor for security policy violations',
        enabled: true,
        category: 'policy',
        severity: 'medium',
        condition: {
          type: 'pattern',
          events: [
            { type: 'policy-violation', severity: 'high' },
            { type: 'compliance-failure', framework: 'SOC2' }
          ],
          timeWindow: 86400000, // 24 hours
          matchCount: 3
        },
        actions: ['alert', 'notify-compliance', 'schedule-audit'],
        cooldown: 3600000, // 1 hour
        tags: ['policy', 'compliance', 'audit']
      },

      'system-performance-anomalies': {
        id: 'system-performance-anomalies',
        name: 'System Performance Anomalies',
        description: 'Detect unusual system performance',
        enabled: true,
        category: 'performance',
        severity: 'low',
        condition: {
          type: 'anomaly',
          metric: 'system-metrics',
          baselinePeriod: 86400000, // 24 hours
          deviationThreshold: 1.5,
          features: ['cpu-usage', 'memory-usage', 'disk-io', 'network-io']
        },
        actions: ['alert', 'notify-ops-team'],
        cooldown: 1800000, // 30 minutes
        tags: ['performance', 'system', 'operations']
      },

      'encryption-key-usage': {
        id: 'encryption-key-usage',
        name: 'Encryption Key Usage',
        description: 'Monitor encryption key usage patterns',
        enabled: true,
        category: 'encryption',
        severity: 'medium',
        condition: {
          type: 'threshold',
          metric: 'key-operations',
          operator: '>',
          threshold: 10000,
          timeWindow: 3600000, // 1 hour
          aggregation: 'count'
        },
        actions: ['alert', 'rotate-key', 'audit-usage'],
        cooldown: 3600000, // 1 hour
        tags: ['encryption', 'key-management', 'security']
      },

      'api-abuse': {
        id: 'api-abuse',
        name: 'API Abuse',
        description: 'Detect potential API abuse',
        enabled: true,
        category: 'api',
        severity: 'high',
        condition: {
          type: 'threshold',
          metric: 'api-requests',
          operator: '>',
          threshold: 1000,
          timeWindow: 300, // 5 minutes
          aggregation: 'count',
          groupBy: 'api-key'
        },
        actions: ['alert', 'rate-limit', 'block-api-key', 'notify-security-team'],
        cooldown: 900000, // 15 minutes
        tags: ['api', 'abuse', 'rate-limiting']
      },

      'vulnerability-exploitation': {
        id: 'vulnerability-exploitation',
        name: 'Vulnerability Exploitation',
        description: 'Detect potential vulnerability exploitation',
        enabled: true,
        category: 'vulnerability',
        severity: 'critical',
        condition: {
          type: 'correlation',
          triggers: [
            { type: 'vulnerability-scanner', finding: 'critical' },
            { type: 'system-log', pattern: 'exploit-attempt' },
            { type: 'network-traffic', pattern: 'malicious-payload' }
          ],
          timeWindow: 3600000, // 1 hour
          correlation: 'any'
        },
        actions: ['alert', 'isolate-system', 'incident-response', 'preserve-forensics'],
        cooldown: 1800000, // 30 minutes
        tags: ['vulnerability', 'exploitation', 'incident-response', 'critical']
      }
    };

    for (const [ruleId, rule] of Object.entries(rules)) {
      this.rules.set(ruleId, rule);
    }

    logger.info(`Loaded ${rules.length} monitoring rules`);
  }

  async loadAlertThresholds() {
    const thresholds = {
      'critical': {
        severity: 'critical',
        responseTime: 300000, // 5 minutes
        escalationTime: 900000, // 15 minutes
        autoActions: ['immediate-alert', 'page-on-call', 'create-incident'],
        notificationChannels: ['slack', 'sms', 'email', 'pagerduty']
      },
      'high': {
        severity: 'high',
        responseTime: 900000, // 15 minutes
        escalationTime: 3600000, // 1 hour
        autoActions: ['alert', 'notify-team'],
        notificationChannels: ['slack', 'email']
      },
      'medium': {
        severity: 'medium',
        responseTime: 3600000, // 1 hour
        escalationTime: 14400000, // 4 hours
        autoActions: ['alert'],
        notificationChannels: ['slack']
      },
      'low': {
        severity: 'low',
        responseTime: 14400000, // 4 hours
        escalationTime: 86400000, // 24 hours
        autoActions: ['log-alert'],
        notificationChannels: ['email']
      }
    };

    for (const [thresholdId, threshold] of Object.entries(thresholds)) {
      this.thresholds.set(thresholdId, threshold);
    }

    logger.info(`Loaded ${thresholds.length} alert thresholds`);
  }

  async loadDashboards() {
    const dashboards = {
      'security-overview': {
        id: 'security-overview',
        name: 'Security Overview',
        description: 'High-level security status dashboard',
        widgets: [
          {
            id: 'active-alerts',
            type: 'metric',
            title: 'Active Alerts',
            metric: 'active-alerts-count',
            refreshInterval: 30000
          },
          {
            id: 'threat-level',
            type: 'gauge',
            title: 'Current Threat Level',
            metric: 'threat-level',
            refreshInterval: 60000
          },
          {
            id: 'failed-logins',
            type: 'chart',
            title: 'Failed Login Attempts',
            metric: 'failed-login-trend',
            timeRange: '24h',
            refreshInterval: 300000
          },
          {
            id: 'vulnerability-status',
            type: 'pie',
            title: 'Vulnerability Status',
            metric: 'vulnerability-breakdown',
            refreshInterval: 600000
          }
        ],
        layout: '2x2',
        refreshInterval: 60000
      },

      'threat-intelligence': {
        id: 'threat-intelligence',
        name: 'Threat Intelligence',
        description: 'Threat intelligence and indicators dashboard',
        widgets: [
          {
            id: 'active-threats',
            type: 'list',
            title: 'Active Threats',
            metric: 'active-threats',
            refreshInterval: 120000
          },
          {
            id: 'malicious-ips',
            type: 'map',
            title: 'Malicious IP Sources',
            metric: 'malicious-ip-geolocation',
            refreshInterval: 300000
          },
          {
            id: 'threat-feed-status',
            type: 'status',
            title: 'Threat Feed Status',
            metric: 'threat-feed-health',
            refreshInterval: 300000
          },
          {
            id: 'ioc-matches',
            type: 'timeline',
            title: 'IOC Matches',
            metric: 'ioc-match-timeline',
            timeRange: '24h',
            refreshInterval: 180000
          }
        ],
        layout: '2x2',
        refreshInterval: 120000
      },

      'compliance-status': {
        id: 'compliance-status',
        name: 'Compliance Status',
        description: 'Compliance framework status dashboard',
        widgets: [
          {
            id: 'compliance-score',
            type: 'score',
            title: 'Overall Compliance Score',
            metric: 'compliance-score',
            refreshInterval: 300000
          },
          {
            id: 'framework-status',
            type: 'matrix',
            title: 'Framework Compliance Status',
            metric: 'framework-compliance',
            refreshInterval: 600000
          },
          {
            id: 'policy-violations',
            type: 'chart',
            title: 'Policy Violations Trend',
            metric: 'policy-violation-trend',
            timeRange: '7d',
            refreshInterval: 600000
          },
          {
            id: 'audit-findings',
            type: 'list',
            title: 'Recent Audit Findings',
            metric: 'audit-findings',
            refreshInterval: 300000
          }
        ],
        layout: '2x2',
        refreshInterval: 300000
      },

      'incident-response': {
        id: 'incident-response',
        name: 'Incident Response',
        description: 'Incident response metrics dashboard',
        widgets: [
          {
            id: 'active-incidents',
            type: 'metric',
            title: 'Active Incidents',
            metric: 'active-incidents-count',
            refreshInterval: 30000
          },
          {
            id: 'mttr',
            type: 'gauge',
            title: 'Mean Time to Resolve',
            metric: 'mttr',
            refreshInterval: 300000
          },
          {
            id: 'incident-trend',
            type: 'chart',
            title: 'Incident Trend',
            metric: 'incident-trend',
            timeRange: '30d',
            refreshInterval: 600000
          },
          {
            id: 'response-team-status',
            type: 'status',
            title: 'Response Team Status',
            metric: 'team-availability',
            refreshInterval: 120000
          }
        ],
        layout: '2x2',
        refreshInterval: 60000
      }
    };

    for (const [dashboardId, dashboard] of Object.entries(dashboards)) {
      this.dashboards.set(dashboardId, dashboard);
    }

    logger.info(`Loaded ${dashboards.length} dashboards`);
  }

  async initializeThreatIndicators() {
    const indicators = {
      'malicious-ips': {
        id: 'malicious-ips',
        name: 'Malicious IP Addresses',
        type: 'ip',
        enabled: true,
        source: 'threat-intelligence',
        updateInterval: 3600000, // 1 hour
        indicators: new Set(),
        lastUpdate: null
      },
      'malicious-domains': {
        id: 'malicious-domains',
        name: 'Malicious Domains',
        type: 'domain',
        enabled: true,
        source: 'threat-intelligence',
        updateInterval: 3600000, // 1 hour
        indicators: new Set(),
        lastUpdate: null
      },
      'malicious-hashes': {
        id: 'malicious-hashes',
        name: 'Malicious File Hashes',
        type: 'hash',
        enabled: true,
        source: 'threat-intelligence',
        updateInterval: 7200000, // 2 hours
        indicators: new Set(),
        lastUpdate: null
      },
      'suspicious-user-agents': {
        id: 'suspicious-user-agents',
        name: 'Suspicious User Agents',
        type: 'string',
        enabled: true,
        source: 'behavioral-analysis',
        updateInterval: 86400000, // 24 hours
        indicators: new Set(),
        lastUpdate: null
      }
    };

    for (const [indicatorId, indicator] of Object.entries(indicators)) {
      this.threatIndicators.set(indicatorId, indicator);
    }

    logger.info(`Initialized ${indicators.length} threat indicator sets`);
  }

  startMonitoringEngine() {
    // Start periodic monitoring
    setInterval(() => {
      this.performMonitoringCycle();
    }, this.monitoringInterval);

    // Start threat indicator updates
    setInterval(() => {
      this.updateThreatIndicators();
    }, 3600000); // 1 hour

    // Start baseline calculations
    setInterval(() => {
      this.updateBaselines();
    }, 86400000); // 24 hours

    logger.info('Security monitoring engine started');
  }

  async performMonitoringCycle() {
    try {
      const startTime = Date.now();
      const events = await this.collectEvents();
      const metrics = await this.collectMetrics();

      // Process each rule
      for (const [ruleId, rule] of this.rules) {
        if (!rule.enabled) continue;

        try {
          await this.evaluateRule(rule, events, metrics);
        } catch (error) {
          logger.error(`Failed to evaluate rule ${ruleId}:`, error.message);
        }
      }

      // Update dashboards
      await this.updateDashboards();

      const duration = Date.now() - startTime;
      logger.debug('Monitoring cycle completed', { duration, events: events.length, rules: this.rules.size });

    } catch (error) {
      logger.error('Monitoring cycle failed:', error.message);
    }
  }

  async collectEvents() {
    // This would collect events from various sources
    // For now, return empty array as placeholder
    return [];
  }

  async collectMetrics() {
    // This would collect metrics from various sources
    // For now, return empty object as placeholder
    return {};
  }

  async evaluateRule(rule, events, metrics) {
    try {
      let triggered = false;
      let triggerData = {};

      switch (rule.condition.type) {
        case 'threshold':
          triggered = await this.evaluateThresholdRule(rule, metrics);
          break;
        case 'anomaly':
          triggered = await this.evaluateAnomalyRule(rule, metrics);
          break;
        case 'pattern':
          triggered = await this.evaluatePatternRule(rule, events);
          break;
        case 'blacklist':
          triggered = await this.evaluateBlacklistRule(rule, events);
          break;
        case 'correlation':
          triggered = await this.evaluateCorrelationRule(rule, events, metrics);
          break;
        default:
          logger.warn(`Unknown rule condition type: ${rule.condition.type}`);
          return;
      }

      if (triggered) {
        await this.triggerAlert(rule, triggerData);
      }

    } catch (error) {
      logger.error(`Failed to evaluate rule ${rule.id}:`, error.message);
    }
  }

  async evaluateThresholdRule(rule, metrics) {
    const metric = metrics[rule.condition.metric];
    if (!metric) return false;

    const value = this.aggregateMetric(metric, rule.condition.aggregation);
    const threshold = rule.condition.threshold;

    switch (rule.condition.operator) {
      case '>':
        return value > threshold;
      case '<':
        return value < threshold;
      case '>=':
        return value >= threshold;
      case '<=':
        return value <= threshold;
      case '==':
        return value === threshold;
      case '!=':
        return value !== threshold;
      default:
        return false;
    }
  }

  async evaluateAnomalyRule(rule, metrics) {
    const metric = metrics[rule.condition.metric];
    if (!metric) return false;

    const baseline = this.baselineMetrics.get(rule.condition.metric);
    if (!baseline) return false;

    // Calculate deviation from baseline
    const deviation = this.calculateDeviation(metric, baseline);
    return deviation > rule.condition.deviationThreshold;
  }

  async evaluatePatternRule(rule, events) {
    const matchingEvents = events.filter(event => {
      return rule.condition.events.some(pattern => 
        this.matchesEventPattern(event, pattern)
      );
    });

    return matchingEvents.length >= rule.condition.matchCount;
  }

  async evaluateBlacklistRule(rule, events) {
    const indicatorSet = this.threatIndicators.get(rule.condition.blacklistSource);
    if (!indicatorSet) return false;

    return events.some(event => {
      const value = event[rule.condition.field];
      return value && indicatorSet.indicators.has(value);
    });
  }

  async evaluateCorrelationRule(rule, events, metrics) {
    const triggeredTriggers = rule.condition.triggers.map(trigger => {
      return this.checkTrigger(trigger, events, metrics);
    });

    return rule.condition.correlation === 'any' 
      ? triggeredTriggers.some(triggered => triggered)
      : triggeredTriggers.every(triggered => triggered);
  }

  matchesEventPattern(event, pattern) {
    for (const [key, value] of Object.entries(pattern)) {
      if (event[key] !== value) return false;
    }
    return true;
  }

  checkTrigger(trigger, events, metrics) {
    if (trigger.type === 'vulnerability-scanner') {
      return events.some(event => 
        event.type === 'vulnerability' && 
        event.severity === trigger.finding
      );
    }
    // Add more trigger types as needed
    return false;
  }

  aggregateMetric(metric, aggregation) {
    switch (aggregation) {
      case 'count':
        return Array.isArray(metric) ? metric.length : 1;
      case 'sum':
        return Array.isArray(metric) ? metric.reduce((sum, val) => sum + val, 0) : metric;
      case 'avg':
        return Array.isArray(metric) ? metric.reduce((sum, val) => sum + val, 0) / metric.length : metric;
      case 'max':
        return Array.isArray(metric) ? Math.max(...metric) : metric;
      case 'min':
        return Array.isArray(metric) ? Math.min(...metric) : metric;
      default:
        return metric;
    }
  }

  calculateDeviation(current, baseline) {
    if (!baseline.mean || !baseline.stdDev) return 0;
    return Math.abs(current - baseline.mean) / baseline.stdDev;
  }

  async triggerAlert(rule, triggerData) {
    try {
      // Check cooldown
      const now = Date.now();
      const lastAlert = this.alertCooldown.get(rule.id);
      if (lastAlert && (now - lastAlert) < rule.cooldown) {
        return; // Still in cooldown period
      }

      const alertId = crypto.randomUUID();
      const alert = {
        id: alertId,
        ruleId: rule.id,
        ruleName: rule.name,
        severity: rule.severity,
        category: rule.category,
        status: 'active',
        triggeredAt: new Date().toISOString(),
        triggerData,
        actions: rule.actions,
        tags: rule.tags,
        acknowledged: false,
        assignedTo: null,
        resolvedAt: null,
        resolutionNotes: null
      };

      this.alerts.set(alertId, alert);
      this.alertCooldown.set(rule.id, now);

      // Execute alert actions
      await this.executeAlertActions(alert);

      // Emit alert event
      this.emit('alert', alert);

      // Log alert
      await this.logMonitoringEvent('alert-triggered', alert);

      logger.info('Security alert triggered', {
        alertId,
        ruleId: rule.id,
        severity: rule.severity
      });

    } catch (error) {
      logger.error('Failed to trigger alert:', error.message);
    }
  }

  async executeAlertActions(alert) {
    try {
      for (const action of alert.actions) {
        await this.executeAlertAction(alert, action);
      }
    } catch (error) {
      logger.error('Failed to execute alert actions:', error.message);
    }
  }

  async executeAlertAction(alert, action) {
    switch (action) {
      case 'alert':
        await this.sendNotification(alert);
        break;
      case 'lock-account':
        await this.lockAccount(alert);
        break;
      case 'block-ip':
        await this.blockIP(alert);
        break;
      case 'require-mfa':
        await this.requireMFA(alert);
        break;
      case 'create-incident':
        await this.createIncident(alert);
        break;
      case 'page-on-call':
        await this.pageOnCall(alert);
        break;
      case 'notify-security-team':
        await this.notifySecurityTeam(alert);
        break;
      case 'notify-compliance':
        await this.notifyCompliance(alert);
        break;
      case 'preserve-evidence':
        await this.preserveEvidence(alert);
        break;
      case 'rate-limit':
        await this.applyRateLimit(alert);
        break;
      case 'rotate-key':
        await this.rotateEncryptionKey(alert);
        break;
      default:
        logger.warn(`Unknown alert action: ${action}`);
    }
  }

  async sendNotification(alert) {
    try {
      const threshold = this.thresholds.get(alert.severity);
      if (!threshold) return;

      // Send notifications through configured channels
      for (const channel of threshold.notificationChannels) {
        await this.sendNotificationChannel(alert, channel);
      }

    } catch (error) {
      logger.error('Failed to send notification:', error.message);
    }
  }

  async sendNotificationChannel(alert, channel) {
    // Placeholder for notification channel integration
    logger.debug(`Sending alert notification via ${channel}`, {
      alertId: alert.id,
      severity: alert.severity
    });
  }

  async lockAccount(alert) {
    // Placeholder for account locking
    logger.info('Locking account due to security alert', {
      alertId: alert.id
    });
  }

  async blockIP(alert) {
    // Placeholder for IP blocking
    logger.info('Blocking IP due to security alert', {
      alertId: alert.id
    });
  }

  async requireMFA(alert) {
    // Placeholder for MFA requirement
    logger.info('Requiring MFA due to security alert', {
      alertId: alert.id
    });
  }

  async createIncident(alert) {
    // Placeholder for incident creation
    logger.info('Creating incident due to security alert', {
      alertId: alert.id
    });
  }

  async pageOnCall(alert) {
    // Placeholder for paging on-call personnel
    logger.info('Paging on-call due to security alert', {
      alertId: alert.id
    });
  }

  async notifySecurityTeam(alert) {
    // Placeholder for security team notification
    logger.info('Notifying security team due to security alert', {
      alertId: alert.id
    });
  }

  async notifyCompliance(alert) {
    // Placeholder for compliance notification
    logger.info('Notifying compliance team due to security alert', {
      alertId: alert.id
    });
  }

  async preserveEvidence(alert) {
    // Placeholder for evidence preservation
    logger.info('Preserving evidence due to security alert', {
      alertId: alert.id
    });
  }

  async applyRateLimit(alert) {
    // Placeholder for rate limiting
    logger.info('Applying rate limit due to security alert', {
      alertId: alert.id
    });
  }

  async rotateEncryptionKey(alert) {
    // Placeholder for key rotation
    logger.info('Rotating encryption key due to security alert', {
      alertId: alert.id
    });
  }

  async updateThreatIndicators() {
    try {
      for (const [indicatorId, indicator] of this.threatIndicators) {
        if (!indicator.enabled) continue;

        // Fetch new indicators from source
        const newIndicators = await this.fetchThreatIndicators(indicator);
        
        // Update indicator set
        indicator.indicators.clear();
        newIndicators.forEach(i => indicator.indicators.add(i));
        indicator.lastUpdate = new Date().toISOString();

        logger.debug(`Updated threat indicators for ${indicatorId}`, {
          count: newIndicators.length
        });
      }
    } catch (error) {
      logger.error('Failed to update threat indicators:', error.message);
    }
  }

  async fetchThreatIndicators(indicator) {
    // Placeholder for threat indicator fetching
    // In a real implementation, this would fetch from threat intelligence feeds
    return [];
  }

  async updateBaselines() {
    try {
      // Calculate baseline metrics for anomaly detection
      const metrics = await this.collectMetrics();
      
      for (const [metricName, metricData] of Object.entries(metrics)) {
        const baseline = this.calculateBaseline(metricData);
        this.baselineMetrics.set(metricName, baseline);
      }

      logger.info('Baseline metrics updated', {
        metrics: this.baselineMetrics.size
      });
    } catch (error) {
      logger.error('Failed to update baselines:', error.message);
    }
  }

  calculateBaseline(metricData) {
    if (!Array.isArray(metricData)) {
      return { mean: metricData, stdDev: 0 };
    }

    const mean = metricData.reduce((sum, val) => sum + val, 0) / metricData.length;
    const variance = metricData.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / metricData.length;
    const stdDev = Math.sqrt(variance);

    return { mean, stdDev };
  }

  async updateDashboards() {
    try {
      for (const [dashboardId, dashboard] of this.dashboards) {
        await this.updateDashboard(dashboard);
      }
    } catch (error) {
      logger.error('Failed to update dashboards:', error.message);
    }
  }

  async updateDashboard(dashboard) {
    // Placeholder for dashboard updates
    // In a real implementation, this would update dashboard data
    logger.debug(`Updating dashboard: ${dashboard.id}`);
  }

  async acknowledgeAlert(alertId, userId) {
    try {
      const alert = this.alerts.get(alertId);
      if (!alert) {
        throw new Error(`Alert not found: ${alertId}`);
      }

      alert.acknowledged = true;
      alert.acknowledgedBy = userId;
      alert.acknowledgedAt = new Date().toISOString();

      await this.logMonitoringEvent('alert-acknowledged', alert, {
        acknowledgedBy: userId
      });

      logger.info('Alert acknowledged', {
        alertId,
        userId
      });

      return alert;
    } catch (error) {
      logger.error('Failed to acknowledge alert:', error.message);
      throw error;
    }
  }

  async resolveAlert(alertId, userId, resolutionNotes = '') {
    try {
      const alert = this.alerts.get(alertId);
      if (!alert) {
        throw new Error(`Alert not found: ${alertId}`);
      }

      alert.status = 'resolved';
      alert.resolvedBy = userId;
      alert.resolvedAt = new Date().toISOString();
      alert.resolutionNotes = resolutionNotes;

      await this.logMonitoringEvent('alert-resolved', alert, {
        resolvedBy: userId,
        resolutionNotes
      });

      logger.info('Alert resolved', {
        alertId,
        userId
      });

      return alert;
    } catch (error) {
      logger.error('Failed to resolve alert:', error.message);
      throw error;
    }
  }

  async logMonitoringEvent(eventType, alert, details = {}) {
    try {
      await auditLogger.logSecurityEvent(eventType, {
        user: { id: 'monitoring-system' },
        resource: {
          type: 'alert',
          id: alert.id,
          action: eventType
        },
        outcome: 'success',
        alert: {
          id: alert.id,
          ruleId: alert.ruleId,
          severity: alert.severity,
          category: alert.category
        },
        ...details
      });
    } catch (error) {
      logger.error('Failed to log monitoring event:', error.message);
    }
  }

  // Getters and utility methods
  getAlert(alertId) {
    return this.alerts.get(alertId);
  }

  getAllAlerts() {
    return Array.from(this.alerts.values());
  }

  getActiveAlerts() {
    return Array.from(this.alerts.values()).filter(alert => alert.status === 'active');
  }

  getAlertsBySeverity(severity) {
    return Array.from(this.alerts.values()).filter(alert => alert.severity === severity);
  }

  getAlertsByCategory(category) {
    return Array.from(this.alerts.values()).filter(alert => alert.category === category);
  }

  getRule(ruleId) {
    return this.rules.get(ruleId);
  }

  getAllRules() {
    return Array.from(this.rules.values());
  }

  getDashboard(dashboardId) {
    return this.dashboards.get(dashboardId);
  }

  getAllDashboards() {
    return Array.from(this.dashboards.values());
  }

  async generateMonitoringReport(timeRange) {
    try {
      const alerts = this.getAllAlerts();
      const filteredAlerts = alerts.filter(alert => {
        const alertDate = new Date(alert.triggeredAt);
        return alertDate >= new Date(timeRange.start) && alertDate <= new Date(timeRange.end);
      });

      const report = {
        timeRange,
        summary: {
          totalAlerts: filteredAlerts.length,
          activeAlerts: filteredAlerts.filter(a => a.status === 'active').length,
          resolvedAlerts: filteredAlerts.filter(a => a.status === 'resolved').length,
          bySeverity: this.groupBy(filteredAlerts, 'severity'),
          byCategory: this.groupBy(filteredAlerts, 'category'),
          averageResolutionTime: this.calculateAverageResolutionTime(filteredAlerts)
        },
        trends: this.calculateAlertTrends(filteredAlerts),
        topRules: this.getTopTriggeredRules(filteredAlerts),
        threatIndicators: {
          totalIndicators: Array.from(this.threatIndicators.values())
            .reduce((sum, set) => sum + set.indicators.size, 0),
          lastUpdate: Math.max(...Array.from(this.threatIndicators.values())
            .map(set => new Date(set.lastUpdate || 0).getTime()))
        },
        systemHealth: {
          monitoringEngine: this.initialized,
          activeRules: Array.from(this.rules.values()).filter(r => r.enabled).length,
          threatFeeds: Array.from(this.threatIndicators.values()).filter(t => t.enabled).length
        }
      };

      return report;
    } catch (error) {
      logger.error('Failed to generate monitoring report:', error.message);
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

  calculateAverageResolutionTime(alerts) {
    const resolvedAlerts = alerts.filter(a => a.status === 'resolved' && a.resolvedAt);
    if (resolvedAlerts.length === 0) return 0;

    const totalTime = resolvedAlerts.reduce((sum, alert) => {
      const triggered = new Date(alert.triggeredAt).getTime();
      const resolved = new Date(alert.resolvedAt).getTime();
      return sum + (resolved - triggered);
    }, 0);

    return totalTime / resolvedAlerts.length;
  }

  calculateAlertTrends(alerts) {
    const dailyAlerts = this.groupBy(alerts, 'triggeredAt');
    const days = Object.keys(dailyAlerts).sort();
    
    if (days.length < 2) return { trend: 'stable', change: 0 };

    const recentDays = days.slice(-7);
    const previousDays = days.slice(-14, -7);

    const recentCount = recentDays.reduce((sum, day) => sum + dailyAlerts[day], 0);
    const previousCount = previousDays.reduce((sum, day) => sum + dailyAlerts[day], 0);

    const change = previousCount > 0 ? ((recentCount - previousCount) / previousCount) * 100 : 0;
    const trend = change > 10 ? 'increasing' : change < -10 ? 'decreasing' : 'stable';

    return { trend, change, recentCount, previousCount };
  }

  getTopTriggeredRules(alerts) {
    const ruleCounts = this.groupBy(alerts, 'ruleId');
    return Object.entries(ruleCounts)
      .map(([ruleId, count]) => ({ 
        ruleId, 
        count, 
        ruleName: this.rules.get(ruleId)?.name || ruleId 
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }

  async cleanup() {
    this.alerts.clear();
    this.rules.clear();
    this.thresholds.clear();
    this.dashboards.clear();
    this.metrics.clear();
    this.anomalies.clear();
    this.threatIndicators.clear();
    this.baselineMetrics.clear();
    this.alertCooldown.clear();
    this.initialized = false;

    logger.info('Security monitoring engine cleaned up');
  }
}

module.exports = new SecurityMonitoringEngine();
