import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Bot, Send, X, MessageCircle, Maximize2, Minimize2, GripVertical, Loader2 } from "lucide-react";

// ──────────────────────────────────────────────────────────────────
// In-house knowledge base — no external AI dependency
// ──────────────────────────────────────────────────────────────────
const KB: { keywords: string[]; answer: string }[] = [
  { keywords: ["what is sentinel","what does sentinel do","about sentinel","overview","platform"],
    answer: "Sentinel is a cloud-native DevSecOps platform that centralises security monitoring, compliance reporting, code analysis, policy management and multi-tenant billing in one console." },
  { keywords: ["log in","sign in","login","password","credentials","access"],
    answer: "Use your organisation email and the password set by your admin. If you forgot your password, contact your administrator or email sales@ssdc.cloud." },
  { keywords: ["dashboard","home","metrics","score"],
    answer: "The Dashboard shows your live security score, compliance score, total scans, open incidents, active tenants and registered users — all updated in real time." },
  { keywords: ["security monitoring","threat","alert","incident","siem"],
    answer: "Security Monitoring displays real-time alerts and incidents pulled from your connected sources. Each incident shows severity, affected resource and recommended remediation." },
  { keywords: ["compliance","soc2","iso27001","gdpr","hipaa","pci","framework","report"],
    answer: "Compliance tracks your posture against SOC 2 Type II, ISO 27001, GDPR, HIPAA and PCI-DSS. Click a framework to generate a full report as PDF or JSON." },
  { keywords: ["code analysis","scan","sast","upload","file"],
    answer: "Code Analysis lets you upload source files for static analysis. Results are grouped by severity (Critical, High, Medium, Low) with CWE IDs and remediation guidance." },
  { keywords: ["policy","policies","opa","rego","deny","audit","append","modify"],
    answer: "Platform Policies support OPA / Rego rules in four modes: Deny, Audit, Append and Modify. Group them into initiatives and assign them at tenant or global scope." },
  { keywords: ["user","users","rbac","role","directory","invite","team","member"],
    answer: "Users & RBAC lets admins invite members, assign roles (Admin, Operator, Viewer), and manage access per tenant. Users without a role default to Viewer." },
  { keywords: ["billing","plan","subscription","invoice","payment","paypal","upgrade","downgrade"],
    answer: "Billing lets you switch between Developer (free), Growth ($49/mo) and Enterprise (custom) plans. Payments are handled via PayPal. Invoices are available under the Invoices tab." },
  { keywords: ["developer sandbox","api key","sandbox","test key","credits"],
    answer: "Developer Sandbox provides API keys for integration testing. Each key shows last-used date and can be revoked instantly. Sandbox credits are tracked per tenant." },
  { keywords: ["reports","analytics","export","pdf","csv","download"],
    answer: "Reports & Analytics aggregates scan trends, compliance history and incident timelines. Reports can be exported as PDF or CSV from the top-right menu." },
  { keywords: ["tenant","multi-tenant","organisation","org","workspace"],
    answer: "A Tenant is an isolated workspace. Admins can create tenants, assign users to them, and manage their compliance settings independently." },
  { keywords: ["settings","profile","notification","theme","dark mode","appearance"],
    answer: "Settings covers your profile, notification preferences, appearance (light/dark), API access tokens and organisation-level configuration." },
  { keywords: ["trust center","status","uptime","operational","incident history"],
    answer: "The Trust Center shows real-time platform status, historical uptime, and current incident communications. All systems are monitored 24/7." },
  { keywords: ["docs","documentation","api docs","openapi","swagger","reference"],
    answer: "Full API documentation is available in the Docs section. It includes endpoint references, request/response schemas, authentication and code examples in cURL, Python and Node.js." },
  { keywords: ["support","help","contact","email","ticket","issue"],
    answer: "For support, email sales@ssdc.cloud or open a ticket via the Help menu in the top navigation bar. Enterprise customers have a dedicated Slack channel." },
  { keywords: ["two factor","2fa","mfa","multi factor","authenticator"],
    answer: "MFA can be enabled per user under Settings → Security. We support TOTP apps (Google Authenticator, Authy). Admins can enforce MFA org-wide." },
  { keywords: ["api","integration","webhook","rest","http","endpoint"],
    answer: "The Sentinel REST API is available at your gateway URL (port 4000). All endpoints require a Bearer token obtained via POST /api/auth/login." },
  { keywords: ["token","jwt","bearer","auth","authentication","authoriz"],
    answer: "Authentication uses JWT bearer tokens. Call POST /api/auth/login with your email and password. Tokens expire after 24 hours and must be refreshed." },
  { keywords: ["soc 2","soc2 report","type ii","type 2"],
    answer: "SOC 2 Type II reports cover Security, Availability, Confidentiality, Processing Integrity and Privacy trust service criteria over a 12-month period." },
  { keywords: ["iso 27001","iso27001","information security","isms"],
    answer: "ISO 27001 compliance tracks your Information Security Management System (ISMS) controls across 14 domains. Reports include gap analysis and remediation tasks." },
  { keywords: ["gdpr","general data protection","data privacy","dpo","data subject"],
    answer: "GDPR reporting covers lawful basis, data subject rights, breach notification timelines and DPA agreements. Generate an accountability report from the Compliance page." },
  { keywords: ["hipaa","health","phi","covered entity","business associate"],
    answer: "HIPAA compliance tracks safeguards for Protected Health Information (PHI). Sentinel maps controls to HIPAA Security Rule §164.312 technical safeguards." },
  { keywords: ["pci","pci-dss","payment card","cardholder","roc"],
    answer: "PCI-DSS compliance covers all 12 requirements for cardholder data protection. Generate a Report on Compliance (ROC) from the Compliance page." },
  { keywords: ["incident","open incident","close incident","resolve","acknowledge"],
    answer: "Incidents can be acknowledged, assigned and resolved from the Security Monitoring page. Closing an incident requires a resolution note for audit trail." },
  { keywords: ["severity","critical","high","medium","low","cvss","risk"],
    answer: "Sentinel uses four severity levels: Critical (CVSS ≥ 9), High (7–9), Medium (4–7) and Low (< 4). Filter by severity on any findings table." },
  { keywords: ["cve","vulnerability","cwe","owasp","injection"],
    answer: "Code Analysis maps findings to CWE IDs and OWASP Top 10 categories. Each finding links to remediation guidance and affected code line numbers." },
  { keywords: ["kubernetes","k8s","minikube","cluster","namespace","pod","deployment"],
    answer: "Sentinel runs on Kubernetes (namespace: devsecops-sentinel). The platform auto-scales with HPA policies and uses persistent volumes for database storage." },
  { keywords: ["docker","container","image","dockerfile","build"],
    answer: "All Sentinel microservices are containerised with Docker. Images are built locally with `eval $(minikube docker-env)` and tagged for the cluster registry." },
  { keywords: ["microservice","service","api gateway","ingest","notifier","policy service","rules engine"],
    answer: "Sentinel has 8 microservices: API Gateway, Ingest API, Notifier, Observability Collector, Policy Service, Rules Engine, Security Analyzer and Security Compliance." },
  { keywords: ["database","postgres","postgresql","db","schema","migration"],
    answer: "Sentinel uses PostgreSQL. The schema includes tables for users, tenants, incidents, scans, policies, compliance reports and audit logs." },
  { keywords: ["smtp","email","notification","alert email","zoho"],
    answer: "Outbound notifications use SMTP via Zoho Mail (smtppro.zoho.com:465). Configure recipients and alert thresholds under Settings → Notifications." },
  { keywords: ["glpi","asset","cmdb","itil","ticketing","helpdesk"],
    answer: "GLPI integration syncs IT assets and tickets. Configured with your GLPI API URL and tokens. Asset data appears in the Infrastructure view of the Admin Console." },
  { keywords: ["paypal","payment gateway","checkout","subscription payment"],
    answer: "PayPal Sandbox is configured for subscription billing. Plan upgrades trigger a PayPal payment flow. Go Live requires switching to the production PayPal credentials." },
  { keywords: ["admin console","debugger console","admin panel","super admin"],
    answer: "The Admin Console (debugger) is a separate interface for platform operators. It includes tenant management, GLPI assets, system logs and full infrastructure visibility." },
  { keywords: ["role","permission","access control","viewer","operator","admin role"],
    answer: "Three roles: Admin (full access), Operator (read/write on security and compliance), Viewer (read-only). Role assignments are per-tenant." },
  { keywords: ["scan fail","scan error","analysis fail","upload error"],
    answer: "If a scan fails, check that the file type is supported (JS, TS, Python, Go, Java, PHP, Ruby). Max file size is 10 MB. Check Security Analyzer service logs for details." },
  { keywords: ["how long","duration","time","how fast","performance","speed"],
    answer: "Most scans complete in under 30 seconds. Large codebases (> 5 MB) may take up to 2 minutes. Compliance report generation takes 5–10 seconds." },
  { keywords: ["price","cost","pricing","how much","fee","tier"],
    answer: "Developer: Free (5 users, 1 project). Growth: $49/month (50 users, 10 projects, priority support). Enterprise: Custom pricing with dedicated SLA." },
  { keywords: ["trial","free trial","demo","proof of concept","poc"],
    answer: "The Developer plan is permanently free with no credit card required. For an Enterprise proof of concept, contact sales@ssdc.cloud." },
  { keywords: ["sla","uptime guarantee","availability","99","service level"],
    answer: "Growth plans include 99.5% uptime SLA. Enterprise plans include 99.9% SLA with a dedicated support engineer and 4-hour response time." },
  { keywords: ["audit log","audit trail","activity log","who did","history"],
    answer: "Every user action is recorded in the audit log (read, write, delete, login). Logs are queryable by user, resource type, timestamp and action." },
  { keywords: ["export","backup","restore","data portability"],
    answer: "Compliance reports can be exported as PDF or JSON. Scan results export as CSV. Full data exports for GDPR data portability requests are available on request." },
  { keywords: ["onboarding","setup","getting started","first steps","new user"],
    answer: "Getting started: 1) Log in, 2) Create your first Tenant, 3) Invite team members, 4) Upload a code scan, 5) Connect a compliance framework. Full guide in Docs." },
  { keywords: ["custom policy","custom rule","write policy","create policy","new policy"],
    answer: "Create a custom policy by clicking 'New Policy' on the Policies page. Write your Rego rule in the editor, set the mode (Deny/Audit/Append/Modify) and assign it to a scope." },
  { keywords: ["revoke key","delete key","rotate key","api key management"],
    answer: "API keys can be revoked instantly from Developer Sandbox. Revoked keys stop working immediately. Generate a new key after revoking to maintain integrations." },
  { keywords: ["notification","notify","alert threshold","email alert"],
    answer: "Configure alert thresholds under Settings → Notifications. Alerts can be sent via email (SMTP) for new Critical/High findings, compliance drift and system events." },
  { keywords: ["roadmap","future","upcoming","planned","next version","feature request"],
    answer: "Sentinel roadmap includes: SBOM integration, GitLab/GitHub Actions CI connectors, AI-assisted remediation, and multi-cloud asset inventory. Contact sales@ssdc.cloud for feature requests." },
  { keywords: ["privacy","data retention","data storage","where is data stored"],
    answer: "All data is stored in your self-hosted PostgreSQL instance within your Kubernetes cluster. No customer data is sent to third-party services except for PayPal payment processing." },
  { keywords: ["dark","theme","appearance","color","ui"],
    answer: "Sentinel supports light and dark themes. Switch via Settings → Appearance or the theme toggle in the top navigation bar." },
];

