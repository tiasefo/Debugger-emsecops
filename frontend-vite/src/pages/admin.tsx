import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { useToast } from "@/components/common/Toast";
import {
  Activity, Megaphone, Server, Globe, Users, Building2, Flag, AlertOctagon,
  PlayCircle, PauseCircle, RotateCcw, Eye, Search, ChevronDown, ListChecks,
  ScrollText, Clock, X,
} from "lucide-react";
import { api } from "@/lib/api";

// This module is reused in two ways:
//   1. Standalone admin route — kept for backwards-compat link safety only;
//      not linked from any public surface anymore.
//   2. Embedded inside /debugger (Sentinel overview) — pass `mode="embedded"`
//      so the embedding page can control the header chrome.
type Props = { mode?: "standalone" | "embedded" };

const platformKpis = [
  { label: "Active tenants",      value: "284",      delta: "+6 this week",   icon: Building2, color: "#0972D3" },
  { label: "Active seats",        value: "9,841",    delta: "+312 MoM",       icon: Users,     color: "#1D8102" },
  { label: "Requests / sec",      value: "12.4k",    delta: "p99 84ms",       icon: Activity,  color: "#FF9900" },
  { label: "Open incidents (P1)", value: "1",        delta: "across fleet",   icon: AlertOctagon, color: "#D13212" },
];

const regions = [
  { code: "us-west-2",      status: "Healthy",  load: 64, latency: "84ms", incidents: 0 },
  { code: "us-east-1",      status: "Healthy",  load: 51, latency: "92ms", incidents: 0 },
  { code: "eu-west-1",      status: "Degraded", load: 73, latency: "121ms", incidents: 1 },
  { code: "ap-southeast-1", status: "Healthy",  load: 38, latency: "104ms", incidents: 0 },
];



const flags = [
  { name: "ai.copilot.streaming",            dev: true,  staging: true,  prod: true  },
  { name: "billing.annual-discount",         dev: true,  staging: true,  prod: false },
  { name: "rbac.custom-roles",               dev: true,  staging: true,  prod: true  },
  { name: "policies.deploy-if-not-exists",   dev: true,  staging: false, prod: false },
  { name: "observability.opentelemetry-v2",  dev: true,  staging: true,  prod: false },
];

const quotas = [
  { service: "API Gateway",     limit: "200k req/min", used: "118k req/min", pct: 59 },
  { service: "Scan Workers",    limit: "1,500 jobs/min", used: "612 jobs/min", pct: 41 },
  { service: "Postgres (prod)", limit: "16 vCPU",      used: "11 vCPU",       pct: 69 },
  { service: "Object storage",  limit: "120 TB",       used: "84 TB",         pct: 70 },
];

const jobs = [
  { id: "JOB-9123", name: "nightly-compliance-evidence", started: "02:00 UTC", status: "Succeeded", duration: "12m" },
  { id: "JOB-9120", name: "tenant-usage-rollup",         started: "02:15 UTC", status: "Succeeded", duration: "4m"  },
  { id: "JOB-9119", name: "kev-feed-sync",               started: "02:18 UTC", status: "Running",   duration: "—"   },
  { id: "JOB-9117", name: "policy-eval-fleet",           started: "02:20 UTC", status: "Failed",    duration: "—"   },
];

const audit = [
  { time: "07:21 UTC", actor: "operator @ sentinel", action: "Impersonated", target: "Ascendion — Production" },
  { time: "07:14 UTC", actor: "Steven Gregory",      action: "Updated policy", target: "POL-002 Block public S3 buckets" },
  { time: "06:58 UTC", actor: "system",              action: "Auto-rotated",   target: "billing-stripe-webhook-secret" },
  { time: "06:42 UTC", actor: "Tasneem Wajid",       action: "Created user",   target: "twajid@ascendion.com" },
];

const runbooks = [
  { title: "P1 — Region failover (us-west-2 → us-east-1)", category: "Incident response", duration: "15 min" },
  { title: "Rotate Stripe webhook secret",                  category: "Billing",           duration: "5 min"  },
  { title: "Drain a worker node + redeploy",                category: "Infrastructure",    duration: "10 min" },
  { title: "Restore tenant from PITR backup",               category: "Data",              duration: "20 min" },
];

const tabs = ["Tenants", "Regions", "Feature flags", "Quotas", "Jobs", "Audit log", "Runbooks"] as const;

