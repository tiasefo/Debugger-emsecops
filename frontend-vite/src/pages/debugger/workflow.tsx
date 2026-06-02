import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { GitBranch, Search, ExternalLink, Wrench, AlertTriangle, BookOpen, Layers, Shield, Activity, Bell, ClipboardCheck, Database, Server } from "lucide-react";

const openSourceMap = [
  {
    feature: "Security Scanning (SAST / SCA / IaC)",
    engines: [
      { name: "Semgrep", repo: "https://github.com/returntocorp/semver", role: "SAST engine", version: "v1.64.0", license: "LGPL-2.1", maintenance: "Update rules weekly. Monitor OOM on large repos." },
      { name: "Trivy", repo: "https://github.com/aquasecurity/trivy", role: "Container / IaC scanner", version: "v0.48.0", license: "Apache-2.0", maintenance: "Sync vulnerability DB daily. Check image pull limits." },
      { name: "Bandit", repo: "https://github.com/PyCQA/bandit", role: "Python security linter", version: "v1.7.7", license: "Apache-2.0", maintenance: "Update Python AST rules quarterly." },
      { name: "OWASP Dependency-Check", repo: "https://github.com/jeremylong/DependencyCheck", role: "SCA / dependency vuln", version: "v9.0.0", license: "Apache-2.0", maintenance: "Download NVD feeds weekly. Purge old data monthly." },
    ],
    icon: Shield,
    troubleshooting: [
      "Scanner pod OOM → increase memory limit in K8s HPA",
      "No findings after scan → check SBOM upload succeeded, verify rule set loaded",
      "False positives flood → tune severity threshold in Rules Engine",
      "Slow scans → shard by repo size, use incremental scanning",
    ],
  },
  {
    feature: "Compliance & Policy Engine",
    engines: [
      { name: "Open Policy Agent (OPA)", repo: "https://github.com/open-policy-agent/opa", role: "Policy evaluation engine", version: "v0.60.0", license: "Apache-2.0", maintenance: "Recompile Rego bundles on policy change. Monitor evaluation latency." },
      { name: "Kyverno", repo: "https://github.com/kyverno/kyverno", role: "K8s policy controller", version: "v1.11.0", license: "Apache-2.0", maintenance: "Watch for webhook certificate expiry. Test policies in staging first." },
      { name: "Falco", repo: "https://github.com/falcosecurity/falco", role: "Runtime threat detection", version: "v0.37.0", license: "Apache-2.0", maintenance: "Update rules weekly. Tune false-positive rate per workload." },
    ],
    icon: ClipboardCheck,
    troubleshooting: [
      "Policy not enforced → verify OPA sidecar is injected, check bundle download URL",
      "Compliance drift → re-run full assessment, check evidence collection cronjob",
      "Framework version mismatch → update control mappings after framework release",
      "Evidence schema errors → validate against latest JSON schema before upload",
    ],
  },
  {
    feature: "Observability & Telemetry",
    engines: [
      { name: "OpenTelemetry Collector", repo: "https://github.com/open-telemetry/opentelemetry-collector", role: "OTel ingestion & forwarding", version: "v0.91.0", license: "Apache-2.0", maintenance: "Check receivers config on upgrade. Monitor backpressure." },
      { name: "VictoriaMetrics", repo: "https://github.com/VictoriaMetrics/VictoriaMetrics", role: "Metrics storage (Prometheus-compatible)", version: "v1.96.0", license: "Apache-2.0", maintenance: "Compact old data. Watch disk usage. Set retention policy." },
      { name: "Grafana Loki", repo: "https://github.com/grafana/loki", role: "Log aggregation", version: "v2.9.0", license: "AGPL-3.0", maintenance: "Balance ingesters. Check index table growth in object store." },
      { name: "Grafana Tempo", repo: "https://github.com/grafana/tempo", role: "Distributed tracing", version: "v2.3.0", license: "AGPL-3.0", maintenance: "Tune block retention. Monitor compactor memory." },
      { name: "Grafana", repo: "https://github.com/grafana/grafana", role: "Visualization dashboards", version: "v10.2.0", license: "AGPL-3.0", maintenance: "Update plugins. Backup dashboards JSON." },
    ],
    icon: Activity,
    troubleshooting: [
      "No metrics in Grafana → verify Prom scrape config, check OTel collector receivers",
      "Log search timeout → check Loki index table size, increase query parallelism",
      "Trace gaps → verify sampling rate, check Tempo ingester health",
      "High cardinality alerts → drop high-card labels, use recording rules",
    ],
  },
  {
    feature: "Incident Response & Notification",
    engines: [
      { name: "Temporal", repo: "https://github.com/temporalio/temporal", role: "Workflow orchestration", version: "v1.22.0", license: "MIT", maintenance: "Monitor persistence connections. Run visibility reindex after schema change." },
      { name: "NATS", repo: "https://github.com/nats-io/nats-server", role: "Event bus / pub-sub", version: "v2.10.0", license: "Apache-2.0", maintenance: "Monitor JetStream disk usage. Cluster size for HA." },
      { name: "Redis", repo: "https://github.com/redis/redis", role: "Cache, sessions, counters", version: "v7.2.0", license: "BSD-3", maintenance: "Watch memory usage. Enable AOF persistence. Plan failover tests." },
    ],
    icon: Bell,
    troubleshooting: [
      "Pager not firing → check Temporal workflow status, verify webhook URL from cluster",
      "Notification delays → check NATS JetStream consumer lag, verify notifier rate limits",
      "Duplicate alerts → enable idempotency key in notifier, check Temporal dedup config",
      "Slack delivery failure → rotate Slack app token, verify channel permissions",
    ],
  },
  {
    feature: "Data Layer",
    engines: [
      { name: "PostgreSQL", repo: "https://github.com/postgres/postgres", role: "Primary relational store", version: "v16.0", license: "PostgreSQL", maintenance: "Vacuum analyze weekly. Monitor replication lag. Rotate WAL archives." },
      { name: "Elasticsearch", repo: "https://github.com/elastic/elasticsearch", role: "Search & log indexing", version: "v8.11.0", license: "SSPL / Elastic", maintenance: "Watch shard allocation. Run ILM rollover. Check JVM heap." },
      { name: "MinIO", repo: "https://github.com/minio/minio", role: "S3-compatible object store", version: "v2024.1.0", license: "AGPL-3.0", maintenance: "Monitor drive health. Run healing if disk replaced. Check bucket policies." },
    ],
    icon: Database,
    troubleshooting: [
      "Dashboard slow → check PG replica lag, verify Redis cache hit ratio >90%",
      "Disk watermark alerts → expand ES cluster, adjust ILM warm phase",
      "S3 upload failures → verify MinIO endpoint health, check IAM policy for bucket",
      "Replication lag → check network latency, tune wal_keep_size, verify slot health",
    ],
  },
  {
    feature: "Infrastructure & Orchestration",
    engines: [
      { name: "Kubernetes", repo: "https://github.com/kubernetes/kubernetes", role: "Container orchestration", version: "v1.29.0", license: "Apache-2.0", maintenance: "Patch CVEs quarterly. Review RBAC. Rotate kubeconfig certs." },
      { name: "Istio", repo: "https://github.com/istio/istio", role: "Service mesh / mTLS", version: "v1.20.0", license: "Apache-2.0", maintenance: "Check sidecar injection. Monitor control plane memory." },
      { name: "Cert-Manager", repo: "https://github.com/cert-manager/cert-manager", role: "TLS certificate automation", version: "v1.13.0", license: "Apache-2.0", maintenance: "Watch certificate expiry. Verify DNS-01 solver config." },
    ],
    icon: Server,
    troubleshooting: [
      "Pod stuck terminating → check finalizers, force delete if safe",
      "mTLS handshake failure → verify Istio sidecar injection, check certificate validity",
      "Certificate expiry → trigger cert-manager renewal, verify ACME rate limits",
      "Node not ready → check CNI plugin, verify kubelet health, drain if hardware issue",
    ],
  },
];

