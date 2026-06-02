import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { api } from "@/lib/api";
import { Plus, Trash2, Edit3, Search } from "lucide-react";

const ROLES = ["admin", "security-engineer", "developer", "operator", "compliance-officer", "viewer"];

export default function UserManagementPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<any>(null);

  const load = () => api.users().then((r: any) => setUsers(r.data || [])).catch(() => {});
  useEffect(() => {
    load();
    api.tenants().then((r: any) => setTenants(r.data || [])).catch(() => {});
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const body: Record<string, any> = Object.fromEntries(fd.entries());
    body.permissions = String(body.permissions).split(",").map((s: string) => s.trim());
    if (editing) { await api.updateUser(editing.id, body); setEditing(null); }
    else { await api.createUser(body); }
    setShowForm(false);
    load();
  };

  const handleDelete = async (id: string) => { if (!confirm("Delete user?")) return; await api.deleteUser(id); load(); };

  const filtered = users.filter((u: any) => (u.name + u.email + u.role).toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <PageHeader title="User Management" description="Manage users, roles, and permissions across all tenants."
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Users" }]}
        actions={
          <AwsButton variant="primary" onClick={() => { setEditing(null); setShowForm(true); }}>
            <Plus className="size-3.5" /> Add User
          </AwsButton>
        } />

      <div className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search users..."
              className="w-full border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
          </div>
        </div>

        {showForm && (
          <form onSubmit={handleCreate} className="bg-white border border-[var(--aws-border)] rounded p-4 mb-4 space-y-3 max-w-xl">
            <h3 className="font-semibold text-sm">{editing ? "Edit User" : "New User"}</h3>
            <input name="name" defaultValue={editing?.name || ""} placeholder="Full name" required className="w-full border rounded h-8 px-3 text-sm" />
            <input name="email" defaultValue={editing?.email || ""} placeholder="Email" required type="email" className="w-full border rounded h-8 px-3 text-sm" />
            <select name="role" defaultValue={editing?.role || "developer"} className="w-full border rounded h-8 px-3 text-sm">
              {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
            </select>
            <select name="projectId" defaultValue={editing?.projectId || ""} className="w-full border rounded h-8 px-3 text-sm">
              <option value="">— Select tenant —</option>
              {tenants.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <input name="permissions" defaultValue={editing?.permissions?.join(", ") || "read"} placeholder="Permissions (comma-separated)" className="w-full border rounded h-8 px-3 text-sm" />
            <div className="flex gap-2">
              <AwsButton variant="primary" type="submit">{editing ? "Save Changes" : "Create User"}</AwsButton>
              <AwsButton onClick={() => setShowForm(false)}>Cancel</AwsButton>
            </div>
          </form>
        )}

        <div className="bg-white border border-[var(--aws-border)] rounded overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
              <tr>
                <th className="text-left font-semibold px-4 py-2.5">User</th>
                <th className="text-left font-semibold px-4 py-2.5">Role</th>
                <th className="text-left font-semibold px-4 py-2.5">Tenant</th>
                <th className="text-left font-semibold px-4 py-2.5">Status</th>
                <th className="text-left font-semibold px-4 py-2.5">Last Login</th>
                <th className="text-right font-semibold px-4 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--aws-border)]">
              {filtered.map((u: any) => (
                <tr key={u.id} className="hover:bg-[var(--aws-surface-alt)]">
                  <td className="px-4 py-2.5">
                    <div className="font-medium text-[var(--aws-navy)]">{u.name}</div>
                    <div className="text-xs text-[var(--aws-text-muted)]">{u.email}</div>
                  </td>
                  <td className="px-4 py-2.5">
                    <span className="text-xs px-2 py-0.5 rounded-sm bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] border border-[var(--aws-blue)]/30 font-semibold">{u.role}</span>
                  </td>
                  <td className="px-4 py-2.5 text-xs">{u.projectId}</td>
                  <td className="px-4 py-2.5">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${u.status === 'active' ? 'text-[var(--aws-success)] bg-[var(--aws-success)]/10' : 'text-[var(--aws-danger)] bg-[var(--aws-danger)]/10'}`}>{u.status}</span>
                  </td>
                  <td className="px-4 py-2.5 text-xs text-[var(--aws-text-muted)]">{u.lastLogin ? new Date(u.lastLogin).toLocaleString() : 'Never'}</td>
                  <td className="px-4 py-2.5 text-right">
                    <button onClick={() => { setEditing(u); setShowForm(true); }} className="text-[var(--aws-info)] mr-2"><Edit3 className="size-4" /></button>
                    <button onClick={() => handleDelete(u.id)} className="text-[var(--aws-danger)]"><Trash2 className="size-4" /></button>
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
