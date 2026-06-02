const { exec } = require('child_process');
const { promisify } = require('util');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const logger = require('../utils/logger');

class CodeQLAnalyzer {
  constructor() {
    this.name = 'codeql';
    this.version = '1.0.0';
    this.execAsync = promisify(exec);
  }

  async analyze(code, filename) {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codeql-'));
    const tempFile = path.join(tempDir, filename);
    const dbDir = path.join(tempDir, 'codeql-db');
    
    try {
      // Write code to temporary file
      await fs.writeFile(tempFile, code);
      
      // Determine language from file extension
      const language = this.detectLanguage(filename);
      if (!language) {
        logger.warn(`Unsupported file type for CodeQL: ${filename}`);
        return [];
      }
      
      // Create CodeQL database
      await this.execAsync(
        `codeql database create ${dbDir} --language=${language} --source-root=${tempDir}`,
        { timeout: 60000 }
      );
      
      // Run CodeQL analysis
      const { stdout, stderr } = await this.execAsync(
        `codeql database analyze ${dbDir} --format=csv --output=${tempDir}/results.csv`,
        { timeout: 120000 }
      );
      
      // Read CSV results
      const csvContent = await fs.readFile(`${tempDir}/results.csv`, 'utf8');
      const results = this.parseCSV(csvContent);
      
      // Transform results to standard format
      const findings = results.map(result => ({
        ruleId: result.rule || 'codeql-general',
        message: result.message || 'CodeQL finding',
        severity: this.mapSeverity(result.severity || 'medium'),
        category: this.getCategory(result.rule || result.message),
        line: result.start_line || 1,
        column: result.start_column || 1,
        endLine: result.end_line || result.start_line || 1,
        endColumn: result.end_column || result.start_column || 1,
        code: this.extractCodeSnippet(code, result.start_line, result.start_column),
        tool: 'codeql',
        canAutoFix: this.canAutoFix(result.rule),
        fixSuggestion: this.generateFixSuggestion(result),
        rule: result.rule,
        cweId: result.cwe_id,
        impact: this.getImpact(result.severity || 'medium'),
        confidence: result.confidence || 'medium',
        language: language
      }));

      logger.debug(`CodeQL analysis completed`, {
        filename,
        language,
        findings: findings.length,
        rules: results.map(r => r.rule).filter((v, i, a) => a.indexOf(v) === i)
      });

      return findings;
      
    } catch (error) {
      logger.error(`CodeQL analysis failed for ${filename}:`, error.message);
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

  detectLanguage(filename) {
    const extension = path.extname(filename).toLowerCase();
    const languageMap = {
      '.js': 'javascript',
      '.jsx': 'javascript',
      '.ts': 'typescript',
      '.tsx': 'typescript',
      '.py': 'python',
      '.java': 'java',
      '.cpp': 'cpp',
      '.cxx': 'cpp',
      '.cc': 'cpp',
      '.c++': 'cpp',
      '.c': 'c',
      '.cs': 'csharp',
      '.go': 'go',
      '.rb': 'ruby',
      '.php': 'php',
      '.swift': 'swift',
      '.kt': 'kotlin',
      '.scala': 'scala',
      '.rs': 'rust'
    };
    
    return languageMap[extension];
  }

  parseCSV(csvContent) {
    const lines = csvContent.split('\n').filter(line => line.trim());
    if (lines.length < 2) return [];
    
    const headers = lines[0].split(',').map(h => h.trim());
    const results = [];
    
    for (let i = 1; i < lines.length; i++) {
      const values = this.parseCSVLine(lines[i]);
      if (values.length === headers.length) {
        const result = {};
        headers.forEach((header, index) => {
          result[header] = values[index];
        });
        results.push(result);
      }
    }
    
    return results;
  }

  parseCSVLine(line) {
    const values = [];
    let current = '';
    let inQuotes = false;
    
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          current += '"';
          i++; // Skip escaped quote
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        values.push(current.trim());
        current = '';
      } else {
        current += char;
      }
    }
    
    values.push(current.trim());
    return values;
  }

  mapSeverity(severity) {
    const mapping = {
      'error': 'critical',
      'warning': 'high',
      'info': 'medium',
      'note': 'low'
    };
    return mapping[severity.toLowerCase()] || 'medium';
  }

