const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const winston = require('winston');
const logger = require('../utils/logger');

class AuditLogger {
  constructor() {
    this.logDirectory = path.join(__dirname, '../../logs/audit');
    this.currentLogFile = null;
    this.logRetention = {
      days: 365, // 1 year retention
      maxFiles: 1000
    };
    this.compressionEnabled = true;
    this.encryptionEnabled = true;
    this.encryptionKey = null;
    this.initialized = false;
    this.winstonLogger = null;
  }

  async initialize() {
    try {
      // Ensure audit log directory exists
      await fs.mkdir(this.logDirectory, { recursive: true });
      
      // Initialize encryption key
      await this.initializeEncryption();
      
      // Initialize Winston logger
      await this.initializeWinstonLogger();
      
      // Start log rotation
      this.startLogRotation();
      
      this.initialized = true;
      logger.info('Audit logger initialized successfully', {
        logDirectory: this.logDirectory,
        encryptionEnabled: this.encryptionEnabled,
        compressionEnabled: this.compressionEnabled
      });
      
      return true;
    } catch (error) {
      logger.error('Failed to initialize audit logger:', error.message);
      return false;
    }
  }

  async initializeEncryption() {
    try {
      // Try to load existing encryption key
      const keyPath = path.join(this.logDirectory, '.encryption-key');
      
      try {
        const keyData = await fs.readFile(keyPath);
        this.encryptionKey = keyData;
      } catch (error) {
        // Generate new encryption key
        this.encryptionKey = crypto.randomBytes(32);
        await fs.writeFile(keyPath, this.encryptionKey, { mode: 0o600 });
      }
      
      logger.debug('Audit log encryption initialized');
    } catch (error) {
      logger.error('Failed to initialize audit log encryption:', error.message);
      this.encryptionEnabled = false;
    }
  }

  async initializeWinstonLogger() {
    try {
      // Create Winston logger for audit logs
      this.winstonLogger = winston.createLogger({
        level: 'info',
        format: winston.format.combine(
          winston.format.timestamp(),
          winston.format.json(),
          winston.format.errors({ stack: true })
        ),
        transports: [
          // Console transport for immediate logging
          new winston.transports.Console({
            format: winston.format.combine(
              winston.format.colorize(),
              winston.format.simple()
            )
          }),
          
          // File transport for audit logs
          new winston.transports.File({
            filename: path.join(this.logDirectory, 'audit.log'),
            maxsize: 100 * 1024 * 1024, // 100MB
            maxFiles: 10,
            tailable: true,
            format: winston.format.combine(
              winston.format.timestamp(),
              winston.format.json()
            )
          })
        ],
        
        // Exception handling
        exceptionHandlers: [
          new winston.transports.File({
            filename: path.join(this.logDirectory, 'audit-exceptions.log')
          })
        ],
        
        // Rejection handling
        rejectionHandlers: [
          new winston.transports.File({
            filename: path.join(this.logDirectory, 'audit-rejections.log')
          })
        ]
      });
      
      logger.debug('Winston audit logger initialized');
    } catch (error) {
      logger.error('Failed to initialize Winston audit logger:', error.message);
      throw error;
    }
  }

  startLogRotation() {
    // Rotate logs daily at midnight
    setInterval(async () => {
      await this.rotateLogs();
    }, 24 * 60 * 60 * 1000); // 24 hours
    
    logger.debug('Log rotation scheduler started');
  }

  async rotateLogs() {
    try {
      const now = new Date();
      const today = now.toISOString().split('T')[0]; // YYYY-MM-DD
      
      // Create rotated log filename
      const rotatedFileName = `audit-${today}.log`;
      const rotatedFilePath = path.join(this.logDirectory, rotatedFileName);
      
      // Check if rotation is needed
      const currentLogPath = path.join(this.logDirectory, 'audit.log');
      
      try {
        const stats = await fs.stat(currentLogPath);
        const fileAge = now - stats.mtime;
        
        // Rotate if file is older than 24 hours or larger than 100MB
        if (fileAge > 24 * 60 * 60 * 1000 || stats.size > 100 * 1024 * 1024) {
          await fs.rename(currentLogPath, rotatedFilePath);
          
          // Compress if enabled
          if (this.compressionEnabled) {
            await this.compressLogFile(rotatedFilePath);
          }
          
          logger.info('Audit log rotated', {
            from: currentLogPath,
            to: rotatedFilePath,
            size: stats.size
          });
        }
      } catch (error) {
        // File doesn't exist, which is fine for first run
        logger.debug('No existing audit log to rotate');
      }
      
      // Clean up old logs
      await this.cleanupOldLogs();
      
    } catch (error) {
      logger.error('Failed to rotate audit logs:', error.message);
    }
  }

