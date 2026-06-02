import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { api } from "@/lib/api";
import { RefreshCw, Loader2, CheckCircle2, XCircle, Clock, Play, AlertTriangle } from "lucide-react";

const STATUS_ICON: Record<string, React.ReactNode> = {
  completed:  <CheckCircle2 className="size-4 text-green-500" />,
  failed:     <XCircle className="size-4 text-red-500" />,
  running:    <Loader2 className="size-4 text-blue-500 animate-spin" />,
  queued:     <Clock className="size-4 text-yellow-500" />,
  pending:    <Clock className="size-4 text-gray-400" />,
};

const STATUS_BADGE: Record<string, string> = {
  completed: "bg-green-100 text-green-800 border-green-200",
  failed:    "bg-red-100 text-red-800 border-red-200",
  running:   "bg-blue-100 text-blue-800 border-blue-200",
  queued:    "bg-yellow-100 text-yellow-800 border-yellow-200",
  pending:   "bg-gray-100 text-gray-800 border-gray-200",
};

function stat(label: string, value: number | string, color = "text-[var(--aws-navy)]") {
  return (
    <div className="bg-white border border-[var(--aws-border)] rounded px-5 py-4">
      <div className={`text-2xl font-bold ${color}`}>{value}</div>
      <div className="text-xs text-[var(--aws-text-muted)] mt-0.5">{label}</div>
    </div>
  );
}

export default function PipelinePage() {
  const [scans, setScans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  const load = async () => {
    setLoading(true);
    try {
      // Use the admin platform stats + scans endpoint
      const r: any = await api.adminDashboardStats().catch(() => null);
      const s: any = await api.scans().catch(() => ({ scans: [] }));
      setScans(s?.scans || []);
    } catch (_) {}
    setLoading(false);
    setLastRefresh(new Date());
  };

  useEffect(() => {
    load();
    const t = setInterval(load, 10000);
    return () => clearInterval(t);
  }, []);

  const today = new Date().toDateString();
  const todayScans  = scans.filter(s => new Date(s.created_at).toDateString() === today);
  const running     = scans.filter(s => s.status === "running").length;
  const queued      = scans.filter(s => ["queued", "pending"].includes(s.status)).length;
  const failed      = scans.filter(s => s.status === "failed").length;

  function duration(s: any) {
    if (!s.started_at) return "—";
    const end = s.completed_at ? new Date(s.completed_at) : new Date();
    const sec = Math.round((end.getTime() - new Date(s.started_at).getTime()) / 1000);
    if (sec < 60) return `${sec}s`;
    return `${Math.floor(sec / 60)}m ${sec % 60}s`;
  }

  return (
    <div>
      <PageHeader
        title="CI/CD Pipeline"
        description="Live view of all scan pipelines across all tenants. Auto-refreshes every 10 seconds."
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Pipeline" }]}
        actions={
          <div className="flex items-center gap-3">
            <span className="text-xs text-[var(--aws-text-muted)]">
              Last refresh: {lastRefresh.toLocaleTimeString()}
            </span>
            <button
              onClick={load}
              disabled={loading}
              className="flex items-center gap-1.5 text-sm px-3 py-1.5 border border-[var(--aws-border)] rounded bg-white hover:bg-[var(--aws-surface-alt)] disabled:opacity-50"
            >
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
        }
      />

      <div className="p-6 space-y-6">
        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {stat("Today's scans",  todayScans.length)}
          {stat("Running",        running,  running  > 0 ? "text-blue-600" : "text-[var(--aws-navy)]")}
          {stat("Queued",         queued,   queued   > 0 ? "text-yellow-600" : "text-[var(--aws-navy)]")}
          {stat("Failed today",   failed,   failed   > 0 ? "text-red-600" : "text-[var(--aws-navy)]")}
        </div>

        {/* Pipeline table */}
        <div className="bg-white border border-[var(--aws-border)] rounded overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--aws-navy)]">All Pipelines</h2>
            {loading && <Loader2 className="size-4 animate-spin text-[var(--aws-text-muted)]" />}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                <tr>
                  <th className="text-left font-semibold px-4 py-2.5">Scan ID</th>
                  <th className="text-left font-semibold px-4 py-2.5">Tenant</th>
                  <th className="text-left font-semibold px-4 py-2.5">Project / Repo</th>
                  <th className="text-left font-semibold px-4 py-2.5">Type</th>
                  <th className="text-left font-semibold px-4 py-2.5">Status</th>
                  <th className="text-left font-semibold px-4 py-2.5">Duration</th>
                  <th className="text-left font-semibold px-4 py-2.5">Findings</th>
                  <th className="text-left font-semibold px-4 py-2.5">Started</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--aws-border)]">
                {scans.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-8 text-center text-[var(--aws-text-muted)] text-sm">
                      {loading ? "Loading pipelines…" : "No scan pipelines found."}
                    </td>
                  </tr>
                )}
                {scans.map((s: any) => {
                  const status = (s.status || "pending").toLowerCase();
                  const findings = s.findings?.length ?? s.findings_count ?? 0;
                  const critical = s.findings?.filter((f: any) => f.severity?.toLowerCase() === "critical").length ?? 0;
                  const high = s.findings?.filter((f: any) => f.severity?.toLowerCase() === "high").length ?? 0;
                  return (
                    <tr key={s.id} className="hover:bg-[var(--aws-surface-alt)]">
                      <td className="px-4 py-2.5 font-mono text-xs text-[var(--aws-text-muted)]">
                        {s.id?.slice(0, 8)}…
                      </td>
                      <td className="px-4 py-2.5 text-xs font-medium text-[var(--aws-navy)]">
                        {s.tenant_id?.slice(0, 8) || "—"}
                      </td>
                      <td className="px-4 py-2.5 max-w-[200px] truncate text-xs">
                        {s.project_name || s.repo_url || s.name || "—"}
                      </td>
                      <td className="px-4 py-2.5">
                        <span className="text-xs px-2 py-0.5 rounded-sm bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] border border-[var(--aws-blue)]/30 font-semibold capitalize">
                          {s.type || "scan"}
                        </span>
                      </td>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-1.5">
                          {STATUS_ICON[status] ?? <Play className="size-4 text-gray-400" />}
                          <span className={`text-xs px-2 py-0.5 rounded border font-medium capitalize ${STATUS_BADGE[status] ?? "bg-gray-100 text-gray-800 border-gray-200"}`}>
                            {status}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-2.5 font-mono text-xs">{duration(s)}</td>
                      <td className="px-4 py-2.5">
                        {findings === 0 ? (
                          <span className="text-xs text-[var(--aws-text-muted)]">0</span>
                        ) : (
                          <div className="flex items-center gap-1.5 text-xs">
                            {critical > 0 && (
                              <span className="flex items-center gap-0.5 text-red-700 font-semibold">
                                <AlertTriangle className="size-3" />{critical}C
                              </span>
                            )}
                            {high > 0 && (
                              <span className="text-orange-700 font-semibold">{high}H</span>
                            )}
                            <span className="text-[var(--aws-text-muted)]">({findings} total)</span>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[var(--aws-text-muted)]">
                        {s.created_at ? new Date(s.created_at).toLocaleString() : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
