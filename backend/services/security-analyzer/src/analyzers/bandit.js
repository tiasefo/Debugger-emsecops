const { exec } = require('child_process');
const { promisify } = require('util');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const logger = require('../utils/logger');

class BanditAnalyzer {
  constructor() {
    this.name = 'bandit';
    this.version = '1.0.0';
    this.execAsync = promisify(exec);
  }

  async analyze(code, filename) {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bandit-'));
    const tempFile = path.join(tempDir, filename);
    
    try {
      // Write code to temporary file
      await fs.writeFile(tempFile, code);
      
      // Run Bandit
      const { stdout, stderr } = await this.execAsync(
        `bandit -f json -r ${tempFile}`,
        { 
          timeout: 30000,
          cwd: tempDir
        }
      );
      
      let results = {};
      try {
        results = JSON.parse(stdout || '{}');
      } catch (parseError) {
        logger.warn('Failed to parse Bandit JSON output:', parseError.message);
        results = { results: [] };
      }
      
      // Transform results to standard format
      const findings = (results.results || []).map(result => ({
        ruleId: result.test_id || 'bandit-general',
        message: result.issue_text || result.test_name,
        severity: this.mapSeverity(result.issue_severity),
        category: this.getCategory(result.test_id),
        line: result.line_number || 1,
        column: result.col_offset || 1,
        endLine: result.end_line || result.line_number || 1,
        endColumn: result.end_col_offset || result.col_offset || 1,
        code: result.code || '',
        tool: 'bandit',
        canAutoFix: this.canAutoFix(result.test_id),
        fixSuggestion: this.generateFixSuggestion(result),
        testId: result.test_id,
        test_name: result.test_name,
        confidence: this.mapConfidence(result.issue_confidence),
        cwe_id: result.cwe_id,
        url: result.issue_cwe?.url,
        impact: this.getImpact(result.issue_severity)
      }));

      logger.debug(`Bandit analysis completed`, {
        filename,
        findings: findings.length,
        rules: results.results?.map(r => r.test_id).filter((v, i, a) => a.indexOf(v) === i)
      });

      return findings;
      
    } catch (error) {
      logger.error(`Bandit analysis failed for ${filename}:`, error.message);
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
      'HIGH': 'critical',
      'MEDIUM': 'high',
      'LOW': 'medium'
    };
    return mapping[severity] || 'medium';
  }

  mapConfidence(confidence) {
    const mapping = {
      'HIGH': 'high',
      'MEDIUM': 'medium',
      'LOW': 'low'
    };
    return mapping[confidence] || 'medium';
  }

  getCategory(testId) {
    const categories = {
      // SQL Injection
      'B101': 'security',
      'B609': 'security',
      
      // Command Injection
      'B102': 'security',
      'B603': 'security',
      'B607': 'security',
      
      // Hardcoded Passwords/Secrets
      'B105': 'security',
      'B106': 'security',
      'B107': 'security',
      'B108': 'security',
      
      // Insecure Imports
      'B103': 'security',
      'B110': 'security',
      
      // File Operations
      'B108': 'security',
      'B112': 'security',
      
      // Cryptography
      'B201': 'security',
      'B301': 'security',
      'B302': 'security',
      'B303': 'security',
      'B304': 'security',
      'B305': 'security',
      'B306': 'security',
      'B307': 'security',
      'B308': 'security',
      'B309': 'security',
      'B310': 'security',
      'B311': 'security',
      'B312': 'security',
      'B313': 'security',
      'B314': 'security',
      'B315': 'security',
      'B316': 'security',
      'B317': 'security',
      'B318': 'security',
      'B319': 'security',
      'B320': 'security',
      'B321': 'security',
      'B322': 'security',
      'B323': 'security',
      'B324': 'security',
      'B325': 'security',
      
      // Input Validation
      'B401': 'security',
      'B402': 'security',
      'B403': 'security',
      'B404': 'security',
      'B405': 'security',
      'B406': 'security',
      'B407': 'security',
      'B408': 'security',
      'B409': 'security',
      'B410': 'security',
      'B411': 'security',
      'B412': 'security',
      'B413': 'security',
      
      // Deserialization
      'B501': 'security',
      'B502': 'security',
      'B503': 'security',
      'B504': 'security',
      'B505': 'security',
      'B506': 'security',
      'B507': 'security',
      
      // SSH/SSL
      'B501': 'security',
      'B601': 'security',
      'B602': 'security',
      'B618': 'security',
      'B619': 'security',
      'B620': 'security',
      
      // Web Frameworks
      'B701': 'security',
      'B702': 'security',
      'B703': 'security',
      
      // Shell/Process
      'B601': 'security',
      'B602': 'security',
      'B603': 'security',
      'B604': 'security',
      'B605': 'security',
      'B606': 'security',
      'B607': 'security',
      
      // Default Values
      'B101': 'security',
      'B102': 'security',
      'B103': 'security',
      'B104': 'security',
      'B105': 'security',
      'B106': 'security',
      'B107': 'security',
      'B108': 'security',
      'B110': 'security',
      'B112': 'security',
      
      // Other
      'B101': 'security',
      'B102': 'security',
      'B103': 'security',
      'B104': 'security',
      'B105': 'security',
      'B106': 'security',
      'B107': 'security',
      'B108': 'security',
      'B110': 'security',
      'B112': 'security',
    };

    return categories[testId] || 'security';
  }

