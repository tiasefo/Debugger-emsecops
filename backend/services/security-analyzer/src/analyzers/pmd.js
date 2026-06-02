const { exec } = require('child_process');
const { promisify } = require('util');
const fs = require('fs').promises;
const path = require('path');
const os = require('os');
const logger = require('../utils/logger');

class PMDAnalyzer {
  constructor() {
    this.name = 'pmd';
    this.version = '1.0.0';
    this.execAsync = promisify(exec);
  }

  async analyze(code, filename) {
    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'pmd-'));
    const tempFile = path.join(tempDir, filename);
    
    try {
      // Write code to temporary file
      await fs.writeFile(tempFile, code);
      
      // Run PMD
      const { stdout, stderr } = await this.execAsync(
        `pmd -d ${tempFile} -f json -R rulesets/java/quickstart.xml,category/java/security.xml`,
        { 
          timeout: 30000,
          cwd: tempDir
        }
      );
      
      let results = {};
      try {
        results = JSON.parse(stdout || '{}');
      } catch (parseError) {
        logger.warn('Failed to parse PMD JSON output:', parseError.message);
        results = { violations: [] };
      }
      
      // Transform results to standard format
      const findings = (results.violations || []).map(result => ({
        ruleId: result.rule || 'pmd-general',
        message: result.description || 'PMD finding',
        severity: this.mapSeverity(result.priority || 3),
        category: this.getCategory(result.rule || result.description),
        line: result.beginLine || 1,
        column: result.beginColumn || 1,
        endLine: result.endLine || result.beginLine || 1,
        endColumn: result.endColumn || result.beginColumn || 1,
        code: this.extractCodeSnippet(code, result.beginLine, result.beginColumn),
        tool: 'pmd',
        canAutoFix: this.canAutoFix(result.rule),
        fixSuggestion: this.generateFixSuggestion(result),
        rule: result.rule,
        ruleSet: result.ruleset,
        priority: result.priority,
        externalInfoUrl: result.externalInfoUrl,
        impact: this.getImpact(result.priority || 3),
        confidence: this.mapConfidence(result.priority || 3)
      }));

      logger.debug(`PMD analysis completed`, {
        filename,
        findings: findings.length,
        rules: findings.map(f => f.ruleId).filter((v, i, a) => a.indexOf(v) === i)
      });

      return findings;
      
    } catch (error) {
      logger.error(`PMD analysis failed for ${filename}:`, error.message);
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

  mapSeverity(priority) {
    const mapping = {
      1: 'critical', // High priority
      2: 'high',     // Medium high priority
      3: 'medium',   // Medium priority
      4: 'low',      // Medium low priority
      5: 'info'      // Low priority
    };
    return mapping[priority] || 'medium';
  }

  mapConfidence(priority) {
    const mapping = {
      1: 'high',
      2: 'high',
      3: 'medium',
      4: 'medium',
      5: 'low'
    };
    return mapping[priority] || 'medium';
  }

  getCategory(rule, description) {
    const categories = {
      // Security categories
      'HardCodedPassword': 'security',
      'HardCodedKey': 'security',
      'HardCodedSecret': 'security',
      'InsecureCrypto': 'security',
      'WeakRandom': 'security',
      'InsecureCookie': 'security',
      'InsecureHash': 'security',
      'InsecureSSL': 'security',
      'SQLInjection': 'security',
      'CommandInjection': 'security',
      'PathTraversal': 'security',
      'XSS': 'security',
      'CSRF': 'security',
      'XXE': 'security',
      'LDAPInjection': 'security',
      'InsecureDeserialization': 'security',
      'InsecureRandom': 'security',
      'UnsafeDeserialization': 'security',
      
      // Code Quality categories
      'UnusedLocalVariable': 'quality',
      'UnusedPrivateMethod': 'quality',
      'UnusedPrivateField': 'quality',
      'UnusedFormalParameter': 'quality',
      'DeadCode': 'quality',
      'UnreachableCode': 'quality',
      'DuplicateCode': 'quality',
      'ComplexCode': 'quality',
      'ExcessiveMethodLength': 'quality',
      'ExcessiveClassLength': 'quality',
      'ExcessiveParameterList': 'quality',
      'ExcessiveClassComplexity': 'quality',
      'CyclomaticComplexity': 'quality',
      'NPathComplexity': 'quality',
      
      // Performance categories
      'InefficientStringConcatenation': 'performance',
      'InefficientCollectionUse': 'performance',
      'InefficientLoop': 'performance',
      'MemoryLeak': 'performance',
      'SlowDatabaseAccess': 'performance',
      'InefficientAlgorithm': 'performance',
      'UnnecessaryObjectCreation': 'performance',
      
      // Best Practices
      'EmptyCatchBlock': 'best-practices',
      'EmptyFinallyBlock': 'best-practices',
      'EmptyIfStmt': 'best-practices',
      'EmptyWhileStmt': 'best-practices',
      'EmptyTryBlock': 'best-practices',
      'EmptyStatementNotInLoop': 'best-practices',
      'EmptyInitializer': 'best-practices',
      'EmptySynchronizedBlock': 'best-practices',
      'EmptyStatementBlock': 'best-practices',
      'EmptyBlock': 'best-practices',
      'MissingOverride': 'best-practices',
      'MissingSerialVersionUID': 'best-practices',
      'MissingStaticMethodInNonInstantiatableClass': 'best-practices',
      'MissingBreakInSwitch': 'best-practices',
      'MissingDefaultInSwitch': 'best-practices',
      
      // Error Handling
      'AvoidCatchingThrowable': 'error-handling',
      'AvoidCatchingNPE': 'error-handling',
      'AvoidCatchingGenericException': 'error-handling',
      'AvoidRethrowingException': 'error-handling',
      'AvoidThrowingRawExceptionTypes': 'error-handling',
      'AvoidThrowingNullPointerException': 'error-handling',
      'AvoidLosingExceptionInformation': 'error-handling',
      'ExceptionAsFlowControl': 'error-handling',
      
      // Concurrency
      'DoubleCheckedLocking': 'concurrency',
      'NonThreadSafeSingleton': 'concurrency',
      'UnsynchronizedStaticDate': 'concurrency',
      'UnsynchronizedStaticFormatter': 'concurrency',
      'UnsynchronizedStaticSimpleDateFormat': 'concurrency',
      'UseConcurrentHashMap': 'concurrency',
      'UseNotifyAllInsteadOfNotify': 'concurrency',
      'UseObjectEquals': 'concurrency',
      'UseSynchronizedCollection': 'concurrency',
      
      // Design
      'LooseCoupling': 'design',
      'LawOfDemeter': 'design',
      'UseUtilityClass': 'design',
      'AbstractClassWithoutAbstractMethod': 'design',
      'AbstractClassWithoutAnyMethod': 'design',
      'ClassWithOnlyPrivateConstructorsIsAbstract': 'design',
      'SimplifyBooleanReturns': 'design',
      'SimplifyConditional': 'design',
      'ConfusingTernary': 'design',
      'CollapsibleIfStatements': 'design',
      
      // Naming
      'ShortVariable': 'naming',
      'LongVariable': 'naming',
      'MethodNamingConventions': 'naming',
      'ClassNamingConventions': 'naming',
      'InterfaceNamingConventions': 'naming',
      'VariableNamingConventions': 'naming',
      'AvoidFieldNameMatchingMethodName': 'naming',
      'NoPackage': 'naming',
      'PackageCase': 'naming',
      
      // Import
      'UnusedImports': 'imports',
      'DuplicateImports': 'imports',
      'ImportFromSamePackage': 'imports',
      'TooManyStaticImports': 'imports',
      
      // Logging
      'SystemPrintln': 'logging',
      'LoggerIsNotStaticFinal': 'logging',
      'MoreThanOneLogger': 'logging',
      'InvalidSlf4jMessageFormat': 'logging',
      
      // Testing
      'JUnitTestsShouldIncludeAssert': 'testing',
      'JUnitTestContainsTooManyAsserts': 'testing',
      'TestClassWithoutTestCases': 'testing',
      'UncommentedEmptyMethodBody': 'testing',
      
      // Security (from message patterns)
      'password': 'security',
      'secret': 'security',
      'key': 'security',
      'token': 'security',
      'crypto': 'security',
      'hash': 'security',
      'encrypt': 'security',
      'decrypt': 'security',
      'SSL': 'security',
      'TLS': 'security',
      'SQL': 'security',
      'injection': 'security',
      'XSS': 'security',
      'CSRF': 'security',
      'XXE': 'security',
    };

    // Check by rule name first
    if (rule && categories[rule]) {
      return categories[rule];
    }

    // Check by message content
    if (description) {
      const lowerDescription = description.toLowerCase();
      for (const [category, keywords] of Object.entries(categories)) {
        if (typeof keywords === 'string') {
          if (lowerDescription.includes(keywords.toLowerCase())) {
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
    // Rules that can be auto-fixed by PMD
    const autoFixableRules = [
      'UnusedLocalVariable',
      'UnusedPrivateMethod',
      'UnusedPrivateField',
      'UnusedFormalParameter',
      'DeadCode',
      'UnreachableCode',
      'EmptyCatchBlock',
      'EmptyFinallyBlock',
      'EmptyIfStmt',
      'EmptyWhileStmt',
      'EmptyTryBlock',
      'EmptyStatementNotInLoop',
      'EmptyInitializer',
      'EmptySynchronizedBlock',
      'EmptyStatementBlock',
      'EmptyBlock',
      'UnusedImports',
      'DuplicateImports',
      'SystemPrintln',
      'CollapsibleIfStatements',
      'SimplifyBooleanReturns',
      'SimplifyConditional',
    ];
    
    return autoFixableRules.includes(ruleId);
  }

  generateFixSuggestion(result) {
    const suggestions = {
      // Security
      'HardCodedPassword': 'Move hardcoded password to environment variables or secure configuration',
      'HardCodedKey': 'Move hardcoded key to environment variables or secure configuration',
      'HardCodedSecret': 'Move hardcoded secret to environment variables or secure configuration',
      'InsecureCrypto': 'Use secure cryptographic algorithms and proper key management',
      'WeakRandom': 'Use cryptographically secure random number generators',
      'InsecureCookie': 'Use secure, HttpOnly, and SameSite cookie attributes',
      'InsecureHash': 'Use secure hash algorithms (SHA-256, SHA-3, etc.)',
      'InsecureSSL': 'Use strong SSL/TLS protocols (TLS 1.2+, disable SSLv3, TLS 1.0/1.1)',
      'SQLInjection': 'Use parameterized queries or prepared statements to prevent SQL injection',
      'CommandInjection': 'Use subprocess with proper argument lists and input validation',
      'PathTraversal': 'Validate and sanitize file paths, use safe path joining methods',
      'XSS': 'Sanitize user input and use Content Security Policy',
      'CSRF': 'Implement CSRF tokens and same-site cookies',
      'XXE': 'Disable XML external entities and use secure XML parsers',
      'LDAPInjection': 'Use parameterized LDAP queries and input validation',
      'InsecureDeserialization': 'Use secure deserialization practices and validation',
      
      // Code Quality
      'UnusedLocalVariable': 'Remove unused local variable or prefix with underscore if intentionally unused',
      'UnusedPrivateMethod': 'Remove unused private method or make it public if needed',
      'UnusedPrivateField': 'Remove unused private field or make it protected/public if needed',
      'UnusedFormalParameter': 'Remove unused formal parameter or prefix with underscore',
      'DeadCode': 'Remove dead code that is never executed',
      'UnreachableCode': 'Remove unreachable code after return statements',
      'DuplicateCode': 'Extract common functionality into shared methods',
      'ExcessiveMethodLength': 'Break down long method into smaller, focused methods',
      'ExcessiveClassLength': 'Break down large class into smaller, focused classes',
      'ExcessiveParameterList': 'Use parameter objects or method overloading',
      'ExcessiveClassComplexity': 'Simplify class logic and extract complex methods',
      'CyclomaticComplexity': 'Reduce complexity by extracting methods and simplifying logic',
      'NPathComplexity': 'Reduce number of possible execution paths',
      
      // Performance
      'InefficientStringConcatenation': 'Use StringBuilder for string concatenation in loops',
      'InefficientCollectionUse': 'Use appropriate collection types and initial capacities',
      'InefficientLoop': 'Optimize loop structure and reduce unnecessary iterations',
      'MemoryLeak': 'Implement proper resource management and cleanup',
      'SlowDatabaseAccess': 'Use efficient queries and connection pooling',
      'InefficientAlgorithm': 'Use more efficient algorithms and data structures',
      'UnnecessaryObjectCreation': 'Reuse objects and avoid unnecessary instantiation',
      
      // Best Practices
      'EmptyCatchBlock': 'Add proper exception handling or rethrow with context',
      'EmptyFinallyBlock': 'Add cleanup code or remove empty finally block',
      'EmptyIfStmt': 'Add logic to if statement or remove it',
      'EmptyWhileStmt': 'Add loop logic or remove while statement',
      'EmptyTryBlock': 'Add try block logic or remove try statement',
      'EmptyStatementNotInLoop': 'Remove empty statement or add logic',
      'EmptyInitializer': 'Add initialization logic or remove empty initializer',
      'EmptySynchronizedBlock': 'Add synchronization logic or remove synchronized block',
      'EmptyStatementBlock': 'Add block logic or remove empty block',
      'EmptyBlock': 'Add block logic or remove empty block',
      'MissingOverride': 'Add @Override annotation for overridden methods',
      'MissingSerialVersionUID': 'Add serialVersionUID for serializable classes',
      'MissingStaticMethodInNonInstantiatableClass': 'Add static methods or make class instantiatable',
      'MissingBreakInSwitch': 'Add break statement or fall-through comment',
      'MissingDefaultInSwitch': 'Add default case to switch statement',
      
      // Error Handling
      'AvoidCatchingThrowable': 'Catch specific exceptions instead of Throwable',
      'AvoidCatchingNPE': 'Prevent null pointer exceptions instead of catching them',
      'AvoidCatchingGenericException': 'Catch specific exceptions instead of generic Exception',
      'AvoidRethrowingException': 'Handle exceptions properly instead of rethrowing',
      'AvoidThrowingRawExceptionTypes': 'Throw specific exception types',
      'AvoidThrowingNullPointerException': 'Throw appropriate exception types instead of NPE',
      'AvoidLosingExceptionInformation': 'Preserve original exception information when rethrowing',
      'ExceptionAsFlowControl': 'Use exceptions only for exceptional conditions',
      
      // Concurrency
      'DoubleCheckedLocking': 'Use proper synchronization patterns or volatile fields',
      'NonThreadSafeSingleton': 'Implement thread-safe singleton pattern',
      'UnsynchronizedStaticDate': 'Use thread-safe date handling or synchronization',
      'UnsynchronizedStaticFormatter': 'Use thread-safe formatters or synchronization',
      'UnsynchronizedStaticSimpleDateFormat': 'Use thread-safe date formatting or synchronization',
      'UseConcurrentHashMap': 'Use ConcurrentHashMap for thread-safe map operations',
      'UseNotifyAllInsteadOfNotify': 'Use notifyAll() instead of notify() for proper thread communication',
      'UseObjectEquals': 'Override equals() method for proper object comparison',
      'UseSynchronizedCollection': 'Use synchronized collections for thread-safe operations',
      
      // Design
      'LooseCoupling': 'Program to interfaces instead of implementations',
      'LawOfDemeter': 'Reduce method chaining and improve encapsulation',
      'UseUtilityClass': 'Make utility class final with private constructor',
      'AbstractClassWithoutAbstractMethod': 'Add abstract methods or convert to concrete class',
      'AbstractClassWithoutAnyMethod': 'Add methods to abstract class or convert to interface',
      'ClassWithOnlyPrivateConstructorsIsAbstract': 'Make class abstract or add static factory methods',
      'SimplifyBooleanReturns': 'Simplify boolean return expressions',
      'SimplifyConditional': 'Simplify conditional expressions',
      'ConfusingTernary': 'Simplify ternary operator or use if statement',
      'CollapsibleIfStatements': 'Combine nested if statements',
      
      // Naming
      'ShortVariable': 'Use more descriptive variable names',
      'LongVariable': 'Use shorter, more concise variable names',
      'MethodNamingConventions': 'Follow Java method naming conventions (camelCase)',
      'ClassNamingConventions': 'Follow Java class naming conventions (PascalCase)',
      'InterfaceNamingConventions': 'Follow Java interface naming conventions (PascalCase)',
      'VariableNamingConventions': 'Follow Java variable naming conventions (camelCase)',
      'AvoidFieldNameMatchingMethodName': 'Rename field to avoid confusion with method name',
      'NoPackage': 'Add package declaration to class',
      'PackageCase': 'Use lowercase for package names',
      
      // Import
      'UnusedImports': 'Remove unused import statements',
      'DuplicateImports': 'Remove duplicate import statements',
      'ImportFromSamePackage': 'Remove imports from same package',
      'TooManyStaticImports': 'Reduce number of static imports',
      
      // Logging
      'SystemPrintln': 'Use proper logging framework instead of System.out.println',
      'LoggerIsNotStaticFinal': 'Make logger static and final',
      'MoreThanOneLogger': 'Use single logger instance per class',
      'InvalidSlf4jMessageFormat': 'Fix SLF4J message format',
      
      // Testing
      'JUnitTestsShouldIncludeAssert': 'Add assertions to test methods',
      'JUnitTestContainsTooManyAsserts': 'Split test method into multiple focused tests',
      'TestClassWithoutTestCases': 'Add test methods to test class',
      'UncommentedEmptyMethodBody': 'Add method implementation or remove method',
    };

    const ruleId = result.rule;
    
    if (ruleId && suggestions[ruleId]) {
      return suggestions[ruleId];
    }

    // Generate suggestion based on message content
    const description = result.description || '';
    if (description.toLowerCase().includes('unused')) {
      return 'Remove unused code or prefix with underscore if intentionally unused';
    }
    if (description.toLowerCase().includes('empty')) {
      return 'Add logic to empty block or remove it';
    }
    if (description.toLowerCase().includes('password') || description.toLowerCase().includes('secret')) {
      return 'Move hardcoded secrets to environment variables';
    }

    return 'Review and fix the identified issue according to Java best practices and PMD recommendations';
  }

  getImpact(priority) {
    const impacts = {
      1: 'critical',
      2: 'high',
      3: 'medium',
      4: 'low',
      5: 'info'
    };
    return impacts[priority] || 'medium';
  }

  async generateFix(finding) {
    if (!this.canAutoFix(finding.ruleId)) {
      return null;
    }

    try {
      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'pmd-fix-'));
      const tempFile = path.join(tempDir, 'FixFile.java');
      
      await fs.writeFile(tempFile, finding.code);
      
      // PMD doesn't have auto-fix functionality
      // We can only provide suggestions
      return {
        originalCode: finding.code,
        fixedCode: null,
        confidence: 0.3,
        suggestion: finding.fixSuggestion,
        disclaimer: '⚠️ **MANUAL FIX REQUIRED** ⚠️\n\nThis issue cannot be automatically fixed by PMD. Please review:\n✓ Understand the implications\n✓ Implement proper fix according to Java best practices\n✓ Test the fix thoroughly\n✓ Consider the context and business logic\n\nManual intervention required.'
      };
    } catch (error) {
      logger.error('Failed to generate PMD fix:', error.message);
      return null;
    }
  }

  async getSupportedLanguages() {
    return [
      'java',
      'jsp',
      'jspx',
      'vm',
      'velocity'
    ];
  }

  async getAvailableRules() {
    try {
      // Get PMD rules information
      const { stdout } = await this.execAsync('pmd -listrules', { timeout: 15000 });
      
      // Parse the output to extract rule information
      const rules = {};
      const lines = stdout.split('\n');
      
      for (const line of lines) {
        const match = line.match(/^(\w+)\s+(.+?)\s+\|\s+(.+?)\s+\|\s+(.+?)\s*$/);
        if (match) {
          const [, ruleId, description, category, priority] = match;
          rules[ruleId] = {
            name: ruleId,
            description: description.trim(),
            category: category.trim(),
            priority: priority.trim(),
            fixable: this.canAutoFix(ruleId),
            recommended: true
          };
        }
      }
      
      return rules;
    } catch (error) {
      logger.error('Failed to get available PMD rules:', error.message);
      
      // Return basic rule set if unable to get from command
      return {
        'HardCodedPassword': { name: 'HardCodedPassword', description: 'Detects hardcoded passwords', category: 'security', fixable: false },
        'HardCodedKey': { name: 'HardCodedKey', description: 'Detects hardcoded keys', category: 'security', fixable: false },
        'UnusedLocalVariable': { name: 'UnusedLocalVariable', description: 'Detects unused local variables', category: 'quality', fixable: true },
        'DeadCode': { name: 'DeadCode', description: 'Detects dead code', category: 'quality', fixable: true },
        'EmptyCatchBlock': { name: 'EmptyCatchBlock', description: 'Detects empty catch blocks', category: 'best-practices', fixable: true },
        'SystemPrintln': { name: 'SystemPrintln', description: 'Detects System.out.println usage', category: 'logging', fixable: true },
        'CyclomaticComplexity': { name: 'CyclomaticComplexity', description: 'Detects high cyclomatic complexity', category: 'quality', fixable: false },
        'ExcessiveMethodLength': { name: 'ExcessiveMethodLength', description: 'Detects excessively long methods', category: 'quality', fixable: false },
        'SQLInjection': { name: 'SQLInjection', description: 'Detects SQL injection vulnerabilities', category: 'security', fixable: false },
        'XSS': { name: 'XSS', description: 'Detects XSS vulnerabilities', category: 'security', fixable: false },
      };
    }
  }

  async validateConfig(config) {
    try {
      // PMD doesn't have a config validation command
      // We can test by running it on a simple file
      const testCode = 'public class Test { public static void main(String[] args) { System.out.println("Hello"); } }';
      const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'pmd-test-'));
      const tempFile = path.join(tempDir, 'Test.java');
      
      await fs.writeFile(tempFile, testCode);
      
      const { stdout, stderr } = await this.execAsync(`pmd -d ${tempFile} -f text`, {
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
    // PMD doesn't require cleanup
    logger.info('PMD analyzer cleaned up successfully');
  }
}

module.exports = new PMDAnalyzer();
