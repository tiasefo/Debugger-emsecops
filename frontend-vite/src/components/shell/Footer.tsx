import { Link } from "react-router-dom";
import { Shield, Award, Lock, FileText, MapPin, ExternalLink } from "lucide-react";

const productLinks = [
  { label: "Dashboard", to: "/dashboard" },
  { label: "Security", to: "/security" },
  { label: "Compliance", to: "/compliance" },
  { label: "Code Analysis", to: "/analysis" },
];

const resourceLinks = [
  { label: "Documentation", to: "/docs" },
  { label: "API Reference", to: "/api-reference" },
  { label: "Status", to: "/status" },
  { label: "Changelog", to: "/changelog" },
];

const companyLinks = [
  { label: "About", to: "/about" },
  { label: "Trust Center", to: "/trust-center" },
  { label: "Security", to: "/company-security" },
  { label: "Contact", to: "/contact" },
];

export default function Footer() {
  return (
    <footer className="bg-[var(--aws-navy)] text-white/80 mt-auto">
      <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-2 md:grid-cols-6 gap-6 text-xs">
        <div className="col-span-2 md:col-span-2">
          <div className="flex items-center gap-2 mb-3">
            <div className="size-6 rounded-sm bg-[var(--aws-orange)] flex items-center justify-center">
              <Shield className="size-3.5 text-[var(--aws-navy)]" strokeWidth={2.5} />
            </div>
            <span className="font-semibold text-white">DevSecOps Sentinel</span>
          </div>
          <p className="leading-relaxed">
            Unified DevSecOps observability and compliance for the modern enterprise. Built for scale, hardened for
            production, audited continuously.
          </p>
          <div className="grid grid-cols-2 gap-2 mt-4">
            <ComplianceCard icon={<Award className="size-3" />} title="ISO 27001" caption="Certified" />
            <ComplianceCard icon={<Lock className="size-3" />} title="SOC 2 Type II" caption="Audited" />
            <ComplianceCard icon={<FileText className="size-3" />} title="GDPR" caption="Compliant" />
            <ComplianceCard icon={<Shield className="size-3" />} title="HIPAA" caption="BAA Ready" />
          </div>
        </div>
        <FooterCol title="Product" links={productLinks} />
        <FooterCol title="Resources" links={resourceLinks} />
        <FooterCol title="Company" links={companyLinks} />
        <div className="col-span-2 md:col-span-1">
          <div className="text-white font-semibold mb-3 flex items-center gap-1.5"><MapPin className="size-3.5" />Location</div>
          <div className="rounded overflow-hidden border border-white/10 mb-2">
            <iframe
              title="Seattle Office"
              src="https://www.openstreetmap.org/export/embed.html?bbox=-122.35%2C47.59%2C-122.30%2C47.62&amp;layer=mapnik&amp;marker=47.605%2C-122.325"
              className="w-full h-24 border-0"
              loading="lazy"
            />
          </div>
          <p className="text-[11px] text-white/60 leading-relaxed">
            1918 8th Ave, Suite 400<br />Seattle, WA 98101<br />United States
          </p>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-3 text-[11px] text-white/60 flex flex-wrap gap-3 items-center justify-between">
          <div className="flex items-center gap-2">
            <span>© {new Date().getFullYear()} DevSecOps Sentinel — All rights reserved</span>
            <span className="text-white/30">|</span>
            <a href="https://ssdc.cloud" target="_blank" rel="noopener noreferrer" className="hover:text-[var(--aws-orange)] inline-flex items-center gap-1">
              Powered by SSDC <ExternalLink className="size-2.5" />
            </a>
          </div>
          <span>PCI DSS · NIST 800-53 · CIS Benchmarks · FedRAMP Moderate (in process)</span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: { label: string; to: string }[] }) {
  return (
    <div>
      <div className="text-white font-semibold mb-3">{title}</div>
      <ul className="space-y-1.5">
        {links.map((it) => (
          <li key={it.label}>
            <Link to={it.to} className="hover:text-[var(--aws-orange)]">{it.label}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ComplianceCard({ icon, title, caption }: { icon: React.ReactNode; title: string; caption: string }) {
  return (
    <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded px-2 py-1.5">
      <span className="size-5 rounded-sm bg-[var(--aws-orange)]/20 text-[var(--aws-orange)] flex items-center justify-center">{icon}</span>
      <div className="flex-1 min-w-0">
        <div className="text-white text-[11px] font-semibold truncate">{title}</div>
        <div className="text-[10px] text-white/60 truncate">{caption}</div>
      </div>
    </div>
  );
}