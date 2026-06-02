const fs = require('fs').promises;
const path = require('path');
const crypto = require('crypto');
const logger = require('../utils/logger');
const auditLogger = require('../audit/audit-logger');

class RBACManager {
  constructor() {
    this.roles = new Map();
    this.permissions = new Map();
    this.users = new Map();
    this.roleHierarchy = new Map();
    this.resourceTypes = new Map();
    this.policies = new Map();
    this.initialized = false;
  }

  async initialize() {
    try {
      // Load default roles and permissions
      await this.loadDefaultRoles();
      await this.loadDefaultPermissions();
      await this.loadDefaultUsers();
      await this.loadResourceTypes();
      await this.loadAccessPolicies();
      
      // Load role hierarchy
      await this.loadRoleHierarchy();
      
      this.initialized = true;
      logger.info('RBAC manager initialized successfully', {
        roles: this.roles.size,
        permissions: this.permissions.size,
        users: this.users.size,
        resourceTypes: this.resourceTypes.size
      });
      
      return true;
    } catch (error) {
      logger.error('Failed to initialize RBAC manager:', error.message);
      return false;
    }
  }

  async loadDefaultRoles() {
    const defaultRoles = {
      'super-admin': {
        id: 'super-admin',
        name: 'Super Administrator',
        description: 'Full system access with all permissions',
        level: 100,
        system: true,
        permissions: ['*'], // All permissions
        inherits: [],
        metadata: {
          category: 'system',
          riskLevel: 'critical',
          requiresMFA: true,
          sessionTimeout: 1800000 // 30 minutes
        }
      },

      'admin': {
        id: 'admin',
        name: 'Administrator',
        description: 'System administrator with broad access',
        level: 90,
        system: true,
        permissions: [
          'user.*',
          'role.*',
          'permission.*',
          'tenant.*',
          'project.*',
          'scan.*',
          'incident.*',
          'finding.*',
          'report.*',
          'config.*',
          'audit.*'
        ],
        inherits: [],
        metadata: {
          category: 'system',
          riskLevel: 'high',
          requiresMFA: true,
          sessionTimeout: 3600000 // 1 hour
        }
      },

      'security-admin': {
        id: 'security-admin',
        name: 'Security Administrator',
        description: 'Security-focused administrator',
        level: 85,
        system: true,
        permissions: [
          'user.read',
          'user.update',
          'user.create',
          'role.read',
          'role.update',
          'permission.read',
          'scan.*',
          'incident.*',
          'finding.*',
          'vulnerability.*',
          'compliance.*',
          'audit.read',
          'policy.*'
        ],
        inherits: [],
        metadata: {
          category: 'security',
          riskLevel: 'high',
          requiresMFA: true,
          sessionTimeout: 3600000
        }
      },

      'auditor': {
        id: 'auditor',
        name: 'Auditor',
        description: 'Compliance and audit access',
        level: 70,
        system: true,
        permissions: [
          'user.read',
          'role.read',
          'tenant.read',
          'project.read',
          'scan.read',
          'incident.read',
          'finding.read',
          'report.*',
          'audit.*',
          'compliance.*',
          'policy.read'
        ],
        inherits: [],
        metadata: {
          category: 'compliance',
          riskLevel: 'medium',
          requiresMFA: true,
          sessionTimeout: 7200000 // 2 hours
        }
      },

      'tenant-admin': {
        id: 'tenant-admin',
        name: 'Tenant Administrator',
        description: 'Tenant-level administrator',
        level: 60,
        system: true,
        permissions: [
          'tenant.*',
          'project.*',
          'scan.*',
          'incident.*',
          'finding.*',
          'report.*',
          'user.read',
          'role.read',
          'api-key.*'
        ],
        inherits: [],
        metadata: {
          category: 'tenant',
          riskLevel: 'medium',
          requiresMFA: true,
          sessionTimeout: 3600000
        }
      },

      'project-admin': {
        id: 'project-admin',
        name: 'Project Administrator',
        description: 'Project-level administrator',
        level: 50,
        system: true,
        permissions: [
          'project.*',
          'scan.*',
          'incident.*',
          'finding.*',
          'report.*',
          'api-key.*'
        ],
        inherits: [],
        metadata: {
          category: 'project',
          riskLevel: 'medium',
          requiresMFA: false,
          sessionTimeout: 7200000
        }
      },

      'developer': {
        id: 'developer',
        name: 'Developer',
        description: 'Developer with code analysis access',
        level: 40,
        system: true,
        permissions: [
          'project.read',
          'scan.*',
          'finding.*',
          'report.read',
          'api-key.read',
          'api-key.create'
        ],
        inherits: [],
        metadata: {
          category: 'development',
          riskLevel: 'low',
          requiresMFA: false,
          sessionTimeout: 14400000 // 4 hours
        }
      },

      'analyst': {
        id: 'analyst',
        name: 'Security Analyst',
        description: 'Security analyst with investigation access',
        level: 45,
        system: true,
        permissions: [
          'project.read',
          'scan.read',
          'scan.create',
          'incident.*',
          'finding.*',
          'vulnerability.*',
          'report.*',
          'api-key.read'
        ],
        inherits: [],
        metadata: {
          category: 'security',
          riskLevel: 'medium',
          requiresMFA: true,
          sessionTimeout: 7200000
        }
      },

      'viewer': {
        id: 'viewer',
        name: 'Viewer',
        description: 'Read-only access',
        level: 20,
        system: true,
        permissions: [
          'project.read',
          'scan.read',
          'incident.read',
          'finding.read',
          'report.read'
        ],
        inherits: [],
        metadata: {
          category: 'general',
          riskLevel: 'low',
          requiresMFA: false,
          sessionTimeout: 28800000 // 8 hours
        }
      },

      'guest': {
        id: 'guest',
        name: 'Guest',
        description: 'Limited guest access',
        level: 10,
        system: true,
        permissions: [
          'project.read',
          'scan.read',
          'incident.read',
          'finding.read'
        ],
        inherits: [],
        metadata: {
          category: 'general',
          riskLevel: 'low',
          requiresMFA: false,
          sessionTimeout: 3600000 // 1 hour
        }
      }
    };

    for (const [roleId, role] of Object.entries(defaultRoles)) {
      this.roles.set(roleId, role);
    }

    logger.info(`Loaded ${defaultRoles.length} default roles`);
  }

