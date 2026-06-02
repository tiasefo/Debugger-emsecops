const fs = require('fs').promises;
const path = require('path');
const logger = require('../utils/logger');

class AnalyzerConfigManager {
  constructor() {
    this.configPath = path.join(__dirname, '../../config');
    this.globalConfig = {};
    this.analyzerConfigs = new Map();
    this.ruleConfigs = new Map();
    this.initialized = false;
  }

  async initialize() {
    try {
      // Ensure config directory exists
      await fs.mkdir(this.configPath, { recursive: true });
      
      // Load global configuration
      await this.loadGlobalConfig();
      
      // Load analyzer-specific configurations
      await this.loadAnalyzerConfigs();
      
      // Load rule configurations
      await this.loadRuleConfigs();
      
      this.initialized = true;
      logger.info('Analyzer configuration manager initialized successfully');
      
      return true;
    } catch (error) {
      logger.error('Failed to initialize analyzer configuration manager:', error.message);
      return false;
    }
  }

  async loadGlobalConfig() {
    try {
      const configPath = path.join(this.configPath, 'global.json');
      
      try {
        const configData = await fs.readFile(configPath, 'utf8');
        this.globalConfig = JSON.parse(configData);
      } catch (error) {
        // Create default global config if it doesn't exist
        this.globalConfig = this.getDefaultGlobalConfig();
        await this.saveGlobalConfig();
      }
      
      logger.debug('Global configuration loaded');
    } catch (error) {
      logger.error('Failed to load global configuration:', error.message);
      this.globalConfig = this.getDefaultGlobalConfig();
    }
  }

  async loadAnalyzerConfigs() {
    try {
      const analyzers = ['semgrep', 'eslint', 'bandit', 'astgrep', 'codeql', 'pmd'];
      
      for (const analyzer of analyzers) {
        const configPath = path.join(this.configPath, `${analyzer}.json`);
        
        try {
          const configData = await fs.readFile(configPath, 'utf8');
          const config = JSON.parse(configData);
          this.analyzerConfigs.set(analyzer, config);
        } catch (error) {
          // Create default config if it doesn't exist
          const defaultConfig = this.getDefaultAnalyzerConfig(analyzer);
          this.analyzerConfigs.set(analyzer, defaultConfig);
          await this.saveAnalyzerConfig(analyzer, defaultConfig);
        }
      }
      
      logger.debug('Analyzer configurations loaded', {
        analyzers: Array.from(this.analyzerConfigs.keys())
      });
    } catch (error) {
      logger.error('Failed to load analyzer configurations:', error.message);
    }
  }

  async loadRuleConfigs() {
    try {
      const rulesPath = path.join(this.configPath, 'rules');
      await fs.mkdir(rulesPath, { recursive: true });
      
      const ruleFiles = await fs.readdir(rulesPath);
      
      for (const file of ruleFiles) {
        if (file.endsWith('.json')) {
          const ruleName = path.basename(file, '.json');
          const rulePath = path.join(rulesPath, file);
          
          try {
            const ruleData = await fs.readFile(rulePath, 'utf8');
            const ruleConfig = JSON.parse(ruleData);
            this.ruleConfigs.set(ruleName, ruleConfig);
          } catch (error) {
            logger.warn(`Failed to load rule config ${ruleName}:`, error.message);
          }
        }
      }
      
      logger.debug('Rule configurations loaded', {
        rules: Array.from(this.ruleConfigs.keys())
      });
    } catch (error) {
      logger.error('Failed to load rule configurations:', error.message);
    }
  }

