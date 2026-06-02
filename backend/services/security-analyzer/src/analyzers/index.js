const semgrepAnalyzer = require('./semgrep');
const eslintAnalyzer = require('./eslint');
const banditAnalyzer = require('./bandit');
const astgrepAnalyzer = require('./astgrep');
const codeqlAnalyzer = require('./codeql');
const pmdAnalyzer = require('./pmd');
const logger = require('../utils/logger');

class AnalyzerRegistry {
  constructor() {
    this.analyzers = new Map();
    this.languageSupport = new Map();
    this.ruleRegistry = new Map();
    this.initialized = false;
  }

  async initialize() {
    try {
      // Register all analyzers
      await this.registerAnalyzer(semgrepAnalyzer);
      await this.registerAnalyzer(eslintAnalyzer);
      await this.registerAnalyzer(banditAnalyzer);
      await this.registerAnalyzer(astgrepAnalyzer);
      await this.registerAnalyzer(codeqlAnalyzer);
      await this.registerAnalyzer(pmdAnalyzer);

      // Build language support map
      await this.buildLanguageSupport();
      
      // Load rule registry
      await this.loadRuleRegistry();

      this.initialized = true;
      logger.info('Analyzer registry initialized successfully', {
        analyzers: Array.from(this.analyzers.keys()),
        languages: Array.from(this.languageSupport.keys())
      });

      return true;
    } catch (error) {
      logger.error('Failed to initialize analyzer registry:', error.message);
      return false;
    }
  }

  async registerAnalyzer(analyzer) {
    try {
      // Test if analyzer is available
      const supportedLanguages = await analyzer.getSupportedLanguages();
      
      this.analyzers.set(analyzer.name, analyzer);
      
      // Register language support
      for (const language of supportedLanguages) {
        if (!this.languageSupport.has(language)) {
          this.languageSupport.set(language, []);
        }
        this.languageSupport.get(language).push(analyzer.name);
      }

      logger.debug(`Registered analyzer: ${analyzer.name}`, {
        supportedLanguages,
        totalAnalyzers: this.analyzers.size
      });

      return true;
    } catch (error) {
      logger.error(`Failed to register analyzer ${analyzer.name}:`, error.message);
      return false;
    }
  }

  async buildLanguageSupport() {
    for (const [language, analyzerNames] of this.languageSupport) {
      logger.debug(`Language support for ${language}:`, analyzerNames);
    }
  }

  async loadRuleRegistry() {
    try {
      for (const [analyzerName, analyzer] of this.analyzers) {
        try {
          const rules = await analyzer.getAvailableRules();
          this.ruleRegistry.set(analyzerName, rules);
        } catch (error) {
          logger.warn(`Failed to load rules for ${analyzerName}:`, error.message);
          this.ruleRegistry.set(analyzerName, {});
        }
      }

      const totalRules = Array.from(this.ruleRegistry.values())
        .reduce((sum, rules) => sum + Object.keys(rules).length, 0);

      logger.info('Rule registry loaded', {
        totalRules,
        analyzersWithRules: Array.from(this.ruleRegistry.keys())
      });

      return true;
    } catch (error) {
      logger.error('Failed to load rule registry:', error.message);
      return false;
    }
  }

  getAnalyzersForLanguage(language) {
    const analyzerNames = this.languageSupport.get(language.toLowerCase()) || [];
    return analyzerNames.map(name => this.analyzers.get(name)).filter(Boolean);
  }