  async compressLogFile(filePath) {
    try {
      const zlib = require('zlib');
      const { promisify } = require('util');
      const gzip = promisify(zlib.gzip);
      
      const fileData = await fs.readFile(filePath);
      const compressedData = await gzip(fileData);
      
      const compressedPath = filePath + '.gz';
      await fs.writeFile(compressedPath, compressedData);
      await fs.unlink(filePath);
      
      logger.debug('Audit log compressed', {
        original: filePath,
        compressed: compressedPath,
        originalSize: fileData.length,
        compressedSize: compressedData.length
      });
      
    } catch (error) {
      logger.error('Failed to compress audit log:', error.message);
    }
  }

  async cleanupOldLogs() {
    try {
      const files = await fs.readdir(this.logDirectory);
      const now = Date.now();
      const cutoffDate = now - (this.logRetention.days * 24 * 60 * 60 * 1000);
      
      let deletedCount = 0;
      let totalSize = 0;
      
      for (const file of files) {
        if (file.startsWith('audit-') && (file.endsWith('.log') || file.endsWith('.log.gz'))) {
          const filePath = path.join(this.logDirectory, file);
          const stats = await fs.stat(filePath);
          
          if (stats.mtime.getTime() < cutoffDate) {
            totalSize += stats.size;
            await fs.unlink(filePath);
            deletedCount++;
          }
        }
      }
      
      if (deletedCount > 0) {
        logger.info('Old audit logs cleaned up', {
          deletedCount,
          totalSize,
          retentionDays: this.logRetention.days
        });
      }
      
    } catch (error) {
      logger.error('Failed to cleanup old audit logs:', error.message);
    }
  }

  encryptData(data) {
    if (!this.encryptionEnabled || !this.encryptionKey) {
      return data;
    }
    
    try {
      const algorithm = 'aes-256-gcm';
      const iv = crypto.randomBytes(16);
      const cipher = crypto.createCipher(algorithm, this.encryptionKey);
      cipher.setAAD(Buffer.from('audit-log'));
      
      let encrypted = cipher.update(JSON.stringify(data), 'utf8', 'hex');
      encrypted += cipher.final('hex');
      
      const authTag = cipher.getAuthTag();
      
      return {
        encrypted: true,
        algorithm,
        iv: iv.toString('hex'),
        authTag: authTag.toString('hex'),
        data: encrypted
      };
    } catch (error) {
      logger.error('Failed to encrypt audit data:', error.message);
      return data;
    }
  }

  decryptData(encryptedData) {
    if (!encryptedData.encrypted || !this.encryptionEnabled) {
      return encryptedData;
    }
    
    try {
      const decipher = crypto.createDecipher(encryptedData.algorithm, this.encryptionKey);
      decipher.setAAD(Buffer.from('audit-log'));
      decipher.setAuthTag(Buffer.from(encryptedData.authTag, 'hex'));
      
      let decrypted = decipher.update(encryptedData.data, 'hex', 'utf8');
      decrypted += decipher.final('utf8');
      
      return JSON.parse(decrypted);
    } catch (error) {
      logger.error('Failed to decrypt audit data:', error.message);
      return encryptedData;
    }
  }

  async logEvent(eventType, details, severity = 'info') {
    if (!this.initialized) {
      await this.initialize();
    }
    
    try {
      const auditEvent = {
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        eventType,
        severity,
        details,
        source: {
          service: process.env.SERVICE_NAME || 'unknown',
          host: require('os').hostname(),
          pid: process.pid,
          version: process.env.SERVICE_VERSION || '1.0.0'
        },
        user: details.user || {
          id: 'anonymous',
          roles: []
        },
        session: details.session || {
          id: 'none',
          ipAddress: '0.0.0.0'
        },
        resource: details.resource || {
          type: 'unknown',
          id: 'unknown',
          action: 'unknown'
        },
        outcome: details.outcome || 'unknown',
        risk: this.calculateRisk(eventType, details),
        compliance: {
          frameworks: details.complianceFrameworks || [],
          requirements: details.complianceRequirements || []
        }
      };
      
      // Encrypt sensitive data
      const encryptedEvent = this.encryptData(auditEvent);
      
      // Log to Winston
      this.winstonLogger.info('AUDIT_EVENT', encryptedEvent);
      
      // Log to structured logger
      logger.info('Audit event logged', {
        eventId: auditEvent.id,
        eventType,
        severity,
        user: auditEvent.user.id,
        resource: auditEvent.resource.id,
        outcome: auditEvent.outcome,
        risk: auditEvent.risk.level
      });
      
      return auditEvent.id;
      
    } catch (error) {
      logger.error('Failed to log audit event:', error.message);
      throw error;
    }
  }