export default function PlatformWorkflowPage() {
  const [search, setSearch] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const toggle = (id: string) => {
    const s = new Set(expanded);
    if (s.has(id)) s.delete(id); else s.add(id);
    setExpanded(s);
  };

  const filtered = openSourceMap.filter((g) =>
    (g.feature + g.engines.map((e) => e.name).join(" ")).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader title="Platform Workflow" description="Every feature mapped to its open-source engine, with troubleshooting guides and maintenance runbooks."
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Platform Workflow" }]} />

      <div className="p-6 space-y-6">
        <div className="bg-[var(--aws-blue)]/5 border border-[var(--aws-blue)]/20 rounded p-4 flex items-start gap-3">
          <BookOpen className="size-5 text-[var(--aws-blue)] shrink-0 mt-0.5" />
          <div className="text-sm">
            <div className="font-semibold text-[var(--aws-navy)]">Technical Knowledge Base</div>
            <div className="text-[var(--aws-text-muted)] mt-0.5">This page is the primary reference for DevOps and platform engineers. It maps every customer-facing feature to the whitelabeled open-source components that power it, including git repos, update cadence, and common failure modes.</div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative flex-1 max-w-md">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search features, engines, or repos..."
              className="w-full border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
          </div>
        </div>

        <div className="space-y-4">
          {filtered.map((group) => {
            const isOpen = expanded.has(group.feature);
            const Icon = group.icon;
            return (
              <div key={group.feature} className="bg-white border border-[var(--aws-border)] rounded overflow-hidden">
                <button onClick={() => toggle(group.feature)} className="w-full flex items-center gap-3 px-4 py-3 hover:bg-[var(--aws-surface-alt)] text-left">
                  <Icon className="size-5 text-[var(--aws-blue)] shrink-0" />
                  <div className="flex-1">
                    <div className="font-semibold text-sm text-[var(--aws-navy)]">{group.feature}</div>
                    <div className="text-xs text-[var(--aws-text-muted)]">{group.engines.length} engine{group.engines.length > 1 ? "s" : ""} · {group.engines.map((e) => e.name).join(", ")}</div>
                  </div>
                  <Layers className="size-4 text-[var(--aws-text-muted)]" />
                </button>

                {isOpen && (
                  <div className="border-t border-[var(--aws-border)]">
                    {/* Engines table */}
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                          <tr><th className="text-left font-semibold px-4 py-2">Engine</th><th className="text-left font-semibold px-4 py-2">Role</th><th className="text-left font-semibold px-4 py-2">Version</th><th className="text-left font-semibold px-4 py-2">License</th><th className="text-left font-semibold px-4 py-2">Repo</th></tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--aws-border)]">
                          {group.engines.map((e) => (
                            <tr key={e.name} className="hover:bg-[var(--aws-surface-alt)]">
                              <td className="px-4 py-2 font-medium text-[var(--aws-navy)]">{e.name}</td>
                              <td className="px-4 py-2 text-xs">{e.role}</td>
                              <td className="px-4 py-2 font-mono text-xs">{e.version}</td>
                              <td className="px-4 py-2 text-xs">{e.license}</td>
                              <td className="px-4 py-2">
                                <a href={e.repo} target="_blank" rel="noreferrer" className="text-[var(--aws-info)] text-xs inline-flex items-center gap-1 hover:underline">
                                  <GitBranch className="size-3" /> GitHub <ExternalLink className="size-3" />
                                </a>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Maintenance notes */}
                    <div className="px-4 py-3 bg-[var(--aws-surface-alt)]/50 border-t border-[var(--aws-border)]">
                      <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)] mb-1 font-bold">Maintenance Runbook</div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {group.engines.map((e) => (
                          <div key={e.name} className="text-xs text-[var(--aws-navy)] bg-white border border-[var(--aws-border)] rounded p-2">
                            <span className="font-semibold">{e.name}:</span> {e.maintenance}
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Troubleshooting */}
                    <div className="px-4 py-3 border-t border-[var(--aws-border)]">
                      <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)] mb-2 font-bold flex items-center gap-1">
                        <Wrench className="size-3" /> Troubleshooting Matrix
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {group.troubleshooting.map((t, i) => (
                          <div key={i} className="flex items-start gap-2 text-xs bg-[var(--aws-warning)]/5 border border-[var(--aws-warning)]/20 rounded p-2">
                            <AlertTriangle className="size-3 text-[var(--aws-warning)] shrink-0 mt-0.5" />
                            <span className="text-[var(--aws-navy)]">{t}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
