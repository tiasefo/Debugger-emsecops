import { useState, useRef } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { useToast } from "@/components/common/Toast";
import { BookOpen, Sparkles, Search, ExternalLink, Copy, Code, Shield, Users, Briefcase, UserCheck, Fingerprint, ChevronRight } from "lucide-react";

const sections = [
  { id: "overview",  label: "Overview" },
  { id: "getting-started", label: "Getting Started" },
  { id: "architecture", label: "Architecture" },
  { id: "onboarding", label: "Onboarding" },
  { id: "scans",     label: "Running Scans" },
  { id: "policies",  label: "Policies" },
  { id: "api",       label: "API reference" },
  { id: "faq",       label: "FAQ" },
  { id: "changelog", label: "Changelog" },
];

export default function DocsPage() {
  const toast = useToast();
  const [q, setQ] = useState("");;
  const refs = useRef<Record<string, HTMLDivElement | null>>({});
  const jump = (id: string) => refs.current[id]?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div>
      <PageHeader
        title="Documentation"
        description="Everything you need to ship securely with Sentinel — onboarding, architecture, runbooks, API reference and FAQ."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Documentation" }]}
        actions={
          <AwsButton variant="primary" onClick={() => toast.show("Opening AI helper…", "info")}>
            <Sparkles className="size-3.5" />Ask the docs
          </AwsButton>
        }
      />

      <div className="p-6 grid grid-cols-12 gap-6">
        <aside className="col-span-12 md:col-span-3 lg:col-span-3">
          <div className="sticky top-24 space-y-3">
            <div className="relative">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search docs…"
                className="w-full bg-white border border-[var(--input)] rounded h-9 pl-9 pr-3 text-sm" />
            </div>
            <nav className="bg-white border border-[var(--aws-border)] rounded">
              {sections.filter((s) => !q || s.label.toLowerCase().includes(q.toLowerCase())).map((s) => (
                <button key={s.id} onClick={() => jump(s.id)} className="w-full text-left px-3 py-2 text-sm hover:bg-[var(--aws-surface-alt)] text-[var(--aws-navy)] border-b border-[var(--aws-border)] last:border-0">{s.label}</button>
              ))}
            </nav>
          </div>
        </aside>

        <main className="col-span-12 md:col-span-9 lg:col-span-9 space-y-8">
          <Section id="overview" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)] flex items-center gap-2"><BookOpen className="size-5 text-[var(--aws-orange)]" /> Overview</h2>
            <p className="text-sm text-[var(--aws-text-muted)] mt-2">
              DevSecOps Sentinel unifies security monitoring, compliance, code analysis and infrastructure governance in a single
              console designed for production scale. This documentation walks you through onboarding, scanning, policies and the public API.
            </p>
            <Callout title="What's new">
              The platform now ships with Billing, RBAC and Azure-Policy-style governance. Operator views live separately at <code>/debugger</code>.
            </Callout>
          </Section>

          <Section id="getting-started" refs={refs}>
            <GettingStartedSection />
          </Section>

          <Section id="architecture" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">Architecture</h2>
            <p className="text-sm text-[var(--aws-text-muted)] mt-2">
              Sentinel runs on Kubernetes with a Kong / Envoy gateway, a microservices core, PostgreSQL + Redis + Elasticsearch for state, and an observability stack
              (Prometheus, Grafana, Jaeger). For a complete interactive view, operators can use the Knowledge Base diagram.
            </p>
          </Section>

          <Section id="onboarding" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">Onboarding</h2>
            <ol className="text-sm text-[var(--aws-navy)] mt-2 space-y-2 list-decimal pl-5">
              <li>Connect at least one source control provider in <strong>Settings → Integrations</strong>.</li>
              <li>Invite teammates from <strong>Users</strong> and assign roles.</li>
              <li>Define enforcement policies or import an initiative from <strong>Policies</strong>.</li>
              <li>Trigger a scan from <strong>Code Analysis</strong> and review the findings.</li>
            </ol>
          </Section>

          <Section id="scans" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">Running Scans</h2>
            <p className="text-sm text-[var(--aws-text-muted)] mt-2">Sentinel ships SAST, SCA, IaC, container and secrets scanners. Trigger any of them via the UI or the public API.</p>
            <CodeBlock>{`curl -X POST https://api.sentinel.example/v1/scans \\
  -H "Authorization: Bearer $SENTINEL_TOKEN" \\
  -d '{ "type": "SAST", "repo": "github.com/acme/api" }'`}</CodeBlock>
          </Section>

          <Section id="policies" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">Policies</h2>
            <p className="text-sm text-[var(--aws-text-muted)] mt-2">
              Policy effects are <code>Deny</code>, <code>Audit</code>, <code>Append</code>, <code>Modify</code> and <code>DeployIfNotExists</code>. Group them into
              initiatives, assign at any scope, and request exemptions when needed.
            </p>
          </Section>

          <Section id="api" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">API reference</h2>
            <Table headers={["Method", "Endpoint", "Description"]}>
              <tr><Td>GET</Td><Td><code>/v1/findings</code></Td><Td>List findings for the current tenant.</Td></tr>
              <tr><Td>POST</Td><Td><code>/v1/scans</code></Td><Td>Trigger a new scan.</Td></tr>
              <tr><Td>GET</Td><Td><code>/v1/policies</code></Td><Td>List policy definitions.</Td></tr>
              <tr><Td>POST</Td><Td><code>/v1/policies/assignments</code></Td><Td>Assign a policy to a scope.</Td></tr>
            </Table>
          </Section>

          <Section id="faq" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">FAQ</h2>
            <FAQ q="How are tenants isolated?" a="Each tenant has its own logical schema with row-level security and a dedicated KMS key envelope." />
            <FAQ q="Can I run Sentinel in my own VPC?" a="Yes, the Enterprise plan supports VPC peering and BYOK key management." />
            <FAQ q="Are old logs accessible?" a="Up to 365 days on Enterprise, 30 days on Business and 7 days on Developer." />
          </Section>

          <Section id="changelog" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">Changelog</h2>
            <ChangelogItem version="2026.06.0" date="Jun 1, 2026">
              Operator console split into <code>/debugger</code>. Knowledge Base diagram added.
            </ChangelogItem>
            <ChangelogItem version="2026.05.0" date="May 4, 2026">
              Billing, RBAC and Platform Policies promoted to GA.
            </ChangelogItem>
            <ChangelogItem version="2026.04.0" date="Apr 3, 2026">
              Floating AI assistant; movable, resizable and expandable.
            </ChangelogItem>
            <a href="#" className="text-[var(--aws-blue)] hover:underline inline-flex items-center gap-1 mt-2">View full changelog <ExternalLink className="size-3.5" /></a>
          </Section>
        </main>
      </div>
    </div>
  );
}

