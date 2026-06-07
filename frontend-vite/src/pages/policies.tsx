import { useState } from "react";
import { useToast } from "@/components/common/Toast";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { SeverityBadge } from "@/components/common/SeverityBadge";
import {
  Shield, Plus, FileCode2, Layers, Target, Ban, CheckCircle2, AlertTriangle, ChevronDown, Search,
} from "lucide-react";

type Effect = "Deny" | "Audit" | "Append" | "Modify" | "DeployIfNotExists";

const definitions: { id: string; name: string; category: string; effect: Effect; description: string; mode: "All"|"Indexed" }[] = [
  { id: "POL-001", name: "Require MFA on admin login",                category: "Identity",       effect: "Deny",              description: "Reject any admin sign-in attempt without a valid MFA assertion.", mode: "All" },
  { id: "POL-002", name: "Block public S3 buckets",                   category: "Infrastructure", effect: "Deny",              description: "Prevent creation of S3 buckets with public ACLs or bucket policies that grant public access.", mode: "All" },
  { id: "POL-003", name: "Enforce encryption at rest",                category: "Data",           effect: "Deny",              description: "Require AES-256 (or KMS-managed) encryption on all newly created storage resources.", mode: "All" },
  { id: "POL-004", name: "Tag resources with cost-center",            category: "Governance",     effect: "Append",            description: "Append the cost-center tag inherited from the resource group if missing.", mode: "Indexed" },
  { id: "POL-005", name: "Audit containers running as root",          category: "Containers",     effect: "Audit",             description: "Flag pods whose containers run with runAsNonRoot=false.", mode: "All" },
  { id: "POL-006", name: "Deploy log forwarder to new clusters",      category: "Observability",  effect: "DeployIfNotExists", description: "Automatically install the OTel collector and forwarder DaemonSet on new EKS clusters.", mode: "All" },
  { id: "POL-007", name: "Forbid use of deprecated cipher suites",    category: "Network",        effect: "Deny",              description: "Block TLS 1.0 / 1.1 and weak cipher suites at the ingress layer.", mode: "All" },
  { id: "POL-008", name: "Restrict regions to allowed list",          category: "Governance",     effect: "Deny",              description: "Only allow deployments in approved regions (us-west-2, eu-west-1, ap-southeast-1).", mode: "All" },
];

const initiatives = [
  { id: "INI-001", name: "SOC 2 Type II — Security Baseline", policies: 24, compliance: 96, owner: "GRC" },
  { id: "INI-002", name: "ISO 27001 — Access Control",        policies: 18, compliance: 92, owner: "GRC" },
  { id: "INI-003", name: "Cloud Foundation Hardening",        policies: 12, compliance: 88, owner: "Platform" },
  { id: "INI-004", name: "Container & K8s Security",          policies: 16, compliance: 81, owner: "AppSec" },
];

const assignments = [
  { id: "AS-001", scope: "Tenant: Production",  initiative: "SOC 2 Type II — Security Baseline", enforcement: "Enforce", compliance: 97, exemptions: 0 },
  { id: "AS-002", scope: "Tenant: Staging",     initiative: "Cloud Foundation Hardening",         enforcement: "Audit",   compliance: 84, exemptions: 2 },
  { id: "AS-003", scope: "Subscription: prod-aws-001", initiative: "Container & K8s Security",   enforcement: "Enforce", compliance: 79, exemptions: 1 },
  { id: "AS-004", scope: "Tenant: EU Region",   initiative: "ISO 27001 — Access Control",         enforcement: "Enforce", compliance: 94, exemptions: 0 },
];

const exemptions = [
  { id: "EX-001", policy: "POL-005 Audit containers running as root", scope: "ns: legacy-batch",  expires: "Aug 30, 2026", reason: "Vendor image dependency; migration in progress" },
  { id: "EX-002", policy: "POL-008 Restrict regions",                 scope: "subscription: data-archive-eu-central-1", expires: "Permanent", reason: "Long-term cold archive in eu-central-1 — approved by GRC" },
];