  async analyzeCode(code, filename, options = {}) {
    if (!this.initialized) {
      await this.initialize();
    }

    const language = this.detectLanguage(filename);
    const analyzers = options.analyzers || this.getAnalyzersForLanguage(language);
    
    if (analyzers.length === 0) {
      logger.warn(`No analyzers available for language: ${language}`);
      return [];
    }

    const results = [];
    const errors = [];

    // Run analyzers in parallel
    const analysisPromises = analyzers.map(async (analyzer) => {
      try {
        const startTime = Date.now();
        const findings = await analyzer.analyze(code, filename);
        const duration = Date.now() - startTime;

        // Add metadata to findings
        const enrichedFindings = findings.map(finding => ({
          ...finding,
          analyzerName: analyzer.name,
          analyzerVersion: analyzer.version,
          analysisDuration: duration,
          timestamp: new Date().toISOString(),
          language,
          filename
        }));

        logger.debug(`Analysis completed for ${analyzer.name}`, {
          filename,
          findings: findings.length,
          duration
        });

        return enrichedFindings;
      } catch (error) {
        logger.error(`Analysis failed for ${analyzer.name}:`, error.message);
        errors.push({ analyzer: analyzer.name, error: error.message });
        return [];
      }
    });

    const analysisResults = await Promise.all(analysisPromises);
    
    // Flatten and deduplicate results
    const allFindings = analysisResults.flat();
    const deduplicatedFindings = this.deduplicateFindings(allFindings);

    // Sort by severity and line number
    deduplicatedFindings.sort((a, b) => {
      const severityOrder = { critical: 4, high: 3, medium: 2, low: 1, info: 0 };
      const severityDiff = (severityOrder[b.severity] || 0) - (severityOrder[a.severity] || 0);
      if (severityDiff !== 0) return severityDiff;
      return (a.line || 1) - (b.line || 1);
    });

    logger.info('Code analysis completed', {
      filename,
      language,
      analyzers: analyzers.map(a => a.name),
      totalFindings: allFindings.length,
      deduplicatedFindings: deduplicatedFindings.length,
      errors: errors.length
    });

    return {
      findings: deduplicatedFindings,
      metadata: {
        filename,
        language,
        analyzers: analyzers.map(a => a.name),
        totalFindings: allFindings.length,
        deduplicatedFindings: deduplicatedFindings.length,
        errors,
        analysisTime: new Date().toISOString()
      }
    };
  }

  detectLanguage(filename) {
    const extension = filename.split('.').pop().toLowerCase();
    const languageMap = {
      // JavaScript/TypeScript
      'js': 'javascript',
      'jsx': 'javascript',
      'ts': 'typescript',
      'tsx': 'typescript',
      'mjs': 'javascript',
      'cjs': 'javascript',
      
      // Python
      'py': 'python',
      'pyw': 'python',
      'pyi': 'python',
      
      // Java
      'java': 'java',
      'class': 'java',
      'jar': 'java',
      
      // C/C++
      'c': 'c',
      'h': 'c',
      'cpp': 'cpp',
      'cxx': 'cpp',
      'cc': 'cpp',
      'c++': 'cpp',
      'hpp': 'cpp',
      'hxx': 'cpp',
      
      // C#
      'cs': 'csharp',
      
      // Go
      'go': 'go',
      
      // Ruby
      'rb': 'ruby',
      'rbw': 'ruby',
      
      // PHP
      'php': 'php',
      'phtml': 'php',
      
      // Swift
      'swift': 'swift',
      
      // Kotlin
      'kt': 'kotlin',
      'kts': 'kotlin',
      
      // Scala
      'scala': 'scala',
      'sc': 'scala',
      
      // Rust
      'rs': 'rust',
      
      // Web
      'html': 'html',
      'htm': 'html',
      'css': 'css',
      'scss': 'scss',
      'sass': 'sass',
      'less': 'less',
      
      // Config
      'json': 'json',
      'yaml': 'yaml',
      'yml': 'yaml',
      'xml': 'xml',
      'toml': 'toml',
      
      // Other
      'vue': 'vue',
      'svelte': 'svelte',
      'dart': 'dart',
      'lua': 'lua',
      'r': 'r',
      'sh': 'bash',
      'bash': 'bash',
      'zsh': 'bash',
      'fish': 'bash',
    };
    
    return languageMap[extension] || 'unknown';
  }

