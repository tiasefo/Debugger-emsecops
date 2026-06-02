import PageHeader from "@/components/common/PageHeader";
import { Tag, Calendar } from "lucide-react";

const releases = [
  {
    version: "2.4.0",
    date: "Jun 1, 2026",
    tag: "latest",
    changes: [
      { type: "feature", text: "Added Platform Policies engine with Deny, Audit, Append, Modify and DeployIfNotExists effects." },
      { type: "feature", text: "New Process Flow visualizations for Developer, Security Engineer, Manager, IAM Admin and Compliance Officer roles." },
      { type: "feature", text: "Tenant-level subscription management with plan upgrades, seat allocation and invoice history." },
      { type: "improvement", text: "Knowledge Base architectural diagram redesigned with enterprise-style colored zones and card nodes." },
      { type: "improvement", text: "API Gateway latency reduced by 18% across all regions." },
      { type: "fix", text: "Fixed SCIM provisioning edge case where suspended users were incorrectly reactivated." },
    ],
  },
  {
    version: "2.3.2",
    date: "May 15, 2026",
    tag: "stable",
    changes: [
      { type: "feature", text: "Container image scanning now supports Trivy + Snyk dual-engine mode." },
      { type: "improvement", text: "Compliance framework coverage expanded to include FedRAMP Moderate controls." },
      { type: "fix", text: "Resolved race condition in observability batch ingest pipeline." },
    ],
  },
  {
    version: "2.3.0",
    date: "Apr 28, 2026",
    tag: "stable",
    changes: [
      { type: "feature", text: "Introduced AI-assisted auto-remediation for SAST findings." },
      { type: "feature", text: "New Trust Center page with live compliance certification status." },
      { type: "improvement", text: "Dashboard load time improved by 40% with lazy chart rendering." },
    ],
  },
  {
    version: "2.2.0",
    date: "Mar 10, 2026",
    tag: "stable",
    changes: [
      { type: "feature", text: "Multi-tenant audit log with cross-tenant impersonation tracking." },
      { type: "feature", text: "Slack and PagerDuty native notification channels." },
      { type: "improvement", text: "RBAC custom roles now configurable per tenant." },
    ],
  },
];

export default function ChangelogPage() {
  return (
    <div>
      <PageHeader
        title="Changelog"
        description="Release notes, feature announcements and platform improvements."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Changelog" }]}
      />
      <div className="p-6 max-w-4xl space-y-6">
        {releases.map((rel) => (
          <div key={rel.version} className="bg-white border border-[var(--aws-border)] rounded p-5">
            <div className="flex flex-wrap items-center gap-3 mb-4">
              <Tag className="size-4 text-[var(--aws-orange)]" />
              <h2 className="text-lg font-semibold text-[var(--aws-navy)]">v{rel.version}</h2>
              {rel.tag === "latest" && <span className="text-[10px] font-bold uppercase tracking-wider text-white bg-[var(--aws-orange)] px-2 py-0.5 rounded">Latest</span>}
              <span className="text-xs text-[var(--aws-text-muted)] flex items-center gap-1"><Calendar className="size-3" />{rel.date}</span>
            </div>
            <ul className="space-y-2">
              {rel.changes.map((c, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <ChangeBadge type={c.type} />
                  <span className="text-[var(--aws-navy)]">{c.text}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

function ChangeBadge({ type }: { type: string }) {
  const map: Record<string, { label: string; color: string }> = {
    feature: { label: "New", color: "bg-[var(--aws-success)]/10 text-[var(--aws-success)]" },
    improvement: { label: "Improved", color: "bg-[var(--aws-blue)]/10 text-[var(--aws-blue)]" },
    fix: { label: "Fixed", color: "bg-[var(--aws-danger)]/10 text-[var(--aws-danger)]" },
  };
  const m = map[type] || { label: type, color: "bg-[var(--aws-surface-alt)] text-[var(--aws-text-muted)]" };
  return <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0 mt-0.5 ${m.color}`}>{m.label}</span>;
}
