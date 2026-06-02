import PageHeader from "@/components/common/PageHeader";
import { Lock, Server, FileText, Users, Eye, RefreshCw } from "lucide-react";

export default function CompanySecurityPage() {
  return (
    <div>
      <PageHeader
        title="Security"
        description="How we protect the Sentinel platform, your data and your tenant environments."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Security" }]}
      />
      <div className="p-6 max-w-4xl space-y-8">
        <section>
          <h2 className="text-lg font-semibold text-[var(--aws-navy)] mb-2">Platform Security</h2>
          <p className="text-sm text-[var(--aws-text-muted)] leading-relaxed">
            Sentinel runs on hardened AWS infrastructure with defense-in-depth at every layer.
            All data in transit uses TLS 1.3; data at rest is encrypted with AES-256-GCM or KMS-managed keys.
            Our control plane is isolated in a dedicated VPC with private subnets, NAT gateways and strict security groups.
          </p>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {[
            { icon: <Lock className="size-5" />, title: "Encryption", desc: "TLS 1.3 in transit. AES-256-GCM at rest. KMS key rotation every 90 days. HSM-backed keys for Enterprise tenants." },
            { icon: <Users className="size-5" />, title: "Access Control", desc: "RBAC with 7 default roles. MFA enforced for admin roles. SCIM 2.0 provisioning. Just-in-time (JIT) access for sensitive operations." },
            { icon: <Eye className="size-5" />, title: "Monitoring", desc: "24/7 SOC monitors all control-plane traffic. Alerting on anomalous login patterns, privilege escalation and data exfiltration attempts." },
            { icon: <Server className="size-5" />, title: "Infrastructure", desc: "Immutable infrastructure. Container images scanned before deployment. OS hardening via CIS benchmarks. Auto-patching within 48 hours of CVE disclosure." },
            { icon: <FileText className="size-5" />, title: "Audit & Compliance", desc: "Immutable audit logs with WORM storage. Cross-tenant actions recorded and tamper-evident. SOC 2 Type II and ISO 27001 certified." },
            { icon: <RefreshCw className="size-5" />, title: "Incident Response", desc: "P1 SLA: 15 min response. Automated runbooks for known failure modes. Quarterly tabletop exercises. Customer notification within 1 hour of confirmed breach." },
          ].map((s) => (
            <div key={s.title} className="bg-white border border-[var(--aws-border)] rounded p-4">
              <div className="flex items-center gap-2 text-[var(--aws-orange)] mb-1">{s.icon}<span className="text-sm font-semibold text-[var(--aws-navy)]">{s.title}</span></div>
              <div className="text-xs text-[var(--aws-text-muted)] leading-relaxed">{s.desc}</div>
            </div>
          ))}
        </div>

        <section>
          <h2 className="text-lg font-semibold text-[var(--aws-navy)] mb-2">Responsible Disclosure</h2>
          <p className="text-sm text-[var(--aws-text-muted)] leading-relaxed">
            We welcome security researchers to report vulnerabilities via security@morrisoncorporation.com.
            We operate a bug bounty program through HackerOne with clear scope and payout guidelines.
            We commit to acknowledging reports within 48 hours and resolving confirmed critical issues within 72 hours.
          </p>
        </section>
      </div>
    </div>
  );
}
