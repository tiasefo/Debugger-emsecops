const { ESLint } = require('eslint');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const logger = require('../utils/logger');

class ESLintAnalyzer {
  constructor() {
    this.name = 'eslint';
    this.version = '1.0.0';
    this.eslint = null;
    this.config = null;
  }

  async initialize() {
    try {
      // Initialize ESLint with a comprehensive configuration
      this.config = {
        baseConfig: {
          env: {
            browser: true,
            es2021: true,
            node: true,
            jest: true,
          },
          extends: [
            'eslint:recommended',
            '@typescript-eslint/recommended',
            'plugin:security/recommended',
            'plugin:import/recommended',
            'plugin:import/typescript',
          ],
          plugins: [
            '@typescript-eslint',
            'security',
            'import',
            'promise',
            'jsx-a11y',
          ],
          parser: '@typescript-eslint/parser',
          parserOptions: {
            ecmaVersion: 2021,
            sourceType: 'module',
            ecmaFeatures: {
              jsx: true,
            },
            project: './tsconfig.json',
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
            'semi': ['error', 'always'],
            
            // TypeScript specific rules
            '@typescript-eslint/no-unused-vars': 'error',
            '@typescript-eslint/no-explicit-any': 'warn',
            '@typescript-eslint/explicit-function-return-type': 'warn',
            '@typescript-eslint/no-non-null-assertion': 'warn',
            
            // Import rules
            'import/order': 'error',
            'import/no-unresolved': 'error',
            'import/no-cycle': 'error',
            
            // Promise rules
            'promise/always-return': 'error',
            'promise/no-return-wrap': 'error',
            'promise/param-names': 'error',
            
            // Accessibility rules
            'jsx-a11y/alt-text': 'error',
            'jsx-a11y/anchor-has-content': 'error',
            'jsx-a11y/aria-props': 'error',
          },
          settings: {
            'import/resolver': {
              typescript: {
                alwaysTryTypes: true,
              },
            },
          },
        },
        overrideConfigFile: true,
        cache: true,
        cacheLocation: path.join(os.tmpdir(), 'eslint-cache'),
      };

      this.eslint = new ESLint(this.config);
      
      logger.info('ESLint analyzer initialized successfully');
      return true;
    } catch (error) {
      logger.error('Failed to initialize ESLint:', error.message);
      return false;
    }
  }

  async analyze(code, filename) {
    try {
      if (!this.eslint) {
        await this.initialize();
      }

      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'eslint-'));
      const tempFile = path.join(tempDir, filename);
      
      // Write code to temporary file
      await fs.writeFile(tempFile, code);
      
      // Run ESLint
      const results = await this.eslint.lintFiles([tempFile]);
      
      // Transform results to standard format
      const findings = results[0]?.messages || [];
      
      const transformedFindings = findings.map(result => ({
        ruleId: result.ruleId || 'eslint-general',
        message: result.message,
        severity: this.mapSeverity(result.severity),
        category: this.getCategory(result.ruleId),
        line: result.line || 1,
        column: result.column || 1,
        endLine: result.endLine || result.line || 1,
        endColumn: result.endColumn || result.column || 1,
        code: this.extractCodeSnippet(code, result.line, result.column),
        tool: 'eslint',
        canAutoFix: this.canAutoFix(result.ruleId),
        fixSuggestion: this.generateFixSuggestion(result),
        ruleType: result.ruleType || 'problem',
        nodeType: result.nodeType,
        impact: this.getImpact(result.severity),
        confidence: result.ruleId ? 'high' : 'medium'
      }));

      logger.debug(`ESLint analysis completed`, {
        filename,
        findings: transformedFindings.length,
        rules: findings.map(f => f.ruleId).filter((v, i, a) => a.indexOf(v) === i)
      });