const effectStyles: Record<Effect, string> = {
  Deny:              "bg-[var(--aws-danger)]/10 text-[var(--aws-danger)] border-[var(--aws-danger)]/30",
  Audit:             "bg-[var(--aws-warning)]/10 text-[var(--aws-warning)] border-[var(--aws-warning)]/30",
  Append:            "bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] border-[var(--aws-blue)]/30",
  Modify:            "bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] border-[var(--aws-blue)]/30",
  DeployIfNotExists: "bg-[var(--aws-success)]/10 text-[var(--aws-success)] border-[var(--aws-success)]/30",
};

const tabs = ["Overview", "Definitions", "Initiatives", "Assignments", "Exemptions"] as const;

export default function PoliciesPage() {
  const toast = useToast();
  const [tab, setTab] = useState<(typeof tabs)[number]>("Overview");
  const [q, setQ] = useState("");
  const [editor, setEditor] = useState<string | null>(null);

  return (
    <div>
      <PageHeader
        title="Platform Policies"
        description="Govern your platform with deny / audit / append / modify policies, group them into initiatives and assign them at any scope."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Policies" }]}
        actions={
          <>
            <AwsButton onClick={() => toast.show("Import JSON coming soon", "info")}>Import JSON</AwsButton>
            <AwsButton variant="primary" onClick={() => setEditor("new-policy")}><Plus className="size-3.5" />New policy</AwsButton>
          </>
        }
      />

      <div className="bg-white border-b border-[var(--aws-border)] px-6">
        <div className="flex items-center gap-4 text-sm overflow-x-auto">
          {tabs.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-1 py-3 border-b-2 -mb-px whitespace-nowrap ${tab === t
                ? "border-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold"
                : "border-transparent text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 space-y-6">
        {tab === "Overview" && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <Kpi color="#1D8102" icon={<CheckCircle2 className="size-5" />} title="Compliant resources" value="14,308" sub="92% of 15,556 evaluated" />
              <Kpi color="#D13212" icon={<Ban className="size-5" />} title="Non-compliant" value="1,248" sub="↓ 8% from last week" />
              <Kpi color="#B7791F" icon={<AlertTriangle className="size-5" />} title="Active exemptions" value="3" sub="2 expire in next 30 days" />
              <Kpi color="#0972D3" icon={<Shield className="size-5" />} title="Policies enforced" value="46" sub="Across 4 initiatives" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="bg-white border border-[var(--aws-border)] rounded">
                <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]"><Layers className="size-4" />Top initiatives by coverage</div>
                <ul className="divide-y divide-[var(--aws-border)]">
                  {initiatives.map((i) => (
                    <li key={i.id} className="px-4 py-3 flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-[var(--aws-navy)] truncate">{i.name}</div>
                        <div className="text-xs text-[var(--aws-text-muted)]">{i.policies} policies · Owner: {i.owner}</div>
                      </div>
                      <div className="w-40">
                        <div className="h-2 bg-[var(--aws-border)] rounded overflow-hidden">
                          <div className="h-full bg-[var(--aws-success)]" style={{ width: `${i.compliance}%` }} />
                        </div>
                      </div>
                      <div className="w-12 text-right text-sm font-semibold text-[var(--aws-navy)]">{i.compliance}%</div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-white border border-[var(--aws-border)] rounded">
                <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]"><Target className="size-4" />Most violated policies</div>
                <ul className="divide-y divide-[var(--aws-border)]">
                  {[
                    { p: "POL-005 Audit containers running as root",   sev: "Medium", count: 247 },
                    { p: "POL-004 Tag resources with cost-center",     sev: "Low",    count: 198 },
                    { p: "POL-002 Block public S3 buckets",            sev: "High",   count: 36 },
                    { p: "POL-001 Require MFA on admin login",          sev: "Critical", count: 12 },
                  ].map((v) => (
                    <li key={v.p} className="px-4 py-3 flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-[var(--aws-navy)] truncate">{v.p}</div>
                        <div className="text-xs text-[var(--aws-text-muted)]"><SeverityBadge level={v.sev as any} /></div>
                      </div>
                      <div className="text-sm font-semibold text-[var(--aws-danger)]">{v.count}</div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}

        {tab === "Definitions" && (
          <>
            <div className="flex items-center gap-2 max-w-md">
              <div className="relative flex-1">
                <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search policies…" className="w-full bg-white border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm" />
              </div>
            </div>
            <div className="bg-white border border-[var(--aws-border)] rounded overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">ID</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Name</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Category</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Effect</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Mode</th>
                    <th />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {definitions.filter((d) => d.name.toLowerCase().includes(q.toLowerCase()) || d.id.toLowerCase().includes(q.toLowerCase())).map((d) => (
                    <tr key={d.id} className="hover:bg-[var(--aws-surface-alt)]">
                      <td className="px-4 py-2.5 font-mono text-[var(--aws-info)]">{d.id}</td>
                      <td className="px-4 py-2.5">
                        <div className="text-[var(--aws-navy)] font-semibold">{d.name}</div>
                        <div className="text-xs text-[var(--aws-text-muted)] mt-0.5 line-clamp-1">{d.description}</div>
                      </td>
                      <td className="px-4 py-2.5">{d.category}</td>
                      <td className="px-4 py-2.5">
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-sm border uppercase tracking-wider ${effectStyles[d.effect]}`}>{d.effect}</span>
                      </td>
                      <td className="px-4 py-2.5">{d.mode}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button onClick={() => setEditor(d.id)} className="text-xs text-[var(--aws-info)] inline-flex items-center gap-1"><FileCode2 className="size-3" />Edit JSON</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "Initiatives" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {initiatives.map((i) => (
              <div key={i.id} className="bg-white border border-[var(--aws-border)] rounded p-4">
                <div className="flex items-center gap-2 text-[var(--aws-navy)] font-semibold"><Layers className="size-4 text-[var(--aws-blue)]" />{i.name}</div>
                <div className="text-xs text-[var(--aws-text-muted)] mt-1">{i.policies} policies · Owner: {i.owner}</div>
                <div className="mt-3 h-2 bg-[var(--aws-border)] rounded overflow-hidden">
                  <div className="h-full bg-[var(--aws-success)]" style={{ width: `${i.compliance}%` }} />
                </div>
                <div className="text-xs mt-1 flex justify-between">
                  <span className="text-[var(--aws-text-muted)]">Compliance</span>
                  <span className="font-semibold text-[var(--aws-navy)]">{i.compliance}%</span>
                </div>
                <div className="flex justify-end mt-3">
                  <button onClick={() => toast.show(`Opening ${i.id}`, "info")} className="text-xs text-[var(--aws-info)] font-semibold inline-flex items-center gap-1">View definition <ChevronDown className="size-3 -rotate-90" /></button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "Assignments" && (
          <div className="bg-white border border-[var(--aws-border)] rounded overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-semibold">Scope</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Initiative</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Enforcement</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Compliance</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Exemptions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--aws-border)]">
                {assignments.map((a) => (
                  <tr key={a.id} className="hover:bg-[var(--aws-surface-alt)]">
                    <td className="px-4 py-2.5">{a.scope}</td>
                    <td className="px-4 py-2.5 text-[var(--aws-navy)] font-semibold">{a.initiative}</td>
                    <td className="px-4 py-2.5">
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-sm border uppercase tracking-wider ${a.enforcement === "Enforce" ? "bg-[var(--aws-danger)]/10 text-[var(--aws-danger)] border-[var(--aws-danger)]/30" : "bg-[var(--aws-warning)]/10 text-[var(--aws-warning)] border-[var(--aws-warning)]/30"}`}>{a.enforcement}</span>
                    </td>
                    <td className="px-4 py-2.5 w-56">
                      <div className="h-2 bg-[var(--aws-border)] rounded overflow-hidden"><div className="h-full bg-[var(--aws-success)]" style={{ width: `${a.compliance}%` }} /></div>
                      <div className="text-xs text-[var(--aws-text-muted)] mt-0.5">{a.compliance}%</div>
                    </td>
                    <td className="px-4 py-2.5">{a.exemptions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "Exemptions" && (
          <div className="space-y-2">
            {exemptions.map((e) => (
              <div key={e.id} className="bg-white border border-[var(--aws-border)] rounded p-4 flex items-start gap-3">
                <Ban className="size-4 text-[var(--aws-warning)] mt-0.5" />
                <div className="flex-1">
                  <div className="text-sm font-semibold text-[var(--aws-navy)]">{e.policy}</div>
                  <div className="text-xs text-[var(--aws-text-muted)] mt-0.5">Scope: <code>{e.scope}</code> · Expires {e.expires}</div>
                  <div className="text-sm mt-2 text-[var(--aws-navy)]"><strong>Reason:</strong> {e.reason}</div>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--aws-warning)] bg-[var(--aws-warning)]/10 px-2 py-0.5 rounded-sm self-start">Active</span>
              </div>
            ))}
            <div className="flex justify-end">
              <AwsButton variant="primary" onClick={() => toast.show("Exemption request coming soon", "info")}><Plus className="size-3.5" />Request exemption</AwsButton>
            </div>
          </div>
        )}
      </div>

      {editor && <PolicyEditor id={editor} onClose={() => setEditor(null)} />}
    </div>
  );
}

function Kpi({ title, value, sub, icon, color }: { title: string; value: string; sub: string; icon: React.ReactNode; color: string }) {
  return (
    <div className="bg-white border border-[var(--aws-border)] rounded p-4">
      <div className="flex items-start justify-between">
        <div className="text-xs text-[var(--aws-text-muted)] uppercase tracking-wider">{title}</div>
        <span className="size-7 rounded flex items-center justify-center" style={{ backgroundColor: `${color}1A`, color }}>{icon}</span>
      </div>
      <div className="text-2xl font-semibold text-[var(--aws-navy)] mt-1">{value}</div>
      <div className="text-xs text-[var(--aws-text-muted)] mt-1">{sub}</div>
    </div>
  );
}

function PolicyEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const toast = useToast();
  const def = definitions.find((d) => d.id === id);
  const sample = `{
  "policyId": "${def?.id ?? "POL-NEW"}",
  "displayName": "${def?.name ?? "New policy"}",
  "mode": "${def?.mode ?? "All"}",
  "policyRule": {
    "if": {
      "allOf": [
        { "field": "type", "equals": "AWS::S3::Bucket" },
        { "field": "AWS::S3::Bucket/publicAccessBlockConfiguration", "exists": "false" }
      ]
    },
    "then": { "effect": "${def?.effect ?? "Deny"}" }
  }
}`;
  return (
    <div className="fixed inset-0 z-[100] flex">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside className="ml-auto w-full max-w-2xl h-full bg-white relative z-[101] flex flex-col shadow-2xl">
        <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2">
          <FileCode2 className="size-4 text-[var(--aws-orange)]" />
          <div className="font-semibold text-[var(--aws-navy)]">{def?.name ?? "New policy"}</div>
          <span className="ml-auto text-xs text-[var(--aws-text-muted)]">{id}</span>
          <button onClick={onClose} className="ml-2 text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]">✕</button>
        </div>
        <div className="p-4 flex-1 overflow-auto">
          <textarea defaultValue={sample} className="w-full h-full font-mono text-[12.5px] leading-relaxed bg-[#0F172A] text-[#E5E7EB] p-3 rounded focus:outline-none" spellCheck={false} />
        </div>
        <div className="border-t border-[var(--aws-border)] p-3 flex gap-2 justify-end">
          <AwsButton onClick={() => toast.show("Validating…", "info")}>Validate</AwsButton>
          <AwsButton variant="primary" onClick={() => { toast.show("Policy saved", "success"); onClose(); }}>Save policy</AwsButton>
        </div>
      </aside>
    </div>
  );
}