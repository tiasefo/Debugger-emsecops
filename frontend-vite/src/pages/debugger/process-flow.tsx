import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { Code, Shield, Users, Briefcase, UserCheck, Fingerprint, ArrowRight, ChevronRight, Play, CheckCircle, AlertCircle, RefreshCw } from "lucide-react";

type Step = {
  title: string;
  desc: string;
  icon: React.ComponentType<any>;
  detail?: string;
  action?: string;
};

type RoleFlow = {
  id: string;
  label: string;
  icon: React.ComponentType<any>;
  color: string;
  description: string;
  steps: Step[];
};

const flows: RoleFlow[] = [
  {
    id: "developer",
    label: "Developer Use Case",
    icon: Code,
    color: "#0972D3",
    description: "Daily workflow for engineers pushing code and verifying security posture.",
    steps: [
      { title: "Login to Console", desc: "OAuth via IdP → JWT issued", icon: UserCheck, detail: "Navigate to tenant console, authenticate via SSO. Session stored in Redis." },
      { title: "Connect Repository", desc: "GitHub / GitLab webhook", icon: Code, detail: "Link project to source control. OIDC token grants CI access to Sentinel API." },
      { title: "Push Code", desc: "Git commit triggers scan", icon: ArrowRight, detail: "On every PR, Sentinel receives webhook and queues scan job." },
      { title: "View Findings", desc: "SAST + SCA results in PR", icon: AlertCircle, detail: "Inline comments on PR with severity, file, line number. Click to open Finding Detail." },
      { title: "Apply Fix", desc: "Auto-fix or manual patch", icon: CheckCircle, detail: "Critical issues block merge. Click 'Apply Fix' for safe auto-remediation. Manual fixes require re-scan." },
      { title: "Re-scan", desc: "Verify fix resolved issue", icon: RefreshCw, detail: "Push fix commit → re-scan triggered → PR status updates to green." },
      { title: "Merge & Deploy", desc: "Security gate passed", icon: CheckCircle, detail: "Compliance badge embedded. Pipeline proceeds to staging / production." },
    ],
  },
  {
    id: "engineer",
    label: "Security Engineer Use Case",
    icon: Shield,
    color: "#D13212",
    description: "Threat hunting, rule tuning, and incident response workflow.",
    steps: [
      { title: "Dashboard Review", desc: "Security KPIs + threat feed", icon: AlertCircle, detail: "Open Security page. Review open incidents, vulnerability trends, scan results." },
      { title: "Tune Rules", desc: "Add correlation / ML rules", icon: Code, detail: "Navigate to Rule Engine. Load/unload rules. Adjust thresholds to reduce noise." },
      { title: "Run Custom Scan", desc: "Targeted security analysis", icon: ArrowRight, detail: "Trigger ad-hoc scan on specific branch or container image." },
      { title: "Investigate Incident", desc: "Timeline + evidence", icon: AlertCircle, detail: "Click incident → view affected assets, related findings, audit trail." },
      { title: "Create Ticket", desc: "GLPI / Jira integration", icon: CheckCircle, detail: "Escalate to remediation team. Attach evidence package from S3." },
      { title: "Post-mortem", desc: "Document root cause", icon: RefreshCw, detail: "Write post-mortem in Sentinel. Auto-generates report from incident timeline." },
      { title: "Update Playbook", desc: "Close feedback loop", icon: CheckCircle, detail: "If new attack vector found, update detection rule and incident playbook." },
    ],
  },
  {
    id: "manager",
    label: "Manager / Executive Use Case",
    icon: Briefcase,
    color: "#1D8102",
    description: "Reporting, compliance posture, and team oversight.",
    steps: [
      { title: "Executive Dashboard", desc: "High-level security posture", icon: AlertCircle, detail: "Open Dashboard. View security score, compliance %, open P1 count." },
      { title: "Compliance Overview", desc: "SOC 2 / ISO / GDPR", icon: CheckCircle, detail: "Navigate to Compliance. Review framework scores, missing controls, evidence gaps." },
      { title: "Generate Report", desc: "One-click PDF / CSV", icon: ArrowRight, detail: "Click 'Export' on any page. Choose format, date range, tenant scope." },
      { title: "Review Incidents", desc: "P1 + SLA tracking", icon: AlertCircle, detail: "Security page → filter by severity. Check mean-time-to-resolution trends." },
      { title: "Team Review", desc: "User activity + audit", icon: Users, detail: "Admin Console → Audit Log. Review operator actions, impersonation events." },
      { title: "Policy Decision", desc: "Approve new controls", icon: CheckCircle, detail: "Based on findings, approve new policy in Rule Engine. Enforced fleet-wide." },
      { title: "Stakeholder Report", desc: "Board-ready summary", icon: RefreshCw, detail: "Reports page → 'Executive Summary' template. Auto-filled with current data." },
    ],
  },
  {
    id: "iam",
    label: "IAM / Identity Team Use Case",
    icon: Fingerprint,
    color: "#FF9900",
    description: "User lifecycle, RBAC, and tenant isolation management.",
    steps: [
      { title: "User Onboarding", desc: "Create user + assign role", icon: UserCheck, detail: "Admin Console → Users. Create user, assign role (admin, dev, operator, etc.), map to tenant." },
      { title: "Configure RBAC", desc: "Permissions per tenant", icon: Code, detail: "Set read/write/admin permissions. Enforced at Gateway middleware + DB RLS." },
      { title: "API Key Provisioning", desc: "Service-to-service auth", icon: ArrowRight, detail: "Settings → API Keys. Generate scoped key with projectId. Rotate quarterly." },
      { title: "Impersonation", desc: "Debug tenant issues", icon: AlertCircle, detail: "Admin Console → Tenants. Click 'Impersonate'. All actions logged to audit trail." },
      { title: "Offboarding", desc: "Revoke access", icon: CheckCircle, detail: "Deactivate user → Redis session purged → API keys revoked → audit log entry created." },
      { title: "Review Permissions", desc: "Quarterly access review", icon: RefreshCw, detail: "Export Users CSV. Cross-check with HR system. Remove stale permissions." },
      { title: "Compliance Evidence", desc: "IAM controls for audit", icon: CheckCircle, detail: "Audit Log → filter by action='Created user'. Export for compliance auditor." },
    ],
  },
  {
    id: "cyber",
    label: "Cybersecurity / SOC Use Case",
    icon: Shield,
    color: "#7B61FF",
    description: "24/7 monitoring, threat detection, and forensic investigation.",
    steps: [
      { title: "SOC Dashboard", desc: "Real-time threat feed", icon: AlertCircle, detail: "Security page → Threat Feed. Monitor KEV, CVE announcements, IOC matches." },
      { title: "Alert Triage", desc: "Correlate signals", icon: Code, detail: "Rules Engine fires on multi-signal correlation. Review alert confidence score." },
      { title: "Incident Creation", desc: "Escalate to P1/P2/P3", icon: ArrowRight, detail: "Click alert → Create incident. Auto-assigns based on on-call rotation." },
      { title: "Forensic Collection", desc: "Capture evidence", icon: AlertCircle, detail: "Collect logs, traces, scan results into evidence locker (S3 with Object Lock)." },
      { title: "Containment", desc: "Isolate affected assets", icon: CheckCircle, detail: "Trigger IaC policy to revoke IAM keys, isolate VPC, or block IPs via WAF." },
      { title: "Notify Stakeholders", desc: "Multi-channel alert", icon: RefreshCw, detail: "Notifier sends Slack + Email + PagerDuty. Include incident timeline link." },
      { title: "Close & Report", desc: "Document resolution", icon: CheckCircle, detail: "Update incident status → resolved. Generate incident report for compliance archive." },
    ],
  },
];

