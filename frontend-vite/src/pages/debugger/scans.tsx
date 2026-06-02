import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { SeverityBadge } from "@/components/common/SeverityBadge";
import { api } from "@/lib/api";
import { Plus, Play, Eye, Wrench, Search, RefreshCw } from "lucide-react";

export default function ScanManagementPage() {
  const [scans, setScans] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [selectedScan, setSelectedScan] = useState<any>(null);
  const [showForm, setShowForm] = useState(false);

  const load = () => api.scans().then((r: any) => setScans(r.scans || []));
  useEffect(() => {
    load();
    api.tenants().then((r: any) => setTenants(r.data || [])).catch(() => {});
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    await api.createScan({ name: fd.get("name"), projectId: fd.get("projectId"), type: fd.get("type") });
    setShowForm(false); load();
  };

  const viewScan = async (id: string) => {
    const r = await api.scan(id);
    setSelectedScan(r);
  };

  const filtered = scans.filter((s: any) => (s.name + s.type + s.status).toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <PageHeader title="Scan Management" description="Create, monitor, and remediate security scans across all tenants."
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Scans" }]}
        actions={
          <>
            <AwsButton onClick={load}><RefreshCw className="size-3.5" /> Refresh</AwsButton>
            <AwsButton variant="primary" onClick={() => setShowForm(true)}><Plus className="size-3.5" /> New Scan</AwsButton>
          </>
        } />

      <div className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search scans..."
              className="w-full border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
          </div>
        </div>

        {showForm && (
          <form onSubmit={handleCreate} className="bg-white border border-[var(--aws-border)] rounded p-4 mb-4 space-y-3 max-w-xl">
            <h3 className="font-semibold text-sm">New Scan</h3>
            <input name="name" placeholder="Scan name" required className="w-full border rounded h-8 px-3 text-sm" />
            <select name="type" className="w-full border rounded h-8 px-3 text-sm">
              <option value="SAST">SAST</option><option value="SCA">SCA</option><option value="IaC">IaC</option><option value="Container">Container</option><option value="Secrets">Secrets</option><option value="DAST">DAST</option>
            </select>
            <select name="projectId" className="w-full border rounded h-8 px-3 text-sm">
              <option value="">— Select tenant —</option>
              {tenants.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <div className="flex gap-2">
              <AwsButton variant="primary" type="submit"><Play className="size-3.5" /> Start Scan</AwsButton>
              <AwsButton onClick={() => setShowForm(false)}>Cancel</AwsButton>
            </div>
          </form>
        )}

        <div className="bg-white border border-[var(--aws-border)] rounded overflow-hidden mb-4">
          <table className="w-full text-sm">
            <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
              <tr><th className="text-left font-semibold px-4 py-2.5">Scan</th><th className="text-left font-semibold px-4 py-2.5">Type</th><th className="text-left font-semibold px-4 py-2.5">Status</th><th className="text-left font-semibold px-4 py-2.5">Findings</th><th className="text-left font-semibold px-4 py-2.5">Severity</th><th className="text-left font-semibold px-4 py-2.5">Duration</th><th className="text-right font-semibold px-4 py-2.5">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--aws-border)]">
              {filtered.map((s: any) => (
                <tr key={s.id} className="hover:bg-[var(--aws-surface-alt)]">
                  <td className="px-4 py-2.5"><div className="font-medium text-[var(--aws-navy)]">{s.name}</div><div className="text-xs text-[var(--aws-text-muted)] font-mono">{s.id}</div></td>
                  <td className="px-4 py-2.5 text-xs">{s.type}</td>
                  <td className="px-4 py-2.5"><span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${s.status === 'completed' ? 'text-[var(--aws-success)] bg-[var(--aws-success)]/10' : s.status === 'running' ? 'text-[var(--aws-info)] bg-[var(--aws-info)]/10' : s.status === 'failed' ? 'text-[var(--aws-danger)] bg-[var(--aws-danger)]/10' : 'text-[var(--aws-text-muted)] bg-gray-100'}`}>{s.status}</span></td>
                  <td className="px-4 py-2.5">{s.findings}</td>
                  <td className="px-4 py-2.5"><SeverityBadge level={s.severity} /></td>
                  <td className="px-4 py-2.5 text-xs">{s.duration}</td>
                  <td className="px-4 py-2.5 text-right">
                    <button onClick={() => viewScan(s.id)} className="text-[var(--aws-info)] mr-2"><Eye className="size-4" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selectedScan && (
          <div className="bg-white border border-[var(--aws-border)] rounded p-4">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-semibold text-sm">Scan Details: {selectedScan.name}</h3>
              <button onClick={() => setSelectedScan(null)} className="text-[var(--aws-text-muted)]">Close</button>
            </div>
            <div className="text-xs text-[var(--aws-text-muted)] mb-2">ID: {selectedScan.id} | Type: {selectedScan.type} | Status: {selectedScan.status}</div>
            {selectedScan.findings?.length > 0 ? (
              <table className="w-full text-sm mt-2">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr><th className="text-left font-semibold px-3 py-2">File</th><th className="text-left font-semibold px-3 py-2">Line</th><th className="text-left font-semibold px-3 py-2">Severity</th><th className="text-left font-semibold px-3 py-2">Category</th><th className="text-left font-semibold px-3 py-2">Message</th><th className="text-right font-semibold px-3 py-2">Fix</th></tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {selectedScan.findings.map((f: any) => (
                    <tr key={f.id}>
                      <td className="px-3 py-2 font-mono text-xs">{f.file}</td>
                      <td className="px-3 py-2">{f.line}</td>
                      <td className="px-3 py-2"><SeverityBadge level={f.severity} /></td>
                      <td className="px-3 py-2 text-xs">{f.category}</td>
                      <td className="px-3 py-2 text-xs">{f.message}</td>
                      <td className="px-3 py-2 text-right">{f.canAutoFix ? <AwsButton onClick={() => api.applyFix(f.scanId, f.id, true)}><Wrench className="size-3" /></AwsButton> : <span className="text-[var(--aws-text-muted)] text-xs">Manual</span>}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : <div className="text-sm text-[var(--aws-text-muted)]">No findings for this scan.</div>}
          </div>
        )}
      </div>
    </div>
  );
}
