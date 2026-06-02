import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { Activity, CheckCircle, AlertTriangle, Server } from "lucide-react";

const regions = [
  { name: "us-west-2", service: "API Gateway", status: "Operational", latency: "84 ms", uptime: "99.99%" },
  { name: "us-west-2", service: "Security Analyzer", status: "Operational", latency: "120 ms", uptime: "99.97%" },
  { name: "us-west-2", service: "Observability", status: "Operational", latency: "95 ms", uptime: "99.98%" },
  { name: "us-east-1", service: "API Gateway", status: "Operational", latency: "92 ms", uptime: "99.99%" },
  { name: "eu-west-1", service: "API Gateway", status: "Degraded", latency: "121 ms", uptime: "99.85%" },
  { name: "eu-west-1", service: "Observability", status: "Degraded", latency: "340 ms", uptime: "99.72%" },
];

const incidents = [
  { id: "INC-2026-001", title: "eu-west-1 DB latency spike", status: "Monitoring", start: "Jun 1, 09:30 UTC", duration: "12 min", severity: "medium" },
];

export default function StatusPage() {
  const [lastUpdated, setLastUpdated] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setLastUpdated(new Date()), 30000);
    return () => clearInterval(t);
  }, []);

  const allOperational = regions.every((r) => r.status === "Operational");

  return (
    <div>
      <PageHeader
        title="System Status"
        description="Real-time operational health of Sentinel services across all regions."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Status" }]}
      />
      <div className="p-6 space-y-6">
        <div className={`rounded p-5 flex items-center gap-4 border ${allOperational ? "bg-[var(--aws-success)]/5 border-[var(--aws-success)]/30" : "bg-[var(--aws-warning)]/5 border-[var(--aws-warning)]/30"}`}>
          {allOperational ? <CheckCircle className="size-8 text-[var(--aws-success)]" /> : <AlertTriangle className="size-8 text-[var(--aws-warning)]" />}
          <div>
            <div className="text-lg font-semibold text-[var(--aws-navy)]">{allOperational ? "All systems operational" : "Some systems degraded"}</div>
            <div className="text-xs text-[var(--aws-text-muted)]">Last updated {lastUpdated.toLocaleTimeString()} UTC · Auto-refreshes every 30s</div>
          </div>
        </div>

        <div className="bg-white border border-[var(--aws-border)] rounded overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--aws-border)] text-sm font-semibold text-[var(--aws-navy)] flex items-center gap-2"><Server className="size-4" />Service health by region</div>
          <table className="w-full text-sm">
            <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
              <tr><th className="text-left px-4 py-2.5 font-semibold">Region</th><th className="text-left px-4 py-2.5 font-semibold">Service</th><th className="text-left px-4 py-2.5 font-semibold">Status</th><th className="text-left px-4 py-2.5 font-semibold">Latency</th><th className="text-left px-4 py-2.5 font-semibold">Uptime (30d)</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--aws-border)]">
              {regions.map((r, i) => (
                <tr key={i} className="hover:bg-[var(--aws-surface-alt)]">
                  <td className="px-4 py-2.5 font-mono text-xs">{r.name}</td>
                  <td className="px-4 py-2.5">{r.service}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={r.status} /></td>
                  <td className="px-4 py-2.5">{r.latency}</td>
                  <td className="px-4 py-2.5">{r.uptime}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {incidents.length > 0 && (
          <div className="bg-white border border-[var(--aws-border)] rounded overflow-hidden">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] text-sm font-semibold text-[var(--aws-navy)] flex items-center gap-2"><Activity className="size-4" />Active incidents</div>
            <table className="w-full text-sm">
              <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                <tr><th className="text-left px-4 py-2.5 font-semibold">ID</th><th className="text-left px-4 py-2.5 font-semibold">Title</th><th className="text-left px-4 py-2.5 font-semibold">Status</th><th className="text-left px-4 py-2.5 font-semibold">Started</th><th className="text-left px-4 py-2.5 font-semibold">Duration</th></tr>
              </thead>
              <tbody className="divide-y divide-[var(--aws-border)]">
                {incidents.map((inc) => (
                  <tr key={inc.id} className="hover:bg-[var(--aws-surface-alt)]">
                    <td className="px-4 py-2.5 font-mono text-[var(--aws-info)]">{inc.id}</td>
                    <td className="px-4 py-2.5">{inc.title}</td>
                    <td className="px-4 py-2.5"><StatusBadge status={inc.status} /></td>
                    <td className="px-4 py-2.5">{inc.start}</td>
                    <td className="px-4 py-2.5">{inc.duration}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    Operational: "text-[var(--aws-success)] bg-[var(--aws-success)]/10",
    Degraded: "text-[var(--aws-warning)] bg-[var(--aws-warning)]/10",
    Monitoring: "text-[var(--aws-blue)] bg-[var(--aws-blue)]/10",
    Resolved: "text-[var(--aws-success)] bg-[var(--aws-success)]/10",
  };
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${map[status] || "text-[var(--aws-text-muted)] bg-[var(--aws-surface-alt)]"}`}>{status}</span>;
}
