import PageHeader from "@/components/common/PageHeader";
import { Shield, Target, Users, Globe, Award, Lock } from "lucide-react";

export default function AboutPage() {
  return (
    <div>
      <PageHeader
        title="About"
        description="The story, mission and team behind DevSecOps Sentinel."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "About" }]}
      />
      <div className="p-6 max-w-4xl space-y-8">
        <section>
          <h2 className="text-lg font-semibold text-[var(--aws-navy)] mb-2">Our Mission</h2>
          <p className="text-sm text-[var(--aws-text-muted)] leading-relaxed">
            DevSecOps Sentinel was built to unify security, compliance and infrastructure observability into a single platform
            that scales with modern enterprises. We believe security should not be a bottleneck — it should be an enabler.
            By embedding automated scanning, policy enforcement and continuous compliance into every stage of the SDLC,
            we help teams ship faster without compromising on posture.
          </p>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-[var(--aws-navy)] mb-3">Company Overview</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatCard icon={<Users className="size-5" />} value="180+" label="Team members" />
            <StatCard icon={<Globe className="size-5" />} value="4" label="Global regions" />
            <StatCard icon={<Shield className="size-5" />} value="340+" label="Enterprise customers" />
          </div>
        </section>

        <section>
          <h2 className="text-lg font-semibold text-[var(--aws-navy)] mb-3">Certifications & Standards</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <CertCard icon={<Award className="size-4" />} title="ISO 27001" caption="Certified since 2024" />
            <CertCard icon={<Lock className="size-4" />} title="SOC 2 Type II" caption="Audited annually" />
            <CertCard icon={<Shield className="size-4" />} title="GDPR" caption="Compliant" />
            <CertCard icon={<Target className="size-4" />} title="HIPAA" caption="BAA Ready" />
          </div>
        </section>
      </div>
    </div>
  );
}

function StatCard({ icon, value, label }: { icon: React.ReactNode; value: string; label: string }) {
  return (
    <div className="bg-white border border-[var(--aws-border)] rounded p-4 text-center">
      <div className="text-[var(--aws-orange)] flex justify-center mb-2">{icon}</div>
      <div className="text-xl font-semibold text-[var(--aws-navy)]">{value}</div>
      <div className="text-xs text-[var(--aws-text-muted)]">{label}</div>
    </div>
  );
}

function CertCard({ icon, title, caption }: { icon: React.ReactNode; title: string; caption: string }) {
  return (
    <div className="bg-white border border-[var(--aws-border)] rounded p-3 flex items-center gap-2">
      <div className="text-[var(--aws-orange)]">{icon}</div>
      <div>
        <div className="text-sm font-semibold text-[var(--aws-navy)]">{title}</div>
        <div className="text-[10px] text-[var(--aws-text-muted)]">{caption}</div>
      </div>
    </div>
  );
}