  async loadDefaultPermissions() {
    const defaultPermissions = {
      // User management
      'user.create': {
        id: 'user.create',
        name: 'Create User',
        description: 'Create new user accounts',
        category: 'user',
        riskLevel: 'medium',
        resourceType: 'user',
        action: 'create'
      },
      'user.read': {
        id: 'user.read',
        name: 'Read User',
        description: 'Read user information',
        category: 'user',
        riskLevel: 'low',
        resourceType: 'user',
        action: 'read'
      },
      'user.update': {
        id: 'user.update',
        name: 'Update User',
        description: 'Update user information',
        category: 'user',
        riskLevel: 'medium',
        resourceType: 'user',
        action: 'update'
      },
      'user.delete': {
        id: 'user.delete',
        name: 'Delete User',
        description: 'Delete user accounts',
        category: 'user',
        riskLevel: 'high',
        resourceType: 'user',
        action: 'delete'
      },

      // Role management
      'role.create': {
        id: 'role.create',
        name: 'Create Role',
        description: 'Create new roles',
        category: 'role',
        riskLevel: 'high',
        resourceType: 'role',
        action: 'create'
      },
      'role.read': {
        id: 'role.read',
        name: 'Read Role',
        description: 'Read role information',
        category: 'role',
        riskLevel: 'low',
        resourceType: 'role',
        action: 'read'
      },
      'role.update': {
        id: 'role.update',
        name: 'Update Role',
        description: 'Update role information',
        category: 'role',
        riskLevel: 'high',
        resourceType: 'role',
        action: 'update'
      },
      'role.delete': {
        id: 'role.delete',
        name: 'Delete Role',
        description: 'Delete roles',
        category: 'role',
        riskLevel: 'critical',
        resourceType: 'role',
        action: 'delete'
      },

      // Permission management
      'permission.create': {
        id: 'permission.create',
        name: 'Create Permission',
        description: 'Create new permissions',
        category: 'permission',
        riskLevel: 'critical',
        resourceType: 'permission',
        action: 'create'
      },
      'permission.read': {
        id: 'permission.read',
        name: 'Read Permission',
        description: 'Read permission information',
        category: 'permission',
        riskLevel: 'low',
        resourceType: 'permission',
        action: 'read'
      },
      'permission.update': {
        id: 'permission.update',
        name: 'Update Permission',
        description: 'Update permission information',
        category: 'permission',
        riskLevel: 'critical',
        resourceType: 'permission',
        action: 'update'
      },
      'permission.delete': {
        id: 'permission.delete',
        name: 'Delete Permission',
        description: 'Delete permissions',
        category: 'permission',
        riskLevel: 'critical',
        resourceType: 'permission',
        action: 'delete'
      },

      // Tenant management
      'tenant.create': {
        id: 'tenant.create',
        name: 'Create Tenant',
        description: 'Create new tenants',
        category: 'tenant',
        riskLevel: 'high',
        resourceType: 'tenant',
        action: 'create'
      },
      'tenant.read': {
        id: 'tenant.read',
        name: 'Read Tenant',
        description: 'Read tenant information',
        category: 'tenant',
        riskLevel: 'low',
        resourceType: 'tenant',
        action: 'read'
      },
      'tenant.update': {
        id: 'tenant.update',
        name: 'Update Tenant',
        description: 'Update tenant information',
        category: 'tenant',
        riskLevel: 'high',
        resourceType: 'tenant',
        action: 'update'
      },
      'tenant.delete': {
        id: 'tenant.delete',
        name: 'Delete Tenant',
        description: 'Delete tenants',
        category: 'tenant',
        riskLevel: 'critical',
        resourceType: 'tenant',
        action: 'delete'
      },

      // Project management
      'project.create': {
        id: 'project.create',
        name: 'Create Project',
        description: 'Create new projects',
        category: 'project',
        riskLevel: 'medium',
        resourceType: 'project',
        action: 'create'
      },
      'project.read': {
        id: 'project.read',
        name: 'Read Project',
        description: 'Read project information',
        category: 'project',
        riskLevel: 'low',
        resourceType: 'project',
        action: 'read'
      },
      'project.update': {
        id: 'project.update',
        name: 'Update Project',
        description: 'Update project information',
        category: 'project',
        riskLevel: 'medium',
        resourceType: 'project',
        action: 'update'
      },
      'project.delete': {
        id: 'project.delete',
        name: 'Delete Project',
        description: 'Delete projects',
        category: 'project',
        riskLevel: 'high',
        resourceType: 'project',
        action: 'delete'
      },

      // Scan management
      'scan.create': {
        id: 'scan.create',
        name: 'Create Scan',
        description: 'Create new security scans',
        category: 'scan',
        riskLevel: 'low',
        resourceType: 'scan',
        action: 'create'
      },
      'scan.read': {
        id: 'scan.read',
        name: 'Read Scan',
        description: 'Read scan results',
        category: 'scan',
        riskLevel: 'low',
        resourceType: 'scan',
        action: 'read'
      },
      'scan.update': {
        id: 'scan.update',
        name: 'Update Scan',
        description: 'Update scan configurations',
        category: 'scan',
        riskLevel: 'medium',
        resourceType: 'scan',
        action: 'update'
      },
      'scan.delete': {
        id: 'scan.delete',
        name: 'Delete Scan',
        description: 'Delete scan results',
        category: 'scan',
        riskLevel: 'medium',
        resourceType: 'scan',
        action: 'delete'
      },

      // Incident management
      'incident.create': {
        id: 'incident.create',
        name: 'Create Incident',
        description: 'Create security incidents',
        category: 'incident',
        riskLevel: 'medium',
        resourceType: 'incident',
        action: 'create'
      },
      'incident.read': {
        id: 'incident.read',
        name: 'Read Incident',
        description: 'Read incident information',
        category: 'incident',
        riskLevel: 'low',
        resourceType: 'incident',
        action: 'read'
      },
      'incident.update': {
        id: 'incident.update',
        name: 'Update Incident',
        description: 'Update incident information',
        category: 'incident',
        riskLevel: 'medium',
        resourceType: 'incident',
        action: 'update'
      },
      'incident.delete': {
        id: 'incident.delete',
        name: 'Delete Incident',
        description: 'Delete incidents',
        category: 'incident',
        riskLevel: 'high',
        resourceType: 'incident',
        action: 'delete'
      },

      // Finding management
      'finding.create': {
        id: 'finding.create',
        name: 'Create Finding',
        description: 'Create security findings',
        category: 'finding',
        riskLevel: 'low',
        resourceType: 'finding',
        action: 'create'
      },
      'finding.read': {
        id: 'finding.read',
        name: 'Read Finding',
        description: 'Read finding information',
        category: 'finding',
        riskLevel: 'low',
        resourceType: 'finding',
        action: 'read'
      },
      'finding.update': {
        id: 'finding.update',
        name: 'Update Finding',
        description: 'Update finding information',
        category: 'finding',
        riskLevel: 'medium',
        resourceType: 'finding',
        action: 'update'
      },
      'finding.delete': {
        id: 'finding.delete',
        name: 'Delete Finding',
        description: 'Delete findings',
        category: 'finding',
        riskLevel: 'medium',
        resourceType: 'finding',
        action: 'delete'
      },

      // Report management
      'report.create': {
        id: 'report.create',
        name: 'Create Report',
        description: 'Create reports',
        category: 'report',
        riskLevel: 'low',
        resourceType: 'report',
        action: 'create'
      },
      'report.read': {
        id: 'report.read',
        name: 'Read Report',
        description: 'Read reports',
        category: 'report',
        riskLevel: 'low',
        resourceType: 'report',
        action: 'read'
      },
      'report.update': {
        id: 'report.update',
        name: 'Update Report',
        description: 'Update reports',
        category: 'report',
        riskLevel: 'medium',
        resourceType: 'report',
        action: 'update'
      },
      'report.delete': {
        id: 'report.delete',
        name: 'Delete Report',
        description: 'Delete reports',
        category: 'report',
        riskLevel: 'medium',
        resourceType: 'report',
        action: 'delete'
      },

      // Configuration management
      'config.create': {
        id: 'config.create',
        name: 'Create Config',
        description: 'Create system configurations',
        category: 'config',
        riskLevel: 'high',
        resourceType: 'config',
        action: 'create'
      },
      'config.read': {
        id: 'config.read',
        name: 'Read Config',
        description: 'Read system configurations',
        category: 'config',
        riskLevel: 'low',
        resourceType: 'config',
        action: 'read'
      },
      'config.update': {
        id: 'config.update',
        name: 'Update Config',
        description: 'Update system configurations',
        category: 'config',
        riskLevel: 'high',
        resourceType: 'config',
        action: 'update'
      },
      'config.delete': {
        id: 'config.delete',
        name: 'Delete Config',
        description: 'Delete system configurations',
        category: 'config',
        riskLevel: 'critical',
        resourceType: 'config',
        action: 'delete'
      },

      // Audit management
      'audit.create': {
        id: 'audit.create',
        name: 'Create Audit',
        description: 'Create audit logs',
        category: 'audit',
        riskLevel: 'low',
        resourceType: 'audit',
        action: 'create'
      },
      'audit.read': {
        id: 'audit.read',
        name: 'Read Audit',
        description: 'Read audit logs',
        category: 'audit',
        riskLevel: 'medium',
        resourceType: 'audit',
        action: 'read'
      },
      'audit.update': {
        id: 'audit.update',
        name: 'Update Audit',
        description: 'Update audit logs',
        category: 'audit',
        riskLevel: 'high',
        resourceType: 'audit',
        action: 'update'
      },
      'audit.delete': {
        id: 'audit.delete',
        name: 'Delete Audit',
        description: 'Delete audit logs',
        category: 'audit',
        riskLevel: 'critical',
        resourceType: 'audit',
        action: 'delete'
      },

      // API Key management
      'api-key.create': {
        id: 'api-key.create',
        name: 'Create API Key',
        description: 'Create API keys',
        category: 'api-key',
        riskLevel: 'medium',
        resourceType: 'api-key',
        action: 'create'
      },
      'api-key.read': {
        id: 'api-key.read',
        name: 'Read API Key',
        description: 'Read API key information',
        category: 'api-key',
        riskLevel: 'low',
        resourceType: 'api-key',
        action: 'read'
      },
      'api-key.update': {
        id: 'api-key.update',
        name: 'Update API Key',
        description: 'Update API key information',
        category: 'api-key',
        riskLevel: 'medium',
        resourceType: 'api-key',
        action: 'update'
      },
      'api-key.delete': {
        id: 'api-key.delete',
        name: 'Delete API Key',
        description: 'Delete API keys',
        category: 'api-key',
        riskLevel: 'high',
        resourceType: 'api-key',
        action: 'delete'
      },

      // Vulnerability management
      'vulnerability.create': {
        id: 'vulnerability.create',
        name: 'Create Vulnerability',
        description: 'Create vulnerability records',
        category: 'vulnerability',
        riskLevel: 'low',
        resourceType: 'vulnerability',
        action: 'create'
      },
      'vulnerability.read': {
        id: 'vulnerability.read',
        name: 'Read Vulnerability',
        description: 'Read vulnerability information',
        category: 'vulnerability',
        riskLevel: 'low',
        resourceType: 'vulnerability',
        action: 'read'
      },
      'vulnerability.update': {
        id: 'vulnerability.update',
        name: 'Update Vulnerability',
        description: 'Update vulnerability information',
        category: 'vulnerability',
        riskLevel: 'medium',
        resourceType: 'vulnerability',
        action: 'update'
      },
      'vulnerability.delete': {
        id: 'vulnerability.delete',
        name: 'Delete Vulnerability',
        description: 'Delete vulnerability records',
        category: 'vulnerability',
        riskLevel: 'medium',
        resourceType: 'vulnerability',
        action: 'delete'
      },

      // Compliance management
      'compliance.create': {
        id: 'compliance.create',
        name: 'Create Compliance',
        description: 'Create compliance records',
        category: 'compliance',
        riskLevel: 'medium',
        resourceType: 'compliance',
        action: 'create'
      },
      'compliance.read': {
        id: 'compliance.read',
        name: 'Read Compliance',
        description: 'Read compliance information',
        category: 'compliance',
        riskLevel: 'low',
        resourceType: 'compliance',
        action: 'read'
      },
      'compliance.update': {
        id: 'compliance.update',
        name: 'Update Compliance',
        description: 'Update compliance information',
        category: 'compliance',
        riskLevel: 'medium',
        resourceType: 'compliance',
        action: 'update'
      },
      'compliance.delete': {
        id: 'compliance.delete',
        name: 'Delete Compliance',
        description: 'Delete compliance records',
        category: 'compliance',
        riskLevel: 'high',
        resourceType: 'compliance',
        action: 'delete'
      },

      // Policy management
      'policy.create': {
        id: 'policy.create',
        name: 'Create Policy',
        description: 'Create security policies',
        category: 'policy',
        riskLevel: 'high',
        resourceType: 'policy',
        action: 'create'
      },
      'policy.read': {
        id: 'policy.read',
        name: 'Read Policy',
        description: 'Read security policies',
        category: 'policy',
        riskLevel: 'low',
        resourceType: 'policy',
        action: 'read'
      },
      'policy.update': {
        id: 'policy.update',
        name: 'Update Policy',
        description: 'Update security policies',
        category: 'policy',
        riskLevel: 'high',
        resourceType: 'policy',
        action: 'update'
      },
      'policy.delete': {
        id: 'policy.delete',
        name: 'Delete Policy',
        description: 'Delete security policies',
        category: 'policy',
        riskLevel: 'critical',
        resourceType: 'policy',
        action: 'delete'
      }
    };

    for (const [permissionId, permission] of Object.entries(defaultPermissions)) {
      this.permissions.set(permissionId, permission);
    }

    logger.info(`Loaded ${defaultPermissions.length} default permissions`);
  }

