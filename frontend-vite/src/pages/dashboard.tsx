import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { useToast } from "@/components/common/Toast";
import { Activity, ShieldAlert, ClipboardCheck, Code2, RefreshCw, Download, TrendingUp, TrendingDown } from "lucide-react";
import LineChart from "@/components/charts/LineChart";
import BarChart from "@/components/charts/BarChart";
import DonutChart from "@/components/charts/DonutChart";
import { api } from "@/lib/api";

const trend = Array.from({ length: 12 }, (_, i) => ({
  x: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][i],
  y: 45 + Math.round(Math.sin(i / 1.7) * 12 + i * 1.4),
}));
const findingsByType = [
  { x: "SAST", y: 124 }, { x: "SCA", y: 86 }, { x: "IaC", y: 41 },
  { x: "Container", y: 67 }, { x: "Secrets", y: 12 }, { x: "DAST", y: 29 },
];
const severityDonut = [
  { label: "Critical", value: 8, color: "#D13212" },
  { label: "High", value: 23, color: "#FF6B00" },
  { label: "Medium", value: 47, color: "#FFB400" },
  { label: "Low", value: 62, color: "#1D8102" },
];

export default function DashboardPage() {
  const toast = useToast();
  const [ready, setReady] = useState(false);
  const [metrics, setMetrics] = useState<any>(null);

  useEffect(() => { const id = requestAnimationFrame(() => setReady(true)); return () => cancelAnimationFrame(id); }, []);

  useEffect(() => {
    api.metrics("default", "24h")
      .then((data: any) => { setMetrics(data.summary || data); })
      .catch(() => {});
  }, []);

  return (
    <div>
      <PageHeader
        title="Operations Dashboard"
        description="A real-time view across your security, compliance, code quality and infrastructure posture."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Dashboard" }]}
        actions={
          <>
            <AwsButton onClick={() => window.location.reload()}><RefreshCw className="size-3.5" />Refresh</AwsButton>
            <AwsButton variant="primary" onClick={() => toast.show("Exporting dashboard…", "info")}><Download className="size-3.5" />Export</AwsButton>
          </>
        }
      />
      <div className="p-6 grid grid-cols-12 gap-4">
        <Kpi title="Security Score" value={metrics ? `${metrics.securityScore}/100` : "—"} delta="+3.2%" up icon={<ShieldAlert className="size-5" />} color="#1D8102" />
        <Kpi title="Open Vulnerabilities" value={metrics ? String(metrics.activeAlerts) : "—"} delta="-12" up icon={<Activity className="size-5" />} color="#D13212" />
        <Kpi title="Compliance Coverage" value={metrics ? `${metrics.complianceScore}%` : "—"} delta="+1.1%" up icon={<ClipboardCheck className="size-5" />} color="#0972D3" />
        <Kpi title="Code Scans (24h)" value={metrics ? String(metrics.totalScans) : "—"} delta="+8.4%" up icon={<Code2 className="size-5" />} color="#FF9900" />

        <Card title="Findings trend (12 months)" className="col-span-12 lg:col-span-8">
          {ready ? <LineChart data={trend} color="#0972D3" /> : <ChartSkeleton />}
        </Card>
        <Card title="By severity" className="col-span-12 lg:col-span-4">
          <div className="flex items-center gap-4">
            {ready ? <DonutChart data={severityDonut} centerLabel="140" /> : <div className="size-44 rounded-full bg-[var(--aws-border)] animate-pulse" />}
            <ul className="flex-1 text-xs space-y-1.5">
              {severityDonut.map((s) => (
                <li key={s.label} className="flex items-center gap-2">
                  <span className="size-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
                  <span className="text-[var(--aws-navy)] font-medium flex-1">{s.label}</span>
                  <span className="text-[var(--aws-text-muted)]">{s.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card title="Findings by scan type" className="col-span-12 lg:col-span-8">
          {ready ? <BarChart data={findingsByType} color="#FF9900" /> : <ChartSkeleton />}
        </Card>
        <Card title="Recent activity" className="col-span-12 lg:col-span-4">
          <ul className="text-sm divide-y divide-[var(--aws-border)]">
            {[
              ["02:14 UTC", "SAST scan completed for sentinel-api"],
              ["01:52 UTC", "Incident SEC-1284 acknowledged by S. Gregory"],
              ["00:31 UTC", "ISO 27001 control A.12.6.1 reviewed"],
              ["Yesterday", "New IaC policy deployed to prod cluster"],
              ["Yesterday", "Compliance evidence uploaded by D. Fegans"],
            ].map(([t, e]) => (
              <li key={e} className="py-2 flex items-center gap-3">
                <span className="text-[11px] text-[var(--aws-text-muted)] w-20 shrink-0">{t}</span>
                <span className="text-[var(--aws-navy)]">{e}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function Kpi({ title, value, delta, up, icon, color }: { title: string; value: string; delta: string; up: boolean; icon: React.ReactNode; color: string }) {
  return (
    <div className="col-span-12 sm:col-span-6 lg:col-span-3 bg-white border border-[var(--aws-border)] rounded p-4">
      <div className="flex items-start justify-between">
        <div className="text-xs text-[var(--aws-text-muted)] uppercase tracking-wider">{title}</div>
        <span className="size-7 rounded flex items-center justify-center" style={{ backgroundColor: `${color}1A`, color }}>{icon}</span>
      </div>
      <div className="text-2xl font-semibold text-[var(--aws-navy)] mt-1">{value}</div>
      <div className={`text-xs mt-1 inline-flex items-center gap-1 ${up ? "text-[var(--aws-success)]" : "text-[var(--aws-danger)]"}`}>
        {up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />} {delta} vs last period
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
function ChartSkeleton() { return <div className="h-[220px] w-full bg-[var(--aws-border)]/60 rounded animate-pulse" />; }