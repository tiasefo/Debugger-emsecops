import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { api } from "@/lib/api";
import { Plus, Trash2, Edit3, Play, Power, PowerOff, Search, RefreshCw } from "lucide-react";

export default function RuleEnginePage() {
  const [rules, setRules] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const load = () => api.rules().then((r: any) => setRules(r.rules || []));
  useEffect(() => {
    load();
    api.tenants().then((r: any) => setTenants(r.data || [])).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const body = Object.fromEntries(fd.entries());
    if (editing) { await api.updateRule(editing.id, body); setEditing(null); }
    else { await api.createRule(body); }
    setShowForm(false); load();
  };

  const toggleLoad = async (id: string, loaded: boolean) => {
    if (loaded) await api.unloadRule(id); else await api.loadRule(id);
    load();
  };

  const handleDelete = async (id: string) => { if (!confirm("Delete rule?")) return; await api.deleteRule(id); load(); };

  const filtered = rules.filter((r: any) => (r.name + r.framework).toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <PageHeader title="Rule Engine" description="Create, load, and evaluate compliance and security rules across the fleet."
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Rules" }]}
        actions={
          <>
            <AwsButton onClick={load}><RefreshCw className="size-3.5" /> Refresh</AwsButton>
            <AwsButton variant="primary" onClick={() => { setEditing(null); setShowForm(true); }}><Plus className="size-3.5" /> New Rule</AwsButton>
          </>
        } />

      <div className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search rules..."
              className="w-full border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
          </div>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="bg-white border border-[var(--aws-border)] rounded p-4 mb-4 space-y-3 max-w-xl">
            <h3 className="font-semibold text-sm">{editing ? "Edit Rule" : "New Rule"}</h3>
            <input name="name" defaultValue={editing?.name || ""} placeholder="Rule name" required className="w-full border rounded h-8 px-3 text-sm" />
            <input name="framework" defaultValue={editing?.framework || ""} placeholder="Framework (e.g. SOC 2)" required className="w-full border rounded h-8 px-3 text-sm" />
            <textarea name="description" defaultValue={editing?.description || ""} placeholder="Description" rows={2} className="w-full border rounded p-3 text-sm" />
            <select name="projectId" defaultValue={editing?.projectId || ""} className="w-full border rounded h-8 px-3 text-sm">
              <option value="">— Select tenant —</option>
              {tenants.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <div className="flex gap-2">
              <AwsButton variant="primary" type="submit">{editing ? "Save" : "Create"}</AwsButton>
              <AwsButton onClick={() => setShowForm(false)}>Cancel</AwsButton>
            </div>
          </form>
        )}

        <div className="bg-white border border-[var(--aws-border)] rounded overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
              <tr><th className="text-left font-semibold px-4 py-2.5">Rule</th><th className="text-left font-semibold px-4 py-2.5">Framework</th><th className="text-left font-semibold px-4 py-2.5">Compliance</th><th className="text-left font-semibold px-4 py-2.5">Status</th><th className="text-left font-semibold px-4 py-2.5">Loaded</th><th className="text-right font-semibold px-4 py-2.5">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--aws-border)]">
              {filtered.map((rule: any) => (
                <tr key={rule.id} className="hover:bg-[var(--aws-surface-alt)]">
                  <td className="px-4 py-2.5"><div className="font-medium text-[var(--aws-navy)]">{rule.name}</div><div className="text-xs text-[var(--aws-text-muted)]">{rule.description?.slice(0, 60)}...</div></td>
                  <td className="px-4 py-2.5 text-xs">{rule.framework}</td>
                  <td className="px-4 py-2.5"><div className="flex items-center gap-2"><div className="h-2 w-24 rounded bg-[var(--aws-border)] overflow-hidden"><div className="h-full rounded bg-[var(--aws-success)]" style={{ width: `${rule.compliance}%` }} /></div><span className="text-xs font-semibold">{rule.compliance}%</span></div></td>
                  <td className="px-4 py-2.5"><span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${rule.status === 'active' ? 'text-[var(--aws-success)] bg-[var(--aws-success)]/10' : 'text-[var(--aws-text-muted)] bg-gray-100'}`}>{rule.status}</span></td>
                  <td className="px-4 py-2.5"><span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${rule.loaded ? 'text-[var(--aws-success)] bg-[var(--aws-success)]/10' : 'text-[var(--aws-danger)] bg-[var(--aws-danger)]/10'}`}>{rule.loaded ? 'Loaded' : 'Unloaded'}</span></td>
                  <td className="px-4 py-2.5 text-right flex items-center justify-end gap-1">
                    <button onClick={() => api.evaluateRule(rule.id)} title="Evaluate"><Play className="size-4 text-[var(--aws-info)]" /></button>
                    <button onClick={() => toggleLoad(rule.id, rule.loaded)} title={rule.loaded ? "Unload" : "Load"}>{rule.loaded ? <PowerOff className="size-4 text-[var(--aws-danger)]" /> : <Power className="size-4 text-[var(--aws-success)]" />}</button>
                    <button onClick={() => { setEditing(rule); setShowForm(true); }}><Edit3 className="size-4 text-[var(--aws-info)]" /></button>
                    <button onClick={() => handleDelete(rule.id)}><Trash2 className="size-4 text-[var(--aws-danger)]" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