// ---------- Customer-facing Getting Started / Process Flow (no whitelabeled tools) ----------

type CustStep = { title: string; desc: string; icon: React.ComponentType<any>; detail: string; action: string };
type CustFlow = { id: string; label: string; icon: React.ComponentType<any>; color: string; steps: CustStep[] };

const custFlows: CustFlow[] = [
  {
    id: "developer",
    label: "Developer",
    icon: Code,
    color: "#0972D3",
    steps: [
      { title: "Sign In", desc: "SSO / OAuth login", icon: UserCheck, detail: "Navigate to the Sentinel console and authenticate with your organization's identity provider. Your session is secured with short-lived tokens.", action: "Go to Login" },
      { title: "Connect Repo", desc: "Link GitHub / GitLab", icon: Code, detail: "From Settings → Integrations, authorize Sentinel to access your source control. Webhooks are auto-configured for scan triggers.", action: "Settings → Integrations" },
      { title: "Push Code", desc: "Commit triggers scan", icon: ChevronRight, detail: "Every pull request automatically queues a security scan. No manual action needed — Sentinel listens for repository events.", action: "Start Coding" },
      { title: "Review Findings", desc: "Inline PR comments", icon: Shield, detail: "Open any pull request to see Sentinel findings inline — severity, file, line number, and remediation guidance.", action: "View Security" },
      { title: "Apply Fix", desc: "One-click remediation", icon: Users, detail: "For supported issues, click 'Apply Fix' in the PR or console. Sentinel generates a patch and opens a suggestion.", action: "Apply Fix" },
      { title: "Re-scan", desc: "Verify resolution", icon: ChevronRight, detail: "Push the fix commit. Sentinel re-scans automatically and updates the PR status to green.", action: "Re-scan" },
      { title: "Merge & Deploy", desc: "Security gate passed", icon: UserCheck, detail: "With zero critical findings, merge the PR. The compliance badge confirms your code meets policy requirements.", action: "Merge" },
    ],
  },
  {
    id: "security",
    label: "Security Engineer",
    icon: Shield,
    color: "#D13212",
    steps: [
      { title: "Dashboard", desc: "Threat feed & KPIs", icon: Shield, detail: "Open the Security page for real-time threat intelligence, vulnerability trends, and open incident counts across all projects.", action: "Open Security" },
      { title: "Tune Rules", desc: "Reduce alert noise", icon: Code, detail: "Navigate to Compliance → Rules. Adjust severity thresholds, enable or disable checks, and load custom policies.", action: "Compliance → Rules" },
      { title: "Run Scan", desc: "Targeted analysis", icon: ChevronRight, detail: "From the Analysis page, trigger ad-hoc scans on specific repositories, branches, or container images.", action: "New Scan" },
      { title: "Investigate", desc: "Incident timeline", icon: Shield, detail: "Click any incident to see affected assets, correlated findings, audit trail, and assigned owners.", action: "View Incident" },
      { title: "Escalate", desc: "Create ticket", icon: Users, detail: "Escalate incidents to your remediation team directly from Sentinel. Evidence and timeline are attached automatically.", action: "Escalate" },
      { title: "Post-mortem", desc: "Document learnings", icon: ChevronRight, detail: "Write a post-mortem in the incident timeline. Sentinel auto-generates a summary report for stakeholder review.", action: "Write Report" },
      { title: "Update Playbook", desc: "Close the loop", icon: UserCheck, detail: "If a new attack vector was found, update detection rules and incident response playbooks for the whole team.", action: "Update Rules" },
    ],
  },
  {
    id: "manager",
    label: "Manager / Executive",
    icon: Briefcase,
    color: "#1D8102",
    steps: [
      { title: "Dashboard", desc: "Security posture at a glance", icon: Shield, detail: "The Dashboard shows your overall security score, compliance percentage, open P1 incidents, and scan coverage.", action: "Open Dashboard" },
      { title: "Compliance", desc: "SOC 2 / ISO / GDPR", icon: UserCheck, detail: "Navigate to Compliance to review framework scores, missing controls, and evidence gaps with clear ownership.", action: "Compliance" },
      { title: "Generate Report", desc: "One-click export", icon: Code, detail: "From any page, click Export. Choose PDF, CSV, or JSON format, select date range, and get board-ready reports.", action: "Export" },
      { title: "Review Incidents", desc: "P1 + SLA tracking", icon: Shield, detail: "Filter incidents by severity and status. Track mean-time-to-resolution trends and SLA compliance.", action: "Security → Incidents" },
      { title: "Team Activity", desc: "Audit & access review", icon: Users, detail: "Review user activity, scan triggers, and policy changes from the audit trail. Track who did what and when.", action: "Audit Trail" },
      { title: "Policy Decision", desc: "Approve new controls", icon: UserCheck, detail: "Based on findings, approve new security policies in the Policies page. Changes are enforced fleet-wide within minutes.", action: "Policies" },
      { title: "Stakeholder Report", desc: "Board summary", icon: ChevronRight, detail: "Use the Reports page with the 'Executive Summary' template. It auto-fills with current data and trends.", action: "Reports" },
    ],
  },
  {
    id: "iam",
    label: "IAM / Identity Admin",
    icon: Fingerprint,
    color: "#FF9900",
    steps: [
      { title: "Add Users", desc: "Invite teammates", icon: UserCheck, detail: "From Settings → Users, invite team members by email. Assign roles: Admin, Security Engineer, Developer, or Viewer.", action: "Settings → Users" },
      { title: "Configure RBAC", desc: "Fine-grained access", icon: Code, detail: "Set read, write, or admin permissions per tenant. Sentinel enforces these at the API gateway and database layer.", action: "Configure Roles" },
      { title: "API Keys", desc: "Service-to-service auth", icon: ChevronRight, detail: "Generate scoped API keys in Settings → API Keys. Each key is tied to a project and can be revoked anytime.", action: "New API Key" },
      { title: "Test Access", desc: "Verify permissions", icon: Shield, detail: "Log in as a test user to verify that role restrictions work correctly. Check that sensitive actions are blocked.", action: "Test Access" },
      { title: "Offboard", desc: "Revoke cleanly", icon: Users, detail: "Deactivate a user to instantly purge their sessions and revoke all associated API keys. An audit log entry is created automatically.", action: "Deactivate User" },
      { title: "Review Access", desc: "Quarterly audit", icon: UserCheck, detail: "Export the full user list as CSV. Cross-check with your HR system and remove stale permissions.", action: "Export CSV" },
      { title: "Compliance Evidence", desc: "IAM controls for audit", icon: ChevronRight, detail: "The Audit Log captures every user creation, role change, and login. Export for compliance auditors.", action: "Audit Log" },
    ],
  },
  {
    id: "compliance",
    label: "Compliance Officer",
    icon: Briefcase,
    color: "#7B61FF",
    steps: [
      { title: "Frameworks", desc: "Select standards", icon: Shield, detail: "Open Compliance → Frameworks. Choose from SOC 2, ISO 27001, GDPR, HIPAA, PCI DSS, or custom frameworks.", action: "Compliance → Frameworks" },
      { title: "Controls", desc: "Map requirements", icon: Code, detail: "Each framework maps to specific controls. Assign owners, set review cadence, and track evidence collection status.", action: "Manage Controls" },
      { title: "Evidence", desc: "Collect artifacts", icon: ChevronRight, detail: "Upload scan results, policy documents, and configuration exports as evidence. Sentinel timestamps and hashes each file.", action: "Upload Evidence" },
      { title: "Assess", desc: "Run compliance scan", icon: Shield, detail: "Trigger a compliance assessment. Sentinel evaluates controls against your infrastructure and generates a gap report.", action: "Run Assessment" },
      { title: "Review Gaps", desc: "See what's missing", icon: Users, detail: "The gap report shows failed controls, missing evidence, and recommended remediation steps with severity.", action: "View Gaps" },
      { title: "Remediate", desc: "Fix and re-assess", icon: UserCheck, detail: "Assign remediation tasks to owners. After fixes are applied, re-run the assessment to verify compliance.", action: "Assign Tasks" },
      { title: "Export Report", desc: "Audit-ready package", icon: ChevronRight, detail: "Generate a complete compliance report with evidence links, control statuses, and executive summary.", action: "Export Report" },
    ],
  },
];

