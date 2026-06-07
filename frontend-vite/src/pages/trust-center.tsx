import PageHeader from "@/components/common/PageHeader";
import { ShieldCheck, Award, Download } from "lucide-react";
import { AwsButton } from "@/components/common/AwsButton";
import { useToast } from "@/components/common/Toast";

const frameworks = [
  { name: "SOC 2 Type II", status: "Certified", lastAudit: "Mar 2026", nextAudit: "Mar 2027", coverage: 96 },
  { name: "ISO 27001", status: "Certified", lastAudit: "Jan 2026", nextAudit: "Jan 2027", coverage: 94 },
  { name: "GDPR", status: "Compliant", lastAudit: "Ongoing", nextAudit: "Continuous", coverage: 98 },
  { name: "HIPAA", status: "BAA Ready", lastAudit: "Feb 2026", nextAudit: "Feb 2027", coverage: 89 },
  { name: "PCI DSS 4.0", status: "Gap Analysis", lastAudit: "Apr 2026", nextAudit: "Oct 2026", coverage: 82 },
  { name: "NIST 800-53", status: "On Track", lastAudit: "May 2026", nextAudit: "Nov 2026", coverage: 91 },
];

export default function TrustCenterPage() {
  const toast = useToast();
  return (
    <div>
      <PageHeader
        title="Trust Center"
        description="Security posture, compliance certifications and operational transparency."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Trust Center" }]}
      />
      <div className="p-6 max-w-5xl space-y-6">
        <div className="bg-white border border-[var(--aws-border)] rounded overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--aws-border)] text-sm font-semibold text-[var(--aws-navy)] flex items-center gap-2"><Award className="size-4" />Compliance Frameworks</div>
          <table className="w-full text-sm">
            <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
              <tr>
                <th className="text-left px-4 py-2.5 font-semibold">Framework</th>
                <th className="text-left px-4 py-2.5 font-semibold">Status</th>
                <th className="text-left px-4 py-2.5 font-semibold">Last Audit</th>
                <th className="text-left px-4 py-2.5 font-semibold">Next Audit</th>
                <th className="text-left px-4 py-2.5 font-semibold">Coverage</th>
                <th className="text-right px-4 py-2.5 font-semibold">Report</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--aws-border)]">
              {frameworks.map((f) => (
                <tr key={f.name} className="hover:bg-[var(--aws-surface-alt)]">
                  <td className="px-4 py-2.5 font-semibold text-[var(--aws-navy)]">{f.name}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={f.status} /></td>
                  <td className="px-4 py-2.5 text-xs">{f.lastAudit}</td>
                  <td className="px-4 py-2.5 text-xs">{f.nextAudit}</td>
                  <td className="px-4 py-2.5">
                    <div className="w-24 h-2 bg-[var(--aws-border)] rounded overflow-hidden">
                      <div className="h-full bg-[var(--aws-success)]" style={{ width: `${f.coverage}%` }} />
                    </div>
                    <div className="text-[10px] text-[var(--aws-text-muted)]">{f.coverage}%</div>
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <AwsButton onClick={() => toast.show(`Downloading report for ${f.name}…`, "info")}><Download className="size-3" /></AwsButton>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { title: "Security by Design", desc: "Every feature is threat-modeled before it ships. AWS Well-Architected Security Pillar and CIS benchmarks enforced." },
            { title: "Privacy First", desc: "Customer data is never used for model training. All PII is pseudonymized by default. GDPR Article 25 privacy-by-design." },
            { title: "Transparency", desc: "Public status page, published security whitepaper, and annual third-party penetration test reports shared under NDA." },
            { title: "Shared Responsibility", desc: "We secure the platform; you secure your configuration. Clear boundaries documented in our shared responsibility model." },
          ].map((p) => (
            <div key={p.title} className="bg-white border border-[var(--aws-border)] rounded p-4">
              <div className="flex items-center gap-2 text-[var(--aws-navy)] font-semibold mb-1"><ShieldCheck className="size-4 text-[var(--aws-orange)]" />{p.title}</div>
              <div className="text-xs text-[var(--aws-text-muted)] leading-relaxed">{p.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    Certified: "text-[var(--aws-success)] bg-[var(--aws-success)]/10",
    Compliant: "text-[var(--aws-success)] bg-[var(--aws-success)]/10",
    "BAA Ready": "text-[var(--aws-blue)] bg-[var(--aws-blue)]/10",
    "Gap Analysis": "text-[var(--aws-warning)] bg-[var(--aws-warning)]/10",
    "On Track": "text-[var(--aws-info)] bg-[var(--aws-info)]/10",
  };
  return <span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${map[status] || ""}`}>{status}</span>;
}