  calculateRisk(eventType, details) {
    const riskLevels = {
      'login': { level: 'medium', score: 5 },
      'login-failure': { level: 'high', score: 7 },
      'logout': { level: 'low', score: 2 },
      'password-change': { level: 'medium', score: 5 },
      'password-reset': { level: 'high', score: 6 },
      'mfa-enabled': { level: 'low', score: 3 },
      'mfa-disabled': { level: 'high', score: 8 },
      'access-granted': { level: 'medium', score: 4 },
      'access-denied': { level: 'medium', score: 5 },
      'privilege-escalation': { level: 'high', score: 8 },
      'data-access': { level: 'low', score: 3 },
      'data-modification': { level: 'medium', score: 6 },
      'data-deletion': { level: 'high', score: 7 },
      'data-export': { level: 'medium', score: 5 },
      'data-import': { level: 'medium', score: 5 },
      'config-change': { level: 'medium', score: 6 },
      'system-start': { level: 'low', score: 2 },
      'system-stop': { level: 'medium', score: 4 },
      'security-incident': { level: 'critical', score: 9 },
      'vulnerability-found': { level: 'high', score: 7 },
      'vulnerability-patched': { level: 'medium', score: 4 },
      'compliance-violation': { level: 'high', score: 8 },
      'api-access': { level: 'low', score: 3 },
      'api-failure': { level: 'medium', score: 5 },
      'backup-created': { level: 'low', score: 2 },
      'backup-restored': { level: 'medium', score: 5 },
      'scan-initiated': { level: 'low', score: 3 },
      'scan-completed': { level: 'low', score: 2 }
    };
    
    const baseRisk = riskLevels[eventType] || { level: 'medium', score: 5 };
    
    // Adjust risk based on context
    let adjustedScore = baseRisk.score;
    
    // Increase risk for sensitive resources
    if (details.resource?.type === 'user-data' || details.resource?.type === 'financial-data') {
      adjustedScore += 2;
    }
    
    // Increase risk for admin actions
    if (details.user?.roles?.includes('admin')) {
      adjustedScore += 1;
    }
    
    // Increase risk for external access
    if (details.session?.ipAddress !== '127.0.0.1' && 
        details.session?.ipAddress !== '::1') {
      adjustedScore += 1;
    }
    
    // Increase risk for failures
    if (details.outcome === 'failure' || details.outcome === 'error') {
      adjustedScore += 1;
    }
    
    // Determine final risk level
    let level = 'low';
    if (adjustedScore >= 8) level = 'critical';
    else if (adjustedScore >= 6) level = 'high';
    else if (adjustedScore >= 4) level = 'medium';
    
    return {
      level,
      score: Math.min(adjustedScore, 10),
      factors: {
        eventType: baseRisk.score,
        resource: details.resource?.type,
        userRole: details.user?.roles,
        externalAccess: details.session?.ipAddress !== '127.0.0.1',
        outcome: details.outcome
      }
    };
  }

  // Specific audit event methods
  async logAuthentication(event, details) {
    return await this.logEvent(event, {
      ...details,
      complianceFrameworks: ['SOC2', 'ISO27001', 'GDPR'],
      complianceRequirements: ['A.9.1', 'Article 32']
    });
  }

  async logAuthorization(event, details) {
    return await this.logEvent(event, {
      ...details,
      complianceFrameworks: ['SOC2', 'ISO27001'],
      complianceRequirements: ['A.9.1', 'CC6.1']
    });
  }

  async logDataAccess(event, details) {
    return await this.logEvent(event, {
      ...details,
      complianceFrameworks: ['SOC2', 'ISO27001', 'GDPR', 'HIPAA'],
      complianceRequirements: ['A.9.4', 'Article 15', '164.312']
    });
  }

