import sql from "@/app/api/utils/sql";
import { processGitRepository } from "@/app/api/utils/git-processor";

export async function POST(request) {
  try {
    const { repoUrl, branch = "main" } = await request.json();

    if (!repoUrl) {
      return new Response(
        JSON.stringify({ error: "Repository URL is required" }),
        { status: 400, headers: { "Content-Type": "application/json" } },
      );
    }

    const repoName = repoUrl.split("/").pop().replace(".git", "");

    const projectResult = await sql`
      INSERT INTO projects (name, repository_url, created_at)
      VALUES (${repoName}, ${repoUrl}, NOW())
      RETURNING id
    `;
    const projectId = projectResult[0].id;

    const scanResult = await sql`
      INSERT INTO scans (project_id, scan_type, status)
      VALUES (${projectId}, 'git', 'pending')
      RETURNING id
    `;
    const scanId = scanResult[0].id;

    processGitRepository(scanId, repoUrl, branch).catch((error) => {
      console.error("Git processing error:", error);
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
        message: "Git scan started successfully",
      }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("Git scan error:", error);
    return new Response(JSON.stringify({ error: "Failed to start git scan" }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
}
