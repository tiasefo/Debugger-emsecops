import sql from "./sql";
import { runCodeAnalysis } from "./analyzers";

export async function processGitRepository(scanId, repoUrl, branch) {
  try {
    await sql`
      UPDATE scans 
      SET status = 'processing', started_at = NOW()
      WHERE id = ${scanId}
    `;

    const cloneCommand = `git clone --depth 1 --branch ${branch} ${repoUrl}`;

    console.log(`Simulating git clone: ${cloneCommand}`);

    const mockFiles = [
      {
        path: "src/index.js",
        content: `const express = require('express');
const app = express();

app.get('/user/:id', (req, res) => {
  const query = "SELECT * FROM users WHERE id = '" + req.params.id + "'";
  db.query(query, (err, results) => {
    res.json(results);
  });
});`,
        extension: "js",
      },
      {
        path: "src/auth.js",
        content: `const API_KEY = 'sk-1234567890abcdef';
const SECRET = 'my-secret-password';

function authenticate(token) {
  return token === API_KEY;
}`,
        extension: "js",
      },
    ];

    await sql`
      UPDATE scans 
      SET total_files = ${mockFiles.length}
      WHERE id = ${scanId}
    `;

    let filesScanned = 0;

    for (const fileData of mockFiles) {
      const findings = await runCodeAnalysis(fileData);

      for (const finding of findings) {
        await sql`
          INSERT INTO findings (
            scan_id, file_path, line_number, column_number,
            severity, category, rule_id, message, code_snippet,
            tool_name, remediation
          ) VALUES (
            ${scanId}, ${fileData.path}, ${finding.line || null}, ${finding.column || null},
            ${finding.severity}, ${finding.category}, ${finding.ruleId},
            ${finding.message}, ${finding.codeSnippet || null},
            ${finding.tool}, ${finding.remediation || null}
          )
        `;
      }

      filesScanned++;
      await sql`
        UPDATE scans 
        SET files_scanned = ${filesScanned}
        WHERE id = ${scanId}
      `;
    }

    await sql`
      UPDATE scans 
      SET status = 'completed', completed_at = NOW()
      WHERE id = ${scanId}
    `;
  } catch (error) {
    console.error("Git processing error:", error);
    throw error;
  }
}