export default function ProcessFlowPage() {
  const [activeRole, setActiveRole] = useState<string>("developer");
  const [activeStep, setActiveStep] = useState<number | null>(null);

  const role = flows.find((f) => f.id === activeRole)!;

  return (
    <div>
      <PageHeader title="Process Flow" description="Visual step-by-step simulations of how each role uses the DevSecOps Sentinel platform."
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Process Flow" }]} />

      <div className="p-6 space-y-6">
        {/* Role selector */}
        <div className="flex flex-wrap gap-2">
          {flows.map((f) => {
            const Icon = f.icon;
            const isActive = f.id === activeRole;
            return (
              <button key={f.id} onClick={() => { setActiveRole(f.id); setActiveStep(null); }}
                className={`flex items-center gap-2 px-4 py-2 rounded text-sm font-medium transition-colors border ${
                  isActive ? "text-white border-transparent" : "bg-white text-[var(--aws-navy)] border-[var(--aws-border)] hover:bg-[var(--aws-surface-alt)]"
                }`}
                style={isActive ? { backgroundColor: f.color } : {}}>
                <Icon className="size-4" />
                {f.label}
              </button>
            );
          })}
        </div>

        {/* Role description */}
        <div className="bg-white border border-[var(--aws-border)] rounded p-4 flex items-start gap-3">
          <role.icon className="size-5 shrink-0" style={{ color: role.color }} />
          <div className="text-sm">
            <div className="font-semibold text-[var(--aws-navy)]">{role.label}</div>
            <div className="text-[var(--aws-text-muted)] mt-0.5">{role.description}</div>
          </div>
        </div>

        {/* Process flow steps */}
        <div className="bg-white border border-[var(--aws-border)] rounded p-6">
          <div className="flex items-center gap-1 overflow-x-auto pb-4">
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
                    {step.action && <div className="mt-1 text-[9px] px-1.5 py-0.5 rounded bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] font-semibold">{step.action}</div>}
                  </button>
                  {i < role.steps.length - 1 && <ChevronRight className="size-4 text-[var(--aws-text-muted)]" />}
                </div>
              );
            })}
          </div>

          {/* Step detail panel */}
          {activeStep !== null && (
            <div className="mt-4 border-t border-[var(--aws-border)] pt-4">
              <div className="flex items-start gap-3">
                <div className="size-10 rounded-full flex items-center justify-center shrink-0 text-white" style={{ backgroundColor: role.color }}>
                  {(() => {
                    const SIcon = role.steps[activeStep].icon;
                    return <SIcon className="size-5" />;
                  })()}
                </div>
                <div>
                  <div className="font-semibold text-sm text-[var(--aws-navy)]">
                    Step {activeStep + 1}: {role.steps[activeStep].title}
                  </div>
                  <div className="text-sm text-[var(--aws-text-muted)] mt-1">{role.steps[activeStep].detail}</div>
                  {role.steps[activeStep].action && (
                    <div className="mt-2 inline-flex items-center gap-1 text-xs px-2 py-1 rounded bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] font-semibold">
                      <Play className="size-3" /> {role.steps[activeStep].action}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* All roles summary */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
          {flows.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.id} className="bg-white border border-[var(--aws-border)] rounded p-3">
                <div className="flex items-center gap-2 mb-2">
                  <Icon className="size-4" style={{ color: f.color }} />
                  <div className="text-xs font-semibold text-[var(--aws-navy)]">{f.label}</div>
                </div>
                <div className="text-[10px] text-[var(--aws-text-muted)]">{f.steps.length} steps · {f.description.slice(0, 50)}...</div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