  async logDataModification(event, details) {
    return await this.logEvent(event, {
      ...details,
      complianceFrameworks: ['SOC2', 'ISO27001', 'GDPR'],
      complianceRequirements: ['A.12.3', 'Article 16']
    });
  }

  async logSystemEvent(event, details) {
    return await this.logEvent(event, {
      ...details,
      complianceFrameworks: ['SOC2', 'ISO27001'],
      complianceRequirements: ['A.12.1', 'CC6.2']
    });
  }

  async logSecurityEvent(event, details) {
    return await this.logEvent(event, {
      ...details,
      complianceFrameworks: ['SOC2', 'ISO27001', 'PCI-DSS'],
      complianceRequirements: ['A.16.1', 'Req 10']
    });
  }

  async logComplianceEvent(event, details) {
    return await this.logEvent(event, {
      ...details,
      complianceFrameworks: details.complianceFrameworks || ['SOC2', 'ISO27001'],
      complianceRequirements: details.complianceRequirements || []
    });
  }

  async searchAuditLogs(query) {
    try {
      const {
        eventType,
        userId,
        resourceId,
        startDate,
        endDate,
        severity,
        riskLevel,
        limit = 100,
        offset = 0
      } = query;
      
      const searchResults = [];
      const logFiles = await this.getLogFiles(startDate, endDate);
      
      for (const logFile of logFiles) {
        const fileResults = await this.searchLogFile(logFile, query);
        searchResults.push(...fileResults);
      }
      
      // Sort by timestamp (newest first)
      searchResults.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
      
      // Apply pagination
      const paginatedResults = searchResults.slice(offset, offset + limit);
      
      return {
        results: paginatedResults,
        total: searchResults.length,
        offset,
        limit
      };
      
    } catch (error) {
      logger.error('Failed to search audit logs:', error.message);
      throw error;
    }
  }

  async getLogFiles(startDate, endDate) {
    try {
      const files = await fs.readdir(this.logDirectory);
      const logFiles = [];
      
      const start = startDate ? new Date(startDate) : new Date(0);
      const end = endDate ? new Date(endDate) : new Date();
      
      for (const file of files) {
        if (file.startsWith('audit-') && (file.endsWith('.log') || file.endsWith('.log.gz'))) {
          const filePath = path.join(this.logDirectory, file);
          const stats = await fs.stat(filePath);
          
          if (stats.mtime >= start && stats.mtime <= end) {
            logFiles.push(filePath);
          }
        }
      }
      
      return logFiles.sort();
    } catch (error) {
      logger.error('Failed to get log files:', error.message);
      return [];
    }
  }

  async searchLogFile(filePath, query) {
    try {
      const fileContent = await fs.readFile(filePath, 'utf8');
      const lines = fileContent.split('\n').filter(line => line.trim());
      const results = [];
      
      for (const line of lines) {
        try {
          const logEntry = JSON.parse(line);
          const decryptedEntry = this.decryptData(logEntry);
          
          if (this.matchesQuery(decryptedEntry, query)) {
            results.push(decryptedEntry);
          }
        } catch (error) {
          // Skip invalid log entries
          continue;
        }
      }
      
      return results;
    } catch (error) {
      logger.error(`Failed to search log file ${filePath}:`, error.message);
      return [];
    }
  }

  matchesQuery(entry, query) {
    // Check event type
    if (query.eventType && entry.eventType !== query.eventType) {
      return false;
    }
    
    // Check user ID
    if (query.userId && entry.user?.id !== query.userId) {
      return false;
    }
    
    // Check resource ID
    if (query.resourceId && entry.resource?.id !== query.resourceId) {
      return false;
    }
    
    // Check severity
    if (query.severity && entry.severity !== query.severity) {
      return false;
    }
    
    // Check risk level
    if (query.riskLevel && entry.risk?.level !== query.riskLevel) {
      return false;
    }
    
    // Check date range
    if (query.startDate && new Date(entry.timestamp) < new Date(query.startDate)) {
      return false;
    }
    
    if (query.endDate && new Date(entry.timestamp) > new Date(query.endDate)) {
      return false;
    }
    
    return true;
  }

