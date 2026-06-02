import { useEffect, useMemo, useRef, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import {
  Workflow, Play, Pause, RotateCcw, ChevronLeft, ChevronRight,
  Globe, Database, Cloud, Shield, ShieldAlert, ClipboardCheck,
  Bot, GitBranch, Mail, Activity, Eye, KeyRound, MessageCircle,
  Filter, Boxes, Cpu, Bell, Container, FileSearch, Network, Webhook, X,
} from "lucide-react";

// ---------- Domain model -----------------------------------------------------

type LayerId = "frontend" | "gateway" | "services" | "data" | "external" | "infra";
type Node = {
  id: string;
  label: string;
  sub?: string;
  icon: React.ComponentType<any>;
  layer: LayerId;
  stack: string;
  responsibilities: string[];
  capabilities: string[];
  metrics: { label: string; value: string }[];
  goto?: string;
};

const layers: { id: LayerId; title: string; tint: string }[] = [
  { id: "frontend", title: "Frontend",        tint: "#0972D3" },
  { id: "gateway",  title: "API Gateway",     tint: "#FF9900" },
  { id: "services", title: "Microservices",   tint: "#146EB4" },
  { id: "data",     title: "Data & Storage",  tint: "#1D8102" },
  { id: "external", title: "External",        tint: "#B7791F" },
  { id: "infra",    title: "Infra",           tint: "#5F6B7A" },
];

const nodes: Node[] = [
  // Frontend
  { id: "web",     label: "Web App",       sub: "Next.js / React", icon: Globe,        layer: "frontend",
    stack: "Next.js · React · Tailwind", responsibilities: ["Renders the tenant console UI", "Hydrates with API responses", "Wires React Router routes"],
    capabilities: ["Lazy-loaded routes", "Real-time dashboards", "Shadcn UI"], metrics: [{label:"p99 TTI",value:"1.6s"},{label:"Bundle",value:"310 KB"}],
    goto: "/dashboard" },
  { id: "mobile",  label: "Mobile App",    sub: "React Native",    icon: Cpu,          layer: "frontend",
    stack: "React Native · Hermes", responsibilities: ["Push notifications", "On-the-go incident response"], capabilities: ["Biometric login","Offline cache"],
    metrics: [{label:"Crash-free",value:"99.94%"}] },
  { id: "admin",   label: "Sentinel",      sub: "Operator console", icon: Eye,         layer: "frontend",
    stack: "React · Internal-only chrome", responsibilities: ["Cross-tenant operator view", "Feature flags & quotas"],
    capabilities: ["Impersonation","Banner broadcast","Audit replay"], metrics: [{label:"Sessions /d",value:"34"}], goto: "/debugger" },
  { id: "bot",     label: "AI Chatbot",    sub: "Floating",         icon: MessageCircle, layer: "frontend",
    stack: "React · Ollama WS", responsibilities: ["Context-aware Q&A", "Streamed responses"], capabilities: ["Draggable","Resizable","Page-aware"],
    metrics: [{label:"Tokens/s",value:"42"}] },

  // Gateway
  { id: "gateway", label: "API Gateway",   sub: "Kong / Envoy",     icon: Network,      layer: "gateway",
    stack: "Envoy · Kong", responsibilities: ["AuthN + AuthZ", "Rate limiting", "Routing"],
    capabilities: ["mTLS","WAF","Quotas per plan"], metrics: [{label:"RPS",value:"12.4k"},{label:"p99",value:"84ms"}] },

  // Services
  { id: "security", label: "Security Analyzer", sub: "Threat & vuln", icon: ShieldAlert, layer: "services",
    stack: "Go · Kafka consumers", responsibilities: ["Threat intel ingestion","Vulnerability correlation","Incident lifecycle"],
    capabilities: ["KEV feed sync","CVE → asset map","SLA tracking"], metrics: [{label:"Open incidents",value:"7"}], goto: "/security" },
  { id: "compliance", label: "Compliance Manager", sub: "Frameworks", icon: ClipboardCheck, layer: "services",
    stack: "Node · Temporal", responsibilities: ["Control mapping","Evidence collection","Audit-ready reports"],
    capabilities: ["SOC 2","ISO 27001","HIPAA","PCI DSS"], metrics: [{label:"Coverage",value:"94%"}], goto: "/compliance" },
  { id: "analysis", label: "Analysis Engine", sub: "SAST/SCA/IaC", icon: FileSearch, layer: "services",
    stack: "Rust workers", responsibilities: ["Static / IaC / container scans","Findings normalization"],
    capabilities: ["Parallel sharding","SBOM gen","Dependency graph"], metrics: [{label:"Scans/d",value:"3,182"}], goto: "/analysis" },
  { id: "incident", label: "Incident Response", sub: "Playbooks", icon: Bell, layer: "services",
    stack: "Temporal workflows", responsibilities: ["Playbook execution","Pager escalation","Post-mortems"],
    capabilities: ["PagerDuty","Slack","Status pages"], metrics: [{label:"MTTR",value:"38 min"}] },
  { id: "rules",    label: "Rules Engine",    sub: "Correlation", icon: Shield, layer: "services",
    stack: "Flink · CEL", responsibilities: ["Custom rule evaluation","ML-aided correlation","Event enrichment"],
    capabilities: ["Streaming joins","ML scoring"], metrics: [{label:"Events/s",value:"58k"}] },
  { id: "notifier", label: "Notifier",        sub: "Multi-channel", icon: Mail, layer: "services",
    stack: "Node · BullMQ", responsibilities: ["Email / Slack / SMS","Templates","Throttling"],
    capabilities: ["Per-tenant DKIM","Deduping"], metrics: [{label:"Sent/d",value:"21k"}] },
  { id: "observ",   label: "Observability",   sub: "OTel collector", icon: Activity, layer: "services",
    stack: "OpenTelemetry", responsibilities: ["Metrics/logs/traces collection","Forwarding to backends"],
    capabilities: ["Tail-sampling","Resource detection"], metrics: [{label:"Spans/s",value:"94k"}] },

  // Data
  { id: "pg",       label: "PostgreSQL",      sub: "Primary",        icon: Database, layer: "data",
    stack: "PostgreSQL 16", responsibilities: ["Tenants/users/findings","Row-level isolation","PITR"],
    capabilities: ["Logical replication","BYOK KMS"], metrics: [{label:"Storage",value:"4.1 TB"}] },
  { id: "redis",    label: "Redis",           sub: "Cache/Sessions", icon: Boxes,    layer: "data",
    stack: "Redis 7 cluster", responsibilities: ["Sessions","API cache","Realtime counters"], capabilities: ["Cluster mode","TLS"], metrics: [{label:"Hit ratio",value:"96%"}] },
  { id: "es",       label: "Elasticsearch",   sub: "Logs/Search",    icon: FileSearch, layer: "data",
    stack: "Elasticsearch 8", responsibilities: ["Log storage","Full-text search","Aggregations"], capabilities: ["ILM","Cold tier"], metrics: [{label:"Index size",value:"18 TB"}] },
  { id: "s3",       label: "Object Storage",  sub: "S3-compatible",  icon: Cloud,    layer: "data",
    stack: "AWS S3 + KMS", responsibilities: ["Evidence files","SBOMs","Reports"], capabilities: ["Versioning","Object Lock"], metrics: [{label:"Objects",value:"112M"}] },

  // External
  { id: "ollama",   label: "Ollama AI",       sub: "Chatbot model",  icon: Bot,       layer: "external",
    stack: "Ollama", responsibilities: ["LLM hosting","Streaming"], capabilities: ["Multi-model","On-prem"], metrics: [{label:"Avg latency",value:"230 ms"}] },
  { id: "glpi",     label: "GLPI",            sub: "Ticketing",       icon: Webhook,  layer: "external",
    stack: "GLPI", responsibilities: ["Ticket sync","Bi-directional updates"], capabilities: ["Webhooks","Field mapping"], metrics: [{label:"Synced",value:"99.7%"}] },
  { id: "git",      label: "Git / CI/CD",     sub: "GitHub / GitLab", icon: GitBranch, layer: "external",
    stack: "GitHub Actions · GitLab CI", responsibilities: ["Scan triggers","SBOM ingestion"], capabilities: ["OIDC","Status checks"], metrics: [{label:"Repos",value:"312"}] },
  { id: "cloud",    label: "Cloud Providers", sub: "AWS / Azure / GCP", icon: Cloud,   layer: "external",
    stack: "AWS · Azure · GCP", responsibilities: ["Asset discovery","Policy evaluation"], capabilities: ["Cross-account roles","SCPs"], metrics: [{label:"Accounts",value:"58"}] },

  // Infra
  { id: "k8s",      label: "Kubernetes",      sub: "EKS / AKS / GKE", icon: Container, layer: "infra",
    stack: "EKS · Istio", responsibilities: ["Workload orchestration","mTLS mesh","Autoscaling"], capabilities: ["HPA","KEDA"], metrics: [{label:"Pods",value:"942"}] },
  { id: "prom",     label: "Prometheus",      sub: "Metrics",         icon: Activity,  layer: "infra",
    stack: "Prometheus + Thanos", responsibilities: ["Scrape metrics","Long-term storage"], capabilities: ["Federation","Downsampling"], metrics: [{label:"Series",value:"9.8M"}] },
  { id: "grafana",  label: "Grafana",         sub: "Dashboards",      icon: Eye,       layer: "infra",
    stack: "Grafana", responsibilities: ["Dashboards","Alerting"], capabilities: ["Unified data sources"], metrics: [{label:"Dashboards",value:"127"}] },
  { id: "jaeger",   label: "Jaeger",          sub: "Traces",          icon: Activity,  layer: "infra",
    stack: "Jaeger", responsibilities: ["Distributed tracing","Span storage"], capabilities: ["Adaptive sampling"], metrics: [{label:"Spans/d",value:"4.2B"}] },
];

// ---------- Flows ------------------------------------------------------------

type Flow = { id: string; name: string; description: string; icon: React.ComponentType<any>; color: string;
  steps: { node: string; title: string; description: string }[] };

const flows: Flow[] = [
  { id: "scan", name: "Security Scan", icon: ShieldAlert, color: "#D13212",
    description: "End-to-end path of a code-scan request, from UI to findings displayed back.",
    steps: [
      { node: "web",      title: "User triggers scan",     description: "Operator hits 'Run scan' in the Code Analysis page." },
      { node: "gateway",  title: "Gateway authorizes",     description: "Envoy validates JWT, applies rate limits and forwards." },
      { node: "security", title: "Security Analyzer routes",description: "Security Analyzer enqueues a job for the requested scan type." },
      { node: "analysis", title: "Analysis Engine runs",    description: "Workers run SAST/SCA/IaC/container scans in parallel." },
      { node: "rules",    title: "Rules Engine correlates", description: "Findings are correlated, deduped and severity-scored." },
      { node: "pg",       title: "Findings persisted",      description: "Normalized findings are written to PostgreSQL." },
      { node: "notifier", title: "Notifier alerts",         description: "If thresholds exceeded, alerts go out via Slack/email." },
      { node: "web",      title: "Dashboard updates",       description: "Realtime UI updates the findings table for the user." },
    ] },
  { id: "compliance", name: "Compliance Assessment", icon: ClipboardCheck, color: "#1D8102",
    description: "Scheduled control assessment with automated evidence collection.",
    steps: [
      { node: "observ",     title: "Scheduler fires",        description: "OTel collector triggers the daily assessment workflow." },
      { node: "compliance", title: "Compliance Manager runs", description: "Walks every framework's control mapping." },
      { node: "analysis",   title: "Evidence collected",      description: "Reuses recent scan output as evidence artifacts." },
      { node: "s3",         title: "Evidence stored",         description: "Immutable evidence stored in object storage with Object Lock." },
      { node: "pg",         title: "Scores written",          description: "Per-control + framework-level scores written." },
      { node: "notifier",   title: "Stakeholders notified",   description: "GRC owners receive the weekly summary." },
    ] },
  { id: "incident", name: "Incident Response", icon: Bell, color: "#FF9900",
    description: "From threat detection to resolution and post-mortem.",
    steps: [
      { node: "rules",    title: "Threat detected",       description: "Rules Engine correlates an event into a P1 alert." },
      { node: "incident", title: "Playbook runs",          description: "Temporal workflow executes the matching playbook." },
      { node: "notifier", title: "Pager fires",            description: "PagerDuty pages on-call; Slack channel opened." },
      { node: "admin",    title: "Operator triages",       description: "Operator console shows the cross-tenant blast radius." },
      { node: "pg",       title: "Timeline persisted",     description: "Full incident timeline persisted for audit + replay." },
    ] },
  { id: "chat", name: "AI Chat", icon: MessageCircle, color: "#0972D3",
    description: "Floating chatbot answer flow.",
    steps: [
      { node: "bot",      title: "User asks",             description: "Floating bot captures the message and current context." },
      { node: "gateway",  title: "Gateway routes",         description: "Auth, rate limiting, then forwarded to Ollama." },
      { node: "ollama",   title: "LLM streams",            description: "Ollama streams tokens back over a WebSocket." },
      { node: "bot",      title: "UI renders",             description: "Bot renders the streamed answer in the bubble." },
    ] },
  { id: "auth", name: "Authentication", icon: KeyRound, color: "#7B61FF",
    description: "Login + JWT-based authorization for an API request.",
    steps: [
      { node: "web",      title: "User submits creds",     description: "Login form posts to the gateway." },
      { node: "gateway",  title: "Validates + signs",      description: "Issues a short-lived JWT; refresh stored as httpOnly cookie." },
      { node: "redis",    title: "Session cached",          description: "Session metadata stored in Redis with TTL." },
      { node: "pg",       title: "User read",               description: "User row + roles fetched from PostgreSQL." },
      { node: "web",      title: "Console loads",           description: "App resumes with the new session." },
    ] },
  { id: "obs", name: "Observability Pipeline", icon: Activity, color: "#146EB4",
    description: "Telemetry from every service flows to backends.",
    steps: [
      { node: "k8s",     title: "Sidecars emit",          description: "OTel sidecars batch metrics/logs/traces." },
      { node: "observ",  title: "Collector enriches",      description: "Tail-sampled, enriched with resource attributes." },
      { node: "prom",    title: "Metrics stored",          description: "Metrics shipped to Prometheus + Thanos for long-term." },
      { node: "es",      title: "Logs indexed",            description: "Logs indexed in Elasticsearch with ILM policies." },
      { node: "jaeger",  title: "Traces stored",           description: "Spans stored in Jaeger with adaptive sampling." },
      { node: "grafana", title: "Dashboards updated",      description: "Grafana dashboards reflect new data within seconds." },
    ] },
];

// ---------- Page -------------------------------------------------------------

export default function BlueprintPage() {
  const [flowId, setFlowId] = useState<string>(flows[0].id);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1 | 2 | 4>(1);
  const [hoverLayer, setHoverLayer] = useState<LayerId | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  const flow = useMemo(() => flows.find((f) => f.id === flowId)!, [flowId]);
  const activeNode = flow.steps[step]?.node;
  const prevNode = step > 0 ? flow.steps[step - 1].node : null;

  // Autoplay through steps when playing.
  useEffect(() => {
    if (!playing) return;
    const interval = 1500 / speed;
    const id = window.setTimeout(() => {
      setStep((s) => (s + 1 < flow.steps.length ? s + 1 : (setPlaying(false), s)));
    }, interval);
    return () => clearTimeout(id);
  }, [playing, step, speed, flow.steps.length]);

  // Capture an SVG ref to draw connector arrows between layers.
  const containerRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Record<string, HTMLElement | null>>({});
  const [edge, setEdge] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  useEffect(() => {
    if (!prevNode || !activeNode) { setEdge(null); return; }
    const a = nodeRefs.current[prevNode]; const b = nodeRefs.current[activeNode];
    const c = containerRef.current; if (!a || !b || !c) { setEdge(null); return; }
    const ra = a.getBoundingClientRect(); const rb = b.getBoundingClientRect(); const rc = c.getBoundingClientRect();
    setEdge({
      x1: ra.left + ra.width / 2 - rc.left,
      y1: ra.top + ra.height / 2 - rc.top,
      x2: rb.left + rb.width / 2 - rc.left,
      y2: rb.top + rb.height / 2 - rc.top,
    });
  }, [prevNode, activeNode]);

  // Pick the node that is currently highlighted/visible to the side panel.
  const focusedNodeId = selectedNode ?? activeNode;
  const focusedNode = nodes.find((n) => n.id === focusedNodeId) ?? null;
  const FocusedIcon = focusedNode?.icon ?? Workflow;

  return (
    <div>
      <PageHeader
        title="Debugger Blueprint"
        description="Icon-driven, interactive architectural map of the entire Sentinel platform — pick a scenario and watch the request flow."
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Debugger Blueprint" }]}
        actions={
          <>
            <AwsButton onClick={() => { setStep(0); setPlaying(false); }}><RotateCcw className="size-3.5" />Reset</AwsButton>
            {playing
              ? <AwsButton variant="primary" onClick={() => setPlaying(false)}><Pause className="size-3.5" />Pause</AwsButton>
              : <AwsButton variant="primary" onClick={() => { if (step === flow.steps.length - 1) setStep(0); setPlaying(true); }}><Play className="size-3.5" />Simulate</AwsButton>}
          </>
        }
      />

      <div className="p-6 grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-3 space-y-3">
          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] text-sm font-semibold text-[var(--aws-navy)] flex items-center gap-2"><Filter className="size-4" />Scenarios</div>
            <ul className="p-1.5">
              {flows.map((f) => {
                const Icon = f.icon;
                return (
                  <li key={f.id}>
                    <button onClick={() => { setFlowId(f.id); setStep(0); setPlaying(false); setSelectedNode(null); }}
                      className={`w-full text-left flex items-center gap-2 px-2.5 py-2 rounded text-sm ${flowId === f.id
                        ? "bg-[var(--aws-orange)]/10 text-[var(--aws-navy)] font-semibold"
                        : "text-[var(--aws-navy)] hover:bg-[var(--aws-surface-alt)]"}`}>
                      <span className="size-7 rounded flex items-center justify-center" style={{ backgroundColor: `${f.color}1A`, color: f.color }}><Icon className="size-4" /></span>
                      <span className="flex-1">{f.name}</span>
                      <span className="text-[10px] text-[var(--aws-text-muted)]">{f.steps.length} steps</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="bg-white border border-[var(--aws-border)] rounded p-4">
            <div className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Active flow</div>
            <div className="text-sm font-semibold text-[var(--aws-navy)] flex items-center gap-2"><flow.icon className="size-4" style={{ color: flow.color }} />{flow.name}</div>
            <p className="text-xs text-[var(--aws-text-muted)] mt-2">{flow.description}</p>
            <div className="flex items-center gap-2 mt-3">
              <AwsButton onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}><ChevronLeft className="size-3.5" />Back</AwsButton>
              <AwsButton onClick={() => setStep((s) => Math.min(flow.steps.length - 1, s + 1))} disabled={step === flow.steps.length - 1}>Next<ChevronRight className="size-3.5" /></AwsButton>
            </div>
            <div className="mt-3">
              <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Speed</div>
              <div className="flex gap-1">
                {[0.5, 1, 2, 4].map((s) => (
                  <button key={s} onClick={() => setSpeed(s as any)}
                    className={`text-xs px-2 py-1 rounded border ${speed === s ? "bg-[var(--aws-navy)] text-white border-[var(--aws-navy)]" : "bg-white text-[var(--aws-navy)] border-[var(--aws-border)]"}`}>{s}×</button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div ref={containerRef} className="col-span-12 lg:col-span-6 relative bg-white border border-[var(--aws-border)] rounded p-4 overflow-hidden">
          <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ overflow: "visible" }}>
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="#FF9900" />
              </marker>
            </defs>
            {edge && (
              <line x1={edge.x1} y1={edge.y1} x2={edge.x2} y2={edge.y2}
                stroke="#FF9900" strokeWidth="2" strokeDasharray="6 5"
                markerEnd="url(#arrow)" className="animate-pulse" />
            )}
          </svg>

          <div className="space-y-3 relative">
            {layers.map((layer) => {
              const dim = hoverLayer && hoverLayer !== layer.id;
              return (
                <div key={layer.id} onMouseEnter={() => setHoverLayer(layer.id)} onMouseLeave={() => setHoverLayer(null)}
                     className={`rounded border ${dim ? "opacity-30" : "opacity-100"} transition-opacity`}
                     style={{ borderColor: `${layer.tint}40`, backgroundColor: `${layer.tint}08` }}>
                  <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: layer.tint }}>{layer.title}</div>
                  <div className="px-3 pb-3 grid grid-cols-2 md:grid-cols-4 gap-2">
                    {nodes.filter((n) => n.layer === layer.id).map((n) => {
                      const Icon = n.icon;
                      const isActive = n.id === activeNode;
                      const isPrev = n.id === prevNode;
                      const isSelected = selectedNode === n.id;
                      return (
                        <button key={n.id} ref={(el) => { nodeRefs.current[n.id] = el; }}
                          onClick={() => setSelectedNode((s) => (s === n.id ? null : n.id))}
                          className={`text-left p-2 rounded border bg-white transition-all
                            ${isActive ? "ring-2 ring-[var(--aws-orange)] border-[var(--aws-orange)] shadow-md scale-[1.02]" : ""}
                            ${isPrev && !isActive ? "ring-1 ring-[var(--aws-orange)]/60 border-[var(--aws-orange)]/50" : ""}
                            ${isSelected && !isActive ? "ring-2 ring-[var(--aws-info)] border-[var(--aws-info)]" : ""}
                            ${!isActive && !isPrev && !isSelected ? "border-[var(--aws-border)] hover:border-[var(--aws-navy)]" : ""}`}>
                          <div className="flex items-center gap-1.5">
                            <span className="size-7 rounded shrink-0 flex items-center justify-center text-white" style={{ backgroundColor: layer.tint }}>
                              <Icon className="size-3.5" />
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="text-[12px] font-semibold text-[var(--aws-navy)] truncate">{n.label}</div>
                              {n.sub && <div className="text-[10px] text-[var(--aws-text-muted)] truncate">{n.sub}</div>}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="col-span-12 lg:col-span-3 space-y-3">
          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] text-sm font-semibold text-[var(--aws-navy)] flex items-center gap-2"><Workflow className="size-4" />Flow steps</div>
            <ol className="p-1.5 space-y-0.5">
              {flow.steps.map((s, i) => {
                const node = nodes.find((n) => n.id === s.node);
                const Icon = node?.icon ?? Workflow;
                return (
                  <li key={i}>
                    <button onClick={() => { setStep(i); setPlaying(false); }}
                      className={`w-full text-left flex items-start gap-2 px-2.5 py-2 rounded ${step === i
                        ? "bg-[var(--aws-orange)]/10 text-[var(--aws-navy)]"
                        : "text-[var(--aws-navy)] hover:bg-[var(--aws-surface-alt)]"}`}>
                      <span className={`size-6 shrink-0 rounded-full flex items-center justify-center text-[11px] font-bold ${step === i ? "bg-[var(--aws-orange)] text-[var(--aws-navy)]" : "bg-[var(--aws-border)] text-[var(--aws-text-muted)]"}`}>{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold inline-flex items-center gap-1"><Icon className="size-3.5 text-[var(--aws-text-muted)]" />{s.title}</div>
                        <div className="text-xs text-[var(--aws-text-muted)] mt-0.5">{s.description}</div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {focusedNode && (
            <div className="bg-white border border-[var(--aws-border)] rounded">
              <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2">
                <span className="size-7 rounded text-white flex items-center justify-center" style={{ backgroundColor: layers.find((l) => l.id === focusedNode.layer)!.tint }}>
                  <FocusedIcon className="size-3.5" />
                </span>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-[var(--aws-navy)]">{focusedNode.label}</div>
                  <div className="text-[11px] text-[var(--aws-text-muted)]">{focusedNode.sub} · {focusedNode.stack}</div>
                </div>
                <button onClick={() => setSelectedNode(null)} className="text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"><X className="size-3.5" /></button>
              </div>
              <div className="p-3 space-y-3 text-xs">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Responsibilities</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[var(--aws-navy)]">
                    {focusedNode.responsibilities.map((r) => <li key={r}>{r}</li>)}
                  </ul>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Key capabilities</div>
                  <div className="flex flex-wrap gap-1">
                    {focusedNode.capabilities.map((c) => (
                      <span key={c} className="text-[10px] px-1.5 py-0.5 rounded-sm bg-[var(--aws-surface-alt)] border border-[var(--aws-border)] text-[var(--aws-navy)]">{c}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Live metrics</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {focusedNode.metrics.map((m) => (
                      <div key={m.label} className="bg-[var(--aws-surface-alt)] border border-[var(--aws-border)] rounded p-1.5">
                        <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">{m.label}</div>
                        <div className="text-sm font-semibold text-[var(--aws-navy)]">{m.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Used in flows</div>
                  <ul className="space-y-0.5">
                    {flows.filter((fl) => fl.steps.some((s) => s.node === focusedNode.id)).map((fl) => (
                      <li key={fl.id}>
                        <button onClick={() => { setFlowId(fl.id); const idx = fl.steps.findIndex((s) => s.node === focusedNode.id); setStep(Math.max(0, idx)); setPlaying(false); }}
                          className="text-[var(--aws-info)] underline-offset-2 hover:underline">{fl.name}</button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}