  getDefaultGlobalConfig() {
    return {
      version: '1.0.0',
      enabled: true,
      maxConcurrentAnalyses: 5,
      timeout: 300000, // 5 minutes
      cacheEnabled: true,
      cacheTTL: 3600000, // 1 hour
      logLevel: 'info',
      autoFixEnabled: true,
      autoFixConfidence: 0.7,
      deduplicationEnabled: true,
      severityThreshold: 'low',
      categories: {
        security: { enabled: true, severity: 'critical' },
        quality: { enabled: true, severity: 'medium' },
        performance: { enabled: true, severity: 'medium' },
        'best-practices': { enabled: true, severity: 'low' },
        concurrency: { enabled: true, severity: 'high' },
        memory: { enabled: true, severity: 'high' },
        design: { enabled: true, severity: 'medium' },
        naming: { enabled: true, severity: 'low' },
        imports: { enabled: true, severity: 'low' },
        logging: { enabled: true, severity: 'medium' },
        testing: { enabled: true, severity: 'low' },
        accessibility: { enabled: true, severity: 'medium' },
        typescript: { enabled: true, severity: 'medium' },
        promises: { enabled: true, severity: 'medium' }
      },
      languages: {
        javascript: { enabled: true, analyzers: ['semgrep', 'eslint', 'astgrep'] },
        typescript: { enabled: true, analyzers: ['semgrep', 'eslint', 'astgrep'] },
        python: { enabled: true, analyzers: ['semgrep', 'bandit', 'astgrep'] },
        java: { enabled: true, analyzers: ['semgrep', 'codeql', 'pmd'] },
        cpp: { enabled: true, analyzers: ['semgrep', 'codeql'] },
        c: { enabled: true, analyzers: ['semgrep', 'codeql'] },
        csharp: { enabled: true, analyzers: ['semgrep', 'codeql'] },
        go: { enabled: true, analyzers: ['semgrep', 'astgrep'] },
        ruby: { enabled: true, analyzers: ['semgrep', 'astgrep'] },
        php: { enabled: true, analyzers: ['semgrep', 'astgrep'] },
        swift: { enabled: true, analyzers: ['semgrep', 'astgrep'] },
        kotlin: { enabled: true, analyzers: ['semgrep', 'astgrep'] },
        scala: { enabled: true, analyzers: ['semgrep', 'astgrep'] },
        rust: { enabled: true, analyzers: ['semgrep', 'astgrep'] }
      },
      notifications: {
        enabled: true,
        channels: ['email', 'slack'],
        thresholds: {
          critical: { enabled: true, immediate: true },
          high: { enabled: true, immediate: false },
          medium: { enabled: true, immediate: false },
          low: { enabled: false, immediate: false }
        }
      },
      reporting: {
        enabled: true,
        formats: ['json', 'sarif', 'html'],
        includeCode: true,
        includeFixes: true,
        maxFindings: 1000
      }
    };
  }