  async loadDefaultUsers() {
    const defaultUsers = {
      'admin': {
        id: 'admin',
        username: 'admin',
        email: 'admin@example.com',
        roles: ['super-admin'],
        permissions: ['*'],
        active: true,
        metadata: {
          createdAt: new Date().toISOString(),
          lastLogin: null,
          loginCount: 0,
          failedLogins: 0,
          locked: false,
          mfaEnabled: true,
          mfaSecret: null
        }
      },

      'security-admin': {
        id: 'security-admin',
        username: 'security-admin',
        email: 'security@example.com',
        roles: ['security-admin'],
        permissions: [],
        active: true,
        metadata: {
          createdAt: new Date().toISOString(),
          lastLogin: null,
          loginCount: 0,
          failedLogins: 0,
          locked: false,
          mfaEnabled: true,
          mfaSecret: null
        }
      },

      'auditor': {
        id: 'auditor',
        username: 'auditor',
        email: 'auditor@example.com',
        roles: ['auditor'],
        permissions: [],
        active: true,
        metadata: {
          createdAt: new Date().toISOString(),
          lastLogin: null,
          loginCount: 0,
          failedLogins: 0,
          locked: false,
          mfaEnabled: true,
          mfaSecret: null
        }
      }
    };

    for (const [userId, user] of Object.entries(defaultUsers)) {
      this.users.set(userId, user);
    }

    logger.info(`Loaded ${defaultUsers.length} default users`);
  }

