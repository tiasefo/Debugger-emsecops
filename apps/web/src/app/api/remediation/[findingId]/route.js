import sql from "@/app/api/utils/sql";

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const findingId = url.pathname.split("/").pop();

    const existingRemediation = await sql`
      SELECT suggestion, confidence_score 
      FROM remediation_suggestions 
      WHERE finding_id = ${findingId}
      ORDER BY created_at DESC
      LIMIT 1
    `;

    if (existingRemediation.length > 0) {
      return new Response(
        JSON.stringify({
          suggestion: existingRemediation[0].suggestion,
          confidence: existingRemediation[0].confidence_score,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }

    const findingResult = await sql`
      SELECT * FROM findings WHERE id = ${findingId}
    `;

    if (findingResult.length === 0) {
      return new Response(JSON.stringify({ error: "Finding not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const finding = findingResult[0];
    const suggestion = await generateRemediation(finding);

    await sql`
      INSERT INTO remediation_suggestions (finding_id, suggestion, confidence_score)
      VALUES (${findingId}, ${suggestion}, 0.85)
    `;

    return new Response(JSON.stringify({ suggestion, confidence: 0.85 }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  } catch (error) {
    console.error("Error generating remediation:", error);
    return new Response(
      JSON.stringify({ error: "Failed to generate remediation" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}

async function generateRemediation(finding) {
  const remediationTemplates = {
    "sql-injection": `To fix this SQL injection vulnerability:
1. Use parameterized queries or prepared statements instead of string concatenation
2. Validate and sanitize all user inputs
3. Use an ORM framework that handles parameterization automatically
4. Apply the principle of least privilege to database accounts

Example fix:
Instead of: SELECT * FROM users WHERE id = '\${userId}'
Use: SELECT * FROM users WHERE id = $1 (with parameterized query)`,

    xss: `To prevent Cross-Site Scripting (XSS):
1. Encode all user-supplied data before rendering in HTML
2. Use Content Security Policy (CSP) headers
3. Validate input on both client and server side
4. Use framework-provided escaping functions
5. Avoid using innerHTML with user data

Example: Use textContent instead of innerHTML, or use a sanitization library.`,

    "hardcoded-credentials": `To remove hardcoded credentials:
1. Move all secrets to environment variables
2. Use a secrets management service (AWS Secrets Manager, HashiCorp Vault, etc.)
3. Never commit credentials to version control
4. Rotate the exposed credentials immediately
5. Use .gitignore to prevent future commits of sensitive files

Example: Replace hardcoded values with process.env.API_KEY`,

    "insecure-crypto": `To fix weak cryptography:
1. Use industry-standard algorithms (AES-256-GCM, not ECB mode)
2. Generate cryptographically secure random keys
3. Use proper key derivation functions (PBKDF2, bcrypt, Argon2)
4. Keep cryptographic libraries up to date
5. Never implement custom crypto algorithms

Example: Use crypto.randomBytes() for key generation, not Math.random()`,

    "path-traversal": `To prevent path traversal attacks:
1. Validate and sanitize all file path inputs
2. Use allowlists for permitted directories
3. Resolve paths to their canonical form and check they're within allowed directories
4. Avoid using user input directly in file system operations
5. Use path.join() and path.resolve() carefully

Example: Validate that resolved path starts with your allowed base directory`,

    default: `Remediation steps for ${finding.rule_id}:
1. Review the code at ${finding.file_path}:${finding.line_number}
2. Consult OWASP guidelines for ${finding.category} vulnerabilities
3. Apply security best practices for your framework
4. Test the fix thoroughly
5. Consider adding automated tests to prevent regression

For detailed guidance, refer to: https://owasp.org/`,
  };

  const ruleKey = finding.rule_id.toLowerCase();

  for (const [key, template] of Object.entries(remediationTemplates)) {
    if (ruleKey.includes(key)) {
      return template;
    }
  }

  return remediationTemplates.default;
}