  canAutoFix(testId) {
    // Bandit generally doesn't support auto-fix for security issues
    // Most security issues require manual review and understanding
    const autoFixableRules = [
      'B101', // assert_used
      'B604', // shell_injection_process
      'B605', // shell_injection_subprocess
    ];
    
    return autoFixableRules.includes(testId);
  }

  generateFixSuggestion(result) {
    const suggestions = {
      // SQL Injection
      'B101': 'Use parameterized queries or ORM to prevent SQL injection',
      'B609': 'Use parameterized queries or proper string escaping',
      
      // Command Injection
      'B102': 'Avoid using shell commands with user input. Use subprocess with proper argument lists',
      'B603': 'Use subprocess.run() with shell=False and proper argument lists',
      'B607': 'Avoid using shell commands with user input. Use proper argument lists',
      
      // Hardcoded Secrets
      'B105': 'Move hardcoded password to environment variables or secure configuration',
      'B106': 'Move hardcoded password to environment variables or secure configuration',
      'B107': 'Move hardcoded password to environment variables or secure configuration',
      'B108': 'Move hardcoded password to environment variables or secure configuration',
      
      // Insecure Imports
      'B103': 'Use secure alternatives to pickle for serialization',
      'B110': 'Review import for security implications and use secure alternatives',
      
      // File Operations
      'B108': 'Use secure file permissions and validate file paths',
      'B112': 'Use secure file permissions and validate file paths',
      
      // Cryptography
      'B201': 'Use secure cryptographic functions and proper key management',
      'B301': 'Use secure cryptographic functions',
      'B311': 'Use secure random number generators',
      'B313': 'Use secure XML parsers with proper configuration',
      
      // Input Validation
      'B401': 'Use secure input validation and sanitization',
      'B402': 'Use secure input validation and sanitization',
      'B403': 'Use secure input validation and sanitization',
      'B404': 'Use secure input validation and sanitization',
      'B405': 'Use secure input validation and sanitization',
      'B406': 'Use secure input validation and sanitization',
      'B407': 'Use secure input validation and sanitization',
      'B408': 'Use secure input validation and sanitization',
      'B409': 'Use secure input validation and sanitization',
      'B410': 'Use secure input validation and sanitization',
      'B411': 'Use secure input validation and sanitization',
      'B412': 'Use secure input validation and sanitization',
      'B413': 'Use secure input validation and sanitization',
      
      // SSL/TLS
      'B501': 'Use proper SSL/TLS configuration and certificate validation',
      'B601': 'Use proper SSL/TLS configuration and certificate validation',
      'B602': 'Use proper SSL/TLS configuration and certificate validation',
      'B618': 'Use proper SSL/TLS configuration and certificate validation',
      'B619': 'Use proper SSL/TLS configuration and certificate validation',
      'B620': 'Use proper SSL/TLS configuration and certificate validation',
      
      // Web Frameworks
      'B701': 'Use secure Django configuration and proper middleware',
      'B702': 'Use secure Flask configuration and proper middleware',
      'B703': 'Use secure Jinja2 configuration and proper sandboxing',
      
      // Shell/Process
      'B601': 'Use proper subprocess configuration and avoid shell=True',
      'B602': 'Use proper subprocess configuration and avoid shell=True',
      'B603': 'Use proper subprocess configuration and avoid shell=True',
      'B604': 'Use proper subprocess configuration and avoid shell=True',
      'B605': 'Use proper subprocess configuration and avoid shell=True',
      'B606': 'Use proper subprocess configuration and avoid shell=True',
      'B607': 'Use proper subprocess configuration and avoid shell=True',
    };

    return suggestions[result.test_id] || 
           `Review and fix the security issue: ${result.issue_text}. Consider the security implications and implement proper security controls.`;
  }