  getDefaultAnalyzerConfig(analyzer) {
    const configs = {
      semgrep: {
        enabled: true,
        timeout: 300000,
        maxMemory: '2GB',
        config: 'auto',
        rulesets: [
          'p/security-audit',
          'p/secrets',
          'p/owasp-top-ten',
          'p/cwe-top-25',
          'p/jwt',
          'p/express',
          'p/react',
          'p/angular',
          'p/vue'
        ],
        excludeRules: [],
        customRules: [],
        autoFix: {
          enabled: true,
          confidence: 0.8,
          dryRun: false
        },
        performance: {
          parallel: true,
          maxWorkers: 4,
          cache: true
        }
      },
      
      eslint: {
        enabled: true,
        timeout: 180000,
        maxMemory: '1GB',
        config: {
          extends: [
            'eslint:recommended',
            '@typescript-eslint/recommended',
            'plugin:security/recommended',
            'plugin:import/recommended',
            'plugin:import/typescript'
          ],
          plugins: [
            '@typescript-eslint',
            'security',
            'import',
            'promise',
            'jsx-a11y'
          ],
          parser: '@typescript-eslint/parser',
          parserOptions: {
            ecmaVersion: 2021,
            sourceType: 'module',
            ecmaFeatures: {
              jsx: true
            },
            project: './tsconfig.json'
          },
          env: {
            browser: true,
            es2021: true,
            node: true,
            jest: true
          },
          rules: {
            // Security rules
            'no-eval': 'error',
            'no-implied-eval': 'error',
            'no-new-func': 'error',
            'no-script-url': 'error',
            'security/detect-object-injection': 'warn',
            'security/detect-non-literal-regexp': 'warn',
            'security/detect-unsafe-regex': 'warn',
            'security/detect-buffer-noassert': 'warn',
            'security/detect-child-process': 'warn',
            'security/detect-disable-mustache-escape': 'warn',
            'security/detect-eval-with-expression': 'warn',
            'security/detect-no-csrf-before-method-override': 'warn',
            'security/detect-non-literal-require': 'warn',
            'security/detect-possible-timing-attacks': 'warn',
            'security/detect-pseudoRandomBytes': 'warn',
            
            // Code quality rules
            'no-unused-vars': 'error',
            'no-console': 'warn',
            'no-debugger': 'error',
            'no-alert': 'error',
            'prefer-const': 'error',
            'no-var': 'error',
            'eqeqeq': 'error',
            'curly': 'error',
            'brace-style': ['error', '1tbs'],
            'indent': ['error', 2],
            'quotes': ['error', 'single'],
            'semi': ['error', 'always']
          }
        },
        autoFix: {
          enabled: true,
          fixRules: [
            'no-unused-vars',
            'no-console',
            'prefer-const',
            'no-var',
            'quotes',
            'semi',
            'indent',
            'brace-style',
            'eqeqeq',
            'no-debugger',
            'no-alert'
          ]
        },
        performance: {
          cache: true,
          cacheLocation: path.join(os.tmpdir(), 'eslint-cache')
        }
      },
      
      bandit: {
        enabled: true,
        timeout: 180000,
        maxMemory: '1GB',
        config: {
          tests: [
            'B101', 'B102', 'B103', 'B104', 'B105', 'B106', 'B107', 'B108', 'B110', 'B112',
            'B201', 'B301', 'B302', 'B303', 'B304', 'B305', 'B306', 'B307', 'B308', 'B309',
            'B310', 'B311', 'B312', 'B313', 'B314', 'B315', 'B316', 'B317', 'B318', 'B319',
            'B320', 'B321', 'B322', 'B323', 'B324', 'B325',
            'B401', 'B402', 'B403', 'B404', 'B405', 'B406', 'B407', 'B408', 'B409', 'B410',
            'B411', 'B412', 'B413',
            'B501', 'B502', 'B503', 'B504', 'B505', 'B506', 'B507',
            'B601', 'B602', 'B603', 'B604', 'B605', 'B606', 'B607', 'B608', 'B609', 'B610',
            'B611', 'B618', 'B619', 'B620',
            'B701', 'B702', 'B703'
          ],
          skips: [],
          exclude_dirs: [
            'test', 'tests', '__pycache__', '.git', '.venv', 'venv', 'env',
            'node_modules', '.tox', 'dist', 'build'
          ]
        },
        severity: {
          level: 'medium',
          confidence: 'medium'
        },
        autoFix: {
          enabled: false // Bandit doesn't support auto-fix
        }
      },
      
      astgrep: {
        enabled: true,
        timeout: 120000,
        maxMemory: '1GB',
        config: 'auto',
        rules: [
          'sql-injection',
          'command-injection',
          'path-injection',
          'hardcoded-secret',
          'unused-variable',
          'dead-code'
        ],
        customRules: [],
        autoFix: {
          enabled: true,
          confidence: 0.7,
          dryRun: false
        },
        performance: {
          parallel: true,
          maxWorkers: 2
        }
      },
      
      codeql: {
        enabled: true,
        timeout: 600000,
        maxMemory: '4GB',
        databases: path.join(os.tmpdir(), 'codeql-databases'),
        queries: [
          'javascript-security-and-quality',
          'python-security-and-quality',
          'java-security-and-quality',
          'cpp-security-and-quality',
          'csharp-security-and-quality'
        ],
        customQueries: [],
        autoFix: {
          enabled: false // CodeQL doesn't support auto-fix
        },
        performance: {
          parallel: false,
          maxWorkers: 1
        }
      },
      
      pmd: {
        enabled: true,
        timeout: 300000,
        maxMemory: '2GB',
        rulesets: [
          'rulesets/java/quickstart.xml',
          'rulesets/java/security.xml',
          'rulesets/java/bestpractices.xml',
          'rulesets/java/codesize.xml',
          'rulesets/java/design.xml',
          'rulesets/java/naming.xml',
          'rulesets/java/empty.xml',
          'rulesets/java/unusedcode.xml'
        ],
        customRules: [],
        excludeRules: [],
        autoFix: {
          enabled: false // PMD doesn't support auto-fix
        },
        performance: {
          threads: 2
        }
      }
    };
    
    return configs[analyzer] || {
      enabled: true,
      timeout: 300000,
      maxMemory: '1GB',
      autoFix: { enabled: false }
    };
  }

