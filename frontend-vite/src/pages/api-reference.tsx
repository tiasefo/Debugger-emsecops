import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { Copy, Check, Terminal } from "lucide-react";

const BASE_URL = "https://api.sentinel.devsecops.io/v1";

const endpoints = [
  { method: "POST", path: "/auth/login", auth: false, desc: "Authenticate and receive a JWT token.", body: `{ "email": "user@company.com", "password": "***" }` },
  { method: "POST", path: "/auth/register", auth: false, desc: "Register a new tenant user.", body: `{ "email": "...", "name": "...", "role": "developer", "projectId": "t-prod" }` },
  { method: "GET", path: "/users", auth: true, desc: "List users scoped to a tenant.", query: "?projectId=t-prod&role=admin" },
  { method: "POST", path: "/users", auth: true, desc: "Create a new user.", body: `{ "email": "...", "name": "...", "role": "developer" }` },
  { method: "GET", path: "/tenants", auth: true, desc: "List all tenants." },
  { method: "POST", path: "/tenants", auth: true, desc: "Provision a new tenant.", body: `{ "name": "...", "plan": "Business", "region": "us-west-2", "seats": 50 }` },
  { method: "GET", path: "/incidents", auth: true, desc: "List security incidents.", query: "?projectId=t-prod&status=open&limit=100" },
  { method: "POST", path: "/incidents", auth: true, desc: "Create an incident.", body: `{ "title": "...", "severity": "high", "description": "...", "projectId": "t-prod" }` },
  { method: "GET", path: "/scans", auth: true, desc: "List code / container scans.", query: "?projectId=t-prod&status=completed" },
  { method: "POST", path: "/scans", auth: true, desc: "Trigger a new scan.", body: `{ "name": "Frontend Scan", "projectId": "t-prod", "type": "SAST" }` },
  { method: "GET", path: "/rules", auth: true, desc: "List compliance rules.", query: "?projectId=t-prod" },
  { method: "GET", path: "/metrics/{projectId}", auth: true, desc: "Retrieve observability metrics.", query: "?timeRange=24h" },
  { method: "GET", path: "/logs/{projectId}", auth: true, desc: "Query system logs.", query: "?query=error&timeRange=1h" },
  { method: "GET", path: "/api-keys", auth: true, desc: "List API keys per tenant." },
  { method: "POST", path: "/api-keys", auth: true, desc: "Generate a new API key.", body: `{ "name": "CI Ingest", "projectId": "t-prod" }` },
];

export default function ApiReferencePage() {
  const [copied, setCopied] = useState<string | null>(null);

  const copy = (text: string) => {
    navigator.clipboard?.writeText(text);
    setCopied(text);
    setTimeout(() => setCopied(null), 1500);
  };

  return (
    <div>
      <PageHeader
        title="API Reference"
        description="RESTful endpoints for tenants, users, incidents, scans, observability and platform governance."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "API Reference" }]}
        actions={
          <AwsButton onClick={() => window.open("https://morrisoncorporation.com/docs/api", "_blank")}>OpenAPI Spec ↗</AwsButton>
        }
      />
      <div className="p-6 space-y-6">
        <div className="bg-white border border-[var(--aws-border)] rounded p-4 flex flex-wrap gap-4 items-center">
          <div className="flex-1 min-w-[260px]">
            <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">Base URL</div>
            <code className="text-sm text-[var(--aws-navy)] font-mono">{BASE_URL}</code>
          </div>
          <div className="flex-1 min-w-[260px]">
            <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">Authentication</div>
            <div className="text-sm text-[var(--aws-navy)]">Bearer token in <code className="font-mono">Authorization</code> header</div>
          </div>
          <div className="flex-1 min-w-[260px]">
            <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">Rate limit</div>
            <div className="text-sm text-[var(--aws-navy)]">1,000 requests / minute per API key</div>
          </div>
        </div>

        <div className="bg-white border border-[var(--aws-border)] rounded overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]">
            <Terminal className="size-4" />Endpoints
          </div>
          <div className="divide-y divide-[var(--aws-border)]">
            {endpoints.map((ep) => (
              <div key={ep.path + ep.method} className="p-4 hover:bg-[var(--aws-surface-alt)]">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <MethodBadge method={ep.method} />
                  <code className="text-sm font-mono text-[var(--aws-info)]">{ep.path}</code>
                  {ep.auth && <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--aws-warning)] bg-[var(--aws-warning)]/10 px-1.5 py-0.5 rounded">Auth required</span>}
                </div>
                <div className="text-sm text-[var(--aws-text-muted)]">{ep.desc}</div>
                {ep.query && <div className="text-xs font-mono text-[var(--aws-navy)] mt-1">Query: {ep.query}</div>}
                {ep.body && (
                  <div className="mt-2 relative">
                    <pre className="bg-[#0F172A] text-[#E5E7EB] text-xs p-3 rounded overflow-x-auto font-mono">{ep.body}</pre>
                    <button onClick={() => copy(ep.body)} className="absolute top-2 right-2 text-white/60 hover:text-white">
                      {copied === ep.body ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MethodBadge({ method }: { method: string }) {
  const colors: Record<string, string> = {
    GET: "bg-[var(--aws-success)]/10 text-[var(--aws-success)]",
    POST: "bg-[var(--aws-blue)]/10 text-[var(--aws-blue)]",
    PUT: "bg-[var(--aws-warning)]/10 text-[var(--aws-warning)]",
    PATCH: "bg-[var(--aws-warning)]/10 text-[var(--aws-warning)]",
    DELETE: "bg-[var(--aws-danger)]/10 text-[var(--aws-danger)]",
  };
  return (
    <span className={`text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded ${colors[method] || ""}`}>{method}</span>
  );
}