  async generateAuditReport(timeRange, filters = {}) {
    try {
      const searchQuery = {
        ...filters,
        startDate: timeRange.start,
        endDate: timeRange.end,
        limit: 10000 // Large limit for reporting
      };
      
      const searchResults = await this.searchAuditLogs(searchQuery);
      const events = searchResults.results;
      
      const report = {
        timeRange,
        totalEvents: events.length,
        summary: this.generateEventSummary(events),
        riskAnalysis: this.generateRiskAnalysis(events),
        complianceAnalysis: this.generateComplianceAnalysis(events),
        userActivity: this.generateUserActivityAnalysis(events),
        resourceAccess: this.generateResourceAccessAnalysis(events),
        securityEvents: this.generateSecurityEventAnalysis(events),
        trends: this.generateTrendAnalysis(events)
      };
      
      return report;
    } catch (error) {
      logger.error('Failed to generate audit report:', error.message);
      throw error;
    }
  }

  generateEventSummary(events) {
    const summary = {
      byEventType: {},
      bySeverity: {},
      byOutcome: {},
      byHour: {},
      byDay: {}
    };
    
    for (const event of events) {
      // Event type summary
      summary.byEventType[event.eventType] = (summary.byEventType[event.eventType] || 0) + 1;
      
      // Severity summary
      summary.bySeverity[event.severity] = (summary.bySeverity[event.severity] || 0) + 1;
      
      // Outcome summary
      summary.byOutcome[event.outcome] = (summary.byOutcome[event.outcome] || 0) + 1;
      
      // Hourly summary
      const hour = new Date(event.timestamp).getHours();
      summary.byHour[hour] = (summary.byHour[hour] || 0) + 1;
      
      // Daily summary
      const day = new Date(event.timestamp).toISOString().split('T')[0];
      summary.byDay[day] = (summary.byDay[day] || 0) + 1;
    }
    
    return summary;
  }

  generateRiskAnalysis(events) {
    const riskAnalysis = {
      byLevel: { low: 0, medium: 0, high: 0, critical: 0 },
      averageScore: 0,
      highRiskEvents: []
    };
    
    let totalScore = 0;
    
    for (const event of events) {
      const risk = event.risk || { level: 'medium', score: 5 };
      riskAnalysis.byLevel[risk.level] = (riskAnalysis.byLevel[risk.level] || 0) + 1;
      totalScore += risk.score;
      
      if (risk.level === 'high' || risk.level === 'critical') {
        riskAnalysis.highRiskEvents.push({
          id: event.id,
          timestamp: event.timestamp,
          eventType: event.eventType,
          risk: risk,
          user: event.user?.id,
          resource: event.resource?.id
        });
      }
    }
    
    riskAnalysis.averageScore = events.length > 0 ? totalScore / events.length : 0;
    
    return riskAnalysis;
  }

  generateComplianceAnalysis(events) {
    const complianceAnalysis = {
      frameworks: {},
      requirements: {},
      violations: []
    };
    
    for (const event of events) {
      const compliance = event.compliance || { frameworks: [], requirements: [] };
      
      for (const framework of compliance.frameworks) {
        complianceAnalysis.frameworks[framework] = (complianceAnalysis.frameworks[framework] || 0) + 1;
      }
      
      for (const requirement of compliance.requirements) {
        complianceAnalysis.requirements[requirement] = (complianceAnalysis.requirements[requirement] || 0) + 1;
      }
      
      // Identify potential compliance violations
      if (event.outcome === 'failure' || event.risk?.level === 'critical') {
        complianceAnalysis.violations.push({
          id: event.id,
          timestamp: event.timestamp,
          eventType: event.eventType,
          frameworks: compliance.frameworks,
          requirements: compliance.requirements,
          risk: event.risk
        });
      }
    }
    
    return complianceAnalysis;
  }

  generateUserActivityAnalysis(events) {
    const userActivity = {
      uniqueUsers: new Set(),
      topUsers: {},
      userRisk: {},
      userSessions: {}
    };
    
    for (const event of events) {
      const userId = event.user?.id;
      if (!userId) continue;
      
      userActivity.uniqueUsers.add(userId);
      
      // Count events per user
      userActivity.topUsers[userId] = (userActivity.topUsers[userId] || 0) + 1;
      
      // Track user risk
      const risk = event.risk || { level: 'medium', score: 5 };
      if (!userActivity.userRisk[userId]) {
        userActivity.userRisk[userId] = { totalScore: 0, eventCount: 0, maxRisk: 'low' };
      }
      userActivity.userRisk[userId].totalScore += risk.score;
      userActivity.userRisk[userId].eventCount++;
      
      if (risk.score >= 8 && userActivity.userRisk[userId].maxRisk !== 'critical') {
        userActivity.userRisk[userId].maxRisk = 'critical';
      } else if (risk.score >= 6 && userActivity.userRisk[userId].maxRisk === 'low') {
        userActivity.userRisk[userId].maxRisk = 'high';
      }
      
      // Track user sessions
      const sessionId = event.session?.id;
      if (sessionId) {
        if (!userActivity.userSessions[userId]) {
          userActivity.userSessions[userId] = new Set();
        }
        userActivity.userSessions[userId].add(sessionId);
      }
    }
    
    // Convert Set to count
    userActivity.uniqueUsers = userActivity.uniqueUsers.size;
    
    // Calculate average risk per user
    for (const userId in userActivity.userRisk) {
      const userRisk = userActivity.userRisk[userId];
      userRisk.averageScore = userRisk.totalScore / userRisk.eventCount;
    }
    
    return userActivity;
  }

