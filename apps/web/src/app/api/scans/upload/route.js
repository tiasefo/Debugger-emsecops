import sql from "@/app/api/utils/sql";
import { processUploadedFiles } from "@/app/api/utils/file-processor";

export async function POST(request) {
  try {
    const formData = await request.formData();
    const files = formData.getAll("files");

    if (!files || files.length === 0) {
      return new Response(JSON.stringify({ error: "No files provided" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    }

    const projectName = `Upload-${Date.now()}`;

    const projectResult = await sql`
      INSERT INTO projects (name, created_at)
      VALUES (${projectName}, NOW())
      RETURNING id
    `;
    const projectId = projectResult[0].id;

    const scanResult = await sql`
      INSERT INTO scans (project_id, scan_type, status, total_files)
      VALUES (${projectId}, 'upload', 'pending', ${files.length})
      RETURNING id
    `;
    const scanId = scanResult[0].id;

    processUploadedFiles(scanId, files).catch((error) => {
      console.error("Background processing error:", error);
      sql`
        UPDATE scans 
        SET status = 'failed', 
            error_message = ${error.message},
            completed_at = NOW()
        WHERE id = ${scanId}
      `;
    });

    return new Response(
      JSON.stringify({
        scanId,
        projectId,
        message: "Scan started successfully",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("Upload error:", error);
    return new Response(JSON.stringify({ error: "Failed to process upload" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