  async loadResourceTypes() {
    const resourceTypes = {
      'user': {
        id: 'user',
        name: 'User',
        description: 'User accounts and profiles',
        category: 'identity',
        sensitivity: 'medium',
        ownerRequired: true,
        auditLevel: 'high'
      },
      'role': {
        id: 'role',
        name: 'Role',
        description: 'User roles and permissions',
        category: 'identity',
        sensitivity: 'high',
        ownerRequired: true,
        auditLevel: 'critical'
      },
      'permission': {
        id: 'permission',
        name: 'Permission',
        description: 'System permissions',
        category: 'identity',
        sensitivity: 'high',
        ownerRequired: true,
        auditLevel: 'critical'
      },
      'tenant': {
        id: 'tenant',
        name: 'Tenant',
        description: 'Organization tenants',
        category: 'organization',
        sensitivity: 'medium',
        ownerRequired: true,
        auditLevel: 'high'
      },
      'project': {
        id: 'project',
        name: 'Project',
        description: 'Code analysis projects',
        category: 'project',
        sensitivity: 'medium',
        ownerRequired: true,
        auditLevel: 'medium'
      },
      'scan': {
        id: 'scan',
        name: 'Scan',
        description: 'Security scan results',
        category: 'security',
        sensitivity: 'medium',
        ownerRequired: true,
        auditLevel: 'medium'
      },
      'incident': {
        id: 'incident',
        name: 'Incident',
        description: 'Security incidents',
        category: 'security',
        sensitivity: 'high',
        ownerRequired: true,
        auditLevel: 'high'
      },
      'finding': {
        id: 'finding',
        name: 'Finding',
        description: 'Security findings',
        category: 'security',
        sensitivity: 'medium',
        ownerRequired: true,
        auditLevel: 'medium'
      },
      'report': {
        id: 'report',
        name: 'Report',
        description: 'Analysis reports',
        category: 'reporting',
        sensitivity: 'medium',
        ownerRequired: true,
        auditLevel: 'medium'
      },
      'config': {
        id: 'config',
        name: 'Configuration',
        description: 'System configurations',
        category: 'system',
        sensitivity: 'high',
        ownerRequired: true,
        auditLevel: 'critical'
      },
      'audit': {
        id: 'audit',
        name: 'Audit Log',
        description: 'Audit logs and records',
        category: 'audit',
        sensitivity: 'high',
        ownerRequired: true,
        auditLevel: 'critical'
      },
      'api-key': {
        id: 'api-key',
        name: 'API Key',
        description: 'API authentication keys',
        category: 'authentication',
        sensitivity: 'high',
        ownerRequired: true,
        auditLevel: 'high'
      },
      'vulnerability': {
        id: 'vulnerability',
        name: 'Vulnerability',
        description: 'Security vulnerabilities',
        category: 'security',
        sensitivity: 'medium',
        ownerRequired: true,
        auditLevel: 'medium'
      },
      'compliance': {
        id: 'compliance',
        name: 'Compliance',
        description: 'Compliance records',
        category: 'compliance',
        sensitivity: 'high',
        ownerRequired: true,
        auditLevel: 'high'
      },
      'policy': {
        id: 'policy',
        name: 'Policy',
        description: 'Security policies',
        category: 'policy',
        sensitivity: 'high',
        ownerRequired: true,
        auditLevel: 'critical'
      }
    };

    for (const [resourceTypeId, resourceType] of Object.entries(resourceTypes)) {
      this.resourceTypes.set(resourceTypeId, resourceType);
    }

    logger.info(`Loaded ${resourceTypes.length} resource types`);
  }

