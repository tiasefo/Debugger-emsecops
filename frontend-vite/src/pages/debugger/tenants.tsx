import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { api } from "@/lib/api";
import { Plus, Trash2, Edit3, Search } from "lucide-react";

const PLANS = ["Enterprise", "Business", "Developer", "Trial"];
const REGIONS = ["us-west-2", "us-east-1", "eu-west-1", "ap-southeast-1"];

export default function TenantManagementPage() {
  const [tenants, setTenants] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const load = () => api.tenants().then((r: any) => setTenants(r.data || []));
  useEffect(() => {
    load();
    api.users().then((r: any) => setUsers(r.data || [])).catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const body: Record<string, any> = Object.fromEntries(fd.entries());
    body.seats = parseInt(String(body.seats)) || 0;
    if (editing) { await api.updateTenant(editing.id, body); setEditing(null); }
    else { await api.createTenant(body); }
    setShowForm(false); load();
  };

  const handleDelete = async (id: string) => { if (!confirm("Delete tenant?")) return; await api.deleteTenant(id); load(); };

  const filtered = tenants.filter((t: any) => (t.name + t.plan + t.region).toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <PageHeader title="Tenant Management" description="Provision, configure and monitor all customer tenants across regions."
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Tenants" }]}
        actions={
          <AwsButton variant="primary" onClick={() => { setEditing(null); setShowForm(true); }}>
            <Plus className="size-3.5" /> Provision Tenant
          </AwsButton>
        } />

      <div className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tenants..."
              className="w-full border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
          </div>
        </div>

        {showForm && (
          <form onSubmit={handleSubmit} className="bg-white border border-[var(--aws-border)] rounded p-4 mb-4 space-y-3 max-w-xl">
            <h3 className="font-semibold text-sm">{editing ? "Edit Tenant" : "New Tenant"}</h3>
            <input name="name" defaultValue={editing?.name || ""} placeholder="Tenant name" required className="w-full border rounded h-8 px-3 text-sm" />
            <select name="plan" defaultValue={editing?.plan || "Business"} className="w-full border rounded h-8 px-3 text-sm">{PLANS.map(p => <option key={p} value={p}>{p}</option>)}</select>
            <select name="region" defaultValue={editing?.region || "us-west-2"} className="w-full border rounded h-8 px-3 text-sm">{REGIONS.map(r => <option key={r} value={r}>{r}</option>)}</select>
            <input name="seats" type="number" defaultValue={editing?.seats || 10} placeholder="Seats" className="w-full border rounded h-8 px-3 text-sm" />
            <select name="owner" defaultValue={editing?.owner || ""} className="w-full border rounded h-8 px-3 text-sm">
              <option value="">— No owner —</option>
              {users.map((u: any) => <option key={u.id} value={u.id}>{u.name || u.email}</option>)}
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
              <tr><th className="text-left font-semibold px-4 py-2.5">Tenant</th><th className="text-left font-semibold px-4 py-2.5">Plan</th><th className="text-left font-semibold px-4 py-2.5">Region</th><th className="text-left font-semibold px-4 py-2.5">Seats</th><th className="text-left font-semibold px-4 py-2.5">Health</th><th className="text-left font-semibold px-4 py-2.5">MRR</th><th className="text-right font-semibold px-4 py-2.5">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--aws-border)]">
              {filtered.map((t: any) => (
                <tr key={t.id} className="hover:bg-[var(--aws-surface-alt)]">
                  <td className="px-4 py-2.5"><div className="font-medium text-[var(--aws-navy)]">{t.name}</div><div className="text-xs text-[var(--aws-text-muted)] font-mono">{t.id}</div></td>
                  <td className="px-4 py-2.5 text-xs">{t.plan}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{t.region}</td>
                  <td className="px-4 py-2.5">{t.seats}</td>
                  <td className="px-4 py-2.5"><span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${t.health === 'Healthy' ? 'text-[var(--aws-success)] bg-[var(--aws-success)]/10' : t.health === 'Degraded' ? 'text-[var(--aws-warning)] bg-[var(--aws-warning)]/10' : 'text-[var(--aws-danger)] bg-[var(--aws-danger)]/10'}`}>{t.health}</span></td>
                  <td className="px-4 py-2.5 font-medium">${t.mrr?.toLocaleString() || 0}</td>
                  <td className="px-4 py-2.5 text-right">
                    <button onClick={() => { setEditing(t); setShowForm(true); }} className="text-[var(--aws-info)] mr-2"><Edit3 className="size-4" /></button>
                    <button onClick={() => handleDelete(t.id)} className="text-[var(--aws-danger)]"><Trash2 className="size-4" /></button>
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