  getImpact(severity) {
    const impacts = {
      'HIGH': 'critical',
      'MEDIUM': 'high',
      'LOW': 'medium'
    };
    return impacts[severity] || 'medium';
  }

  async generateFix(finding) {
    if (!this.canAutoFix(finding.testId)) {
      return null;
    }

    try {
      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bandit-fix-'));
      const tempFile = path.join(tempDir, 'fix-file.py');
      
      await fs.writeFile(tempFile, finding.code);
      
      // Bandit doesn't have auto-fix functionality
      // We can only provide suggestions
      return {
        originalCode: finding.code,
        fixedCode: null,
        confidence: 0.3,
        suggestion: finding.fixSuggestion,
        disclaimer: '⚠️ **MANUAL FIX REQUIRED** ⚠️\n\nThis security issue cannot be automatically fixed by Bandit. Please review:\n✓ Understand the security implications\n✓ Implement proper security controls\n✓ Test the fix thoroughly\n✓ Consider the context and business logic\n\nManual intervention required.'
      };
    } catch (error) {
      logger.error('Failed to generate Bandit fix:', error.message);
      return null;
    }
  }

  async getSupportedLanguages() {
    return ['python', 'python3', 'py'];
  }

  async getAvailableRules() {
    try {
      // Get Bandit rules information
      const { stdout } = await this.execAsync('bandit -l', { timeout: 10000 });
      
      // Parse the output to extract rule information
      const rules = {};
      const lines = stdout.split('\n');
      
      for (const line of lines) {
        const match = line.match(/^(\w+)\s+(.+?)\s+\|\s+(.+?)\s+\|\s+(.+?)\s*$/);
        if (match) {
          const [, testId, testName, severity, confidence] = match;
          rules[testId] = {
            name: testName.trim(),
            description: testName.trim(),
            category: this.getCategory(testId),
            severity: severity.trim(),
            confidence: confidence.trim(),
            fixable: false,
            recommended: true,
            security: true
          };
        }
      }
      
      return rules;
    } catch (error) {
      logger.error('Failed to get available Bandit rules:', error.message);
      
      // Return basic rule set if unable to get from command
      return {
        'B101': { name: 'assert_used', description: 'Use of assert detected', category: 'security', fixable: false },
        'B102': { name: 'exec_used', description: 'Use of exec detected', category: 'security', fixable: false },
        'B103': { name: 'set_bad_file_permissions', description: 'File permissions are set too permissive', category: 'security', fixable: false },
        'B105': { name: 'hardcoded_password_string', description: 'Possible hardcoded password', category: 'security', fixable: false },
        'B106': { name: 'hardcoded_password_funcarg', description: 'Possible hardcoded password in function call', category: 'security', fixable: false },
        'B107': { name: 'hardcoded_password_default', description: 'Possible hardcoded password in default', category: 'security', fixable: false },
        'B108': { name: 'hardcoded_password_list', description: 'Possible hardcoded password in list', category: 'security', fixable: false },
        'B110': { name: 'try_except_pass', description: 'Try, Except, Pass detected', category: 'security', fixable: false },
        'B112': { name: 'try_except_continue', description: 'Try, Except, Continue detected', category: 'security', fixable: false },
        'B201': { name: 'flask_debug_true', description: 'Flask app appears to be run with debug=True', category: 'security', fixable: false },
        'B301': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B302': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B303': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B304': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B305': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B306': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B307': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B308': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B309': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B310': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B311': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B312': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B313': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B314': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B315': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B316': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B317': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B318': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B319': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B320': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B321': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B322': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B323': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B324': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
        'B325': { name: 'blacklist_calls', description: 'Blacklist call to audit function', category: 'security', fixable: false },
      };
    }
  }

  async validateConfig(config) {
    try {
      // Bandit doesn't have a config validation command
      // We can test by running it on a simple file
      const testCode = 'print("Hello, World!")';
      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'bandit-test-'));
      const tempFile = path.join(tempDir, 'test.py');
      
      await fs.writeFile(tempFile, testCode);
      
      const { stdout, stderr } = await this.execAsync(`bandit -r ${tempFile}`, {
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
    // Bandit doesn't require cleanup
    logger.info('Bandit analyzer cleaned up successfully');
  }
}

module.exports = new BanditAnalyzer();