      return transformedFindings;

    } catch (error) {
      logger.error(`ESLint analysis failed for ${filename}:`, error.message);
      return [];
    } finally {
      // Clean up temporary files
      try {
        await fs.rm(tempDir, { recursive: true });
      } catch (cleanupError) {
        logger.warn('Failed to cleanup temp directory:', cleanupError.message);
      }
    }
  }

  mapSeverity(severity) {
    const mapping = {
      2: 'critical', // error
      1: 'medium',  // warning
      0: 'low',     // info
    };
    return mapping[severity] || 'medium';
  }

  getCategory(ruleId) {
    const categories = {
      // Security
      'security': 'security',
      'no-eval': 'security',
      'no-implied-eval': 'security',
      'no-new-func': 'security',
      'no-script-url': 'security',
      
      // Code Quality
      'no-unused-vars': 'quality',
      'no-console': 'quality',
      'prefer-const': 'quality',
      'no-var': 'quality',
      'eqeqeq': 'quality',
      
      // Style
      'indent': 'style',
      'quotes': 'style',
      'semi': 'style',
      'brace-style': 'style',
      
      // Performance
      'prefer-promise-reject-errors': 'performance',
      'no-return-await': 'performance',
      
      // Accessibility
      'jsx-a11y': 'accessibility',
      
      // TypeScript
      '@typescript-eslint': 'typescript',
      
      // Import
      'import': 'imports',
      
      // Promise
      'promise': 'promises',
    };

    for (const [category, rules] of Object.entries(categories)) {
      if (ruleId.startsWith(category)) {
        return rules;
      }
    }
    
    return 'general';
  }

  extractCodeSnippet(code, lineNumber, columnNumber) {
    try {
      const lines = code.split('\n');
      const line = lines[lineNumber - 1] || '';
      
      // Extract context around the issue
      const start = Math.max(0, columnNumber - 20);
      const end = Math.min(line.length, columnNumber + 20);
      
      let snippet = line.substring(start, end);
      
      // Add line numbers and column indicators
      if (start > 0) snippet = '...' + snippet;
      if (end < line.length) snippet = snippet + '...';
      
      return snippet;
    } catch (error) {
      return code.substring(0, 100);
    }
  }

  canAutoFix(ruleId) {
    // Rules that can be auto-fixed
    const autoFixableRules = [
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
      'no-alert',
      '@typescript-eslint/no-unused-vars',
    ];
    
    return autoFixableRules.some(rule => ruleId.includes(rule));
  }

  generateFixSuggestion(result) {
    const suggestions = {
      'no-unused-vars': 'Remove unused variable or prefix with underscore if intentionally unused',
      'no-console': 'Remove console statement or replace with proper logging',
      'prefer-const': 'Change variable declaration to const if it\'s not reassigned',
      'no-var': 'Replace var with let or const for better scoping',
      'quotes': 'Change quotes to single quotes for consistency',
      'semi': 'Add semicolon at the end of the statement',
      'indent': 'Fix indentation to follow code style guidelines',
      'brace-style': 'Use consistent brace style (1TBS recommended)',
      'eqeqeq': 'Use strict equality (===) instead of loose equality (==)',
      'no-debugger': 'Remove debugger statement before production',
      'no-alert': 'Replace alert with proper user notification system',
      '@typescript-eslint/no-unused-vars': 'Remove unused TypeScript variable or add underscore prefix',
    };

    return suggestions[result.ruleId] || 'Fix according to ESLint recommendations';
  }

  getImpact(severity) {
    const impacts = {
      2: 'high', // error
      1: 'medium', // warning
      0: 'low', // info
    };
    return impacts[severity] || 'medium';
  }

  async generateFix(finding) {
    if (!this.canAutoFix(finding.ruleId)) {
      return null;
    }

    try {
      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'eslint-fix-'));
      const tempFile = path.join(tempDir, 'fix-file.js');
      
      await fs.writeFile(tempFile, finding.code);
      
      // Run ESLint with --fix flag
      const eslint = new ESLint({
        ...this.config,
        fix: true,
      });
      
      const results = await eslint.lintFiles([tempFile]);
      
      if (results[0] && results[0].output) {
        return {
          originalCode: finding.code,
          fixedCode: results[0].output,
          confidence: 0.8,
          disclaimer: '⚠️ **AUTOMATED FIX APPLIED** ⚠️\n\nThis fix was automatically generated by ESLint. Please review:\n✓ Logic remains correct\n✓ No new vulnerabilities introduced\n✓ Tests still pass\n\nApply this fix? [Y/n]'
        };
      }
      
      return null;
    } catch (error) {
      logger.error('Failed to generate ESLint fix:', error.message);
      return null;
    }
  }

  async getSupportedLanguages() {
    return [
      'javascript',
      'typescript',
      'jsx',
      'tsx',
      'vue',
      'svelte'
    ];
  }

  async getAvailableRules() {
    try {
      if (!this.eslint) {
        await this.initialize();
      }
      
      // Get all available rules from ESLint
      const rules = {};
      
      // Core ESLint rules
      const coreRules = require('eslint/lib/rules');
      Object.keys(coreRules).forEach(ruleName => {
        rules[ruleName] = {
          name: ruleName,
          description: coreRules[ruleName].meta?.docs?.description || 'ESLint rule',
          category: this.getCategory(ruleName),
          fixable: coreRules[ruleName].meta?.fixable || false,
          recommended: true,
        };
      });
      
      // Add plugin rules if available
      try {
        const securityRules = require('eslint-plugin-security').rules;
        Object.keys(securityRules).forEach(ruleName => {
          rules[`security/${ruleName}`] = {
            name: `security/${ruleName}`,
            description: securityRules[ruleName].meta?.docs?.description || 'Security rule',
            category: 'security',
            fixable: securityRules[ruleName].meta?.fixable || false,
            recommended: true,
          };
        });
      } catch (error) {
        logger.warn('Security plugin not available:', error.message);
      }
      
      return rules;
    } catch (error) {
      logger.error('Failed to get available ESLint rules:', error.message);
      return {};
    }
  }

  async validateConfig(config) {
    try {
      // Validate ESLint configuration
      const eslint = new ESLint({
        baseConfig: config,
        overrideConfigFile: true,
      });
      
      // Test configuration with a simple file
      const testCode = 'const x = 1;';
      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'eslint-test-'));
      const tempFile = path.join(tempDir, 'test.js');
      
      await fs.writeFile(tempFile, testCode);
      const results = await eslint.lintFiles([tempFile]);
      
      await fs.rm(tempDir, { recursive: true });
      
      return {
        valid: true,
        errors: [],
        warnings: []
      };
    } catch (error) {
      return {
        valid: false,
        errors: [error.message],
        warnings: []
      };
    }
  }

  async cleanup() {
    try {
      // Clean up ESLint cache
      const cacheLocation = path.join(os.tmpdir(), 'eslint-cache');
      await fs.rm(cacheLocation, { recursive: true, force: true }).catch(() => {});
      
      this.eslint = null;
      this.config = null;
      
      logger.info('ESLint analyzer cleaned up successfully');
    } catch (error) {
      logger.error('Failed to cleanup ESLint analyzer:', error.message);
    }
  }
}

module.exports = new ESLintAnalyzer();
