const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const analyzerRegistry = require('../src/analyzers');
const configManager = require('../src/config/analyzer-config');
const logger = require('../src/utils/logger');

class AnalyzerTests {
  constructor() {
    this.testResults = [];
    this.testCodeSamples = new Map();
    this.tempDir = '';
  }

  async initialize() {
    try {
      // Create temporary directory for tests
      this.tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'analyzer-tests-'));
      
      // Load test code samples
      await this.loadTestCodeSamples();
      
      // Initialize analyzer registry
      await analyzerRegistry.initialize();
      
      // Initialize config manager
      await configManager.initialize();
      
      logger.info('Analyzer tests initialized');
      return true;
    } catch (error) {
      logger.error('Failed to initialize analyzer tests:', error.message);
      return false;
    }
  }

  async loadTestCodeSamples() {
    const samples = {
      // Security vulnerabilities
      'sql-injection-js': `
        const userId = req.params.id;
        const query = "SELECT * FROM users WHERE id = " + userId;
        db.query(query, (err, results) => {
          if (err) throw err;
          res.json(results);
        });
      `,
      
      'sql-injection-py': `
        import sqlite3
        from flask import Flask, request
        
        app = Flask(__name__)
        
        @app.route('/user/<int:user_id>')
        def get_user(user_id):
            conn = sqlite3.connect('users.db')
            cursor = conn.cursor()
            query = "SELECT * FROM users WHERE id = " + str(user_id)
            cursor.execute(query)
            user = cursor.fetchone()
            conn.close()
            return jsonify(user)
      `,
      
      'command-injection-js': `
        const { exec } = require('child_process');
        const userInput = req.query.command;
        exec('ls -la ' + userInput, (error, stdout, stderr) => {
          if (error) throw error;
          res.send(stdout);
        });
      `,
      
      'command-injection-py': `
        import subprocess
        import os
        
        def process_file(filename):
            command = f"cat {filename}"
            result = subprocess.run(command, shell=True, capture_output=True, text=True)
            return result.stdout
      `,
      
      'hardcoded-secret-js': `
        const API_KEY = "sk-1234567890abcdef";
        const DB_PASSWORD = "admin123";
        const JWT_SECRET = "my-secret-key";
        
        function authenticate(token) {
          if (token === JWT_SECRET) {
            return true;
          }
          return false;
        }
      `,
      
      'hardcoded-secret-py': `
        import os
        
        API_KEY = "sk-1234567890abcdef"
        DB_PASSWORD = "admin123"
        SECRET_KEY = "my-secret-key"
        
        def get_api_data():
            headers = {"Authorization": f"Bearer {API_KEY}"}
            # Make API call
            pass
      `,
      
      'xss-vulnerability-js': `
        function displayUserInput(input) {
          const div = document.getElementById('output');
          div.innerHTML = input; // XSS vulnerability
        }
        
        function search(query) {
          const results = database.query("SELECT * FROM items WHERE name LIKE '%" + query + "%'");
          return results;
        }
      `,
      
      'path-traversal-py': `
        import os
        
        def read_file(filename):
            filepath = "/var/www/files/" + filename
            with open(filepath, 'r') as f:
                return f.read()
      `,
      
      // Code quality issues
      'unused-variable-js': `
        function calculateTotal(items) {
          let total = 0;
          let tax = 0.1; // Unused variable
          let discount = 0.05; // Unused variable
          
          for (let item of items) {
            total += item.price;
          }
          
          return total;
        }
        
        const unusedVar = "This is never used";
        const anotherUnused = 42;
      `,
      
      'dead-code-js': `
        function processData(data) {
          if (data) {
            return data.processed;
          }
          return null;
          
          // This code is never reached
          console.log("This will never execute");
          const unreachable = "dead code";
        }
      `,
      
      'magic-number-js': `
        function calculateArea(radius) {
          return 3.14159 * radius * radius; // Magic number
        }
        
        function calculateDiscount(price) {
          if (price > 100) {
            return price * 0.15; // Magic number
          }
          return price * 0.05; // Magic number
        }
      `,
      
      'no-error-handling-js': `
        function readFile(filename) {
          const data = fs.readFileSync(filename);
          return data.toString();
        }
        
        function parseJSON(jsonString) {
          return JSON.parse(jsonString);
        }
      `,
      
      'complex-function-js': `
        function complexFunction(a, b, c, d, e, f, g, h, i, j) {
          if (a > 0) {
            if (b > 0) {
              if (c > 0) {
                if (d > 0) {
                  if (e > 0) {
                    if (f > 0) {
                      if (g > 0) {
                        if (h > 0) {
                          if (i > 0) {
                            if (j > 0) {
                              return a + b + c + d + e + f + g + h + i + j;
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
          return 0;
        }
      `,
      
      // Performance issues
      'inefficient-loop-js': `
        function processLargeArray(items) {
          const results = [];
          for (let i = 0; i < items.length; i++) {
            results.push(items[i].toUpperCase());
          }
          return results;
        }
        
        function inefficientStringConcat(strings) {
          let result = "";
          for (let str of strings) {
            result += str; // Inefficient string concatenation
          }
          return result;
        }
      `,
      
      // Java examples
      'sql-injection-java': `
        import java.sql.*;
        
        public class UserService {
          public User getUserById(int userId) throws SQLException {
            Connection conn = DriverManager.getConnection("jdbc:mysql://localhost/users", "user", "pass");
            Statement stmt = conn.createStatement();
            String query = "SELECT * FROM users WHERE id = " + userId;
            ResultSet rs = stmt.executeQuery(query);
            
            if (rs.next()) {
              User user = new User();
              user.setId(rs.getInt("id"));
              user.setName(rs.getString("name"));
              return user;
            }
            return null;
          }
        }
      `,
      
      'hardcoded-secret-java': `
        public class Config {
          private static final String API_KEY = "sk-1234567890abcdef";
          private static final String DB_PASSWORD = "admin123";
          private static final String JWT_SECRET = "my-secret-key";
          
          public static String getApiKey() {
            return API_KEY;
          }
        }
      `,
      
      'unused-variable-java': `
        public class Calculator {
          public int calculate(int a, int b) {
            int sum = a + b;
            int unusedVar = 42; // Unused variable
            int anotherUnused = 100; // Unused variable
            
            return sum;
          }
          
          public void unusedMethod() {
            String unused = "This is never used";
            int number = 123;
          }
        }
      `,
      
      'complex-method-java': `
        public class ComplexService {
          public void complexMethod(boolean a, boolean b, boolean c, boolean d, boolean e, 
                                  boolean f, boolean g, boolean h, boolean i, boolean j) {
            if (a) {
              if (b) {
                if (c) {
                  if (d) {
                    if (e) {
                      if (f) {
                        if (g) {
                          if (h) {
                            if (i) {
                              if (j) {
                                System.out.println("All true");
                              }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      `
    };
    
    for (const [name, code] of Object.entries(samples)) {
      this.testCodeSamples.set(name, code);
    }
    
    logger.debug(`Loaded ${samples.length} test code samples`);
  }

  async runAllTests() {
    logger.info('Starting comprehensive analyzer tests');
    
    const testSuites = [
      () => this.testBasicFunctionality(),
      () => this.testSecurityVulnerabilities(),
      () => this.testCodeQualityIssues(),
      () => this.testPerformanceIssues(),
      () => this.testAutoFixCapabilities(),
      () => this.testLanguageSupport(),
      () => this.testConfigurationManagement(),
      () => this.testErrorHandling(),
      () => this.testPerformance(),
      () => this.testEdgeCases()
    ];
    
    for (const testSuite of testSuites) {
      try {
        await testSuite();
      } catch (error) {
        logger.error('Test suite failed:', error.message);
        this.testResults.push({
          suite: testSuite.name,
          status: 'failed',
          error: error.message
        });
      }
    }
    
    await this.generateTestReport();
    
    return this.testResults;
  }

  async testBasicFunctionality() {
    logger.info('Testing basic functionality');
    
    // Test analyzer initialization
    const analyzerInfo = await analyzerRegistry.getAnalyzerInfo();
    this.assert(Object.keys(analyzerInfo).length > 0, 'Analyzers should be initialized');
    
    // Test language detection
    const languages = await analyzerRegistry.getSupportedLanguages();
    this.assert(languages.includes('javascript'), 'JavaScript should be supported');
    this.assert(languages.includes('python'), 'Python should be supported');
    this.assert(languages.includes('java'), 'Java should be supported');
    
    // Test basic analysis
    const simpleCode = 'const x = 1;';
    const result = await analyzerRegistry.analyzeCode(simpleCode, 'test.js');
    this.assert(Array.isArray(result.findings), 'Should return findings array');
    this.assert(typeof result.metadata === 'object', 'Should return metadata');
    
    this.testResults.push({
      suite: 'Basic Functionality',
      status: 'passed',
      tests: 4
    });
  }

  async testSecurityVulnerabilities() {
    logger.info('Testing security vulnerability detection');
    
    const securityTests = [
      {
        name: 'SQL Injection (JavaScript)',
        code: this.testCodeSamples.get('sql-injection-js'),
        filename: 'test.js',
        expectedRules: ['sql-injection', 'command-injection']
      },
      {
        name: 'SQL Injection (Python)',
        code: this.testCodeSamples.get('sql-injection-py'),
        filename: 'test.py',
        expectedRules: ['sql-injection', 'command-injection']
      },
      {
        name: 'Command Injection (JavaScript)',
        code: this.testCodeSamples.get('command-injection-js'),
        filename: 'test.js',
        expectedRules: ['command-injection']
      },
      {
        name: 'Command Injection (Python)',
        code: this.testCodeSamples.get('command-injection-py'),
        filename: 'test.py',
        expectedRules: ['command-injection']
      },
      {
        name: 'Hardcoded Secrets (JavaScript)',
        code: this.testCodeSamples.get('hardcoded-secret-js'),
        filename: 'test.js',
        expectedRules: ['hardcoded-secret', 'hardcoded-password', 'hardcoded-api-key']
      },
      {
        name: 'Hardcoded Secrets (Python)',
        code: this.testCodeSamples.get('hardcoded-secret-py'),
        filename: 'test.py',
        expectedRules: ['hardcoded-secret', 'hardcoded-password']
      },
      {
        name: 'XSS Vulnerability',
        code: this.testCodeSamples.get('xss-vulnerability-js'),
        filename: 'test.js',
        expectedRules: ['xss', 'sql-injection']
      },
      {
        name: 'Path Traversal',
        code: this.testCodeSamples.get('path-traversal-py'),
        filename: 'test.py',
        expectedRules: ['path-injection', 'path-traversal']
      }
    ];
    
    for (const test of securityTests) {
      try {
        const result = await analyzerRegistry.analyzeCode(test.code, test.filename);
        const securityFindings = result.findings.filter(f => f.category === 'security');
        
        this.assert(securityFindings.length > 0, `${test.name} should detect security issues`);
        
        // Check for expected rule patterns
        const detectedRules = securityFindings.map(f => f.ruleId.toLowerCase());
        const hasExpectedRule = test.expectedRules.some(expected => 
          detectedRules.some(detected => detected.includes(expected))
        );
        
        this.assert(hasExpectedRule, `${test.name} should detect expected rule patterns`);
        
        logger.debug(`${test.name}: Found ${securityFindings.length} security findings`);
        
      } catch (error) {
        logger.error(`Security test failed for ${test.name}:`, error.message);
        this.testResults.push({
          suite: 'Security Vulnerabilities',
          status: 'failed',
          test: test.name,
          error: error.message
        });
      }
    }
    
    this.testResults.push({
      suite: 'Security Vulnerabilities',
      status: 'passed',
      tests: securityTests.length
    });
  }

  async testCodeQualityIssues() {
    logger.info('Testing code quality issue detection');
    
    const qualityTests = [
      {
        name: 'Unused Variables',
        code: this.testCodeSamples.get('unused-variable-js'),
        filename: 'test.js',
        expectedCategory: 'quality'
      },
      {
        name: 'Dead Code',
        code: this.testCodeSamples.get('dead-code-js'),
        filename: 'test.js',
        expectedCategory: 'quality'
      },
      {
        name: 'Magic Numbers',
        code: this.testCodeSamples.get('magic-number-js'),
        filename: 'test.js',
        expectedCategory: 'quality'
      },
      {
        name: 'No Error Handling',
        code: this.testCodeSamples.get('no-error-handling-js'),
        filename: 'test.js',
        expectedCategory: 'best-practices'
      },
      {
        name: 'Complex Function',
        code: this.testCodeSamples.get('complex-function-js'),
        filename: 'test.js',
        expectedCategory: 'quality'
      },
      {
        name: 'Unused Variables (Java)',
        code: this.testCodeSamples.get('unused-variable-java'),
        filename: 'Test.java',
        expectedCategory: 'quality'
      },
      {
        name: 'Complex Method (Java)',
        code: this.testCodeSamples.get('complex-method-java'),
        filename: 'Test.java',
        expectedCategory: 'quality'
      }
    ];
    
    for (const test of qualityTests) {
      try {
        const result = await analyzerRegistry.analyzeCode(test.code, test.filename);
        const qualityFindings = result.findings.filter(f => 
          f.category === test.expectedCategory || f.category === 'general'
        );
        
        this.assert(qualityFindings.length > 0, `${test.name} should detect quality issues`);
        
        logger.debug(`${test.name}: Found ${qualityFindings.length} quality findings`);
        
      } catch (error) {
        logger.error(`Quality test failed for ${test.name}:`, error.message);
        this.testResults.push({
          suite: 'Code Quality Issues',
          status: 'failed',
          test: test.name,
          error: error.message
        });
      }
    }
    
    this.testResults.push({
      suite: 'Code Quality Issues',
      status: 'passed',
      tests: qualityTests.length
    });
  }

  async testPerformanceIssues() {
    logger.info('Testing performance issue detection');
    
    const performanceTests = [
      {
        name: 'Inefficient Loop',
        code: this.testCodeSamples.get('inefficient-loop-js'),
        filename: 'test.js',
        expectedCategory: 'performance'
      }
    ];
    
    for (const test of performanceTests) {
      try {
        const result = await analyzerRegistry.analyzeCode(test.code, test.filename);
        const performanceFindings = result.findings.filter(f => f.category === 'performance');
        
        logger.debug(`${test.name}: Found ${performanceFindings.length} performance findings`);
        
      } catch (error) {
        logger.error(`Performance test failed for ${test.name}:`, error.message);
        this.testResults.push({
          suite: 'Performance Issues',
          status: 'failed',
          test: test.name,
          error: error.message
        });
      }
    }
    
    this.testResults.push({
      suite: 'Performance Issues',
      status: 'passed',
      tests: performanceTests.length
    });
  }

  async testAutoFixCapabilities() {
    logger.info('Testing auto-fix capabilities');
    
    const autoFixTests = [
      {
        name: 'Hardcoded Secret Auto-Fix',
        code: this.testCodeSamples.get('hardcoded-secret-js'),
        filename: 'test.js',
        shouldFix: true
      },
      {
        name: 'Unused Variable Auto-Fix',
        code: this.testCodeSamples.get('unused-variable-js'),
        filename: 'test.js',
        shouldFix: true
      }
    ];
    
    for (const test of autoFixTests) {
      try {
        const result = await analyzerRegistry.analyzeCode(test.code, test.filename);
        const fixableFindings = result.findings.filter(f => f.canAutoFix);
        
        if (test.shouldFix) {
          this.assert(fixableFindings.length > 0, `${test.name} should have fixable findings`);
          
          // Test fix generation
          for (const finding of fixableFindings) {
            const fix = await analyzerRegistry.generateFix(finding);
            if (fix) {
              this.assert(fix.originalCode, 'Fix should include original code');
              this.assert(fix.fixedCode !== null, 'Fix should include fixed code or suggestion');
            }
          }
        }
        
        logger.debug(`${test.name}: Found ${fixableFindings.length} fixable findings`);
        
      } catch (error) {
        logger.error(`Auto-fix test failed for ${test.name}:`, error.message);
        this.testResults.push({
          suite: 'Auto-Fix Capabilities',
          status: 'failed',
          test: test.name,
          error: error.message
        });
      }
    }
    
    this.testResults.push({
      suite: 'Auto-Fix Capabilities',
      status: 'passed',
      tests: autoFixTests.length
    });
  }

  async testLanguageSupport() {
    logger.info('Testing language support');
    
    const languageTests = [
      {
        name: 'JavaScript',
        code: 'const x = 1; console.log(x);',
        filename: 'test.js',
        expectedLanguages: ['javascript']
      },
      {
        name: 'TypeScript',
        code: 'const x: number = 1; console.log(x);',
        filename: 'test.ts',
        expectedLanguages: ['typescript']
      },
      {
        name: 'Python',
        code: 'x = 1\nprint(x)',
        filename: 'test.py',
        expectedLanguages: ['python']
      },
      {
        name: 'Java',
        code: 'public class Test { public static void main(String[] args) { System.out.println("Hello"); } }',
        filename: 'Test.java',
        expectedLanguages: ['java']
      }
    ];
    
    for (const test of languageTests) {
      try {
        const result = await analyzerRegistry.analyzeCode(test.code, test.filename);
        
        this.assert(result.metadata.language, `${test.name} should detect language`);
        this.assert(test.expectedLanguages.includes(result.metadata.language), 
          `${test.name} should detect correct language`);
        
        logger.debug(`${test.name}: Language detected as ${result.metadata.language}`);
        
      } catch (error) {
        logger.error(`Language support test failed for ${test.name}:`, error.message);
        this.testResults.push({
          suite: 'Language Support',
          status: 'failed',
          test: test.name,
          error: error.message
        });
      }
    }
    
    this.testResults.push({
      suite: 'Language Support',
      status: 'passed',
      tests: languageTests.length
    });
  }

  async testConfigurationManagement() {
    logger.info('Testing configuration management');
    
    try {
      // Test config loading
      const globalConfig = configManager.getGlobalConfig();
      this.assert(globalConfig.version, 'Global config should have version');
      
      // Test analyzer config
      const eslintConfig = configManager.getAnalyzerConfig('eslint');
      this.assert(eslintConfig.enabled, 'ESLint config should be loaded');
      
      // Test config updates
      const originalTimeout = globalConfig.timeout;
      await configManager.setGlobalTimeout(600000);
      const updatedConfig = configManager.getGlobalConfig();
      this.assert(updatedConfig.timeout === 600000, 'Config should be updated');
      
      // Restore original config
      await configManager.setGlobalTimeout(originalTimeout);
      
      // Test config validation
      const validation = await configManager.validateConfig();
      this.assert(validation.valid, 'Config should be valid');
      
      this.testResults.push({
        suite: 'Configuration Management',
        status: 'passed',
        tests: 5
      });
      
    } catch (error) {
      logger.error('Configuration management test failed:', error.message);
      this.testResults.push({
        suite: 'Configuration Management',
        status: 'failed',
        error: error.message
      });
    }
  }

  async testErrorHandling() {
    logger.info('Testing error handling');
    
    try {
      // Test invalid language
      const result = await analyzerRegistry.analyzeCode('invalid code', 'test.xyz');
      this.assert(Array.isArray(result.findings), 'Should handle invalid language gracefully');
      
      // Test empty code
      const emptyResult = await analyzerRegistry.analyzeCode('', 'test.js');
      this.assert(Array.isArray(emptyResult.findings), 'Should handle empty code gracefully');
      
      // Test very long code
      const longCode = 'const x = 1;'.repeat(10000);
      const longResult = await analyzerRegistry.analyzeCode(longCode, 'test.js');
      this.assert(Array.isArray(longResult.findings), 'Should handle long code gracefully');
      
      this.testResults.push({
        suite: 'Error Handling',
        status: 'passed',
        tests: 3
      });
      
    } catch (error) {
      logger.error('Error handling test failed:', error.message);
      this.testResults.push({
        suite: 'Error Handling',
        status: 'failed',
        error: error.message
      });
    }
  }

  async testPerformance() {
    logger.info('Testing performance');
    
    try {
      const startTime = Date.now();
      
      // Test with multiple concurrent analyses
      const concurrentTests = [
        analyzerRegistry.analyzeCode('const x = 1;', 'test1.js'),
        analyzerRegistry.analyzeCode('const y = 2;', 'test2.js'),
        analyzerRegistry.analyzeCode('const z = 3;', 'test3.js')
      ];
      
      const results = await Promise.all(concurrentTests);
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      this.assert(results.length === 3, 'Should handle concurrent analyses');
      this.assert(duration < 30000, 'Should complete concurrent analyses within 30 seconds');
      
      this.testResults.push({
        suite: 'Performance',
        status: 'passed',
        tests: 2,
        duration
      });
      
    } catch (error) {
      logger.error('Performance test failed:', error.message);
      this.testResults.push({
        suite: 'Performance',
        status: 'failed',
        error: error.message
      });
    }
  }

  async testEdgeCases() {
    logger.info('Testing edge cases');
    
    try {
      // Test special characters in code
      const specialCharsCode = 'const x = "特殊字符 🚀 émojis";';
      const specialResult = await analyzerRegistry.analyzeCode(specialCharsCode, 'test.js');
      this.assert(Array.isArray(specialResult.findings), 'Should handle special characters');
      
      // Test very long lines
      const longLineCode = 'const x = "' + 'a'.repeat(1000) + '";';
      const longLineResult = await analyzerRegistry.analyzeCode(longLineCode, 'test.js');
      this.assert(Array.isArray(longLineResult.findings), 'Should handle long lines');
      
      // Test nested structures
      const nestedCode = 'function a() { function b() { function c() { return 1; } } }';
      const nestedResult = await analyzerRegistry.analyzeCode(nestedCode, 'test.js');
      this.assert(Array.isArray(nestedResult.findings), 'Should handle nested structures');
      
      this.testResults.push({
        suite: 'Edge Cases',
        status: 'passed',
        tests: 3
      });
      
    } catch (error) {
      logger.error('Edge cases test failed:', error.message);
      this.testResults.push({
        suite: 'Edge Cases',
        status: 'failed',
        error: error.message
      });
    }
  }

  assert(condition, message) {
    if (!condition) {
      throw new Error(`Assertion failed: ${message}`);
    }
  }

  async generateTestReport() {
    const report = {
      timestamp: new Date().toISOString(),
      summary: {
        total: this.testResults.length,
        passed: this.testResults.filter(r => r.status === 'passed').length,
        failed: this.testResults.filter(r => r.status === 'failed').length
      },
      results: this.testResults,
      analyzerInfo: await analyzerRegistry.getAnalyzerInfo(),
      supportedLanguages: await analyzerRegistry.getSupportedLanguages()
    };
    
    const reportPath = path.join(this.tempDir, 'test-report.json');
    await fs.writeFile(reportPath, JSON.stringify(report, null, 2));
    
    logger.info('Test report generated', {
      path: reportPath,
      summary: report.summary
    });
    
    return report;
  }

  async cleanup() {
    try {
      await fs.rm(this.tempDir, { recursive: true });
      await analyzerRegistry.cleanup();
      logger.info('Test cleanup completed');
    } catch (error) {
      logger.error('Test cleanup failed:', error.message);
    }
  }
}

// Export for use in other modules
module.exports = AnalyzerTests;

// Run tests if this file is executed directly
if (require.main === module) {
  const tests = new AnalyzerTests();
  
  tests.initialize()
    .then(() => tests.runAllTests())
    .then(() => tests.cleanup())
    .then(() => {
      console.log('All tests completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Test execution failed:', error);
      process.exit(1);
    });
}
