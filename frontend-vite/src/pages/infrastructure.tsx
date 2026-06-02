import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { Cloud, Server, Database, Globe, Plus } from "lucide-react";

const assets = [
  { icon: <Server className="size-5" />,   name: "api-gateway-prod",  type: "EKS Cluster", region: "us-west-2", status: "Healthy" },
  { icon: <Server className="size-5" />,   name: "build-runner-prod", type: "EC2 ASG",     region: "us-west-2", status: "Healthy" },
  { icon: <Database className="size-5" />, name: "sentinel-pg-prod",  type: "RDS Postgres",region: "us-west-2", status: "Degraded" },
  { icon: <Database className="size-5" />, name: "sentinel-redis",    type: "ElastiCache", region: "us-west-2", status: "Healthy" },
  { icon: <Globe className="size-5" />,    name: "edge-cdn",          type: "CloudFront",  region: "global",    status: "Healthy" },
];

export default function InfrastructurePage() {
  return (
    <div>
      <PageHeader
        title="Infrastructure"
        description="Asset inventory across cloud accounts, regions and Kubernetes clusters."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Infrastructure" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Connecting cloud account…")}><Cloud className="size-3.5" />Connect account</AwsButton>
            <AwsButton variant="primary" onClick={() => alert("Adding asset…")}><Plus className="size-3.5" />Add asset</AwsButton>
          </>
        }
      />
      <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {assets.map((a) => (
          <div key={a.name} className="bg-white border border-[var(--aws-border)] rounded p-4">
            <div className="flex items-center gap-3">
              <span className="size-9 rounded bg-[var(--aws-navy)] text-white flex items-center justify-center">{a.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-[var(--aws-navy)] truncate">{a.name}</div>
                <div className="text-xs text-[var(--aws-text-muted)]">{a.type} · {a.region}</div>
              </div>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${a.status === "Healthy" ? "text-[var(--aws-success)] bg-[var(--aws-success)]/10" : "text-[var(--aws-warning)] bg-[var(--aws-warning)]/10"}`}>{a.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}