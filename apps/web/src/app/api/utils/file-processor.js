import sql from "./sql";
import { runCodeAnalysis } from "./analyzers";
import { extractZipFile } from "./zip-extractor";

export async function processUploadedFiles(scanId, files) {
  try {
    await sql`
      UPDATE scans 
      SET status = 'processing', started_at = NOW()
      WHERE id = ${scanId}
    `;

    const fileContents = [];

    for (const file of files) {
      if (file.name.endsWith(".zip")) {
        const extractedFiles = await extractZipFile(file);
        fileContents.push(...extractedFiles);
      } else {
        const content = await file.text();
        fileContents.push({
          path: file.name,
          content,
          extension: file.name.split(".").pop(),
        });
      }
    }

    await sql`
      UPDATE scans 
      SET total_files = ${fileContents.length}
      WHERE id = ${scanId}
    `;

    let filesScanned = 0;

    for (const fileData of fileContents) {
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
    console.error("File processing error:", error);
    throw error;
  }
}