  getCategory(rule, message) {
    const categories = {
      // Security categories based on CodeQL rules
      'sql-injection': 'security',
      'command-injection': 'security',
      'path-injection': 'security',
      'xpath-injection': 'security',
      'ldap-injection': 'security',
      'hardcoded-secret': 'security',
      'hardcoded-password': 'security',
      'hardcoded-api-key': 'security',
      'hardcoded-token': 'security',
      'insecure-random': 'security',
      'weak-crypto': 'security',
      'insecure-hash': 'security',
      'insecure-encryption': 'security',
      'weak-ssl': 'security',
      'no-ssl-verify': 'security',
      'insecure-deserialization': 'security',
      'insecure-cookie': 'security',
      'csrf': 'security',
      'xss': 'security',
      'ssrf': 'security',
      'xxe': 'security',
      'buffer-overflow': 'security',
      'integer-overflow': 'security',
      'format-string': 'security',
      'use-after-free': 'security',
      'double-free': 'security',
      'null-dereference': 'security',
      'uninitialized-variable': 'security',
      
      // Code quality categories
      'dead-code': 'quality',
      'unreachable-code': 'quality',
      'unused-variable': 'quality',
      'unused-function': 'quality',
      'unused-import': 'quality',
      'duplicate-code': 'quality',
      'complex-code': 'quality',
      'long-function': 'quality',
      'too-many-arguments': 'quality',
      'magic-number': 'quality',
      
      // Performance categories
      'inefficient-loop': 'performance',
      'memory-leak': 'performance',
      'slow-query': 'performance',
      'blocking-io': 'performance',
      'inefficient-algorithm': 'performance',
      'unnecessary-copy': 'performance',
      
      // Best practices
      'no-error-handling': 'best-practices',
      'missing-validation': 'best-practices',
      'inconsistent-style': 'best-practices',
      'no-documentation': 'best-practices',
      'deprecated-api': 'best-practices',
      'unsafe-type': 'best-practices',
      
      // Concurrency
      'race-condition': 'concurrency',
      'deadlock': 'concurrency',
      'data-race': 'concurrency',
      'thread-safety': 'concurrency',
      
      // Memory
      'memory-corruption': 'memory',
      'stack-overflow': 'memory',
      'heap-overflow': 'memory',
      'memory-allocation': 'memory',
    };

    // Check by rule ID first
    if (rule && categories[rule]) {
      return categories[rule];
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

  canAutoFix(ruleId) {
    // CodeQL generally doesn't support auto-fix for complex security issues
    // Most CodeQL findings require manual review and understanding
    const autoFixableRules = [
      'unused-variable',
      'dead-code',
      'unused-import',
      'magic-number',
      'inconsistent-style',
    ];
    
    return autoFixableRules.includes(ruleId);
  }

  generateFixSuggestion(result) {
    const suggestions = {
      // SQL Injection
      'sql-injection': 'Use parameterized queries or prepared statements to prevent SQL injection',
      
      // Command Injection
      'command-injection': 'Use subprocess with proper argument lists and input validation',
      'path-injection': 'Validate and sanitize file paths, use safe path joining methods',
      
      // Hardcoded Secrets
      'hardcoded-secret': 'Move hardcoded secrets to environment variables or secure configuration',
      'hardcoded-password': 'Move hardcoded passwords to environment variables or secure configuration',
      'hardcoded-api-key': 'Move hardcoded API keys to environment variables or secure configuration',
      'hardcoded-token': 'Move hardcoded tokens to environment variables or secure configuration',
      
      // Cryptography
      'insecure-random': 'Use cryptographically secure random number generators',
      'weak-crypto': 'Use strong cryptographic algorithms and proper key management',
      'insecure-hash': 'Use secure hash algorithms (SHA-256, SHA-3, etc.)',
      'insecure-encryption': 'Use modern encryption algorithms (AES-256, ChaCha20, etc.)',
      'weak-ssl': 'Use strong SSL/TLS protocols (TLS 1.2+, disable SSLv3, TLS 1.0/1.1)',
      'no-ssl-verify': 'Always verify SSL certificates and hostnames',
      
      // Web Security
      'csrf': 'Implement CSRF tokens and same-site cookies',
      'xss': 'Sanitize user input and use Content Security Policy',
      'ssrf': 'Validate and whitelist URLs, use allow-lists',
      'xxe': 'Disable XML external entities and use secure XML parsers',
      'insecure-cookie': 'Use secure, HttpOnly, and SameSite cookie attributes',
      
      // Memory Safety
      'buffer-overflow': 'Use safe string functions and validate buffer sizes',
      'integer-overflow': 'Validate integer arithmetic and use safe libraries',
      'format-string': 'Use format string functions with proper format specifiers',
      'use-after-free': 'Implement proper memory management and use smart pointers',
      'double-free': 'Track memory allocations and implement proper cleanup',
      'null-dereference': 'Validate pointers before dereferencing',
      'uninitialized-variable': 'Initialize all variables before use',
      
      // Code Quality
      'dead-code': 'Remove dead code that is never executed',
      'unused-variable': 'Remove unused variables or prefix with underscore',
      'unused-function': 'Remove unused functions or mark as internal',
      'unused-import': 'Remove unused imports',
      'duplicate-code': 'Extract common functionality into shared functions',
      'magic-number': 'Replace magic numbers with named constants',
      
      // Performance
      'inefficient-loop': 'Optimize loop structures and reduce unnecessary iterations',
      'memory-leak': 'Implement proper memory management and cleanup',
      'inefficient-algorithm': 'Use more efficient algorithms and data structures',
      'unnecessary-copy': 'Avoid unnecessary object copying and use references',
      
      // Concurrency
      'race-condition': 'Implement proper synchronization mechanisms',
      'deadlock': 'Avoid circular dependencies and use timeout mechanisms',
      'data-race': 'Use thread-safe data structures and synchronization',
      'thread-safety': 'Ensure thread-safe access to shared resources',
    };

    const ruleId = result.rule;
    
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
      return 'Remove unused code or prefix with underscore if intentionally unused';
    }

    return 'Review and fix the identified issue according to security best practices and CodeQL recommendations';
  }

  getImpact(severity) {
    const impacts = {
      'error': 'critical',
      'warning': 'high',
      'info': 'medium',
      'note': 'low'
    };
    return impacts[severity.toLowerCase()] || 'medium';
  }

  async generateFix(finding) {
    if (!this.canAutoFix(finding.ruleId)) {
      return null;
    }

    try {
      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codeql-fix-'));
      const tempFile = path.join(tempDir, 'fix-file');
      
      await fs.writeFile(tempFile, finding.code);
      
      // CodeQL doesn't have auto-fix functionality
      // We can only provide suggestions
      return {
        originalCode: finding.code,
        fixedCode: null,
        confidence: 0.2,
        suggestion: finding.fixSuggestion,
        disclaimer: '⚠️ **MANUAL FIX REQUIRED** ⚠️\n\nThis security issue cannot be automatically fixed by CodeQL. Please review:\n✓ Understand the security implications\n✓ Implement proper security controls\n✓ Test the fix thoroughly\n✓ Consider the context and business logic\n\nManual intervention required.'
      };
    } catch (error) {
      logger.error('Failed to generate CodeQL fix:', error.message);
      return null;
    }
  }

  async getSupportedLanguages() {
    return [
      'javascript',
      'typescript',
      'python',
      'java',
      'cpp',
      'c',
      'csharp',
      'go',
      'ruby',
      'php',
      'swift',
      'kotlin',
      'scala',
      'rust'
    ];
  }

  async getAvailableRules() {
    try {
      // Get CodeQL rules information
      const { stdout } = await this.execAsync('codeql resolve queries --format=json', { timeout: 15000 });
      
      // Parse the output to extract rule information
      const rules = {};
      const queryData = JSON.parse(stdout);
      
      for (const query of queryData.queries || []) {
        const ruleId = query.name || query.id;
        rules[ruleId] = {
          name: ruleId,
          description: query.description || query.summary || 'CodeQL rule',
          category: this.getCategory(ruleId, query.description),
          severity: query.severity || 'medium',
          fixable: this.canAutoFix(ruleId),
          recommended: true,
          security: this.getCategory(ruleId, query.description) === 'security'
        };
      }
      
      return rules;
    } catch (error) {
      logger.error('Failed to get available CodeQL rules:', error.message);
      
      // Return basic rule set if unable to get from command
      return {
        'sql-injection': { name: 'SQL Injection', description: 'Detects SQL injection vulnerabilities', category: 'security', fixable: false },
        'command-injection': { name: 'Command Injection', description: 'Detects command injection vulnerabilities', category: 'security', fixable: false },
        'path-injection': { name: 'Path Injection', description: 'Detects path traversal vulnerabilities', category: 'security', fixable: false },
        'hardcoded-secret': { name: 'Hardcoded Secret', description: 'Detects hardcoded secrets and passwords', category: 'security', fixable: false },
        'xss': { name: 'Cross-site Scripting', description: 'Detects XSS vulnerabilities', category: 'security', fixable: false },
        'csrf': { name: 'Cross-site Request Forgery', description: 'Detects CSRF vulnerabilities', category: 'security', fixable: false },
        'ssrf': { name: 'Server-side Request Forgery', description: 'Detects SSRF vulnerabilities', category: 'security', fixable: false },
        'xxe': { name: 'XML External Entity', description: 'Detects XXE vulnerabilities', category: 'security', fixable: false },
        'buffer-overflow': { name: 'Buffer Overflow', description: 'Detects buffer overflow vulnerabilities', category: 'security', fixable: false },
        'use-after-free': { name: 'Use After Free', description: 'Detects use-after-free vulnerabilities', category: 'security', fixable: false },
        'null-dereference': { name: 'Null Dereference', description: 'Detects null pointer dereference', category: 'security', fixable: false },
        'dead-code': { name: 'Dead Code', description: 'Detects dead code', category: 'quality', fixable: true },
        'unused-variable': { name: 'Unused Variable', description: 'Detects unused variables', category: 'quality', fixable: true },
        'memory-leak': { name: 'Memory Leak', description: 'Detects memory leaks', category: 'performance', fixable: false },
        'race-condition': { name: 'Race Condition', description: 'Detects race conditions', category: 'concurrency', fixable: false },
      };
    }
  }

  async validateConfig(config) {
    try {
      // CodeQL doesn't have a config validation command
      // We can test by running it on a simple file
      const testCode = 'const x = 1;';
      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'codeql-test-'));
      const tempFile = path.join(tempDir, 'test.js');
      
      await fs.writeFile(tempFile, testCode);
      
      const { stdout, stderr } = await this.execAsync(`codeql database create ${tempDir}/db --language=javascript --source-root=${tempDir}`, {
        timeout: 30000,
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
    // CodeQL doesn't require cleanup
    logger.info('CodeQL analyzer cleaned up successfully');
  }
}

module.exports = new CodeQLAnalyzer();