  async loadAccessPolicies() {
    const policies = {
      'segregation-of-duties': {
        id: 'segregation-of-duties',
        name: 'Segregation of Duties',
        description: 'Prevent users from having conflicting permissions',
        enabled: true,
        rules: [
          {
            name: 'No self-role-modification',
            description: 'Users cannot modify their own roles',
            condition: 'user.roles.includes(role-modifier) && target.user.id === user.id',
            action: 'deny',
            reason: 'Users cannot modify their own roles for security reasons'
          },
          {
            name: 'No self-permission-modification',
            description: 'Users cannot modify their own permissions',
            condition: 'user.permissions.includes(permission-modifier) && target.user.id === user.id',
            action: 'deny',
            reason: 'Users cannot modify their own permissions for security reasons'
          },
          {
            name: 'Critical actions require approval',
            description: 'Critical actions require multiple approvers',
            condition: 'action.riskLevel === "critical"',
            action: 'require-approval',
            approvers: 2,
            reason: 'Critical actions require dual approval'
          }
        ]
      },

      'least-privilege': {
        id: 'least-privilege',
        name: 'Least Privilege Principle',
        description: 'Users should have minimum necessary permissions',
        enabled: true,
        rules: [
          {
            name: 'Deny unnecessary permissions',
            description: 'Deny permissions not required for user role',
            condition: '!user.roles.some(role => role.requiredPermissions.includes(permission))',
            action: 'deny',
            reason: 'Permission not required for user role'
          }
        ]
      },

      'time-based-restrictions': {
        id: 'time-based-restrictions',
        name: 'Time-Based Access Restrictions',
        description: 'Restrict access based on time and session',
        enabled: true,
        rules: [
          {
            name: 'Session timeout',
            description: 'Deny access after session timeout',
            condition: 'Date.now() - session.createdAt > role.metadata.sessionTimeout',
            action: 'deny',
            reason: 'Session has expired'
          },
          {
            name: 'Business hours only',
            description: 'Restrict certain actions to business hours',
            condition: 'action.riskLevel === "high" && (hour < 9 || hour > 17)',
            action: 'require-approval',
            approvers: 1,
            reason: 'High-risk actions require approval outside business hours'
          }
        ]
      },

      'location-based-restrictions': {
        id: 'location-based-restrictions',
        name: 'Location-Based Access Restrictions',
        description: 'Restrict access based on geographic location',
        enabled: true,
        rules: [
          {
            name: 'Block high-risk countries',
            description: 'Block access from high-risk countries',
            condition: 'geoip.riskLevel === "high"',
            action: 'deny',
            reason: 'Access from high-risk location blocked'
          },
          {
            name: 'Require VPN for admin access',
            description: 'Admin access requires VPN',
            condition: 'user.roles.includes("admin") && !network.vpn',
            action: 'deny',
            reason: 'Admin access requires VPN connection'
          }
        ]
      }
    };

    for (const [policyId, policy] of Object.entries(policies)) {
      this.policies.set(policyId, policy);
    }

    logger.info(`Loaded ${policies.length} access policies`);
  }

