import { useEffect } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { useToast } from "@/components/common/Toast";
import { ClipboardCheck, Download, Plus, ShieldCheck, Award, Lock, FileText, Shield } from "lucide-react";
import { api } from "@/lib/api";

const frameworks = [
  { name: "SOC 2 Type II",   coverage: 96, status: "Audit-ready", icon: <Lock className="size-5" />, color: "#1D8102" },
  { name: "ISO 27001",       coverage: 94, status: "On track",    icon: <Award className="size-5" />, color: "#0972D3" },
  { name: "GDPR",            coverage: 98, status: "Compliant",   icon: <FileText className="size-5" />, color: "#1D8102" },
  { name: "HIPAA",           coverage: 89, status: "BAA Ready",   icon: <Shield className="size-5" />, color: "#B7791F" },
  { name: "PCI DSS 4.0",     coverage: 82, status: "Gap analysis",icon: <ShieldCheck className="size-5" />, color: "#B7791F" },
  { name: "NIST 800-53",     coverage: 91, status: "On track",    icon: <ShieldCheck className="size-5" />, color: "#0972D3" },
  { name: "CIS Benchmarks",  coverage: 97, status: "Compliant",   icon: <Award className="size-5" />, color: "#1D8102" },
  { name: "FedRAMP Moderate",coverage: 64, status: "In process",  icon: <Shield className="size-5" />, color: "#D13212" },
];

const controls = [
  { code: "A.9.2.1",  desc: "User registration and de-registration", framework: "ISO 27001", evidence: 42, status: "Passing" },
  { code: "CC6.1",    desc: "Logical access controls",               framework: "SOC 2",     evidence: 38, status: "Passing" },
  { code: "164.312(a)(1)", desc: "Access control standard",          framework: "HIPAA",     evidence: 22, status: "Passing" },
  { code: "8.3",      desc: "Multi-factor authentication",           framework: "PCI DSS",   evidence: 14, status: "Gap" },
  { code: "AC-17",    desc: "Remote access policies",                framework: "NIST",      evidence: 19, status: "Passing" },
];

export default function CompliancePage() {
  const toast = useToast();
  useEffect(() => {
    api.rules().then(() => {}).catch(() => {});
  }, []);

  return (
    <div>
      <PageHeader
        title="Compliance"
        description="Continuous mapping of controls, automatic evidence collection, and audit-ready reports across major frameworks."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Compliance" }]}
        actions={
          <>
            <AwsButton onClick={() => toast.show("Generating audit report…", "info")}><Download className="size-3.5" />Export</AwsButton>
            <AwsButton variant="primary" onClick={() => toast.show("Adding a new framework…", "info")}><Plus className="size-3.5" />Add framework</AwsButton>
          </>
        }
      />

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {frameworks.map((f) => (
            <div key={f.name} className="bg-white border border-[var(--aws-border)] rounded p-4">
              <div className="flex items-center gap-2 text-[var(--aws-navy)]">
                <span className="size-8 rounded flex items-center justify-center" style={{ backgroundColor: `${f.color}1A`, color: f.color }}>{f.icon}</span>
                <div className="font-semibold text-sm flex-1">{f.name}</div>
              </div>
              <div className="text-xs text-[var(--aws-text-muted)] mt-2">{f.status}</div>
              <div className="mt-2">
                <div className="h-2 rounded bg-[var(--aws-border)] overflow-hidden">
                  <div className="h-full rounded" style={{ width: `${f.coverage}%`, backgroundColor: f.color }} />
                </div>
                <div className="text-xs mt-1 flex justify-between">
                  <span className="text-[var(--aws-text-muted)]">Coverage</span>
                  <span className="font-semibold text-[var(--aws-navy)]">{f.coverage}%</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white border border-[var(--aws-border)] rounded">
          <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]">
            <ClipboardCheck className="size-4" /> Controls
          </div>
          <table className="w-full text-sm">
            <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
              <tr>
                <th className="text-left px-4 py-2.5 font-semibold">Code</th>
                <th className="text-left px-4 py-2.5 font-semibold">Description</th>
                <th className="text-left px-4 py-2.5 font-semibold">Framework</th>
                <th className="text-left px-4 py-2.5 font-semibold">Evidence</th>
                <th className="text-left px-4 py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--aws-border)]">
              {controls.map((c) => (
                <tr key={c.code} className="hover:bg-[var(--aws-surface-alt)]">
                  <td className="px-4 py-2.5 font-mono text-[var(--aws-info)]">{c.code}</td>
                  <td className="px-4 py-2.5">{c.desc}</td>
                  <td className="px-4 py-2.5">{c.framework}</td>
                  <td className="px-4 py-2.5">{c.evidence} items</td>
                  <td className="px-4 py-2.5">
                    {c.status === "Passing"
                      ? <span className="text-[var(--aws-success)] font-semibold text-xs">● Passing</span>
                      : <span className="text-[var(--aws-warning)] font-semibold text-xs">● Gap</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}