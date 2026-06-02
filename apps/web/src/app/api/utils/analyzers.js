export async function runCodeAnalysis(fileData) {
  const findings = [];

  const analyzers = [
    analyzeSQLInjection,
    analyzeHardcodedSecrets,
    analyzeXSS,
    analyzeInsecureCrypto,
    analyzePathTraversal,
    analyzeCodeQuality,
  ];

  for (const analyzer of analyzers) {
    const results = await analyzer(fileData);
    findings.push(...results);
  }

  return findings;
}

function analyzeSQLInjection(fileData) {
  const findings = [];
  const lines = fileData.content.split("\n");

  const sqlInjectionPatterns = [
    /["']\s*\+\s*.*\s*\+\s*["']/,
    /query\s*=\s*["'].*\$\{.*\}.*["']/,
    /execute\(["'].*\+.*["']\)/,
    /SELECT.*FROM.*WHERE.*\+/i,
  ];

  lines.forEach((line, index) => {
    sqlInjectionPatterns.forEach((pattern) => {
      if (pattern.test(line)) {
        findings.push({
          line: index + 1,
          severity: "critical",
          category: "security",
          ruleId: "sql-injection",
          message:
            "Potential SQL injection vulnerability detected. Use parameterized queries.",
          codeSnippet: line.trim(),
          tool: "semgrep",
          remediation: null,
        });
      }
    });
  });

  return findings;
}

function analyzeHardcodedSecrets(fileData) {
  const findings = [];
  const lines = fileData.content.split("\n");

  const secretPatterns = [
    { pattern: /API_KEY\s*=\s*['"][^'"]+['"]/, name: "API Key" },
    { pattern: /SECRET\s*=\s*['"][^'"]+['"]/, name: "Secret" },
    { pattern: /PASSWORD\s*=\s*['"][^'"]+['"]/, name: "Password" },
    { pattern: /sk-[a-zA-Z0-9]{20,}/, name: "API Token" },
    { pattern: /Bearer\s+[a-zA-Z0-9\-._~+\/]+=*/, name: "Bearer Token" },
  ];

  lines.forEach((line, index) => {
    secretPatterns.forEach(({ pattern, name }) => {
      if (pattern.test(line)) {
        findings.push({
          line: index + 1,
          severity: "high",
          category: "security",
          ruleId: "hardcoded-credentials",
          message: `Hardcoded ${name} detected. Move to environment variables.`,
          codeSnippet: line.trim(),
          tool: "semgrep",
        });
      }
    });
  });

  return findings;
}

function analyzeXSS(fileData) {
  const findings = [];
  const lines = fileData.content.split("\n");

  const xssPatterns = [
    /innerHTML\s*=\s*.*\+/,
    /document\.write\(/,
    /\.html\(.*\+/,
    /dangerouslySetInnerHTML/,
  ];

  lines.forEach((line, index) => {
    xssPatterns.forEach((pattern) => {
      if (pattern.test(line)) {
        findings.push({
          line: index + 1,
          severity: "high",
          category: "security",
          ruleId: "xss",
          message:
            "Potential XSS vulnerability. Sanitize user input before rendering.",
          codeSnippet: line.trim(),
          tool: "eslint",
        });
      }
    });
  });

  return findings;
}

function analyzeInsecureCrypto(fileData) {
  const findings = [];
  const lines = fileData.content.split("\n");

  const cryptoPatterns = [
    { pattern: /MD5|SHA1/i, issue: "weak hash algorithm" },
    { pattern: /Math\.random\(\)/, issue: "insecure random number generation" },
    { pattern: /DES|RC4/i, issue: "weak encryption algorithm" },
  ];

  lines.forEach((line, index) => {
    cryptoPatterns.forEach(({ pattern, issue }) => {
      if (pattern.test(line)) {
        findings.push({
          line: index + 1,
          severity: "medium",
          category: "security",
          ruleId: "insecure-crypto",
          message: `Insecure cryptography: ${issue}. Use modern alternatives.`,
          codeSnippet: line.trim(),
          tool: "bandit",
        });
      }
    });
  });

  return findings;
}

function analyzePathTraversal(fileData) {
  const findings = [];
  const lines = fileData.content.split("\n");

  const pathPatterns = [
    /readFile\(.*\+/,
    /writeFile\(.*\+/,
    /\.\.\/\.\.\//,
    /path\s*=\s*.*\+/,
  ];

  lines.forEach((line, index) => {
    pathPatterns.forEach((pattern) => {
      if (pattern.test(line)) {
        findings.push({
          line: index + 1,
          severity: "high",
          category: "security",
          ruleId: "path-traversal",
          message:
            "Potential path traversal vulnerability. Validate file paths.",
          codeSnippet: line.trim(),
          tool: "semgrep",
        });
      }
    });
  });

  return findings;
}

function analyzeCodeQuality(fileData) {
  const findings = [];
  const lines = fileData.content.split("\n");

  lines.forEach((line, index) => {
    if (line.length > 120) {
      findings.push({
        line: index + 1,
        severity: "low",
        category: "quality",
        ruleId: "line-too-long",
        message:
          "Line exceeds 120 characters. Consider refactoring for readability.",
        codeSnippet: line.substring(0, 80) + "...",
        tool: "eslint",
      });
    }

    if (/console\.log/.test(line)) {
      findings.push({
        line: index + 1,
        severity: "info",
        category: "quality",
        ruleId: "no-console",
        message: "Console statement detected. Remove before production.",
        codeSnippet: line.trim(),
        tool: "eslint",
      });
    }

    if (/TODO|FIXME|HACK/.test(line)) {
      findings.push({
        line: index + 1,
        severity: "info",
        category: "quality",
        ruleId: "todo-comment",
        message: "TODO/FIXME comment found. Address before release.",
        codeSnippet: line.trim(),
        tool: "custom",
      });
    }
  });

  return findings;
}