  async loadRoleHierarchy() {
    // Define role inheritance hierarchy
    const hierarchy = {
      'super-admin': [],
      'admin': ['super-admin'],
      'security-admin': ['admin'],
      'auditor': ['security-admin'],
      'tenant-admin': ['admin'],
      'project-admin': ['tenant-admin'],
      'analyst': ['project-admin'],
      'developer': ['project-admin'],
      'viewer': ['developer'],
      'guest': ['viewer']
    };

    for (const [roleId, inherits] of Object.entries(hierarchy)) {
      this.roleHierarchy.set(roleId, inherits);
    }

    logger.info('Role hierarchy loaded');
  }

  async checkPermission(userId, permission, resourceId = null, context = {}) {
    try {
      if (!this.initialized) {
        await this.initialize();
      }

      const user = this.users.get(userId);
      if (!user || !user.active) {
        await this.logAccessEvent('access-denied', {
          userId,
          permission,
          resourceId,
          reason: 'User not found or inactive',
          context
        });
        return false;
      }

      // Check if user has wildcard permission
      if (user.permissions.includes('*')) {
        await this.logAccessEvent('access-granted', {
          userId,
          permission,
          resourceId,
          reason: 'Wildcard permission',
          context
        });
        return true;
      }

      // Check direct permissions
      if (user.permissions.includes(permission)) {
        const policyResult = await this.checkAccessPolicies(userId, permission, resourceId, context);
        if (policyResult.allowed) {
          await this.logAccessEvent('access-granted', {
            userId,
            permission,
            resourceId,
            reason: 'Direct permission',
            context
          });
          return true;
        } else {
          await this.logAccessEvent('access-denied', {
            userId,
            permission,
            resourceId,
            reason: policyResult.reason,
            context
          });
          return false;
        }
      }

      // Check role-based permissions
      for (const roleId of user.roles) {
        const role = this.roles.get(roleId);
        if (!role) continue;

        // Check direct role permission
        if (role.permissions.includes('*') || role.permissions.includes(permission)) {
          const policyResult = await this.checkAccessPolicies(userId, permission, resourceId, context);
          if (policyResult.allowed) {
            await this.logAccessEvent('access-granted', {
              userId,
              permission,
              resourceId,
              reason: `Role permission: ${roleId}`,
              context
            });
            return true;
          } else {
            await this.logAccessEvent('access-denied', {
              userId,
              permission,
              resourceId,
              reason: policyResult.reason,
              context
            });
            return false;
          }
        }

        // Check inherited role permissions
        const inheritedRoles = await this.getInheritedRoles(roleId);
        for (const inheritedRoleId of inheritedRoles) {
          const inheritedRole = this.roles.get(inheritedRoleId);
          if (!inheritedRole) continue;

          if (inheritedRole.permissions.includes('*') || inheritedRole.permissions.includes(permission)) {
            const policyResult = await this.checkAccessPolicies(userId, permission, resourceId, context);
            if (policyResult.allowed) {
              await this.logAccessEvent('access-granted', {
                userId,
                permission,
                resourceId,
                reason: `Inherited role permission: ${inheritedRoleId}`,
                context
              });
              return true;
            } else {
              await this.logAccessEvent('access-denied', {
                userId,
                permission,
                resourceId,
                reason: policyResult.reason,
                context
              });
              return false;
            }
          }
        }
      }

      // Check wildcard permissions
      const wildcardPermission = permission.replace(/\.[^.]+$/, '.*');
      if (user.permissions.includes(wildcardPermission)) {
        const policyResult = await this.checkAccessPolicies(userId, permission, resourceId, context);
        if (policyResult.allowed) {
          await this.logAccessEvent('access-granted', {
            userId,
            permission,
            resourceId,
            reason: 'Wildcard permission',
            context
          });
          return true;
        }
      }

      await this.logAccessEvent('access-denied', {
        userId,
        permission,
        resourceId,
        reason: 'Permission not found',
        context
      });

      return false;
    } catch (error) {
      logger.error('Permission check failed:', error.message);
      await this.logAccessEvent('access-error', {
        userId,
        permission,
        resourceId,
        reason: `Error: ${error.message}`,
        context
      });
      return false;
    }
  }

