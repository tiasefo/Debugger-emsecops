import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { api } from "@/lib/api";
import { Search, ShieldAlert } from "lucide-react";

export default function AuditLogPage() {
  const [entries, setEntries] = useState<any[]>([]);
  const [search, setSearch] = useState("");

  const load = () => api.auditLog().then((r: any) => setEntries(r.entries || []));
  useEffect(() => { load(); }, []);

  const filtered = entries.filter((e: any) =>
    (e.actor + e.action + e.target + e.tenantId).toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <PageHeader title="Audit Log" description="Immutable cross-tenant audit trail of all operator and system actions."
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Audit Log" }]} />

      <div className="p-6">
        <div className="bg-[var(--aws-danger)]/5 border border-[var(--aws-danger)]/20 rounded px-4 py-3 mb-4 flex items-center gap-2 text-sm">
          <ShieldAlert className="size-4 text-[var(--aws-danger)]" />
          <span className="text-[var(--aws-danger)] font-medium">Immutable log —</span>
          <span className="text-[var(--aws-text-muted)]">Entries cannot be modified or deleted. All actions are recorded with cryptographic timestamps.</span>
        </div>

        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by actor, action, target..."
              className="w-full border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
          </div>
        </div>

        <div className="bg-white border border-[var(--aws-border)] rounded overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
              <tr><th className="text-left font-semibold px-4 py-2.5">Timestamp</th><th className="text-left font-semibold px-4 py-2.5">Actor</th><th className="text-left font-semibold px-4 py-2.5">Action</th><th className="text-left font-semibold px-4 py-2.5">Target</th><th className="text-left font-semibold px-4 py-2.5">Tenant</th><th className="text-left font-semibold px-4 py-2.5">IP</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--aws-border)]">
              {filtered.map((e: any) => (
                <tr key={e.id} className="hover:bg-[var(--aws-surface-alt)]">
                  <td className="px-4 py-2.5 font-mono text-xs">{new Date(e.time).toLocaleString()}</td>
                  <td className="px-4 py-2.5 font-medium text-[var(--aws-navy)]">{e.actor}</td>
                  <td className="px-4 py-2.5"><span className="text-xs px-2 py-0.5 rounded-sm bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] border border-[var(--aws-blue)]/30 font-semibold">{e.action}</span></td>
                  <td className="px-4 py-2.5 text-xs">{e.target}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{e.tenantId}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{e.ip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