const CONTACT_FALLBACK =
  "I don't have a specific answer for that yet. Please contact our team at sales@ssdc.cloud or visit the Docs page for detailed platform documentation.";

function localAnswer(question: string): string {
  const q = question.toLowerCase();
  for (const entry of KB) {
    if (entry.keywords.some((kw) => q.includes(kw))) return entry.answer;
  }
  return CONTACT_FALLBACK;
}

type Pos = { x: number; y: number };
type Size = { w: number; h: number };

const DEFAULT_SIZE: Size = { w: 380, h: 500 };
const EXPANDED_SIZE: Size = { w: 620, h: 720 };
const MIN_SIZE: Size = { w: 320, h: 360 };

export default function AssistantBot() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const loc = useLocation();

  const [pos, setPos] = useState<Pos>(() => ({
    x: window.innerWidth - DEFAULT_SIZE.w - 24,
    y: window.innerHeight - DEFAULT_SIZE.h - 24,
  }));
  const [fabPos, setFabPos] = useState<Pos>(() => ({
    x: window.innerWidth - 80,
    y: window.innerHeight - 80,
  }));
  const [size, setSize] = useState<Size>(DEFAULT_SIZE);

  const [messages, setMessages] = useState<{ role: "user" | "bot"; text: string }[]>([
    { role: "bot", text: "Hi! I'm Sentinel AI. Ask me about compliance frameworks, scan results, policies, billing, users or anything about the platform." },
  ]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);

  const ctx = loc.pathname.replace("/", "") || "console-home";
  const scrollRef = useRef<HTMLDivElement>(null);

  // Drag state lives in a ref — no re-renders during mouse move.
  const dragRef = useRef<{
    kind: "window" | "fab" | "resize";
    offX: number; offY: number;
    startW?: number; startH?: number; startX?: number; startY?: number;
  } | null>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = dragRef.current; if (!d) return;
      if (d.kind === "window") {
        const nx = Math.min(Math.max(0, e.clientX - d.offX), window.innerWidth - size.w);
        const ny = Math.min(Math.max(0, e.clientY - d.offY), window.innerHeight - size.h);
        setPos({ x: nx, y: ny });
      } else if (d.kind === "fab") {
        const nx = Math.min(Math.max(0, e.clientX - d.offX), window.innerWidth - 56);
        const ny = Math.min(Math.max(0, e.clientY - d.offY), window.innerHeight - 56);
        setFabPos({ x: nx, y: ny });
      } else if (d.kind === "resize") {
        const dx = e.clientX - (d.startX || 0);
        const dy = e.clientY - (d.startY || 0);
        const nw = Math.max(MIN_SIZE.w, Math.min((d.startW || size.w) + dx, window.innerWidth - pos.x));
        const nh = Math.max(MIN_SIZE.h, Math.min((d.startH || size.h) + dy, window.innerHeight - pos.y));
        setSize({ w: nw, h: nh });
      }
    };
    const onUp = () => { dragRef.current = null; document.body.style.userSelect = ""; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [size.w, size.h, pos.x, pos.y]);

  const startWindowDrag = (e: React.MouseEvent) => {
    dragRef.current = { kind: "window", offX: e.clientX - pos.x, offY: e.clientY - pos.y };
    document.body.style.userSelect = "none";
  };
  const startFabDrag = (e: React.MouseEvent) => {
    dragRef.current = { kind: "fab", offX: e.clientX - fabPos.x, offY: e.clientY - fabPos.y };
    document.body.style.userSelect = "none";
  };
  const startResize = (e: React.MouseEvent) => {
    e.stopPropagation();
    dragRef.current = { kind: "resize", offX: 0, offY: 0, startW: size.w, startH: size.h, startX: e.clientX, startY: e.clientY };
    document.body.style.userSelect = "none";
  };

  const fabDownAt = useRef<{ x: number; y: number; time: number } | null>(null);
  const onFabMouseDown = (e: React.MouseEvent) => {
    fabDownAt.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    startFabDrag(e);
  };
  const onFabMouseUp = (e: React.MouseEvent) => {
    const d = fabDownAt.current; fabDownAt.current = null;
    if (!d) return;
    if (Math.abs(e.clientX - d.x) < 4 && Math.abs(e.clientY - d.y) < 4) {
      let nx = fabPos.x + 56 - size.w;
      let ny = fabPos.y - size.h - 8;
      nx = Math.min(Math.max(0, nx), window.innerWidth - size.w);
      ny = Math.min(Math.max(0, ny), window.innerHeight - size.h);
      setPos({ x: nx, y: ny });
      setOpen(true);
    }
  };

  const toggleExpand = () => {
    if (expanded) { setSize(DEFAULT_SIZE); setExpanded(false); }
    else {
      const w = Math.min(EXPANDED_SIZE.w, window.innerWidth - 32);
      const h = Math.min(EXPANDED_SIZE.h, window.innerHeight - 32);
      setSize({ w, h });
      setPos((p) => ({ x: Math.min(p.x, window.innerWidth - w), y: Math.min(p.y, window.innerHeight - h) }));
      setExpanded(true);
    }
  };

  const send = async () => {
    const t = input.trim(); if (!t) return;
    setMessages((m) => [...m, { role: "user", text: t }]);
    setInput("");
    setThinking(true);
    // Simulate a brief "thinking" pause then return local KB answer
    await new Promise((r) => setTimeout(r, 400));
    const reply = localAnswer(t);
    setMessages((m) => [...m, { role: "bot", text: reply }]);
    setThinking(false);
  };

  if (!open) {
    return (
      <button
        onMouseDown={onFabMouseDown}
        onMouseUp={onFabMouseUp}
        style={{ left: fabPos.x, top: fabPos.y }}
        className="fixed z-50 size-14 rounded-full bg-[var(--aws-orange)] hover:bg-[var(--aws-orange-hover)] text-[var(--aws-navy)] shadow-lg flex items-center justify-center transition-colors cursor-grab active:cursor-grabbing ring-4 ring-[var(--aws-orange)]/20"
        aria-label="Open Sentinel AI assistant — drag to move"
        title="Sentinel AI (drag to move, click to open)"
      >
        <MessageCircle className="size-7" />
      </button>
    );
  }

  return (
    <div style={{ left: pos.x, top: pos.y, width: size.w, height: size.h }}
         className="fixed z-50 bg-white rounded-2xl shadow-2xl border border-[var(--aws-border)] flex flex-col overflow-hidden">
      <div onMouseDown={startWindowDrag}
           className="bg-[var(--aws-navy)] text-white px-3 py-2.5 flex items-center gap-2 cursor-grab active:cursor-grabbing select-none">
        <GripVertical className="size-4 text-white/40" />
        <div className="size-8 rounded-full bg-[var(--aws-orange)] flex items-center justify-center shrink-0">
          <Bot className="size-4 text-[var(--aws-navy)]" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm leading-tight">Sentinel AI</div>
          <div className="text-[10px] text-white/60 truncate">Context: /{ctx}</div>
        </div>
        <button onClick={toggleExpand} onMouseDown={(e)=>e.stopPropagation()}
                className="text-white/70 hover:text-white p-1 rounded hover:bg-white/10"
                aria-label={expanded ? "Restore size" : "Expand"}>
          {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
        </button>
        <button onClick={() => setOpen(false)} onMouseDown={(e)=>e.stopPropagation()}
                className="text-white/70 hover:text-white p-1 rounded hover:bg-white/10" aria-label="Close">
          <X className="size-4" />
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2 bg-[var(--aws-surface-alt)]">
        {messages.map((m, i) => (
          <div key={i}
               className={m.role === "user"
                 ? "ml-auto max-w-[80%] bg-[var(--aws-blue)] text-white text-sm rounded-lg rounded-br-sm px-3 py-2"
                 : "mr-auto max-w-[85%] bg-white text-[var(--aws-navy)] text-sm rounded-lg rounded-bl-sm px-3 py-2 border border-[var(--aws-border)]"}>
            {m.text}
          </div>
        ))}
        {thinking && (
          <div className="mr-auto max-w-[85%] bg-white text-[var(--aws-text-muted)] text-sm rounded-lg rounded-bl-sm px-3 py-2 border border-[var(--aws-border)] inline-flex items-center gap-2">
            <Loader2 className="size-3.5 animate-spin" /> Thinking…
          </div>
        )}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(); }}
            className="border-t border-[var(--aws-border)] p-2 flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)}
               disabled={thinking}
               placeholder="Ask about compliance, scans, billing, policies..."
               className="flex-1 text-sm px-3 py-2 rounded border border-[var(--aws-border)] focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] disabled:opacity-50" />
        <button type="submit" disabled={thinking || !input.trim()} aria-label="Send"
                className="size-9 rounded bg-[var(--aws-orange)] hover:bg-[var(--aws-orange-hover)] text-[var(--aws-navy)] flex items-center justify-center disabled:opacity-50 disabled:cursor-not-allowed">
          {thinking ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
        </button>
      </form>

      <div onMouseDown={startResize}
           className="absolute bottom-0 right-0 size-4 cursor-nwse-resize z-10"
           title="Drag to resize"
           style={{ background: "linear-gradient(135deg, transparent 0 50%, var(--aws-border) 50% 60%, transparent 60% 70%, var(--aws-border) 70% 80%, transparent 80% 90%, var(--aws-border) 90% 100%)" }} />
    </div>
  );
}