function GettingStartedSection() {
  const [activeRole, setActiveRole] = useState("developer");
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const role = custFlows.find((f) => f.id === activeRole)!;

  return (
    <div>
      <h2 className="text-xl font-semibold text-[var(--aws-navy)] flex items-center gap-2 mb-3">
        <Sparkles className="size-5 text-[var(--aws-orange)]" /> Getting Started — Process Flows
      </h2>
      <p className="text-sm text-[var(--aws-text-muted)] mb-4">
        Step-by-step guides tailored to your role. Click any step to see exactly what to do and where to navigate in Sentinel.
      </p>

      {/* Role selector */}
      <div className="flex flex-wrap gap-2 mb-4">
        {custFlows.map((f) => {
          const Icon = f.icon;
          const isActive = f.id === activeRole;
          return (
            <button key={f.id} onClick={() => { setActiveRole(f.id); setActiveStep(null); }}
              className={`flex items-center gap-2 px-4 py-2 rounded text-sm font-medium transition-colors border ${
                isActive ? "text-white border-transparent" : "bg-white text-[var(--aws-navy)] border-[var(--aws-border)] hover:bg-[var(--aws-surface-alt)]"
              }`}
              style={isActive ? { backgroundColor: f.color } : {}}>
              <Icon className="size-4" /> {f.label}
            </button>
          );
        })}
      </div>

      {/* Role description */}
      <div className="bg-[var(--aws-blue)]/5 border border-[var(--aws-blue)]/20 rounded p-3 mb-4 flex items-start gap-2 text-sm">
        <role.icon className="size-5 text-[var(--aws-blue)] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-[var(--aws-navy)]">{role.label} workflow:</span>
          <span className="text-[var(--aws-text-muted)] ml-1">{role.steps.length} steps from first login to full platform leverage.</span>
        </div>
      </div>

      {/* Steps */}
      <div className="flex items-center gap-1 overflow-x-auto pb-3">
        {role.steps.map((step, i) => {
          const StepIcon = step.icon;
          const isActive = activeStep === i;
          return (
            <div key={i} className="flex items-center gap-1 shrink-0">
              <button onClick={() => setActiveStep(isActive ? null : i)}
                className={`flex flex-col items-center min-w-[110px] p-3 rounded border transition-all ${
                  isActive ? "border-[var(--aws-orange)] bg-[var(--aws-orange)]/5 shadow-sm" : "border-[var(--aws-border)] hover:border-[var(--aws-orange)]/40 bg-white"
                }`}>
                <div className={`size-8 rounded-full flex items-center justify-center mb-1 ${isActive ? "text-white" : "text-[var(--aws-text-muted)]"}`}
                  style={isActive ? { backgroundColor: role.color } : { backgroundColor: "#F2F4F4" }}>
                  <StepIcon className="size-4" />
                </div>
                <div className="text-[10px] font-bold text-[var(--aws-navy)] text-center leading-tight">{step.title}</div>
                <div className="text-[9px] text-[var(--aws-text-muted)] text-center mt-0.5">{step.desc}</div>
              </button>
              {i < role.steps.length - 1 && <ChevronRight className="size-4 text-[var(--aws-text-muted)]" />}
            </div>
          );
        })}
      </div>

      {/* Step detail panel */}
      {activeStep !== null && (
        <div className="bg-white border border-[var(--aws-border)] rounded p-4">
          <div className="flex items-start gap-3">
            <div className="size-10 rounded-full flex items-center justify-center shrink-0 text-white" style={{ backgroundColor: role.color }}>
              {(() => { const SIcon = role.steps[activeStep].icon; return <SIcon className="size-5" />; })()}
            </div>
            <div>
              <div className="font-semibold text-sm text-[var(--aws-navy)]">
                Step {activeStep + 1}: {role.steps[activeStep].title}
              </div>
              <div className="text-sm text-[var(--aws-text-muted)] mt-1">{role.steps[activeStep].detail}</div>
              <div className="mt-2 inline-flex items-center gap-1 text-xs px-2 py-1 rounded bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] font-semibold">
                {role.steps[activeStep].action}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Section({ id, children, refs }: { id: string; children: React.ReactNode; refs: React.MutableRefObject<Record<string, HTMLDivElement | null>> }) {
  return <div id={id} ref={(el) => { refs.current[id] = el; }} className="bg-white border border-[var(--aws-border)] rounded p-5">{children}</div>;
}
function Callout({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-3 p-3 rounded border border-[var(--aws-orange)]/30 bg-[var(--aws-orange)]/10 text-sm text-[var(--aws-navy)]">
      <div className="font-semibold text-[var(--aws-orange)] mb-1">{title}</div>
      {children}
    </div>
  );
}
function CodeBlock({ children }: { children: string }) {
  const toast = useToast();
  return (
    <div className="relative mt-3">
      <pre className="bg-[#0F172A] text-[#E5E7EB] text-[12.5px] leading-relaxed p-3 rounded overflow-x-auto"><code>{children}</code></pre>
      <button onClick={() => { navigator.clipboard?.writeText(children); toast.show("Copied to clipboard", "success"); }}
        className="absolute top-2 right-2 inline-flex items-center gap-1 text-xs text-white/70 hover:text-white bg-white/5 rounded px-2 py-1">
        <Copy className="size-3" />Copy
      </button>
    </div>
  );
}
function Table({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div className="mt-3 border border-[var(--aws-border)] rounded overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
          <tr>{headers.map((h) => <th key={h} className="text-left font-semibold px-4 py-2.5">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-[var(--aws-border)]">{children}</tbody>
      </table>
    </div>
  );
}
function Td({ children }: { children: React.ReactNode }) { return <td className="px-4 py-2.5 align-middle">{children}</td>; }
function FAQ({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-[var(--aws-border)] last:border-0">
      <button onClick={() => setOpen((o) => !o)} className="w-full text-left py-3 font-semibold text-[var(--aws-navy)] flex items-center justify-between">
        {q} <span className="text-[var(--aws-text-muted)]">{open ? "−" : "+"}</span>
      </button>
      {open && <p className="text-sm text-[var(--aws-text-muted)] pb-3">{a}</p>}
    </div>
  );
}
function ChangelogItem({ version, date, children }: { version: string; date: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 py-3 border-b border-[var(--aws-border)] last:border-0">
      <div className="w-32 shrink-0">
        <div className="font-mono text-xs font-semibold text-[var(--aws-info)]">{version}</div>
        <div className="text-[11px] text-[var(--aws-text-muted)]">{date}</div>
      </div>
      <div className="text-sm text-[var(--aws-navy)] flex-1">{children}</div>
    </div>
  );
}