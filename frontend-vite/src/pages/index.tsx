import { Link, Navigate } from "react-router-dom";
import {
  LayoutDashboard, ShieldAlert, ClipboardCheck, Code2, Cloud, BarChart3,
  Settings, BookOpen, ArrowRight, Sparkles, Star, Clock,
  CreditCard, Users, Shield, CheckCircle2, Zap, Lock, Globe,
  ChevronRight, Play,
} from "lucide-react";
import { useAuth } from "@/lib/auth";

// ── Logged-in: console home ─────────────────────────────────────────────────

const services = [
  { to: "/dashboard", title: "Dashboard", desc: "Real-time security posture, vulnerabilities and KPIs across your fleet.", icon: LayoutDashboard, color: "#FF9900" },
  { to: "/security", title: "Security Monitoring", desc: "Threat intel, vulnerability scanning, incident management.", icon: ShieldAlert, color: "#D13212" },
  { to: "/compliance", title: "Compliance", desc: "SOC 2, ISO 27001, GDPR, HIPAA, PCI DSS. Continuous controls.", icon: ClipboardCheck, color: "#1D8102" },
  { to: "/analysis", title: "Code Analysis", desc: "SAST, DAST, SCA, IaC and container scanning.", icon: Code2, color: "#0972D3" },
  { to: "/infrastructure", title: "Infrastructure", desc: "Asset inventory, repos, cloud accounts and regions.", icon: Cloud, color: "#146EB4" },
  { to: "/reports", title: "Reports & Analytics", desc: "Exportable executive reports, trends and audits.", icon: BarChart3, color: "#B7791F" },
  { to: "/policies", title: "Platform Policies", desc: "Define, assign and enforce governance policies and initiatives.", icon: Shield, color: "#7B61FF" },
  { to: "/users", title: "User Management", desc: "Directory, RBAC roles, groups, SCIM, invitations.", icon: Users, color: "#0972D3" },
  { to: "/billing", title: "Billing & Plans", desc: "Subscriptions, invoices, usage, payment methods and tenants.", icon: CreditCard, color: "#1D8102" },
  { to: "/settings", title: "Settings", desc: "Profile, integrations, notifications and API keys.", icon: Settings, color: "#5F6B7A" },
  { to: "/docs", title: "Documentation", desc: "Architecture, runbooks, API reference and onboarding.", icon: BookOpen, color: "#5F6B7A" },
];

const recents = [
  { to: "/security", title: "Security Monitoring", icon: ShieldAlert },
  { to: "/compliance", title: "Compliance", icon: ClipboardCheck },
  { to: "/dashboard", title: "Dashboard", icon: LayoutDashboard },
  { to: "/policies", title: "Platform Policies", icon: Shield },
  { to: "/users", title: "User Management", icon: Users },
];

const favorites = [
  { to: "/dashboard", title: "Production Dashboard", region: "us-west-2" },
  { to: "/security", title: "P1 Incidents Queue", region: "global" },
  { to: "/billing", title: "Billing & Plans", region: "global" },
];

