import sql from "@/app/api/utils/sql";

export async function GET(request) {
  try {
    const url = new URL(request.url);
    const id = url.pathname.split("/").pop();

    const scanResult = await sql`
      SELECT * FROM scans WHERE id = ${id}
    `;

    if (scanResult.length === 0) {
      return new Response(JSON.stringify({ error: "Scan not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const findingsResult = await sql`
      SELECT * FROM findings 
      WHERE scan_id = ${id}
      ORDER BY 
        CASE severity
          WHEN 'critical' THEN 1
          WHEN 'high' THEN 2
          WHEN 'medium' THEN 3
          WHEN 'low' THEN 4
          WHEN 'info' THEN 5
        END,
        created_at DESC
    `;

    return new Response(
      JSON.stringify({ scan: scanResult[0], findings: findingsResult }),
      { status: 200, headers: { "Content-Type": "application/json" } },
    );
  } catch (error) {
    console.error("Error fetching scan:", error);
    return new Response(
      JSON.stringify({ error: "Failed to fetch scan results" }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}