export default function AdminConsoleEmbed({ mode = "standalone" }: Props) {
  const toast = useToast();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Tenants");
  const [search, setSearch] = useState("");
  const [banner, setBanner] = useState<string | null>("Scheduled maintenance in eu-west-1 on Jun 9, 02:00 UTC. 15-minute brownout expected.");
  const [platformData, setPlatformData] = useState<any>(null);
  const [apiTenants, setApiTenants] = useState<any[]>([]);
  const [apiFlags, setApiFlags] = useState<any[]>([]);
  const [apiAuditLog, setApiAuditLog] = useState<any[]>([]);

  useEffect(() => {
    api.platform().then((data: any) => setPlatformData(data)).catch(() => {});
    api.tenants().then((r: any) => setApiTenants(r.data || [])).catch(() => {});
    api.flags().then((r: any) => setApiFlags(r.flags || [])).catch(() => {});
    api.auditLog().then((r: any) => setApiAuditLog(r.logs || r.entries || [])).catch(() => {});
  }, []);

  return (
    <div>
      {mode === "standalone" && (
        <PageHeader
          title="Admin Console"
          description="Panoramic control plane across every tenant, region, environment and background job."
          crumbs={[{ label: "Console Home", to: "/" }, { label: "Admin" }]}
          actions={
            <>
              <AwsButton onClick={() => toast.show("Broadcast sent to all tenants", "success")}>
                <Megaphone className="size-3.5" /> Broadcast
              </AwsButton>
              <AwsButton variant="primary" onClick={() => toast.show("Opening operator runbook…", "info")}>
                <ScrollText className="size-3.5" /> New runbook
              </AwsButton>
            </>
          }
        />
      )}

      {banner && (
        <div className="bg-[var(--aws-warning)]/10 border-b border-[var(--aws-warning)]/30 px-6 py-2 text-sm text-[var(--aws-navy)] flex items-center gap-3">
          <Megaphone className="size-4 text-[var(--aws-warning)]" />
          <div className="flex-1">{banner}</div>
          <button onClick={() => setBanner(null)} className="text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"><X className="size-4" /></button>
        </div>
      )}

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {(platformData ? [
            { label: "Active tenants", value: platformData.kpis?.activeTenants || "—", delta: "+6 this week", icon: Building2, color: "#0972D3" },
            { label: "Active seats", value: platformData.kpis?.activeSeats || "—", delta: "+312 MoM", icon: Users, color: "#1D8102" },
            { label: "Requests / sec", value: platformData.kpis?.requestsPerSec || "—", delta: "p99 84ms", icon: Activity, color: "#FF9900" },
            { label: "Open incidents (P1)", value: String(platformData.kpis?.openIncidents ?? "—"), delta: "across fleet", icon: AlertOctagon, color: "#D13212" },
          ] : platformKpis).map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="bg-white border border-[var(--aws-border)] rounded p-4">
                <div className="flex items-start justify-between">
                  <div className="text-xs text-[var(--aws-text-muted)] uppercase tracking-wider">{k.label}</div>
                  <span className="size-7 rounded flex items-center justify-center" style={{ backgroundColor: `${k.color}1A`, color: k.color }}>
                    <Icon className="size-4" />
                  </span>
                </div>
                <div className="text-2xl font-semibold text-[var(--aws-navy)] mt-1">{k.value}</div>
                <div className="text-xs text-[var(--aws-text-muted)] mt-1">{k.delta}</div>
              </div>
            );
          })}
        </div>

        <div className="bg-white border border-[var(--aws-border)] rounded">
          <div className="px-4 border-b border-[var(--aws-border)] flex items-center gap-4 text-sm overflow-x-auto">
            {tabs.map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`py-3 border-b-2 -mb-px whitespace-nowrap ${tab === t
                  ? "border-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold"
                  : "border-transparent text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"}`}>{t}</button>
            ))}
          </div>

          {tab === "Tenants" && (
            <div className="p-4 space-y-3">
              <div className="flex items-center gap-2 max-w-md">
                <div className="relative flex-1">
                  <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tenants…"
                    className="w-full bg-white border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm" />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                    <tr>
                      <th className="text-left px-4 py-2.5 font-semibold">Tenant</th>
                      <th className="text-left px-4 py-2.5 font-semibold">Plan</th>
                      <th className="text-left px-4 py-2.5 font-semibold">Seats</th>
                      <th className="text-left px-4 py-2.5 font-semibold">Region</th>
                      <th className="text-left px-4 py-2.5 font-semibold">Health</th>
                      <th className="text-left px-4 py-2.5 font-semibold">MRR</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--aws-border)]">
                    {(platformData?.tenants || apiTenants).filter((t: any) => t.name?.toLowerCase().includes(search.toLowerCase())).map((t: any) => (
                      <tr key={t.id} className="hover:bg-[var(--aws-surface-alt)]">
                        <td className="px-4 py-2.5 text-[var(--aws-navy)] font-semibold">{t.name}</td>
                        <td className="px-4 py-2.5">{t.plan}</td>
                        <td className="px-4 py-2.5">{t.seats}</td>
                        <td className="px-4 py-2.5 font-mono text-xs">{t.region}</td>
                        <td className="px-4 py-2.5">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${t.health === "Healthy"
                            ? "text-[var(--aws-success)] bg-[var(--aws-success)]/10"
                            : t.health === "Degraded"
                              ? "text-[var(--aws-danger)] bg-[var(--aws-danger)]/10"
                              : "text-[var(--aws-warning)] bg-[var(--aws-warning)]/10"}`}>{t.health}</span>
                        </td>
                        <td className="px-4 py-2.5 font-mono">{t.mrr}</td>
                        <td className="px-4 py-2.5 text-right">
                          <button onClick={() => toast.show(`Impersonating ${t.name}…`, "warning")} className="text-xs text-[var(--aws-info)] inline-flex items-center gap-1"><Eye className="size-3" />Impersonate</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "Regions" && (
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {(platformData?.regions || regions).map((r: any) => (
                <div key={r.code} className="border border-[var(--aws-border)] rounded p-4">
                  <div className="flex items-center gap-2">
                    <Globe className="size-4 text-[var(--aws-blue)]" />
                    <div className="font-semibold text-[var(--aws-navy)] font-mono">{r.code}</div>
                    <span className={`ml-auto text-xs font-semibold px-2 py-0.5 rounded-sm ${r.status === "Healthy"
                      ? "text-[var(--aws-success)] bg-[var(--aws-success)]/10"
                      : "text-[var(--aws-danger)] bg-[var(--aws-danger)]/10"}`}>{r.status}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 mt-3 text-xs">
                    <Stat label="Load" value={`${r.load}%`} />
                    <Stat label="p99" value={r.latency} />
                    <Stat label="Incidents" value={String(r.incidents)} />
                  </div>
                  <div className="h-2 bg-[var(--aws-border)] mt-3 rounded overflow-hidden">
                    <div className="h-full" style={{ width: `${r.load}%`, backgroundColor: r.load > 70 ? "var(--aws-danger)" : r.load > 50 ? "var(--aws-warning)" : "var(--aws-success)" }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "Feature flags" && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">Flag</th>
                    <th className="text-center px-4 py-2.5 font-semibold">Dev</th>
                    <th className="text-center px-4 py-2.5 font-semibold">Staging</th>
                    <th className="text-center px-4 py-2.5 font-semibold">Prod</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {(apiFlags.length > 0 ? apiFlags : flags).map((f: any) => (
                    <tr key={f.name} className="hover:bg-[var(--aws-surface-alt)]">
                      <td className="px-4 py-2.5 font-mono text-xs">
                        <Flag className="size-3.5 inline mr-1 text-[var(--aws-orange)]" />{f.name}
                      </td>
                      {(["dev", "staging", "prod"] as const).map((env) => (
                        <td key={env} className="text-center px-4 py-2.5">
                          <button onClick={() => toast.show(`Toggled ${f.name} in ${env}`, "success")} className={`inline-block w-9 h-5 rounded-full relative ${f[env] ? "bg-[var(--aws-success)]" : "bg-[var(--aws-border)]"}`}>
                            <span className={`absolute top-0.5 ${f[env] ? "right-0.5" : "left-0.5"} size-4 bg-white rounded-full shadow`} />
                          </button>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "Quotas" && (
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {quotas.map((q) => (
                <div key={q.service} className="border border-[var(--aws-border)] rounded p-4">
                  <div className="flex items-center gap-2">
                    <Server className="size-4 text-[var(--aws-blue)]" />
                    <div className="text-sm font-semibold text-[var(--aws-navy)]">{q.service}</div>
                    <span className="ml-auto text-xs text-[var(--aws-text-muted)]">{q.used} / {q.limit}</span>
                  </div>
                  <div className="h-2 bg-[var(--aws-border)] mt-3 rounded overflow-hidden">
                    <div className="h-full" style={{ width: `${q.pct}%`, backgroundColor: q.pct > 80 ? "var(--aws-danger)" : q.pct > 60 ? "var(--aws-warning)" : "var(--aws-success)" }} />
                  </div>
                  <div className="text-xs text-[var(--aws-text-muted)] mt-1">{q.pct}% used</div>
                </div>
              ))}
            </div>
          )}

          {tab === "Jobs" && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">ID</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Job</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Started</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Status</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Duration</th>
                    <th className="text-right px-4 py-2.5 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {jobs.map((j) => (
                    <tr key={j.id} className="hover:bg-[var(--aws-surface-alt)]">
                      <td className="px-4 py-2.5 font-mono text-[var(--aws-info)]">{j.id}</td>
                      <td className="px-4 py-2.5">{j.name}</td>
                      <td className="px-4 py-2.5 text-xs text-[var(--aws-text-muted)]">{j.started}</td>
                      <td className="px-4 py-2.5">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${
                          j.status === "Succeeded" ? "text-[var(--aws-success)] bg-[var(--aws-success)]/10"
                          : j.status === "Failed"  ? "text-[var(--aws-danger)] bg-[var(--aws-danger)]/10"
                          : "text-[var(--aws-warning)] bg-[var(--aws-warning)]/10"
                        }`}>{j.status}</span>
                      </td>
                      <td className="px-4 py-2.5 text-xs">{j.duration}</td>
                      <td className="px-4 py-2.5 text-right text-xs">
                        <button onClick={() => toast.show(`Re-running ${j.id}…`, "info")} className="text-[var(--aws-info)] mr-3 inline-flex items-center gap-1"><RotateCcw className="size-3" />Re-run</button>
                        {j.status === "Running" ? (
                          <button onClick={() => toast.show(`Pausing ${j.id}…`, "warning")} className="text-[var(--aws-warning)] inline-flex items-center gap-1"><PauseCircle className="size-3" />Pause</button>
                        ) : (
                          <button onClick={() => toast.show(`Starting ${j.id}…`, "success")} className="text-[var(--aws-success)] inline-flex items-center gap-1"><PlayCircle className="size-3" />Start</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "Audit log" && (
            <ul className="divide-y divide-[var(--aws-border)]">
              {(apiAuditLog.length > 0 ? apiAuditLog : audit).map((a: any, i: number) => (
                <li key={i} className="px-4 py-3 flex items-start gap-3">
                  <Clock className="size-4 text-[var(--aws-text-muted)] mt-0.5" />
                  <div className="text-xs text-[var(--aws-text-muted)] w-20 shrink-0">{a.time || a.createdAt?.slice(11, 19) || "—"}</div>
                  <div className="flex-1">
                    <div className="text-sm text-[var(--aws-navy)]">
                      <strong>{a.actor || a.userId || "system"}</strong> {(a.action || a.eventType || "").toLowerCase()} <span className="text-[var(--aws-info)]">{a.target || a.resource || ""}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {tab === "Runbooks" && (
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {runbooks.map((r) => (
                <div key={r.title} className="border border-[var(--aws-border)] rounded p-4">
                  <div className="flex items-start gap-2">
                    <ListChecks className="size-4 text-[var(--aws-orange)] mt-0.5" />
                    <div className="flex-1">
                      <div className="font-semibold text-[var(--aws-navy)]">{r.title}</div>
                      <div className="text-xs text-[var(--aws-text-muted)] mt-0.5">{r.category} · ~{r.duration}</div>
                    </div>
                  </div>
                  <div className="flex justify-end mt-3">
                    <AwsButton onClick={() => toast.show(`Opening runbook: ${r.title}`, "info")}>Open runbook <ChevronDown className="size-3 -rotate-90" /></AwsButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[var(--aws-surface-alt)] border border-[var(--aws-border)] rounded p-2">
      <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">{label}</div>
      <div className="text-sm text-[var(--aws-navy)] font-semibold">{value}</div>
    </div>
  );
}