function ConsoleHome({ user }: { user: { name?: string; email: string } }) {
  const first = user.name?.split(" ")[0] || user.email.split("@")[0];
  return (
    <div className="min-h-full">
      <div className="bg-gradient-to-br from-[var(--aws-navy)] via-[var(--aws-navy-light)] to-[var(--aws-blue)] text-white">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="flex items-center gap-2 text-[var(--aws-orange)] text-xs uppercase tracking-wider font-semibold mb-3">
            <Sparkles className="size-4" /> Welcome back, {first}
          </div>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">DevSecOps Sentinel Console</h1>
          <p className="text-white/80 mt-2 max-w-2xl">
            A unified control plane for security, compliance, code quality, infrastructure governance and platform operations.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/dashboard" className="bg-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold text-sm px-4 py-2 rounded hover:bg-[var(--aws-orange-hover)] inline-flex items-center gap-1.5">
              Open Dashboard <ArrowRight className="size-4" />
            </Link>
            <Link to="/docs" className="bg-white/10 hover:bg-white/20 text-white text-sm px-4 py-2 rounded border border-white/20 inline-flex items-center gap-1.5">
              Documentation <BookOpen className="size-4" />
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-12 gap-6">
        <section className="col-span-12 lg:col-span-8">
          <h2 className="text-base font-semibold text-[var(--aws-navy)] mb-3 flex items-center gap-2">
            <Star className="size-4 text-[var(--aws-orange)]" /> Services
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {services.map((s) => {
              const Icon = s.icon;
              return (
                <Link key={s.to} to={s.to} className="bg-white border border-[var(--aws-border)] rounded p-4 hover:border-[var(--aws-orange)] hover:shadow-sm transition-all group">
                  <div className="flex items-start gap-3">
                    <div className="size-9 rounded shrink-0 flex items-center justify-center" style={{ backgroundColor: `${s.color}1A`, color: s.color }}>
                      <Icon className="size-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm text-[var(--aws-navy)] group-hover:text-[var(--aws-orange)]">{s.title}</div>
                      <div className="text-xs text-[var(--aws-text-muted)] leading-snug mt-1">{s.desc}</div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <aside className="col-span-12 lg:col-span-4 space-y-4">
          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]">
              <Clock className="size-4" /> Recently visited
            </div>
            <div className="p-1.5">
              {recents.map((r) => {
                const Icon = r.icon;
                return (
                  <Link key={r.to} to={r.to} className="flex items-center gap-2 px-2.5 py-1.5 rounded text-sm text-[var(--aws-navy)] hover:bg-[var(--aws-surface-alt)]">
                    <Icon className="size-4 text-[var(--aws-text-muted)]" />
                    {r.title}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]">
              <Star className="size-4 text-[var(--aws-orange)]" /> Favorites
            </div>
            <ul className="p-2 space-y-1">
              {favorites.map((f) => (
                <li key={f.title} className="flex items-center justify-between text-sm px-2 py-1.5 rounded hover:bg-[var(--aws-surface-alt)]">
                  <Link to={f.to} className="text-[var(--aws-info)] truncate">{f.title}</Link>
                  <span className="text-[10px] text-[var(--aws-text-muted)] uppercase tracking-wider">{f.region}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-gradient-to-br from-[var(--aws-orange)]/10 to-[var(--aws-blue)]/10 border border-[var(--aws-border)] rounded p-4">
            <div className="text-xs uppercase tracking-wider font-semibold text-[var(--aws-orange)] mb-1">What's new</div>
            <div className="font-semibold text-sm text-[var(--aws-navy)]">Policies, RBAC and Billing are GA</div>
            <p className="text-xs text-[var(--aws-text-muted)] mt-1.5">
              Govern your platform end-to-end: subscriptions, directories, and Azure-Policy-style guardrails — all in one console.
            </p>
            <Link to="/policies" className="text-[var(--aws-info)] text-xs font-semibold mt-2 inline-flex items-center gap-1">Explore policies <ArrowRight className="size-3" /></Link>
          </div>
        </aside>
      </div>
    </div>
  );
}

// ── Public: marketing landing page ──────────────────────────────────────────

const features = [
  {
    icon: ShieldAlert,
    color: "#D13212",
    title: "Real-time Threat Detection",
    desc: "AI-powered SIEM with behavioral analytics, automated triage, and sub-minute alert latency across your entire fleet.",
  },
  {
    icon: ClipboardCheck,
    color: "#1D8102",
    title: "Continuous Compliance",
    desc: "Automated controls for SOC 2, ISO 27001, GDPR, HIPAA and PCI DSS. Stay audit-ready every day, not just during audits.",
  },
  {
    icon: Code2,
    color: "#0972D3",
    title: "Shift-Left Code Security",
    desc: "SAST, DAST, SCA and secret scanning baked into every CI/CD pipeline. Find vulns before they ship.",
  },
  {
    icon: Cloud,
    color: "#146EB4",
    title: "Infrastructure Governance",
    desc: "Full asset inventory across AWS, Azure, GCP and on-prem. Policy-as-code guardrails enforced at deploy time.",
  },
  {
    icon: BarChart3,
    color: "#B7791F",
    title: "Executive Reporting",
    desc: "Board-ready risk dashboards and exportable reports. Translate security posture into business language instantly.",
  },
  {
    icon: Lock,
    color: "#7B61FF",
    title: "Zero-Trust RBAC",
    desc: "Fine-grained role-based access, SCIM provisioning, MFA enforcement and full audit trails on every action.",
  },
];

const plans = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    credits: "300 AI credits/mo",
    seats: "1 seat",
    highlight: false,
    cta: "Get started free",
    href: "/register",
    perks: ["5 repos", "Core SAST scanning", "Compliance dashboard (read-only)", "Community support"],
  },
  {
    name: "Starter",
    price: "$49",
    period: "per month",
    credits: "2,000 AI credits/mo",
    seats: "Up to 5 seats",
    highlight: false,
    cta: "Start free trial",
    href: "/register?plan=starter",
    perks: ["25 repos", "SAST + SCA + Secrets", "Full compliance controls", "Email support (24 h)"],
  },
  {
    name: "Business",
    price: "$199",
    period: "per month",
    credits: "10,000 AI credits/mo",
    seats: "Up to 25 seats",
    highlight: true,
    badge: "Most popular",
    cta: "Start free trial",
    href: "/register?plan=business",
    perks: ["Unlimited repos", "Full SAST/DAST/SCA/IaC", "SCIM + SSO", "Infrastructure governance", "Priority support (4 h SLA)"],
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "annual contract",
    credits: "Unlimited credits",
    seats: "Unlimited seats",
    highlight: false,
    cta: "Talk to sales",
    href: "/contact",
    perks: ["Multi-region deployment", "Dedicated CSM", "Custom integrations", "99.9 % SLA", "On-prem / private cloud option"],
  },
];

const stats = [
  { value: "99.9%", label: "Uptime SLA" },
  { value: "<60 s", label: "Mean time to alert" },
  { value: "10 M+", label: "Scans processed/day" },
  { value: "SOC 2", label: "Type II audited" },
];

const trustLogos = ["AWS Partner", "GitHub Verified", "ISO 27001", "SOC 2 Type II", "GDPR Ready", "HIPAA BAA"];

function MarketingLanding() {
  return (
    <div className="min-h-full bg-white">
      {/* Hero */}
      <section className="bg-gradient-to-br from-[var(--aws-navy)] via-[#1a2a3a] to-[#0d1b2a] text-white">
        <div className="max-w-6xl mx-auto px-6 py-20 text-center">
          <div className="inline-flex items-center gap-2 bg-[var(--aws-orange)]/10 border border-[var(--aws-orange)]/30 text-[var(--aws-orange)] text-xs font-semibold px-3 py-1.5 rounded-full mb-6">
            <Zap className="size-3.5" /> Now with AI-powered threat correlation
          </div>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-bold tracking-tight leading-tight mb-6">
            Security &amp; Compliance<br />
            <span className="text-[var(--aws-orange)]">without the guesswork</span>
          </h1>
          <p className="text-white/70 text-lg md:text-xl max-w-2xl mx-auto mb-10">
            DevSecOps Sentinel gives engineering teams a unified platform for threat detection, continuous compliance, code security, and infrastructure governance — from a single pane of glass.
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              to="/register"
              className="bg-[var(--aws-orange)] text-[var(--aws-navy)] font-bold text-base px-8 py-3.5 rounded-lg hover:bg-[var(--aws-orange-hover)] inline-flex items-center gap-2 transition-colors"
            >
              Start free — no credit card <ArrowRight className="size-5" />
            </Link>
            <Link
              to="/docs"
              className="bg-white/10 hover:bg-white/20 text-white font-semibold text-base px-8 py-3.5 rounded-lg border border-white/20 inline-flex items-center gap-2 transition-colors"
            >
              <Play className="size-4" /> See how it works
            </Link>
          </div>
          <p className="text-white/40 text-xs mt-6">300 free AI credits every month. No contract. Cancel any time.</p>
        </div>

        {/* Stats bar */}
        <div className="border-t border-white/10 bg-white/5">
          <div className="max-w-4xl mx-auto px-6 py-6 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {stats.map((s) => (
              <div key={s.label}>
                <div className="text-2xl font-bold text-[var(--aws-orange)]">{s.value}</div>
                <div className="text-white/50 text-xs mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Trust logos */}
      <section className="bg-[var(--aws-surface-alt)] border-y border-[var(--aws-border)] py-5">
        <div className="max-w-5xl mx-auto px-6 flex flex-wrap items-center justify-center gap-6">
          {trustLogos.map((l) => (
            <span key={l} className="text-xs font-semibold text-[var(--aws-text-muted)] uppercase tracking-widest border border-[var(--aws-border)] px-3 py-1.5 rounded bg-white">
              {l}
            </span>
          ))}
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-14">
          <div className="text-[var(--aws-orange)] text-xs font-bold uppercase tracking-widest mb-3">Platform capabilities</div>
          <h2 className="text-3xl md:text-4xl font-bold text-[var(--aws-navy)] tracking-tight">Everything your security team needs</h2>
          <p className="text-[var(--aws-text-muted)] mt-3 max-w-xl mx-auto">Stop stitching together five tools. Sentinel replaces your SIEM, CSPM, DAST scanner, compliance tracker, and audit logger in one platform.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="bg-white border border-[var(--aws-border)] rounded-xl p-6 hover:shadow-md hover:border-[var(--aws-orange)]/40 transition-all">
                <div className="size-11 rounded-lg flex items-center justify-center mb-4" style={{ backgroundColor: `${f.color}18`, color: f.color }}>
                  <Icon className="size-6" />
                </div>
                <h3 className="font-bold text-[var(--aws-navy)] mb-2">{f.title}</h3>
                <p className="text-sm text-[var(--aws-text-muted)] leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pricing */}
      <section className="bg-[var(--aws-surface-alt)] border-y border-[var(--aws-border)] py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-14">
            <div className="text-[var(--aws-orange)] text-xs font-bold uppercase tracking-widest mb-3">Pricing</div>
            <h2 className="text-3xl md:text-4xl font-bold text-[var(--aws-navy)] tracking-tight">Simple, transparent pricing</h2>
            <p className="text-[var(--aws-text-muted)] mt-3">Start free. Upgrade when your team needs more. All plans include a 14-day trial of Business features.</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
            {plans.map((p) => (
              <div
                key={p.name}
                className={`relative rounded-xl border-2 bg-white flex flex-col ${
                  p.highlight
                    ? "border-[var(--aws-orange)] shadow-xl shadow-[var(--aws-orange)]/10"
                    : "border-[var(--aws-border)]"
                }`}
              >
                {p.badge && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 bg-[var(--aws-orange)] text-[var(--aws-navy)] text-xs font-bold px-3 py-1 rounded-full whitespace-nowrap">
                    {p.badge}
                  </div>
                )}
                <div className="p-6 border-b border-[var(--aws-border)]">
                  <div className="font-bold text-lg text-[var(--aws-navy)]">{p.name}</div>
                  <div className="mt-3 flex items-end gap-1">
                    <span className="text-3xl font-extrabold text-[var(--aws-navy)]">{p.price}</span>
                    {p.price !== "Custom" && <span className="text-[var(--aws-text-muted)] text-sm mb-1">/{p.period}</span>}
                  </div>
                  {p.price === "Custom" && <div className="text-[var(--aws-text-muted)] text-sm">{p.period}</div>}
                  <div className="mt-2 text-xs text-[var(--aws-text-muted)]">{p.credits} · {p.seats}</div>
                </div>
                <div className="p-6 flex-1 flex flex-col">
                  <ul className="space-y-2.5 flex-1">
                    {p.perks.map((perk) => (
                      <li key={perk} className="flex items-start gap-2 text-sm text-[var(--aws-navy)]">
                        <CheckCircle2 className="size-4 text-[var(--aws-success)] shrink-0 mt-0.5" />
                        {perk}
                      </li>
                    ))}
                  </ul>
                  <Link
                    to={p.href}
                    className={`mt-6 w-full text-center py-2.5 rounded-lg font-semibold text-sm transition-colors inline-flex items-center justify-center gap-1.5 ${
                      p.highlight
                        ? "bg-[var(--aws-orange)] text-[var(--aws-navy)] hover:bg-[var(--aws-orange-hover)]"
                        : "bg-[var(--aws-navy)] text-white hover:bg-[var(--aws-navy-light)]"
                    }`}
                  >
                    {p.cta} <ChevronRight className="size-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="bg-[var(--aws-navy)] text-white py-20">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <Globe className="size-10 text-[var(--aws-orange)] mx-auto mb-4" />
          <h2 className="text-3xl font-bold mb-4">Ready to ship secure software faster?</h2>
          <p className="text-white/60 mb-8">Join thousands of engineering teams who trust Sentinel to protect their pipelines, infrastructure, and customer data.</p>
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              to="/register"
              className="bg-[var(--aws-orange)] text-[var(--aws-navy)] font-bold px-8 py-3.5 rounded-lg hover:bg-[var(--aws-orange-hover)] inline-flex items-center gap-2"
            >
              Create your free account <ArrowRight className="size-5" />
            </Link>
            <Link
              to="/contact"
              className="bg-white/10 border border-white/20 text-white font-semibold px-8 py-3.5 rounded-lg hover:bg-white/20 inline-flex items-center gap-2"
            >
              Talk to sales
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

// ── Route entry point ────────────────────────────────────────────────────────

export default function HomePage() {
  const { user, loading } = useAuth();

  if (loading) return null; // brief flash prevention

  // Logged-in users: show console home
  if (user) return <ConsoleHome user={user} />;

  // Visitors: show marketing landing
  return <MarketingLanding />;
}