  generateResourceAccessAnalysis(events) {
    const resourceAccess = {
      resources: {},
      topResources: {},
      accessPatterns: {}
    };
    
    for (const event of events) {
      const resourceType = event.resource?.type;
      const resourceId = event.resource?.id;
      
      if (!resourceType || !resourceId) continue;
      
      // Count access by resource type
      resourceAccess.resources[resourceType] = (resourceAccess.resources[resourceType] || 0) + 1;
      
      // Count access by specific resource
      const resourceKey = `${resourceType}:${resourceId}`;
      resourceAccess.topResources[resourceKey] = (resourceAccess.topResources[resourceKey] || 0) + 1;
      
      // Track access patterns
      if (!resourceAccess.accessPatterns[resourceType]) {
        resourceAccess.accessPatterns[resourceType] = {
          read: 0,
          write: 0,
          delete: 0,
          admin: 0
        };
      }
      
      const action = event.resource?.action || 'unknown';
      if (action.includes('read') || action.includes('get') || action.includes('list')) {
        resourceAccess.accessPatterns[resourceType].read++;
      } else if (action.includes('write') || action.includes('create') || action.includes('update')) {
        resourceAccess.accessPatterns[resourceType].write++;
      } else if (action.includes('delete') || action.includes('remove')) {
        resourceAccess.accessPatterns[resourceType].delete++;
      } else if (action.includes('admin') || action.includes('configure')) {
        resourceAccess.accessPatterns[resourceType].admin++;
      }
    }
    
    return resourceAccess;
  }

  generateSecurityEventAnalysis(events) {
    const securityEvents = {
      total: 0,
      byType: {},
      bySeverity: {},
      incidents: [],
      trends: {}
    };
    
    for (const event of events) {
      if (event.eventType.includes('security') || event.eventType.includes('incident')) {
        securityEvents.total++;
        
        securityEvents.byType[event.eventType] = (securityEvents.byType[event.eventType] || 0) + 1;
        securityEvents.bySeverity[event.severity] = (securityEvents.bySeverity[event.severity] || 0) + 1;
        
        // Track security incidents
        if (event.severity === 'high' || event.severity === 'critical') {
          securityEvents.incidents.push({
            id: event.id,
            timestamp: event.timestamp,
            eventType: event.eventType,
            severity: event.severity,
            risk: event.risk,
            user: event.user?.id,
            resource: event.resource?.id
          });
        }
      }
    }
    
    return securityEvents;
  }

  generateTrendAnalysis(events) {
    const trends = {
      dailyTrend: {},
      hourlyTrend: {},
      eventTypeTrends: {}
    };
    
    for (const event of events) {
      const date = new Date(event.timestamp);
      const day = date.toISOString().split('T')[0];
      const hour = date.getHours();
      
      // Daily trend
      trends.dailyTrend[day] = (trends.dailyTrend[day] || 0) + 1;
      
      // Hourly trend
      trends.hourlyTrend[hour] = (trends.hourlyTrend[hour] || 0) + 1;
      
      // Event type trends
      if (!trends.eventTypeTrends[event.eventType]) {
        trends.eventTypeTrends[event.eventType] = {};
      }
      trends.eventTypeTrends[event.eventType][day] = (trends.eventTypeTrends[event.eventType][day] || 0) + 1;
    }
    
    return trends;
  }

  async cleanup() {
    try {
      if (this.winstonLogger) {
        this.winstonLogger.close();
      }
      
      this.initialized = false;
      logger.info('Audit logger cleaned up');
    } catch (error) {
      logger.error('Failed to cleanup audit logger:', error.message);
    }
  }
}

module.exports = new AuditLogger();
