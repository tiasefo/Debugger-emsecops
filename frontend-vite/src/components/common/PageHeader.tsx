import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function PageHeader({ title, description, crumbs, actions }: {
  title: string; description?: string;
  crumbs?: { label: string; to?: string }[]; actions?: React.ReactNode;
}) {
  return (
    <div className="bg-white border-b border-[var(--aws-border)]">
      <div className="px-6 py-4">
        {crumbs && (
          <nav className="flex items-center text-xs text-[var(--aws-text-muted)] mb-2">
            {crumbs.map((c, i) => (
              <span key={i} className="flex items-center">
                {i > 0 && <ChevronRight className="size-3 mx-1" />}
                {c.to ? <Link to={c.to} className="hover:text-[var(--aws-info)]">{c.label}</Link>
                      : <span>{c.label}</span>}
              </span>
            ))}
          </nav>
        )}
        <div className="flex items-start gap-4">
          <div className="flex-1">
            <h1 className="text-2xl font-semibold text-[var(--aws-navy)]">{title}</h1>
            {description && <p className="text-sm text-[var(--aws-text-muted)] mt-1 max-w-3xl">{description}</p>}
          </div>
          {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
        </div>
      </div>
    </div>
  );
}