  deduplicateFindings(findings) {
    const seen = new Set();
    const deduplicated = [];

    for (const finding of findings) {
      // Create a unique key for deduplication
      const key = `${finding.ruleId}:${finding.line}:${finding.column}:${finding.message}`;
      
      if (!seen.has(key)) {
        seen.add(key);
        deduplicated.push(finding);
      } else {
        // Merge duplicate findings
        const existing = deduplicated.find(f => 
          `${f.ruleId}:${f.line}:${f.column}:${f.message}` === key
        );
        
        if (existing) {
          // Merge analyzer information
          if (!existing.analyzers) {
            existing.analyzers = [existing.analyzerName];
          }
          if (!existing.analyzers.includes(finding.analyzerName)) {
            existing.analyzers.push(finding.analyzerName);
          }
          
          // Update severity if higher
          const severityOrder = { critical: 4, high: 3, medium: 2, low: 1, info: 0 };
          const existingSeverity = severityOrder[existing.severity] || 0;
          const newSeverity = severityOrder[finding.severity] || 0;
          
          if (newSeverity > existingSeverity) {
            existing.severity = finding.severity;
          }
        }
      }
    }

    return deduplicated;
  }

  async getAnalyzerInfo() {
    const info = {};
    
    for (const [name, analyzer] of this.analyzers) {
      try {
        const supportedLanguages = await analyzer.getSupportedLanguages();
        const rules = this.ruleRegistry.get(name) || {};
        
        info[name] = {
          name: analyzer.name,
          version: analyzer.version,
          supportedLanguages,
          totalRules: Object.keys(rules).length,
          categories: [...new Set(Object.values(rules).map(r => r.category))],
          fixableRules: Object.values(rules).filter(r => r.fixable).length
        };
      } catch (error) {
        logger.error(`Failed to get info for ${name}:`, error.message);
        info[name] = {
          name,
          version: 'unknown',
          supportedLanguages: [],
          totalRules: 0,
          categories: [],
          fixableRules: 0,
          error: error.message
        };
      }
    }

    return info;
  }

  async getRulesByCategory(category) {
    const rules = {};
    
    for (const [analyzerName, analyzerRules] of this.ruleRegistry) {
      const filteredRules = Object.entries(analyzerRules)
        .filter(([_, rule]) => rule.category === category)
        .reduce((obj, [id, rule]) => {
          obj[id] = { ...rule, analyzer: analyzerName };
          return obj;
        }, {});
      
      if (Object.keys(filteredRules).length > 0) {
        rules[analyzerName] = filteredRules;
      }
    }

    return rules;
  }

  async generateFix(finding) {
    const analyzer = this.analyzers.get(finding.analyzerName);
    if (!analyzer) {
      return null;
    }

    try {
      return await analyzer.generateFix(finding);
    } catch (error) {
      logger.error(`Failed to generate fix for ${finding.analyzerName}:`, error.message);
      return null;
    }
  }

  async validateAnalyzerConfig(analyzerName, config) {
    const analyzer = this.analyzers.get(analyzerName);
    if (!analyzer) {
      return { valid: false, errors: [`Analyzer ${analyzerName} not found`] };
    }

    try {
      return await analyzer.validateConfig(config);
    } catch (error) {
      return { valid: false, errors: [error.message] };
    }
  }

  async getSupportedLanguages() {
    return Array.from(this.languageSupport.keys());
  }

  async getAnalyzers() {
    return Array.from(this.analyzers.keys());
  }

  async cleanup() {
    for (const [name, analyzer] of this.analyzers) {
      try {
        if (typeof analyzer.cleanup === 'function') {
          await analyzer.cleanup();
        }
      } catch (error) {
        logger.error(`Failed to cleanup ${name}:`, error.message);
      }
    }

    this.analyzers.clear();
    this.languageSupport.clear();
    this.ruleRegistry.clear();
    this.initialized = false;

    logger.info('Analyzer registry cleaned up successfully');
  }
}

module.exports = new AnalyzerRegistry();
