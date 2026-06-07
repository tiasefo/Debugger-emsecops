import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { SeverityBadge } from "@/components/common/SeverityBadge";
import { useToast } from "@/components/common/Toast";
import { Filter, RefreshCw, Plus, Search, ShieldAlert, Eye, ChevronDown } from "lucide-react";
import { api } from "@/lib/api";

const tabs = ["Incidents", "Vulnerabilities", "Threat Feed", "Scan Results"] as const;

const incidents = [
  { id: "SEC-1284", title: "Suspicious admin login from new geo", severity: "Critical", status: "Open", assignee: "S. Gregory", age: "12m" },
  { id: "SEC-1281", title: "Container image with CVE-2024-3094 in production", severity: "High", status: "Investigating", assignee: "D. Fegans", age: "3h" },
  { id: "SEC-1278", title: "Misconfigured S3 bucket exposure", severity: "High", status: "Open", assignee: "Unassigned", age: "6h" },
  { id: "SEC-1271", title: "Brute-force attempts against /auth endpoint", severity: "Medium", status: "Mitigated", assignee: "T. Atanda", age: "1d" },
  { id: "SEC-1265", title: "Outdated TLS configuration on edge.example.com", severity: "Low", status: "Resolved", assignee: "S. Elesho", age: "2d" },
];

const vulns = [
  { id: "CVE-2024-3094", title: "XZ Utils backdoor", severity: "Critical", asset: "build-runner-prod", patched: false },
  { id: "CVE-2024-21413", title: "Outlook RCE via crafted hyperlink", severity: "High", asset: "n/a (policy)", patched: true },
  { id: "CVE-2023-44487", title: "HTTP/2 Rapid Reset", severity: "High", asset: "api-gateway-prod", patched: true },
  { id: "CVE-2023-38545", title: "curl SOCKS5 heap buffer overflow", severity: "Medium", asset: "base-image:1.42", patched: false },
];

const feed = [
  { time: "12 min ago", source: "CISA KEV", text: "New entry: CVE-2024-3094 added to Known Exploited Vulnerabilities catalog." },
  { time: "2 h ago", source: "MITRE ATT&CK", text: "Updated technique T1098.001 with new sub-techniques for cloud accounts." },
  { time: "Yesterday", source: "GitHub Advisory", text: "GHSA-9w8q-6q3v: prototype pollution in popular templating library." },
];

const scans = [
  { id: "RUN-9831", repo: "sentinel-api", type: "SAST", findings: 12, status: "Completed", duration: "3m 41s" },
  { id: "RUN-9829", repo: "sentinel-web", type: "SCA", findings: 27, status: "Completed", duration: "1m 12s" },
  { id: "RUN-9826", repo: "sentinel-iac", type: "IaC", findings: 4, status: "Completed", duration: "48s" },
  { id: "RUN-9818", repo: "sentinel-runner", type: "Container", findings: 9, status: "Failed", duration: "—" },
];