  async saveGlobalConfig() {
    try {
      const configPath = path.join(this.configPath, 'global.json');
      await fs.writeFile(configPath, JSON.stringify(this.globalConfig, null, 2));
      logger.debug('Global configuration saved');
    } catch (error) {
      logger.error('Failed to save global configuration:', error.message);
    }
  }

  async saveAnalyzerConfig(analyzer, config) {
    try {
      const configPath = path.join(this.configPath, `${analyzer}.json`);
      await fs.writeFile(configPath, JSON.stringify(config, null, 2));
      this.analyzerConfigs.set(analyzer, config);
      logger.debug(`Analyzer configuration saved for ${analyzer}`);
    } catch (error) {
      logger.error(`Failed to save analyzer configuration for ${analyzer}:`, error.message);
    }
  }

  async saveRuleConfig(ruleName, config) {
    try {
      const rulesPath = path.join(this.configPath, 'rules');
      await fs.mkdir(rulesPath, { recursive: true });
      
      const configPath = path.join(rulesPath, `${ruleName}.json`);
      await fs.writeFile(configPath, JSON.stringify(config, null, 2));
      this.ruleConfigs.set(ruleName, config);
      logger.debug(`Rule configuration saved for ${ruleName}`);
    } catch (error) {
      logger.error(`Failed to save rule configuration for ${ruleName}:`, error.message);
    }
  }

  getGlobalConfig() {
    return this.globalConfig;
  }

  getAnalyzerConfig(analyzer) {
    return this.analyzerConfigs.get(analyzer);
  }

  getRuleConfig(ruleName) {
    return this.ruleConfigs.get(ruleName);
  }

  async updateGlobalConfig(updates) {
    try {
      this.globalConfig = { ...this.globalConfig, ...updates };
      await this.saveGlobalConfig();
      logger.info('Global configuration updated');
      return true;
    } catch (error) {
      logger.error('Failed to update global configuration:', error.message);
      return false;
    }
  }

  async updateAnalyzerConfig(analyzer, updates) {
    try {
      const currentConfig = this.analyzerConfigs.get(analyzer) || {};
      const newConfig = { ...currentConfig, ...updates };
      await this.saveAnalyzerConfig(analyzer, newConfig);
      logger.info(`Analyzer configuration updated for ${analyzer}`);
      return true;
    } catch (error) {
      logger.error(`Failed to update analyzer configuration for ${analyzer}:`, error.message);
      return false;
    }
  }

  async updateRuleConfig(ruleName, updates) {
    try {
      const currentConfig = this.ruleConfigs.get(ruleName) || {};
      const newConfig = { ...currentConfig, ...updates };
      await this.saveRuleConfig(ruleName, newConfig);
      logger.info(`Rule configuration updated for ${ruleName}`);
      return true;
    } catch (error) {
      logger.error(`Failed to update rule configuration for ${ruleName}:`, error.message);
      return false;
    }
  }

  async enableAnalyzer(analyzer) {
    return await this.updateAnalyzerConfig(analyzer, { enabled: true });
  }

  async disableAnalyzer(analyzer) {
    return await this.updateAnalyzerConfig(analyzer, { enabled: false });
  }

  async enableRule(analyzer, ruleId) {
    const config = this.analyzerConfigs.get(analyzer);
    if (config && config.excludeRules) {
      const excludeRules = config.excludeRules.filter(rule => rule !== ruleId);
      return await this.updateAnalyzerConfig(analyzer, { excludeRules });
    }
    return false;
  }

