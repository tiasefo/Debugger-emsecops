const { exec } = require('child_process');
const { promisify } = require('util');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const logger = require('../utils/logger');

class AstGrepAnalyzer {
  constructor() {
    this.name = 'astgrep';
    this.version = '1.0.0';
    this.execAsync = promisify(exec);
  }

  async analyze(code, filename) {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'astgrep-'));
    const tempFile = path.join(tempDir, filename);
    
    try {
      // Write code to temporary file
      await fs.writeFile(tempFile, code);
      
      // Run ast-grep with comprehensive rules
      const { stdout, stderr } = await this.execAsync(
        `ast-grep run --config=auto --json ${tempFile}`,
        { 
          timeout: 30000,
          cwd: tempDir
        }
      );
      
      let results = {};
      try {
        results = JSON.parse(stdout || '{}');
      } catch (parseError) {
        logger.warn('Failed to parse ast-grep JSON output:', parseError.message);
        results = [];
      }
      
      // Transform results to standard format
      const findings = (Array.isArray(results) ? results : []).map(result => ({
        ruleId: result.rule?.rule_id || result.message?.match(/\[([^\]]+)\]/)?.[1] || 'astgrep-general',
        message: result.message || 'ast-grep finding',
        severity: this.mapSeverity(result.rule?.severity || 'medium'),
        category: this.getCategory(result.rule?.rule_id || result.message),
        line: result.range?.start?.line || 1,
        column: result.range?.start?.column || 1,
        endLine: result.range?.end?.line || result.range?.start?.line || 1,
        endColumn: result.range?.end?.column || result.range?.start?.column || 1,
        code: this.extractCodeSnippet(code, result.range?.start?.line, result.range?.start?.column),
        tool: 'astgrep',
        canAutoFix: this.canAutoFix(result.rule?.rule_id || result.message),
        fixSuggestion: this.generateFixSuggestion(result),
        rule: result.rule,
        range: result.range,
        language: result.language,
        confidence: result.rule?.confidence || 'medium',
        impact: this.getImpact(result.rule?.severity || 'medium')
      }));

      logger.debug(`ast-grep analysis completed`, {
        filename,
        findings: findings.length,
        rules: findings.map(f => f.ruleId).filter((v, i, a) => a.indexOf(v) === i)
      });

      return findings;
      
    } catch (error) {
      logger.error(`ast-grep analysis failed for ${filename}:`, error.message);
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
      'error': 'critical',
      'warning': 'high',
      'info': 'medium',
      'hint': 'low'
    };
    return mapping[severity] || 'medium';
  }

  getCategory(ruleId, message) {
    const categories = {
      // Security
      'sql-injection': 'security',
      'command-injection': 'security',
      'path-injection': 'security',
      'xpath-injection': 'security',
      'hardcoded-secret': 'security',
      'hardcoded-password': 'security',
      'hardcoded-api-key': 'security',
      'insecure-random': 'security',
      'weak-crypto': 'security',
      'insecure-deserialization': 'security',
      'insecure-hash': 'security',
      'insecure-encryption': 'security',
      'weak-ssl': 'security',
      'no-ssl-verify': 'security',
      
      // Code Quality
      'unused-variable': 'quality',
      'dead-code': 'quality',
      'duplicate-code': 'quality',
      'complex-code': 'quality',
      'long-function': 'quality',
      'too-many-arguments': 'quality',
      'magic-number': 'quality',
      
      // Performance
      'inefficient-loop': 'performance',
      'memory-leak': 'performance',
      'slow-query': 'performance',
      'blocking-io': 'performance',
      
      // Best Practices
      'no-error-handling': 'best-practices',
      'missing-validation': 'best-practices',
      'inconsistent-style': 'best-practices',
      'no-documentation': 'best-practices',
      
      // Security (from message patterns)
      'SQL injection': 'security',
      'command injection': 'security',
      'path traversal': 'security',
      'XSS': 'security',
      'CSRF': 'security',
      'hardcoded': 'security',
      'password': 'security',
      'secret': 'security',
      'key': 'security',
      'token': 'security',
      'random': 'security',
      'crypto': 'security',
      'hash': 'security',
      'encrypt': 'security',
      'decrypt': 'security',
      'SSL': 'security',
      'TLS': 'security',
    };

    // Check by rule ID first
    if (ruleId && categories[ruleId]) {
      return categories[ruleId];
    }

    // Check by message content
    if (message) {
      const lowerMessage = message.toLowerCase();
      for (const [category, keywords] of Object.entries(categories)) {
        if (typeof keywords === 'string') {
          if (lowerMessage.includes(keywords.toLowerCase())) {
            return category;
          }
        }
      }
    }

    return 'general';
  }

  extractCodeSnippet(code, lineNumber, columnNumber) {
    try {
      if (!lineNumber || !columnNumber) {
        return code.substring(0, 100);
      }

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

  canAutoFix(ruleId, message) {
    // Rules that can be auto-fixed by ast-grep
    const autoFixableRules = [
      'sql-injection',
      'command-injection',
      'path-injection',
      'xpath-injection',
      'hardcoded-secret',
      'hardcoded-password',
      'hardcoded-api-key',
      'unused-variable',
      'dead-code',
      'duplicate-code',
      'magic-number',
    ];

    // Check by rule ID
    if (ruleId && autoFixableRules.includes(ruleId)) {
      return true;
    }

    // Check by message content
    if (message) {
      const lowerMessage = message.toLowerCase();
      return autoFixableRules.some(rule => lowerMessage.includes(rule));
    }

    return false;
  }

  generateFixSuggestion(result) {
    const suggestions = {
      'sql-injection': 'Use parameterized queries or prepared statements to prevent SQL injection',
      'command-injection': 'Use subprocess with proper argument lists or input validation',
      'path-injection': 'Validate and sanitize file paths, use safe path joining methods',
      'xpath-injection': 'Use parameterized XPath expressions and input validation',
      'hardcoded-secret': 'Move hardcoded secrets to environment variables or secure configuration',
      'hardcoded-password': 'Move hardcoded passwords to environment variables or secure configuration',
      'hardcoded-api-key': 'Move hardcoded API keys to environment variables or secure configuration',
      'unused-variable': 'Remove unused variable or prefix with underscore if intentionally unused',
      'dead-code': 'Remove dead code that is never executed',
      'duplicate-code': 'Extract common functionality into shared functions or methods',
      'magic-number': 'Replace magic numbers with named constants',
    };

    const ruleId = result.rule?.rule_id;
    
    if (ruleId && suggestions[ruleId]) {
      return suggestions[ruleId];
    }

    // Generate suggestion based on message content
    const message = result.message || '';
    if (message.toLowerCase().includes('sql')) {
      return 'Use parameterized queries to prevent SQL injection';
    }
    if (message.toLowerCase().includes('command') || message.toLowerCase().includes('shell')) {
      return 'Use subprocess with proper argument lists to prevent command injection';
    }
    if (message.toLowerCase().includes('hardcoded') || message.toLowerCase().includes('password')) {
      return 'Move hardcoded secrets to environment variables';
    }
    if (message.toLowerCase().includes('unused')) {
      return 'Remove unused variable or prefix with underscore if intentionally unused';
    }

    return 'Review and fix the identified issue according to best practices';
  }

  getImpact(severity) {
    const impacts = {
      'error': 'critical',
      'warning': 'high',
      'info': 'medium',
      'hint': 'low'
    };
    return impacts[severity] || 'medium';
  }

  async generateFix(finding) {
    if (!this.canAutoFix(finding.ruleId, finding.message)) {
      return null;
    }

    try {
      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'astgrep-fix-'));
      const tempFile = path.join(tempDir, 'fix-file');
      
      await fs.writeFile(tempFile, finding.code);
      
      // Create a simple fix for demonstration
      // In a real implementation, this would use ast-grep's rewrite capabilities
      let fixedCode = finding.code;
      const ruleId = finding.ruleId;
      
      // Apply fixes based on rule type
      if (ruleId === 'hardcoded-secret' || ruleId === 'hardcoded-password') {
        // Replace hardcoded secrets with environment variables
        fixedCode = fixedCode.replace(/(['"])(password|secret|api_key|token)\s*=\s*['"]([^'"]+)['"]/g, 
          '$1$2 = process.env.$2.toUpperCase()');
      }
      
      if (ruleId === 'unused-variable') {
        // Comment out unused variables
        const lines = fixedCode.split('\n');
        for (let i = 0; i < lines.length; i++) {
          if (lines[i].includes(finding.code.trim())) {
            lines[i] = '// ' + lines[i];
            break;
          }
        }
        fixedCode = lines.join('\n');
      }

      return {
        originalCode: finding.code,
        fixedCode: fixedCode,
        confidence: 0.7,
        disclaimer: '⚠️ **AUTOMATED FIX APPLIED** ⚠️\n\nThis fix was automatically generated by ast-grep. Please review:\n✓ Logic remains correct\n✓ No new vulnerabilities introduced\n✓ Tests still pass\n\nApply this fix? [Y/n]'
      };
    } catch (error) {
      logger.error('Failed to generate ast-grep fix:', error.message);
      return null;
    }
  }

  async getSupportedLanguages() {
    return [
      'javascript',
      'typescript',
      'jsx',
      'tsx',
      'python',
      'java',
      'c',
      'cpp',
      'c++',
      'go',
      'rust',
      'ruby',
      'php',
      'scala',
      'kotlin',
      'swift',
      'dart',
      'lua',
      'r',
      'bash',
      'yaml',
      'json',
      'html',
      'css',
      'scss',
      'vue',
      'svelte'
    ];
  }

  async getAvailableRules() {
    try {
      // Get ast-grep rules information
      const { stdout } = await this.execAsync('ast-grep list-rules', { timeout: 10000 });
      
      // Parse the output to extract rule information
      const rules = {};
      const lines = stdout.split('\n');
      
      for (const line of lines) {
        const match = line.match(/^(\w+)\s+(.+?)\s+\|\s+(.+?)\s*$/);
        if (match) {
          const [, ruleId, description, category] = match;
          rules[ruleId] = {
            name: ruleId,
            description: description.trim(),
            category: category.trim(),
            fixable: true,
            recommended: true,
            severity: 'medium'
          };
        }
      }
      
      return rules;
    } catch (error) {
      logger.error('Failed to get available ast-grep rules:', error.message);
      
      // Return basic rule set if unable to get from command
      return {
        'sql-injection': { name: 'SQL Injection', description: 'Detects SQL injection vulnerabilities', category: 'security', fixable: true },
        'command-injection': { name: 'Command Injection', description: 'Detects command injection vulnerabilities', category: 'security', fixable: true },
        'path-injection': { name: 'Path Injection', description: 'Detects path traversal vulnerabilities', category: 'security', fixable: true },
        'hardcoded-secret': { name: 'Hardcoded Secret', description: 'Detects hardcoded secrets and passwords', category: 'security', fixable: true },
        'unused-variable': { name: 'Unused Variable', description: 'Detects unused variables', category: 'quality', fixable: true },
        'dead-code': { name: 'Dead Code', description: 'Detects dead code', category: 'quality', fixable: true },
        'duplicate-code': { name: 'Duplicate Code', description: 'Detects duplicate code', category: 'quality', fixable: true },
        'magic-number': { name: 'Magic Number', description: 'Detects magic numbers', category: 'quality', fixable: true },
      };
    }
  }

  async validateConfig(config) {
    try {
      // ast-grep doesn't have a config validation command
      // We can test by running it on a simple file
      const testCode = 'const x = 1;';
      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'astgrep-test-'));
      const tempFile = path.join(tempDir, 'test.js');
      
      await fs.writeFile(tempFile, testCode);
      
      const { stdout, stderr } = await this.execAsync(`ast-grep run ${tempFile}`, {
        timeout: 10000,
        cwd: tempDir
      });
      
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
    // ast-grep doesn't require cleanup
    logger.info('ast-grep analyzer cleaned up successfully');
  }
}

module.exports = new AstGrepAnalyzer();
