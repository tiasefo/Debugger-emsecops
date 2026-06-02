import { useEffect, useMemo, useRef, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import {
  Library, Search, ZoomIn, ZoomOut, Maximize2, Printer, Download, ChevronRight, X,
  Globe, Smartphone, Eye, MessageCircle, Network, Shield, ClipboardCheck, FileSearch,
  Bell, ShieldHalf, Mail, Activity, Database, Boxes, Cloud, Bot, Webhook, GitBranch,
  Container, Cpu, ArrowRight, Lock, User, Server, FileCheck, AlertTriangle, BarChart3,
} from "lucide-react";

// ---------- Diagram data -----------------------------------------------------

type LayerId = "edge" | "frontend" | "gateway" | "services" | "data" | "external" | "infra";
type Node = {
  id: string; label: string; sub?: string; icon: React.ComponentType<any>;
  layer: LayerId; row: number; col: number;
  description: string; upstream: string[]; downstream: string[]; failures: string[]; goto?: string;
};

const layers: { id: LayerId; title: string; tint: string; y: number; height: number }[] = [
  { id: "edge",     title: "Edge & Identity",   tint: "#7B61FF", y: 0,    height: 130 },
  { id: "frontend", title: "Frontend",          tint: "#0972D3", y: 140,  height: 170 },
  { id: "gateway",  title: "API Gateway",       tint: "#FF9900", y: 320,  height: 110 },
  { id: "services", title: "Microservices",     tint: "#146EB4", y: 440,  height: 260 },
  { id: "data",     title: "Data & Storage",    tint: "#1D8102", y: 710,  height: 170 },
  { id: "external", title: "External systems",  tint: "#B7791F", y: 890,  height: 130 },
  { id: "infra",    title: "Infra & Observability", tint: "#5F6B7A", y: 1030, height: 60 },
];

const nodes: Node[] = [
  // Edge & Identity
  { id: "users", label: "End users", sub: "Browser / Mobile", icon: Cpu, layer: "edge", row: 0, col: 0,
    description: "Tenant operators, developers, auditors and AppSec engineers using the console.",
    upstream: [], downstream: ["waf"],
    failures: ["DNS resolution issues","Captive portal blocks WebSockets"] },
  { id: "waf", label: "Edge / CDN / WAF", sub: "CloudFront + WAF", icon: Globe, layer: "edge", row: 0, col: 1,
    description: "Terminates TLS, blocks common attacks, caches static assets, geo-routes to nearest region.",
    upstream: ["users"], downstream: ["web","mobile","admin","gateway"],
    failures: ["Bot rules false positives","Cache-poisoning suspected"] },
  { id: "idp", label: "Identity Provider", sub: "Okta / Azure AD", icon: ShieldHalf, layer: "edge", row: 0, col: 2,
    description: "External IdP via OIDC; issues short-lived JWTs that the gateway verifies.",
    upstream: ["users"], downstream: ["gateway"],
    failures: ["Clock skew between IdP and gateway","SCIM throttling"] },

  // Frontend
  { id: "web",    label: "Web App",         sub: "React + Vite",      icon: Globe,         layer: "frontend", row: 0, col: 0,
    description: "The tenant console (this app). Lazy-loaded routes, Shadcn UI, AWS-style chrome.",
    upstream: ["waf"], downstream: ["gateway"], failures: ["Browser cache stale","CSP blocks 3rd-party"],
    goto: "/" },
  { id: "mobile", label: "Mobile App",      sub: "React Native",      icon: Smartphone,    layer: "frontend", row: 0, col: 1,
    description: "Companion mobile app for on-call response and push notifications.",
    upstream: ["waf"], downstream: ["gateway"], failures: ["Token refresh loops","Background fetch killed"] },
  { id: "admin",  label: "Sentinel Console",sub: "Operator-only",     icon: Eye,           layer: "frontend", row: 0, col: 2,
    description: "Internal operator app. Lives at /debugger and is hidden from the tenant nav.",
    upstream: ["waf"], downstream: ["gateway"], failures: ["Impersonation token leak","Broadcast rate-limit"], goto: "/debugger" },
  { id: "bot",    label: "AI Chatbot",      sub: "Floating widget",   icon: MessageCircle, layer: "frontend", row: 0, col: 3,
    description: "Draggable, resizable AI assistant that streams answers contextually.",
    upstream: ["waf"], downstream: ["gateway","ollama"], failures: ["WebSocket disconnects","Model cold-start"] },

  // Gateway
  { id: "gateway", label: "API Gateway", sub: "Kong / Envoy", icon: Network, layer: "gateway", row: 0, col: 0,
    description: "AuthN/Z, rate limits, request shaping, blue/green traffic split.",
    upstream: ["web","mobile","admin","bot","idp","waf"],
    downstream: ["security","compliance","analysis","incident","rules","notifier","observ"],
    failures: ["Token validation failure","Per-plan rate limit hit","Upstream timeout"] },

  // Microservices
  { id: "security",   label: "Security Analyzer",  sub: "Threat & vuln",    icon: Shield,         layer: "services", row: 0, col: 0,
    description: "Threat intel ingestion, vulnerability lifecycle, incident bookkeeping.",
    upstream: ["gateway","rules"], downstream: ["pg","es","notifier"], failures: ["KEV feed lag","Asset mapping drift"], goto: "/security" },
  { id: "compliance", label: "Compliance Manager", sub: "Frameworks",       icon: ClipboardCheck, layer: "services", row: 0, col: 1,
    description: "Control mapping, evidence collection, audit-ready reports.",
    upstream: ["gateway","analysis"], downstream: ["pg","s3","notifier"], failures: ["Stale framework version","Evidence schema mismatch"], goto: "/compliance" },
  { id: "analysis",   label: "Analysis Engine",    sub: "SAST/SCA/IaC",     icon: FileSearch,     layer: "services", row: 0, col: 2,
    description: "Runs scanners in workers; emits normalized findings.",
    upstream: ["gateway","git"], downstream: ["pg","s3","rules"], failures: ["Scanner OOM","SBOM corruption"], goto: "/analysis" },
  { id: "incident",   label: "Incident Response",  sub: "Playbooks",         icon: Bell,           layer: "services", row: 0, col: 3,
    description: "Temporal workflows, paging, post-mortems and replays.",
    upstream: ["rules","security"], downstream: ["notifier","pg"], failures: ["PagerDuty webhook 5xx","Playbook deadlock"] },
  { id: "rules",      label: "Rules Engine",       sub: "Correlation",       icon: ShieldHalf,     layer: "services", row: 1, col: 0,
    description: "Streaming correlation, ML scoring, event enrichment.",
    upstream: ["analysis","security","observ"], downstream: ["incident","notifier"], failures: ["Backpressure on Kafka","ML drift"] },
  { id: "notifier",   label: "Notifier",           sub: "Multi-channel",     icon: Mail,           layer: "services", row: 1, col: 1,
    description: "Sends email/Slack/SMS; throttling and templates per tenant.",
    upstream: ["security","incident","compliance"], downstream: ["external-mail","glpi"], failures: ["DKIM rotation","Per-tenant rate limit"] },
  { id: "observ",     label: "Observability",      sub: "OTel collector",    icon: Activity,       layer: "services", row: 1, col: 2,
    description: "Collects metrics/logs/traces from every service, tail-samples, forwards.",
    upstream: ["security","compliance","analysis","incident","rules","notifier","gateway","admin"],
    downstream: ["prom","es","jaeger"], failures: ["Backpressure","Sampling misconfig"] },
  { id: "billing",    label: "Billing Service",    sub: "Plans & invoices",  icon: ClipboardCheck, layer: "services", row: 1, col: 3,
    description: "Plans, subscriptions, usage rollups, Stripe integration.",
    upstream: ["gateway"], downstream: ["pg","stripe"], failures: ["Stripe webhook replay","Usage drift"] },

  // Data
  { id: "pg",     label: "PostgreSQL",     sub: "Primary store",   icon: Database, layer: "data", row: 0, col: 0,
    description: "Tenants, users, findings, controls, billing rows. RLS per tenant.",
    upstream: ["security","compliance","analysis","incident","billing"], downstream: ["pg-replica"], failures: ["Replication lag","Long-running transactions"] },
  { id: "redis",  label: "Redis",          sub: "Cache + sessions",icon: Boxes,    layer: "data", row: 0, col: 1,
    description: "Session store, hot caches, realtime counters.",
    upstream: ["gateway","security","analysis"], downstream: [], failures: ["Eviction storms","Cluster slot rebalance"] },
  { id: "es",     label: "Elasticsearch",  sub: "Logs & search",   icon: FileSearch, layer: "data", row: 0, col: 2,
    description: "Log indices with ILM, full-text search.",
    upstream: ["observ","security"], downstream: [], failures: ["Index shards yellow","Disk watermark"] },
  { id: "s3",     label: "Object Storage", sub: "S3 + Object Lock",icon: Cloud,    layer: "data", row: 0, col: 3,
    description: "Evidence, SBOMs, reports. Object Lock for compliance.",
    upstream: ["compliance","analysis"], downstream: [], failures: ["KMS key revoke","Lifecycle misconfig"] },
  { id: "pg-replica", label: "PG Read Replicas", sub: "3 nodes", icon: Database, layer: "data", row: 1, col: 0,
    description: "Read scaling + HA + cross-region replicas.",
    upstream: ["pg"], downstream: [], failures: ["Replica lag > threshold"] },

  // External
  { id: "ollama", label: "Ollama AI",       sub: "Chatbot LLM",        icon: Bot,        layer: "external", row: 0, col: 0,
    description: "Self-hosted LLM; streams responses to the chatbot.",
    upstream: ["bot","gateway"], downstream: [], failures: ["Model OOM","Cold-start lag"] },
  { id: "glpi",   label: "GLPI",             sub: "Ticketing",          icon: Webhook,    layer: "external", row: 0, col: 1,
    description: "Bi-directional sync of incidents and tickets.",
    upstream: ["notifier"], downstream: [], failures: ["Webhook 5xx","Field mapping drift"] },
  { id: "git",    label: "Git / CI / CD",    sub: "GitHub / GitLab",     icon: GitBranch,  layer: "external", row: 0, col: 2,
    description: "Source of truth for code; triggers scans via OIDC.",
    upstream: [], downstream: ["analysis"], failures: ["OIDC token rotation","Rate-limit on PR comments"] },
  { id: "stripe", label: "Stripe",            sub: "Payments",           icon: Webhook,    layer: "external", row: 0, col: 3,
    description: "Card payments and invoices for billing.",
    upstream: ["billing"], downstream: [], failures: ["Webhook secret rotation","Disputes lifecycle"] },
  { id: "external-mail", label: "SMTP / Slack", sub: "Outbound channels", icon: Mail,     layer: "external", row: 1, col: 0,
    description: "Email gateway and Slack workspace integrations.",
    upstream: ["notifier"], downstream: [], failures: ["Slack token rotation","SPF/DKIM drift"] },

  // Infra & Observability
  { id: "k8s",     label: "Kubernetes",   sub: "EKS + Istio",   icon: Container, layer: "infra", row: 0, col: 0,
    description: "Orchestrates all services, mTLS mesh, HPA/KEDA autoscaling.",
    upstream: [], downstream: ["observ"], failures: ["Node not ready","CNI misconfig"] },
  { id: "prom",    label: "Prometheus",   sub: "+ Thanos",      icon: Activity,  layer: "infra", row: 0, col: 1,
    description: "Metrics scraping and long-term storage.",
    upstream: ["observ"], downstream: ["grafana"], failures: ["TSDB compaction","Scrape gaps"] },
  { id: "grafana", label: "Grafana",      sub: "Dashboards",    icon: Eye,       layer: "infra", row: 0, col: 2,
    description: "Unified dashboards and alerting on top of Prom/Loki/Jaeger.",
    upstream: ["prom","jaeger"], downstream: [], failures: ["Dashboard provisioning lag","Alert routing misconfig"] },
  { id: "jaeger",  label: "Jaeger",       sub: "Tracing",       icon: Activity,  layer: "infra", row: 0, col: 3,
    description: "Distributed tracing store with adaptive sampling.",
    upstream: ["observ"], downstream: ["grafana"], failures: ["Span drop > threshold"] },
];

// All edges in the diagram.
const edges: { from: string; to: string }[] = [
  ["users","waf"],["users","idp"],
  ["waf","web"],["waf","mobile"],["waf","admin"],["waf","bot"],["waf","gateway"],
  ["idp","gateway"],
  ["web","gateway"],["mobile","gateway"],["admin","gateway"],["bot","gateway"],["bot","ollama"],
  ["gateway","security"],["gateway","compliance"],["gateway","analysis"],["gateway","incident"],["gateway","rules"],["gateway","notifier"],["gateway","observ"],["gateway","billing"],
  ["security","pg"],["security","es"],["security","notifier"],["security","rules"],
  ["compliance","pg"],["compliance","s3"],["compliance","notifier"],
  ["analysis","pg"],["analysis","s3"],["analysis","rules"],
  ["rules","incident"],["rules","notifier"],
  ["incident","notifier"],["incident","pg"],
  ["notifier","external-mail"],["notifier","glpi"],
  ["billing","pg"],["billing","stripe"],
  ["observ","prom"],["observ","es"],["observ","jaeger"],
  ["pg","pg-replica"],
  ["k8s","observ"],["prom","grafana"],["jaeger","grafana"],
  ["git","analysis"],
].map(([from,to]) => ({ from, to }));

// ---------- Layout helpers ---------------------------------------------------

const W = 1600;
const H = 1100;
const COL_W = 360;
const NODE_W = 240;
const NODE_H = 56;

function nodePos(n: Node) {
  const layer = layers.find((l) => l.id === n.layer)!;
  const cols = Math.max(...nodes.filter((m) => m.layer === n.layer).map((m) => m.col)) + 1;
  const totalW = cols * COL_W;
  const xStart = (W - totalW) / 2 + COL_W / 2 - NODE_W / 2;
  return {
    x: xStart + n.col * COL_W,
    y: layer.y + 36 + n.row * (NODE_H + 14),
    cx: xStart + n.col * COL_W + NODE_W / 2,
    cy: layer.y + 36 + n.row * (NODE_H + 14) + NODE_H / 2,
  };
}

// ---------- Page -------------------------------------------------------------

export default function KnowledgeBasePage() {
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [fullscreen, setFullscreen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ ox: number; oy: number } | null>(null);

  const filtered = useMemo(() => {
    if (!filter.trim()) return new Set(nodes.map((n) => n.id));
    const q = filter.toLowerCase();
    return new Set(nodes.filter((n) =>
      n.label.toLowerCase().includes(q) ||
      n.sub?.toLowerCase().includes(q) ||
      n.layer.toLowerCase().includes(q) ||
      n.id.toLowerCase().includes(q)
    ).map((n) => n.id));
  }, [filter]);

  const selectedNode = selected ? nodes.find((n) => n.id === selected) ?? null : null;
  const relatedEdges = useMemo(() => {
    if (!selected) return new Set<number>();
    const out = new Set<number>();
    edges.forEach((e, i) => { if (e.from === selected || e.to === selected) out.add(i); });
    return out;
  }, [selected]);

  // Drag-to-pan.
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = dragRef.current; if (!d) return;
      setPan({ x: e.clientX - d.ox, y: e.clientY - d.oy });
    };
    const onUp = () => { dragRef.current = null; document.body.style.userSelect = ""; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
  }, []);

  const startPan = (e: React.MouseEvent) => {
    dragRef.current = { ox: e.clientX - pan.x, oy: e.clientY - pan.y };
    document.body.style.userSelect = "none";
  };

  const exportSvg = () => {
    if (!svgRef.current) return;
    const blob = new Blob([svgRef.current.outerHTML], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "sentinel-architecture.svg"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader
        title="Knowledge Base"
        description="The full, real architectural diagram of the Sentinel platform plus operator-grade writeups for troubleshooting."
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Knowledge Base" }]}
        actions={
          <>
            <AwsButton onClick={exportSvg}><Download className="size-3.5" /> Export SVG</AwsButton>
            <AwsButton onClick={() => window.print()}><Printer className="size-3.5" /> Print runbook</AwsButton>
          </>
        }
      />

      <div className="p-6 space-y-6">
        {/* Toolbar */}
        <div className="bg-white border border-[var(--aws-border)] rounded p-3 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 max-w-md">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter nodes (try 'postgres', 'gateway', 'redis')…"
              className="w-full bg-white border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
          </div>
          <AwsButton onClick={() => setZoom((z) => Math.min(2, z + 0.1))}><ZoomIn className="size-3.5" />Zoom in</AwsButton>
          <AwsButton onClick={() => setZoom((z) => Math.max(0.4, z - 0.1))}><ZoomOut className="size-3.5" />Zoom out</AwsButton>
          <AwsButton onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}>Reset view</AwsButton>
          <AwsButton onClick={() => setFullscreen((f) => !f)}><Maximize2 className="size-3.5" />{fullscreen ? "Exit fullscreen" : "Fullscreen"}</AwsButton>
        </div>

        {/* Diagram canvas — Enterprise architectural style */}
        <div ref={wrapperRef} className={`bg-white border border-[var(--aws-border)] rounded overflow-hidden ${fullscreen ? "fixed inset-4 z-40" : ""}`}>
          <div onMouseDown={startPan} className="w-full h-[720px] cursor-grab active:cursor-grabbing relative overflow-hidden">
            <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet"
              className="w-full h-full" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: "center center" }}>
              <defs>
                <filter id="node-shadow" x="-20%" y="-20%" width="140%" height="140%">
                  <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#000000" floodOpacity="0.12" />
                </filter>
                <marker id="arr" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="8" markerHeight="8" orient="auto-start-reverse">
                  <path d="M0,0 L12,6 L0,12 L3,6 z" fill="#6B7280" />
                </marker>
                <marker id="arr-hi" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="9" markerHeight="9" orient="auto-start-reverse">
                  <path d="M0,0 L12,6 L0,12 L3,6 z" fill="#FF9900" />
                </marker>
              </defs>

              {/* Light background */}
              <rect x="0" y="0" width={W} height={H} fill="#F8FAFC" />

              {/* Zone boxes — colored rounded rectangles for each layer */}
              {layers.map((l) => (
                <g key={l.id}>
                  <rect x={24} y={l.y + 6} width={W - 48} height={l.height - 12} rx={16}
                    fill={`${l.tint}08`} stroke={`${l.tint}35`} strokeWidth={1.5} />
                  <rect x={24} y={l.y + 6} width={W - 48} height={28} rx={16}
                    fill={`${l.tint}15`} />
                  <text x={44} y={l.y + 26} fill={l.tint} fontSize="12" fontWeight={800}
                    style={{ textTransform: "uppercase", letterSpacing: 2, fontFamily: "system-ui" }}>{l.title}</text>
                </g>
              ))}

              {/* Edges — thicker, more visible arrows */}
              {edges.map((e, i) => {
                const a = nodes.find((n) => n.id === e.from); const b = nodes.find((n) => n.id === e.to);
                if (!a || !b) return null;
                const pa = nodePos(a); const pb = nodePos(b);
                const hi = relatedEdges.has(i);
                const sx = pa.cx, sy = pa.cy + NODE_H / 2 + 4;
                const ex = pb.cx, ey = pb.cy - NODE_H / 2 - 4;
                const midY = (sy + ey) / 2;
                return (
                  <path key={i}
                    d={`M${sx},${sy} C${sx},${midY} ${ex},${midY} ${ex},${ey}`}
                    fill="none"
                    stroke={hi ? "#FF9900" : "#94A3B8"}
                    strokeWidth={hi ? 2.5 : 1.8}
                    strokeDasharray={hi ? "0" : "0"}
                    markerEnd={hi ? "url(#arr-hi)" : "url(#arr)"}
                    opacity={hi ? 1 : 0.7} />
                );
              })}

              {/* Nodes — card style with colored left border and icon */}
              {nodes.map((n) => {
                const p = nodePos(n);
                const layer = layers.find((l) => l.id === n.layer)!;
                const isSelected = selected === n.id;
                const dim = filter.trim() && !filtered.has(n.id);
                return (
                  <g key={n.id} transform={`translate(${p.x},${p.y})`}
                     style={{ cursor: "pointer", opacity: dim ? 0.2 : 1, transition: "opacity 0.2s" }}
                     onClick={() => setSelected((s) => (s === n.id ? null : n.id))}>
                    {/* Card shadow */}
                    <rect x={-2} y={-2} width={NODE_W + 4} height={NODE_H + 4} rx={14}
                      fill="white" filter={isSelected ? "url(#node-shadow)" : "url(#node-shadow)"} />
                    {/* Card body */}
                    <rect width={NODE_W} height={NODE_H} rx={12}
                      fill="white"
                      stroke={isSelected ? "#FF9900" : "#E2E8F0"}
                      strokeWidth={isSelected ? 3 : 1} />
                    {/* Colored left border strip */}
                    <rect x={0} y={0} width={8} height={NODE_H} rx={12}
                      fill={layer.tint} clipPath="inset(0% 0% 0% 0% round 12px)" />
                    <rect x={0} y={0} width={8} height={NODE_H} rx={4}
                      fill={layer.tint} />
                    {/* Icon circle */}
                    <circle cx={28} cy={NODE_H / 2} r={14} fill={`${layer.tint}12`} />
                    <foreignObject x={14} y={NODE_H / 2 - 12} width={28} height={28}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "100%", color: layer.tint }}>
                        <n.icon style={{ width: 16, height: 16 }} />
                      </div>
                    </foreignObject>
                    {/* Label */}
                    <text x={48} y={22} fontSize="12" fontWeight={700} fill="#1E293B" style={{ fontFamily: "system-ui" }}>{n.label}</text>
                    {/* Subtitle */}
                    <text x={48} y={38} fontSize="10" fill="#64748B" style={{ fontFamily: "system-ui" }}>{n.sub}</text>
                    {/* Node ID badge */}
                    <rect x={NODE_W - 52} y={8} width={44} height={16} rx={4} fill="#F1F5F9" />
                    <text x={NODE_W - 30} y={20} fontSize="8" fill="#64748B" textAnchor="middle" fontWeight={700} style={{ letterSpacing: 0.5 }}>{n.id}</text>
                  </g>
                );
              })}
            </svg>
            {fullscreen && (
              <button onClick={() => setFullscreen(false)} className="absolute top-3 right-3 size-8 rounded-full bg-white text-[var(--aws-navy)] shadow flex items-center justify-center"><X className="size-4" /></button>
            )}
          </div>
        </div>

        {/* End-to-End Flow Bar — matching reference image style */}
        <div className="bg-white border border-[var(--aws-border)] rounded p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--aws-text-muted)] mb-3">End-to-End Platform Flow</div>
          <div className="flex items-center gap-1 overflow-x-auto">
            {[
              { icon: User, label: "User Login", desc: "OAuth / SAML" },
              { icon: Lock, label: "Auth & RBAC", desc: "JWT + API Keys" },
              { icon: Server, label: "Configure", desc: "Rules + Policies" },
              { icon: Shield, label: "Scan", desc: "SAST / SCA / IaC" },
              { icon: FileCheck, label: "Review", desc: "Findings + Risk" },
              { icon: AlertTriangle, label: "Fix", desc: "Auto-fix / Ticket" },
              { icon: Activity, label: "Monitor", desc: "Metrics + Alerts" },
              { icon: BarChart3, label: "Report", desc: "Compliance + Audit" },
            ].map((step, i) => (
              <div key={i} className="flex items-center gap-1 shrink-0">
                <div className="flex flex-col items-center min-w-[90px] p-2 rounded bg-[var(--aws-surface-alt)] border border-[var(--aws-border)]">
                  <step.icon className="size-4 text-[var(--aws-blue)] mb-1" />
                  <div className="text-[10px] font-bold text-[var(--aws-navy)]">{step.label}</div>
                  <div className="text-[9px] text-[var(--aws-text-muted)]">{step.desc}</div>
                </div>
                {i < 7 && <ArrowRight className="size-3 text-[var(--aws-text-muted)]" />}
              </div>
            ))}
          </div>
        </div>

        {/* Layer legend */}
        <div className="bg-white border border-[var(--aws-border)] rounded p-4">
          <div className="text-xs font-bold uppercase tracking-wider text-[var(--aws-text-muted)] mb-2">Diagram Legend</div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            <div className="flex items-center gap-2"><span className="w-8 h-1 rounded bg-[#7B61FF]" /> <span>Edge & Identity</span></div>
            <div className="flex items-center gap-2"><span className="w-8 h-1 rounded bg-[#0972D3]" /> <span>Frontend</span></div>
            <div className="flex items-center gap-2"><span className="w-8 h-1 rounded bg-[#FF9900]" /> <span>API Gateway</span></div>
            <div className="flex items-center gap-2"><span className="w-8 h-1 rounded bg-[#146EB4]" /> <span>Microservices</span></div>
            <div className="flex items-center gap-2"><span className="w-8 h-1 rounded bg-[#1D8102]" /> <span>Data & Storage</span></div>
            <div className="flex items-center gap-2"><span className="w-8 h-1 rounded bg-[#B7791F]" /> <span>External Systems</span></div>
            <div className="flex items-center gap-2"><span className="w-8 h-1 rounded bg-[#5F6B7A]" /> <span>Infrastructure</span></div>
            <div className="flex items-center gap-2"><ArrowRight className="size-3 text-[#FF9900]" /> <span>Highlighted path</span></div>
          </div>
        </div>

        {/* Writeups */}
        <div className="grid grid-cols-12 gap-4">
          <article className="col-span-12 lg:col-span-8 bg-white border border-[var(--aws-border)] rounded p-5 space-y-4">
            <h2 className="text-lg font-semibold text-[var(--aws-navy)] flex items-center gap-2"><Library className="size-5 text-[var(--aws-orange)]" /> Platform overview</h2>
            <p className="text-sm text-[var(--aws-navy)] leading-relaxed">
              Sentinel runs three logical planes — <strong>data plane</strong> (microservices that process workloads),
              <strong> control plane</strong> (gateway + identity + policy) and <strong>user plane</strong> (tenant console + operator console + chatbot).
              A request from a tenant browser hits the WAF, gets authenticated against the IdP, is routed by the gateway, and fans out to one or more
              microservices that read/write the data layer. Cross-cutting concerns (audit, telemetry, policy evaluation) are handled by the platform itself
              without each service re-implementing them.
            </p>

            <h3 className="font-semibold text-[var(--aws-navy)] mt-4">Quick-fact cheat sheet</h3>
            <ul className="text-sm list-disc pl-5 space-y-1 text-[var(--aws-navy)]">
              <li><strong>Stack:</strong> React/Vite (UI), Node + Go + Rust (services), PostgreSQL + Redis + Elasticsearch + S3 (data), Kubernetes (compute), OTel + Prom + Grafana + Jaeger (observability).</li>
              <li><strong>Regions:</strong> us-west-2 (primary), us-east-1, eu-west-1, ap-southeast-1. Active-active for stateless services, active-passive for PG.</li>
              <li><strong>Isolation:</strong> Tenant per Postgres schema with row-level security; per-tenant KMS envelope keys.</li>
            </ul>

            <h3 className="font-semibold text-[var(--aws-navy)] mt-4">Layer-by-layer reference</h3>
            {layers.map((l) => (
              <div key={l.id}>
                <div className="text-[11px] uppercase tracking-wider font-bold" style={{ color: l.tint }}>{l.title}</div>
                <p className="text-sm text-[var(--aws-text-muted)] mt-0.5">{layerBlurbs[l.id]}</p>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {nodes.filter((n) => n.layer === l.id).map((n) => (
                    <button key={n.id} onClick={() => { setSelected(n.id); wrapperRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                      className="text-xs px-2 py-0.5 rounded-sm border bg-white text-[var(--aws-navy)]" style={{ borderColor: `${l.tint}60` }}>
                      {n.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <h3 className="font-semibold text-[var(--aws-navy)] mt-4">Key data flows</h3>
            <ol className="text-sm list-decimal pl-5 space-y-1 text-[var(--aws-navy)]">
              <li><strong>Security Scan:</strong> User → Gateway → Security Analyzer → Analysis Engine → Rules Engine → PostgreSQL → Notifier → UI.</li>
              <li><strong>Compliance Assessment:</strong> Scheduler → Compliance Manager → Analysis Engine (evidence) → S3 → PostgreSQL → Notifier.</li>
              <li><strong>Incident Response:</strong> Rules → Incident Response → Notifier → Operator → PostgreSQL (timeline).</li>
              <li><strong>AI Chat:</strong> Chatbot → Gateway → Ollama → Streamed reply.</li>
              <li><strong>Authentication:</strong> Web → Gateway (IdP) → Redis (session) → PostgreSQL (user roles).</li>
              <li><strong>Observability:</strong> K8s sidecars → OTel collector → Prometheus + Elasticsearch + Jaeger → Grafana.</li>
            </ol>

            <h3 className="font-semibold text-[var(--aws-navy)] mt-4">Troubleshooting matrix</h3>
            <div className="border border-[var(--aws-border)] rounded overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-3 py-2">Symptom</th>
                    <th className="text-left px-3 py-2">Most likely component</th>
                    <th className="text-left px-3 py-2">First check</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {troubleMatrix.map((row) => (
                    <tr key={row.symptom}>
                      <td className="px-3 py-2">{row.symptom}</td>
                      <td className="px-3 py-2">
                        <button onClick={() => { setSelected(row.componentId); wrapperRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                          className="text-[var(--aws-info)] underline-offset-2 hover:underline">
                          {nodes.find((n) => n.id === row.componentId)?.label ?? row.componentId}
                        </button>
                      </td>
                      <td className="px-3 py-2 text-[var(--aws-text-muted)]">{row.check}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="font-semibold text-[var(--aws-navy)] mt-4">Operator triage checklist</h3>
            <ol className="text-sm list-decimal pl-5 space-y-1 text-[var(--aws-navy)]">
              <li>Confirm scope in <em>Sentinel → Regions</em> — global or single-region?</li>
              <li>Check the <em>System announcement banner</em>; is there a known incident already?</li>
              <li>Open <em>Debugger Blueprint</em>, pick the relevant flow, walk the steps.</li>
              <li>Drill into the suspected component here in the Knowledge Base; review failure modes.</li>
              <li>Capture audit log entries (Sentinel → Audit log) before any mitigation.</li>
              <li>Apply runbook from <em>Sentinel → Runbooks</em>. Log every action.</li>
            </ol>
          </article>

          <aside className="col-span-12 lg:col-span-4">
            {!selectedNode ? (
              <div className="bg-white border border-[var(--aws-border)] rounded p-5 text-sm text-[var(--aws-text-muted)]">
                Select a node on the diagram to inspect it. Use the filter box above to highlight only the components relevant to your investigation.
              </div>
            ) : (
              <div className="bg-white border border-[var(--aws-border)] rounded">
                <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2">
                  <span className="size-7 rounded text-white flex items-center justify-center" style={{ backgroundColor: layers.find((l) => l.id === selectedNode.layer)!.tint }}>
                    <selectedNode.icon className="size-3.5" />
                  </span>
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-[var(--aws-navy)]">{selectedNode.label}</div>
                    <div className="text-[11px] text-[var(--aws-text-muted)]">{selectedNode.sub} · layer: {selectedNode.layer}</div>
                  </div>
                  <button onClick={() => setSelected(null)} className="text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"><X className="size-3.5" /></button>
                </div>
                <div className="p-4 space-y-3 text-sm">
                  <p className="text-[var(--aws-navy)]">{selectedNode.description}</p>
                  <Block title="Upstream callers" items={selectedNode.upstream} onClick={(id) => setSelected(id)} />
                  <Block title="Downstream dependencies" items={selectedNode.downstream} onClick={(id) => setSelected(id)} />
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Common failure modes</div>
                    <ul className="list-disc pl-4 space-y-0.5 text-[var(--aws-navy)] text-sm">
                      {selectedNode.failures.map((f) => <li key={f}>{f}</li>)}
                    </ul>
                  </div>
                  {selectedNode.goto && (
                    <a href={selectedNode.goto} className="text-[var(--aws-blue)] hover:underline inline-flex items-center gap-1">Go to {selectedNode.label} <ChevronRight className="size-3.5" /></a>
                  )}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

const layerBlurbs: Record<LayerId, string> = {
  edge:     "Everything before the gateway: users, the CDN/WAF, and the external identity provider.",
  frontend: "The Vite/React tenant console, the React Native mobile companion, the operator-only console, and the floating AI assistant.",
  gateway:  "The single ingress for all services. Centralizes authN/Z, rate limits, blue/green and per-plan quotas.",
  services: "All business logic. Stateless, horizontally scalable, communicates via Kafka + HTTP and writes only to its owned data store.",
  data:     "The system of record. PostgreSQL primary with read replicas, Redis for hot paths, Elasticsearch for search/logs, and S3 for blobs.",
  external: "Third-party systems Sentinel integrates with via signed webhooks or OIDC.",
  infra:    "The platform substrate — Kubernetes and the observability stack that surfaces health, metrics, traces and logs.",
};

const troubleMatrix = [
  { symptom: "Login spinner / 401s storm",            componentId: "gateway", check: "Validate JWT signature + clock skew with IdP; check rate-limit counters per tenant." },
  { symptom: "Slow dashboards / charts blank",        componentId: "pg",      check: "Check primary-replica lag and slow query log; verify Redis hit ratio (>90%)." },
  { symptom: "AI chat not streaming",                  componentId: "ollama", check: "Test WS handshake at gateway; verify model isn't cold-starting; check WAF rules." },
  { symptom: "Invoices not generated",                componentId: "stripe", check: "Replay last Stripe webhook in Sentinel → Audit log; verify signing secret was rotated correctly." },
  { symptom: "No new findings after scan",            componentId: "analysis", check: "Check worker pod logs in K8s; confirm SBOM upload to S3 succeeded; look for OOM kills." },
  { symptom: "Pages render but no metrics in Grafana",componentId: "observ", check: "Verify OTel collector has not back-pressured; check Prom scrape config and Jaeger sampling." },
  { symptom: "ISO 27001 evidence missing",            componentId: "compliance", check: "Confirm Compliance Manager nightly workflow succeeded; check S3 Object Lock retention." },
  { symptom: "Pager not firing on P1",                componentId: "incident", check: "Check Temporal workflow status; verify PagerDuty webhook reachable from cluster." },
];

function Block({ title, items, onClick }: { title: string; items: string[]; onClick: (id: string) => void }) {
  if (!items.length) return null;
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">{title}</div>
      <div className="flex flex-wrap gap-1">
        {items.map((id) => {
          const n = nodes.find((nn) => nn.id === id);
          if (!n) return null;
          return (
            <button key={id} onClick={() => onClick(id)}
              className="text-xs px-1.5 py-0.5 rounded-sm bg-[var(--aws-surface-alt)] border border-[var(--aws-border)] text-[var(--aws-navy)] hover:border-[var(--aws-orange)]">
              {n.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