  async disableRule(analyzer, ruleId) {
    const config = this.analyzerConfigs.get(analyzer);
    if (config) {
      const excludeRules = config.excludeRules || [];
      if (!excludeRules.includes(ruleId)) {
        excludeRules.push(ruleId);
        return await this.updateAnalyzerConfig(analyzer, { excludeRules });
      }
    }
    return false;
  }

  async setSeverityThreshold(analyzer, threshold) {
    return await this.updateAnalyzerConfig(analyzer, { severity: { level: threshold } });
  }

  async setAutoFixConfig(analyzer, enabled, confidence = 0.7) {
    return await this.updateAnalyzerConfig(analyzer, {
      autoFix: { enabled, confidence }
    });
  }

  async setGlobalTimeout(timeout) {
    return await this.updateGlobalConfig({ timeout });
  }

  async setMaxConcurrentAnalyses(max) {
    return await this.updateGlobalConfig({ maxConcurrentAnalyses: max });
  }

  async setCacheConfig(enabled, ttl = 3600000) {
    return await this.updateGlobalConfig({
      cacheEnabled: enabled,
      cacheTTL: ttl
    });
  }

  async exportConfig() {
    const exportData = {
      global: this.globalConfig,
      analyzers: Object.fromEntries(this.analyzerConfigs),
      rules: Object.fromEntries(this.ruleConfigs),
      exportedAt: new Date().toISOString(),
      version: '1.0.0'
    };

    return JSON.stringify(exportData, null, 2);
  }

  async importConfig(configData) {
    try {
      const data = typeof configData === 'string' ? JSON.parse(configData) : configData;
      
      // Import global config
      if (data.global) {
        this.globalConfig = { ...this.globalConfig, ...data.global };
        await this.saveGlobalConfig();
      }
      
      // Import analyzer configs
      if (data.analyzers) {
        for (const [analyzer, config] of Object.entries(data.analyzers)) {
          await this.saveAnalyzerConfig(analyzer, config);
        }
      }
      
      // Import rule configs
      if (data.rules) {
        for (const [ruleName, config] of Object.entries(data.rules)) {
          await this.saveRuleConfig(ruleName, config);
        }
      }
      
      logger.info('Configuration imported successfully');
      return true;
    } catch (error) {
      logger.error('Failed to import configuration:', error.message);
      return false;
    }
  }

  async validateConfig() {
    const issues = [];
    
    // Validate global config
    if (!this.globalConfig.version) {
      issues.push('Global config missing version');
    }
    
    if (this.globalConfig.maxConcurrentAnalyses < 1 || this.globalConfig.maxConcurrentAnalyses > 20) {
      issues.push('Global config maxConcurrentAnalyses should be between 1 and 20');
    }
    
    if (this.globalConfig.timeout < 10000 || this.globalConfig.timeout > 1800000) {
      issues.push('Global config timeout should be between 10 seconds and 30 minutes');
    }
    
    // Validate analyzer configs
    for (const [analyzer, config] of this.analyzerConfigs) {
      if (!config.enabled && !config.timeout) {
        issues.push(`Analyzer ${analyzer} missing timeout configuration`);
      }
      
      if (config.timeout < 10000 || config.timeout > 1800000) {
        issues.push(`Analyzer ${analyzer} timeout should be between 10 seconds and 30 minutes`);
      }
    }
    
    return {
      valid: issues.length === 0,
      issues
    };
  }

  async resetToDefaults() {
    try {
      // Reset global config
      this.globalConfig = this.getDefaultGlobalConfig();
      await this.saveGlobalConfig();
      
      // Reset analyzer configs
      const analyzers = ['semgrep', 'eslint', 'bandit', 'astgrep', 'codeql', 'pmd'];
      for (const analyzer of analyzers) {
        const defaultConfig = this.getDefaultAnalyzerConfig(analyzer);
        await this.saveAnalyzerConfig(analyzer, defaultConfig);
      }
      
      // Clear rule configs
      this.ruleConfigs.clear();
      
      logger.info('Configuration reset to defaults');
      return true;
    } catch (error) {
      logger.error('Failed to reset configuration to defaults:', error.message);
      return false;
    }
  }
}

module.exports = new AnalyzerConfigManager();