  async checkAccessPolicies(userId, permission, resourceId, context) {
    for (const [policyId, policy] of this.policies) {
      if (!policy.enabled) continue;

      for (const rule of policy.rules) {
        try {
          const result = await this.evaluatePolicyRule(rule, userId, permission, resourceId, context);
          if (result.matched) {
            return {
              allowed: result.action === 'allow',
              action: result.action,
              reason: result.reason || rule.reason,
              policy: policyId,
              rule: rule.name
            };
          }
        } catch (error) {
          logger.error(`Policy rule evaluation failed:`, {
            policyId,
            rule: rule.name,
            error: error.message
          });
        }
      }
    }

    return { allowed: true, action: 'allow', reason: 'No policy restrictions' };
  }

  async evaluatePolicyRule(rule, userId, permission, resourceId, context) {
    // This is a simplified rule evaluation
    // In a real implementation, you'd use a proper expression engine
    const user = this.users.get(userId);
    const session = context.session || {};
    const action = this.permissions.get(permission) || {};
    const role = user?.roles?.[0] ? this.roles.get(user.roles[0]) : {};

    // Simple rule evaluation based on common patterns
    if (rule.name === 'No self-role-modification' && resourceId === userId) {
      return { matched: true, action: rule.action, reason: rule.reason };
    }

    if (rule.name === 'Session timeout' && session.createdAt) {
      const timeout = role?.metadata?.sessionTimeout || 3600000;
      if (Date.now() - session.createdAt > timeout) {
        return { matched: true, action: rule.action, reason: rule.reason };
      }
    }

    if (rule.name === 'Critical actions require approval' && action.riskLevel === 'critical') {
      return { matched: true, action: rule.action, reason: rule.reason };
    }

    return { matched: false };
  }

  async getInheritedRoles(roleId) {
    const inherited = [];
    const visited = new Set();

    const traverse = (currentRoleId) => {
      if (visited.has(currentRoleId)) return;
      visited.add(currentRoleId);

      const parentRoles = this.roleHierarchy.get(currentRoleId) || [];
      for (const parentRoleId of parentRoles) {
        inherited.push(parentRoleId);
        traverse(parentRoleId);
      }
    };

    traverse(roleId);
    return inherited;
  }

  async getUserPermissions(userId) {
    const user = this.users.get(userId);
    if (!user) return [];

    const permissions = new Set(user.permissions);

    // Add role-based permissions
    for (const roleId of user.roles) {
      const role = this.roles.get(roleId);
      if (!role) continue;

      for (const permission of role.permissions) {
        permissions.add(permission);
      }

      // Add inherited role permissions
      const inheritedRoles = await this.getInheritedRoles(roleId);
      for (const inheritedRoleId of inheritedRoles) {
        const inheritedRole = this.roles.get(inheritedRoleId);
        if (!inheritedRole) continue;

        for (const permission of inheritedRole.permissions) {
          permissions.add(permission);
        }
      }
    }

    return Array.from(permissions);
  }

