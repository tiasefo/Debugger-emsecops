import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { Download, BarChart3 } from "lucide-react";
import LineChart from "@/components/charts/LineChart";
import BarChart from "@/components/charts/BarChart";

const monthly = Array.from({ length: 12 }, (_, i) => ({
  x: ["J","F","M","A","M","J","J","A","S","O","N","D"][i],
  y: 80 + Math.round(Math.cos(i / 2) * 20 + i * 1.7),
}));
const byTeam = [
  { x: "Platform", y: 41 }, { x: "AppSec", y: 28 }, { x: "Data", y: 19 },
  { x: "Web", y: 33 }, { x: "Mobile", y: 12 }, { x: "Infra", y: 24 },
];

export default function ReportsPage() {
  const [ready, setReady] = useState(false);
  useEffect(() => { const id = requestAnimationFrame(() => setReady(true)); return () => cancelAnimationFrame(id); }, []);

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        description="Trends, executive summaries and audit-ready reports."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Reports" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Generating PDF…")}><Download className="size-3.5" />Export PDF</AwsButton>
            <AwsButton variant="primary" onClick={() => alert("Generating exec summary…")}><BarChart3 className="size-3.5" />Executive summary</AwsButton>
          </>
        }
      />
      <div className="p-6 grid grid-cols-12 gap-4">
        <Card title="Monthly findings (auto-resolved + manual)" className="col-span-12 lg:col-span-7">
          {ready ? <LineChart data={monthly} color="#1D8102" /> : <Skel />}
        </Card>
        <Card title="By team" className="col-span-12 lg:col-span-5">
          {ready ? <BarChart data={byTeam} color="#0972D3" /> : <Skel />}
        </Card>
        <Card title="Quarterly compliance attestation" className="col-span-12">
          <p className="text-sm text-[var(--aws-text-muted)]">Latest report: <strong className="text-[var(--aws-navy)]">Q2-2026</strong> · 142 controls evaluated · 137 passing · 5 with documented exceptions.</p>
          <ul className="text-sm mt-3 space-y-1.5 list-disc pl-5 text-[var(--aws-navy)]">
            <li>SOC 2 Type II evidence package — refreshed June 24</li>
            <li>ISO 27001 internal audit — completed June 18</li>
            <li>HIPAA security risk assessment — scheduled July 15</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
function Card({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white border border-[var(--aws-border)] rounded ${className}`}>
      <div className="px-4 py-3 border-b border-[var(--aws-border)] text-sm font-semibold text-[var(--aws-navy)]">{title}</div>
      <div className="p-4">{children}</div>
    </div>
  );
}
function Skel() { return <div className="h-[220px] w-full bg-[var(--aws-border)]/60 rounded animate-pulse" />; }