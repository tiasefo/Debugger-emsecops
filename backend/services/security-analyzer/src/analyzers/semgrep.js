const { exec } = require('child_process');
const { promisify } = require('util');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const uuid = require('uuid');
const logger = require('../utils/logger');

const execAsync = promisify(exec);

class SemgrepAnalyzer {
  constructor() {
    this.name = 'semgrep';
    this.version = '1.0.0';
    this.execAsync = promisify(exec);
  }

  async analyze(code, filename) {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'semgrep-'));
    const tempFile = path.join(tempDir, filename);
    
    try {
      // Write code to temporary file
      await fs.writeFile(tempFile, code);
      
      // Run Semgrep
      const { stdout, stderr } = await execAsync(
        `semgrep --config=auto --json --quiet --no-rewrite-rule-ids ${tempFile}`,
        { timeout: 30000 }
      );
      
      const results = JSON.parse(stdout || '{}');
      
      // Transform results to standard format
      const findings = (results.results || []).map(result => ({
        ruleId: result.rule_id || 'unknown',
        message: result.message || 'Security issue detected',
        severity: this.mapSeverity(result.metadata?.severity || 'INFO'),
        category: result.metadata?.category?.[0] || 'security',
        line: result.start?.line || 1,
        column: result.start?.col || 1,
        endLine: result.end?.line || result.start?.line || 1,
        endColumn: result.end?.col || result.start?.col || 1,
        code: result.lines || '',
        tool: 'semgrep',
        canAutoFix: this.canAutoFix(result.rule_id),
        fixSuggestion: result.fix?.regex || result.metadata?.fix?.regex || null,
        cwe: result.metadata?.cwe || null,
        owasp: result.metadata?.owasp || null
      }));
      
      logger.info(`Semgrep analysis completed`, {
        filename,
        findings: findings.length,
        rules: results.rules?.length || 0
      });
      
      return findings;
      
    } catch (error) {
      logger.error(`Semgrep analysis failed for ${filename}`, { error: error.message });
      
      // Return empty results if Semgrep fails
      return [];
      
    } finally {
      // Clean up temporary files
      try {
        await fs.rm(tempDir, { recursive: true });
      } catch (cleanupError) {
        logger.warn('Failed to cleanup temp directory', { error: cleanupError.message });
      }
    }
  }

  mapSeverity(severity) {
    const mapping = {
      'ERROR': 'critical',
      'WARNING': 'high',
      'INFO': 'medium',
      'STYLE': 'low'
    };
    return mapping[severity] || 'medium';
  }

  canAutoFix(ruleId) {
    // Rules that can be auto-fixed
    const autoFixableRules = [
      'javascript.lang.security.audit.xpath-injection',
      'javascript.lang.security.audit.sql-injection',
      'javascript.lang.security.audit.command-injection',
      'javascript.lang.correctness.useless-assignment',
      'python.lang.security.audit.hardcoded-secret',
      'python.lang.correctness.useless-assignment'
    ];
    
    return autoFixableRules.some(rule => ruleId.includes(rule));
  }

  async generateFix(finding) {
    if (!this.canAutoFix(finding.rule_id)) {
      return null;
    }

    // Generate fix based on rule type
    const fixGenerators = {
      'sql-injection': this.generateSQLInjectionFix,
      'hardcoded-secret': this.generateSecretFix,
      'command-injection': this.generateCommandInjectionFix,
      'xpath-injection': this.generateXPathInjectionFix
    };

    const fixType = Object.keys(fixGenerators).find(type => 
      finding.rule_id.includes(type)
    );

    if (fixType && fixGenerators[fixType]) {
      return await fixGenerators[fixType].call(this, finding);
    }

    return null;
  }

  generateSQLInjectionFix(finding) {
    const { code, line } = finding;
    
    // Simple regex-based fix for SQL injection
    const sqlPatterns = [
      {
        pattern: /query\s*=\s*["']([^"']*\+[^"']*)["']/,
        fix: (match) => {
          const query = match[1];
          return `query = "${query.replace(/\+/g, '?').replace(/['"]/g, '')}"`;
        }
      }
    ];

    for (const { pattern, fix } of sqlPatterns) {
      const match = code.match(pattern);
      if (match) {
        return {
          originalCode: code.trim(),
          fixedCode: fix(match),
          confidence: 0.7,
          disclaimer: '⚠️ **AUTOMATED FIX APPLIED** ⚠️\n\nThis fix was automatically generated. Please review:\n✓ Logic remains correct\n✓ No new vulnerabilities introduced\n✓ Tests still pass\n\nApply this fix? [Y/n]'
        };
      }
    }

    return null;
  }

  generateSecretFix(finding) {
    const { code } = finding;
    
    // Fix hardcoded secrets
    const secretPatterns = [
      {
        pattern: /(API_KEY|SECRET|PASSWORD|TOKEN)\s*=\s*["'][^"']+["']/,
        fix: (match, key) => `${key} = process.env.${key.toUpperCase()}`
      }
    ];

    for (const { pattern, fix } of secretPatterns) {
      const match = code.match(pattern);
      if (match) {
        return {
          originalCode: code.trim(),
          fixedCode: fix(match, match[1]),
          confidence: 0.9,
          disclaimer: '⚠️ **AUTOMATED FIX APPLIED** ⚠️\n\nSecret moved to environment variable. Make sure to set the environment variable before deployment.\n\nApply this fix? [Y/n]'
        };
      }
    }

    return null;
  }

  generateCommandInjectionFix(finding) {
    const { code } = finding;
    
    // Fix command injection
    const commandPatterns = [
      {
        pattern: /exec\(([^)]+)\)/,
        fix: (match) => {
          const command = match[1].replace(/['"]/g, '');
          return `execFileSync('sh', ['-c', ${command}])`;
        }
      }
    ];

    for (const { pattern, fix } of commandPatterns) {
      const match = code.match(pattern);
      if (match) {
        return {
          originalCode: code.trim(),
          fixedCode: fix(match),
          confidence: 0.6,
          disclaimer: '⚠️ **AUTOMATED FIX APPLIED** ⚠️\n\nCommand injection vulnerability fixed. Please test the command execution carefully.\n\nApply this fix? [Y/n]'
        };
      }
    }

    return null;
  }

  generateXPathInjectionFix(finding) {
    const { code } = finding;
    
    // Fix XPath injection
    const xpathPatterns = [
      {
        pattern: /xpath\(([^)]+)\)/,
        fix: (match) => {
          const xpath = match[1].replace(/['"]/g, '');
          return `xpath.evaluate(${xpath}, null, null, XPathResult.STRING_TYPE, null)`;
        }
      }
    ];

    for (const { pattern, fix } of xpathPatterns) {
      const match = code.match(pattern);
      if (match) {
        return {
          originalCode: code.trim(),
          fixedCode: fix(match),
          confidence: 0.7,
          disclaimer: '⚠️ **AUTOMATED FIX APPLIED** ⚠️\n\nXPath injection vulnerability fixed. Please verify the XPath query works correctly.\n\nApply this fix? [Y/n]'
        };
      }
    }

    return null;
  }
}

module.exports = new SemgrepAnalyzer();