  async createUser(userData) {
    const user = {
      id: userData.id || crypto.randomUUID(),
      username: userData.username,
      email: userData.email,
      roles: userData.roles || ['viewer'],
      permissions: userData.permissions || [],
      active: userData.active !== false,
      metadata: {
        createdAt: new Date().toISOString(),
        lastLogin: null,
        loginCount: 0,
        failedLogins: 0,
        locked: false,
        mfaEnabled: false,
        mfaSecret: null,
        ...userData.metadata
      }
    };

    this.users.set(user.id, user);

    await this.logAccessEvent('user-created', {
      userId: user.id,
      roles: user.roles,
      permissions: user.permissions
    });

    return user;
  }

  async updateUser(userId, updates) {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error(`User not found: ${userId}`);
    }

    const updatedUser = {
      ...user,
      ...updates,
      metadata: {
        ...user.metadata,
        ...updates.metadata,
        updatedAt: new Date().toISOString()
      }
    };

    this.users.set(userId, updatedUser);

    await this.logAccessEvent('user-updated', {
      userId,
      updates: Object.keys(updates)
    });

    return updatedUser;
  }

  async deleteUser(userId) {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error(`User not found: ${userId}`);
    }

    this.users.delete(userId);

    await this.logAccessEvent('user-deleted', {
      userId,
      username: user.username
    });

    return true;
  }

  async assignRole(userId, roleId) {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error(`User not found: ${userId}`);
    }

    const role = this.roles.get(roleId);
    if (!role) {
      throw new Error(`Role not found: ${roleId}`);
    }

    if (!user.roles.includes(roleId)) {
      user.roles.push(roleId);
      this.users.set(userId, user);

      await this.logAccessEvent('role-assigned', {
        userId,
        roleId,
        roleName: role.name
      });
    }

    return user;
  }

  async removeRole(userId, roleId) {
    const user = this.users.get(userId);
    if (!user) {
      throw new Error(`User not found: ${userId}`);
    }

    const roleIndex = user.roles.indexOf(roleId);
    if (roleIndex !== -1) {
      user.roles.splice(roleIndex, 1);
      this.users.set(userId, user);

      await this.logAccessEvent('role-removed', {
        userId,
        roleId
      });
    }

    return user;
  }

  async createRole(roleData) {
    const role = {
      id: roleData.id || crypto.randomUUID(),
      name: roleData.name,
      description: roleData.description,
      level: roleData.level || 50,
      system: false,
      permissions: roleData.permissions || [],
      inherits: roleData.inherits || [],
      metadata: {
        createdAt: new Date().toISOString(),
        ...roleData.metadata
      }
    };

    this.roles.set(role.id, role);

    await this.logAccessEvent('role-created', {
      roleId: role.id,
      roleName: role.name,
      permissions: role.permissions
    });

    return role;
  }

  async updateRole(roleId, updates) {
    const role = this.roles.get(roleId);
    if (!role) {
      throw new Error(`Role not found: ${roleId}`);
    }

    const updatedRole = {
      ...role,
      ...updates,
      metadata: {
        ...role.metadata,
        ...updates.metadata,
        updatedAt: new Date().toISOString()
      }
    };

    this.roles.set(roleId, updatedRole);

    await this.logAccessEvent('role-updated', {
      roleId,
      updates: Object.keys(updates)
    });

    return updatedRole;
  }

  async deleteRole(roleId) {
    const role = this.roles.get(roleId);
    if (!role) {
      throw new Error(`Role not found: ${roleId}`);
    }

    if (role.system) {
      throw new Error(`Cannot delete system role: ${roleId}`);
    }

    this.roles.delete(roleId);

    await this.logAccessEvent('role-deleted', {
      roleId,
      roleName: role.name
    });

    return true;
  }

  async logAccessEvent(eventType, details) {
    try {
      await auditLogger.logAuthorization(eventType, {
        user: details.userId ? { id: details.userId } : undefined,
        resource: {
          type: 'rbac',
          id: details.userId || details.roleId || 'unknown',
          action: eventType
        },
        outcome: eventType.includes('denied') ? 'failure' : 'success',
        ...details
      });
    } catch (error) {
      logger.error('Failed to log RBAC access event:', error.message);
    }
  }

  // Getters
  getUser(userId) {
    return this.users.get(userId);
  }

  getRole(roleId) {
    return this.roles.get(roleId);
  }

  getPermission(permissionId) {
    return this.permissions.get(permissionId);
  }

  getAllUsers() {
    return Array.from(this.users.values());
  }

  getAllRoles() {
    return Array.from(this.roles.values());
  }

  getAllPermissions() {
    return Array.from(this.permissions.values());
  }

  getUsersByRole(roleId) {
    return Array.from(this.users.values()).filter(user => user.roles.includes(roleId));
  }

  async cleanup() {
    this.roles.clear();
    this.permissions.clear();
    this.users.clear();
    this.roleHierarchy.clear();
    this.resourceTypes.clear();
    this.policies.clear();
    this.initialized = false;

    logger.info('RBAC manager cleaned up');
  }
}

module.exports = new RBACManager();