export default function SecurityPage() {
  const toast = useToast();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Incidents");
  const [query, setQuery] = useState("");
  const [apiIncidents, setApiIncidents] = useState<any[]>([]);
  const [apiScans, setApiScans] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([api.incidents(), api.scans()])
      .then(([incData, scanData]) => {
        setApiIncidents((incData as any).incidents || []);
        setApiScans((scanData as any).scans || []);
      })
      .catch(() => {});
  }, []);

  const displayIncidents = apiIncidents.length > 0 ? apiIncidents.map((i: any) => ({
    id: i.id,
    title: i.title,
    severity: i.severity,
    status: i.status,
    assignee: i.assignedTo || "Unassigned",
    age: "—"
  })) : incidents;

  const displayScans = apiScans.length > 0 ? apiScans.map((s: any) => ({
    id: s.id,
    repo: s.name,
    type: s.status,
    findings: s.findings || 0,
    status: s.status === "completed" ? "Completed" : "Running",
    duration: "—"
  })) : scans;
  return (
    <div>
      <PageHeader
        title="Security Monitoring"
        description="Centralized view of incidents, vulnerabilities and threat intelligence across your fleet."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Security" }]}
        actions={
          <>
            <AwsButton onClick={() => { toast.show("Refreshing data…", "info"); window.location.reload(); }}><RefreshCw className="size-3.5" />Refresh</AwsButton>
            <AwsButton variant="primary" onClick={() => toast.show("Creating new incident…", "info")}><Plus className="size-3.5" />New Incident</AwsButton>
          </>
        }
      />

      <div className="bg-white border-b border-[var(--aws-border)] px-6">
        <div className="flex items-center gap-4 text-sm">
          {tabs.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-1 py-3 border-b-2 -mb-px transition-colors ${tab === t
                ? "border-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold"
                : "border-transparent text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <div className="relative flex-1 min-w-[240px] max-w-xl">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Filter ${tab.toLowerCase()}…`}
              className="w-full bg-white border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
          </div>
          <AwsButton onClick={() => toast.show("Filters coming soon", "info")}><Filter className="size-3.5" />Filters <ChevronDown className="size-3" /></AwsButton>
        </div>

        {tab === "Incidents" && (
          <Table headers={["ID", "Title", "Severity", "Status", "Assignee", "Age", ""]}>
            {displayIncidents.filter((i) => i.title.toLowerCase().includes(query.toLowerCase())).map((i) => (
              <tr key={i.id} className="hover:bg-[var(--aws-surface-alt)]">
                <Td className="text-[var(--aws-info)] font-mono">{i.id}</Td>
                <Td>{i.title}</Td>
                <Td><SeverityBadge level={i.severity as any} /></Td>
                <Td>{i.status}</Td>
                <Td className="text-[var(--aws-text-muted)]">{i.assignee}</Td>
                <Td>{i.age}</Td>
                <Td className="text-right">
                  <button onClick={() => toast.show(`Opening ${i.id}`, "info")} className="text-[var(--aws-info)] inline-flex items-center gap-1 text-xs"><Eye className="size-3" />View</button>
                </Td>
              </tr>
            ))}
          </Table>
        )}

        {tab === "Vulnerabilities" && (
          <Table headers={["CVE", "Title", "Severity", "Affected Asset", "Patched"]}>
            {vulns.filter((v) => v.title.toLowerCase().includes(query.toLowerCase()) || v.id.toLowerCase().includes(query.toLowerCase())).map((v) => (
              <tr key={v.id} className="hover:bg-[var(--aws-surface-alt)]">
                <Td className="font-mono text-[var(--aws-info)]">{v.id}</Td>
                <Td>{v.title}</Td>
                <Td><SeverityBadge level={v.severity as any} /></Td>
                <Td className="text-[var(--aws-text-muted)]">{v.asset}</Td>
                <Td>{v.patched ? <span className="text-[var(--aws-success)] text-xs font-semibold">Yes</span> : <span className="text-[var(--aws-danger)] text-xs font-semibold">No</span>}</Td>
              </tr>
            ))}
          </Table>
        )}

        {tab === "Threat Feed" && (
          <div className="bg-white border border-[var(--aws-border)] rounded">
            {feed.map((f) => (
              <div key={f.text} className="px-4 py-3 border-b border-[var(--aws-border)] last:border-0 flex items-start gap-3">
                <ShieldAlert className="size-4 text-[var(--aws-danger)] mt-0.5 shrink-0" />
                <div className="flex-1">
                  <div className="text-xs text-[var(--aws-text-muted)]">{f.time} · {f.source}</div>
                  <div className="text-sm text-[var(--aws-navy)] mt-0.5">{f.text}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "Scan Results" && (
          <Table headers={["Run", "Repository", "Type", "Findings", "Status", "Duration"]}>
            {displayScans.filter((s) => s.repo.toLowerCase().includes(query.toLowerCase())).map((s) => (
              <tr key={s.id} className="hover:bg-[var(--aws-surface-alt)]">
                <Td className="font-mono text-[var(--aws-info)]">{s.id}</Td>
                <Td>{s.repo}</Td>
                <Td><span className="text-xs px-2 py-0.5 rounded-sm bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] border border-[var(--aws-blue)]/30 font-semibold">{s.type}</span></Td>
                <Td>{s.findings}</Td>
                <Td className={s.status === "Failed" ? "text-[var(--aws-danger)]" : "text-[var(--aws-success)]"}>{s.status}</Td>
                <Td>{s.duration}</Td>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </div>
  );
}

function Table({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-[var(--aws-border)] rounded overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
          <tr>{headers.map((h) => <th key={h} className="text-left font-semibold px-4 py-2.5">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-[var(--aws-border)]">{children}</tbody>
      </table>
    </div>
  );
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-2.5 align-middle ${className}`}>{children}</td>;
}