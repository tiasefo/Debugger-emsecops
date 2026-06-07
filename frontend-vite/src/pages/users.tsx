import { useEffect, useMemo, useState } from "react";
import { useToast } from "@/components/common/Toast";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { api } from "@/lib/api";
import {
  Users, UserPlus, Search, MoreHorizontal, Shield, Building2,
  X, Check, Mail, Send, ChevronDown,
} from "lucide-react";

type Role = "Owner" | "Admin" | "Security Lead" | "Compliance Lead" | "Developer" | "Auditor" | "Viewer";

// Normalize an API user to the display shape this page expects
function normalizeUser(u: any) {
  const cap = (s: string) => s ? s.charAt(0).toUpperCase() + s.slice(1).replace(/-/g, " ") : s;
  const statusMap: Record<string, "Active"|"Suspended"|"Pending"> = { active: "Active", suspended: "Suspended", pending: "Pending", inactive: "Suspended" };
  return {
    id: u.id,
    name: u.name || u.email,
    email: u.email,
    role: cap(u.role) as Role,
    group: u.group || "—",
    tenant: u.tenantId || u.projectId || "—",
    status: statusMap[String(u.status).toLowerCase()] || "Active",
    lastSeen: u.lastLogin ? new Date(u.lastLogin).toLocaleString() : "Never",
  };
}

const rolesMatrix: Record<Role, { description: string; perms: Record<string, boolean> }> = {
  Owner:            { description: "Full control across all tenants. Cannot be removed by another role.", perms: { read: true,  write: true,  manageUsers: true,  manageBilling: true,  manageTenants: true,  managePolicies: true,  impersonate: true } },
  Admin:            { description: "Manage users, settings and integrations within a tenant.",            perms: { read: true,  write: true,  manageUsers: true,  manageBilling: false, manageTenants: false, managePolicies: true,  impersonate: false } },
  "Security Lead":  { description: "Manage incidents, vulnerabilities and policies.",                    perms: { read: true,  write: true,  manageUsers: false, manageBilling: false, manageTenants: false, managePolicies: true,  impersonate: false } },
  "Compliance Lead":{ description: "Manage compliance frameworks, controls and evidence.",                perms: { read: true,  write: true,  manageUsers: false, manageBilling: false, manageTenants: false, managePolicies: false, impersonate: false } },
  Developer:        { description: "Trigger scans, view findings, manage their own repos.",              perms: { read: true,  write: true,  manageUsers: false, manageBilling: false, manageTenants: false, managePolicies: false, impersonate: false } },
  Auditor:          { description: "Read-only access to evidence and audit-relevant data.",               perms: { read: true,  write: false, manageUsers: false, manageBilling: false, manageTenants: false, managePolicies: false, impersonate: false } },
  Viewer:           { description: "Read-only access to dashboards.",                                     perms: { read: true,  write: false, manageUsers: false, manageBilling: false, manageTenants: false, managePolicies: false, impersonate: false } },
};

const groups = [
  { name: "Platform",  members: 18, description: "Platform engineering and core infrastructure." },
  { name: "AppSec",    members: 9,  description: "Application security and code analysis." },
  { name: "GRC",       members: 6,  description: "Governance, risk and compliance." },
  { name: "Web",       members: 14, description: "Web frontend and developer experience." },
  { name: "Mobile",    members: 7,  description: "Mobile applications." },
  { name: "Data",      members: 12, description: "Data platform and analytics." },
  { name: "Infra",     members: 11, description: "Cloud and Kubernetes infrastructure." },
];

const invitations = [
  { email: "anewhire@ascendion.com",  role: "Developer", invited: "2 days ago", status: "Pending" },
  { email: "auditor@partner.io",      role: "Auditor",   invited: "5 days ago", status: "Pending" },
];

const tabs = ["Directory", "Roles & RBAC", "Groups", "Invitations"] as const;

export default function UsersPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Directory");
  const [q, setQ] = useState("");
  const [directory, setDirectory] = useState<ReturnType<typeof normalizeUser>[]>([]);
  const [roleFilter, setRoleFilter] = useState<Role | "All">("All");
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState<"All"|"Active"|"Suspended"|"Pending">("All");
  const [selected, setSelected] = useState<ReturnType<typeof normalizeUser> | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("Developer");

  useEffect(() => {
    api.users().then((r: any) => setDirectory((r.users || r.data || []).map(normalizeUser))).catch(() => {});
  }, []);

  const filtered = useMemo(() => directory.filter((u) => {
    if (roleFilter !== "All" && u.role !== roleFilter) return false;
    if (statusFilter !== "All" && u.status !== statusFilter) return false;
    if (q && !(u.name.toLowerCase().includes(q.toLowerCase()) || u.email.toLowerCase().includes(q.toLowerCase()))) return false;
    return true;
  }), [q, roleFilter, statusFilter]);

  return (
    <div>
      <PageHeader
        title="User Management"
        description="Tenant directory, RBAC roles, groups and invitations."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Users" }]}
        actions={
          <>
            <AwsButton onClick={() => toast.show("SCIM configuration coming soon", "info")}>Configure SCIM</AwsButton>
            <AwsButton variant="primary" onClick={() => setInviteOpen(true)}><UserPlus className="size-3.5" />Invite user</AwsButton>
          </>
        }
      />

      <div className="bg-white border-b border-[var(--aws-border)] px-6">
        <div className="flex items-center gap-4 text-sm overflow-x-auto">
          {tabs.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-1 py-3 border-b-2 -mb-px whitespace-nowrap ${tab === t
                ? "border-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold"
                : "border-transparent text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 space-y-4">
        {tab === "Directory" && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[240px] max-w-md">
                <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search users…"
                  className="w-full bg-white border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
              </div>
              <Select label="Role" value={roleFilter} onChange={(v) => setRoleFilter(v as any)} options={["All", ...Object.keys(rolesMatrix)] as string[]} />
              <Select label="Status" value={statusFilter} onChange={(v) => setStatusFilter(v as any)} options={["All", "Active", "Suspended", "Pending"]} />
              <span className="text-xs text-[var(--aws-text-muted)] ml-auto">{filtered.length} of {directory.length} users</span>
            </div>

            <div className="bg-white border border-[var(--aws-border)] rounded overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">User</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Role</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Group</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Tenant</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Status</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Last seen</th>
                    <th />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {filtered.map((u) => (
                    <tr key={u.id} className="hover:bg-[var(--aws-surface-alt)] cursor-pointer" onClick={() => setSelected(u)}>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="size-7 rounded-full bg-[var(--aws-navy)] text-white text-[11px] font-semibold flex items-center justify-center">{initials(u.name)}</div>
                          <div className="min-w-0">
                            <div className="text-[var(--aws-navy)] font-semibold truncate">{u.name}</div>
                            <div className="text-xs text-[var(--aws-text-muted)] truncate">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5"><span className="text-xs font-semibold px-2 py-0.5 rounded-sm bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] border border-[var(--aws-blue)]/30">{u.role}</span></td>
                      <td className="px-4 py-2.5">{u.group}</td>
                      <td className="px-4 py-2.5 text-xs">{u.tenant}</td>
                      <td className="px-4 py-2.5">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${u.status === "Active" ? "text-[var(--aws-success)] bg-[var(--aws-success)]/10"
                          : u.status === "Suspended" ? "text-[var(--aws-danger)] bg-[var(--aws-danger)]/10"
                          : "text-[var(--aws-warning)] bg-[var(--aws-warning)]/10"}`}>{u.status}</span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[var(--aws-text-muted)]">{u.lastSeen}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button onClick={(e) => { e.stopPropagation(); toast.show(`Actions for ${u.name}`, "info"); }} className="p-1 text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)] rounded hover:bg-[var(--aws-border)]"><MoreHorizontal className="size-4" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "Roles & RBAC" && (
          <div className="space-y-3">
            <div className="bg-white border border-[var(--aws-border)] rounded p-4 text-sm text-[var(--aws-text-muted)]">
              Role-based access control matrix. Each role grants the permissions listed across the system. Owners can create custom roles per tenant.
            </div>
            <div className="bg-white border border-[var(--aws-border)] rounded overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">Role</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Description</th>
                    {["Read", "Write", "Users", "Billing", "Tenants", "Policies", "Impersonate"].map((h) => (<th key={h} className="text-center px-2 py-2.5 font-semibold">{h}</th>))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {(Object.entries(rolesMatrix) as [Role, typeof rolesMatrix[Role]][]).map(([role, info]) => (
                    <tr key={role} className="hover:bg-[var(--aws-surface-alt)]">
                      <td className="px-4 py-2.5 font-semibold text-[var(--aws-navy)] whitespace-nowrap"><Shield className="size-3.5 inline mr-1 text-[var(--aws-blue)]" />{role}</td>
                      <td className="px-4 py-2.5 text-[var(--aws-text-muted)]">{info.description}</td>
                      {["read","write","manageUsers","manageBilling","manageTenants","managePolicies","impersonate"].map((k) => (
                        <td key={k} className="text-center px-2 py-2.5">
                          {info.perms[k] ? <Check className="size-4 inline text-[var(--aws-success)]" /> : <X className="size-4 inline text-[var(--aws-text-muted)]" />}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end">
              <AwsButton onClick={() => toast.show("Custom role editor coming soon", "info")}>Create custom role</AwsButton>
            </div>
          </div>
        )}

        {tab === "Groups" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {groups.map((g) => (
              <div key={g.name} className="bg-white border border-[var(--aws-border)] rounded p-4">
                <div className="flex items-center gap-2 text-[var(--aws-navy)] font-semibold"><Users className="size-4 text-[var(--aws-blue)]" />{g.name}</div>
                <div className="text-xs text-[var(--aws-text-muted)] mt-1">{g.description}</div>
                <div className="flex items-center justify-between mt-3">
                  <div className="text-xs text-[var(--aws-text-muted)]"><Building2 className="size-3 inline mr-1" />{g.members} members</div>
                  <button onClick={() => toast.show(`Opening group: ${g.name}`, "info")} className="text-xs text-[var(--aws-info)] font-semibold">View</button>
                </div>
              </div>
            ))}
            <div onClick={() => toast.show("Create group coming soon", "info")} className="bg-white border-2 border-dashed border-[var(--aws-border)] rounded p-4 flex items-center justify-center text-sm text-[var(--aws-text-muted)] cursor-pointer hover:border-[var(--aws-orange)] hover:text-[var(--aws-orange)]">
              <UserPlus className="size-4 mr-2" /> Create new group
            </div>
          </div>
        )}

        {tab === "Invitations" && (
          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]"><Mail className="size-4" /> Pending invitations</div>
              <AwsButton variant="primary" onClick={() => setInviteOpen(true)}><UserPlus className="size-3.5" />Invite user</AwsButton>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-semibold">Email</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Role</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Sent</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Status</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--aws-border)]">
                {invitations.map((i) => (
                  <tr key={i.email} className="hover:bg-[var(--aws-surface-alt)]">
                    <td className="px-4 py-2.5">{i.email}</td>
                    <td className="px-4 py-2.5">{i.role}</td>
                    <td className="px-4 py-2.5 text-[var(--aws-text-muted)]">{i.invited}</td>
                    <td className="px-4 py-2.5"><span className="text-xs font-semibold text-[var(--aws-warning)] bg-[var(--aws-warning)]/10 px-2 py-0.5 rounded-sm">{i.status}</span></td>
                    <td className="px-4 py-2.5 text-right text-xs">
                      <button onClick={() => toast.show(`Invitation resent to ${i.email}`, "success")} className="text-[var(--aws-info)] mr-3 inline-flex items-center gap-1"><Send className="size-3" />Resend</button>
                      <button onClick={() => toast.show(`Revoked invitation for ${i.email}`, "warning")} className="text-[var(--aws-danger)] inline-flex items-center gap-1"><X className="size-3" />Revoke</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && <UserDrawer user={selected} onClose={() => setSelected(null)} />}
      {inviteOpen && (
        <InviteDialog
          email={inviteEmail} role={inviteRole}
          onEmail={setInviteEmail} onRole={setInviteRole}
          onClose={() => setInviteOpen(false)}
          onSend={() => { toast.show(`Invitation sent to ${inviteEmail}`, "success"); setInviteOpen(false); setInviteEmail(""); }}
        />
      )}
    </div>
  );
}

function initials(name: string) { return name.split(" ").map((p) => p[0]).slice(0, 2).join(""); }

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <label className="text-xs text-[var(--aws-text-muted)] inline-flex items-center gap-1.5">
      {label}:
      <span className="relative">
        <select value={value} onChange={(e) => onChange(e.target.value)} className="appearance-none bg-white border border-[var(--input)] rounded text-sm pl-2 pr-7 py-1 focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] text-[var(--aws-navy)]">
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        <ChevronDown className="size-3 absolute right-1.5 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)] pointer-events-none" />
      </span>
    </label>
  );
}

function UserDrawer({ user, onClose }: { user: ReturnType<typeof normalizeUser>; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40 flex">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <aside className="ml-auto bg-white w-full max-w-md h-full shadow-2xl relative z-10 flex flex-col">
        <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-3">
          <div className="size-9 rounded-full bg-[var(--aws-navy)] text-white text-xs font-semibold flex items-center justify-center">{initials(user.name)}</div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-[var(--aws-navy)] truncate">{user.name}</div>
            <div className="text-xs text-[var(--aws-text-muted)] truncate">{user.email}</div>
          </div>
          <button onClick={onClose} className="p-1 text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)] rounded hover:bg-[var(--aws-border)]"><X className="size-4" /></button>
        </div>
        <div className="p-4 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Role" value={user.role} />
            <Stat label="Status" value={user.status} />
            <Stat label="Group" value={user.group} />
            <Stat label="Tenant" value={user.tenant} />
            <Stat label="Last seen" value={user.lastSeen} />
            <Stat label="User ID" value={user.id} mono />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Effective permissions</div>
            <ul className="text-sm space-y-1 mt-2">
              {Object.entries(rolesMatrix[user.role].perms).map(([k, v]) => (
                <li key={k} className="flex items-center gap-2"><span className={v ? "text-[var(--aws-success)]" : "text-[var(--aws-text-muted)]"}>{v ? <Check className="size-3.5" /> : <X className="size-3.5" />}</span>{k}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t border-[var(--aws-border)] p-3 flex gap-2 justify-end">
          <AwsButton onClick={() => toast.show(`Password reset email sent to ${user.email}`, "success")}>Reset password</AwsButton>
          <AwsButton variant="danger" onClick={() => toast.show(`${user.status === "Suspended" ? "Reactivated" : "Suspended"} ${user.name}`, "warning")}>{user.status === "Suspended" ? "Reactivate" : "Suspend"}</AwsButton>
        </div>
      </aside>
    </div>
  );
}
function Stat({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="bg-[var(--aws-surface-alt)] border border-[var(--aws-border)] rounded p-2">
      <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">{label}</div>
      <div className={`text-sm text-[var(--aws-navy)] ${mono ? "font-mono" : "font-semibold"}`}>{value}</div>
    </div>
  );
}

function InviteDialog({ email, role, onEmail, onRole, onClose, onSend }: {
  email: string; role: Role; onEmail: (v: string) => void; onRole: (v: Role) => void; onClose: () => void; onSend: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="bg-white rounded-lg max-w-md w-full p-5 relative z-10">
        <div className="flex items-center gap-2 mb-3">
          <UserPlus className="size-5 text-[var(--aws-orange)]" />
          <h2 className="text-lg font-semibold text-[var(--aws-navy)]">Invite user</h2>
        </div>
        <p className="text-xs text-[var(--aws-text-muted)] mb-4">The user will receive a magic-link to join the tenant.</p>
        <label className="block mb-3">
          <span className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)]">Email</span>
          <input value={email} onChange={(e) => onEmail(e.target.value)} placeholder="person@company.com"
            className="w-full bg-white border border-[var(--input)] rounded h-9 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] mt-1" />
        </label>
        <label className="block mb-4">
          <span className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)]">Role</span>
          <select value={role} onChange={(e) => onRole(e.target.value as Role)} className="w-full bg-white border border-[var(--input)] rounded h-9 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] mt-1">
            {Object.keys(rolesMatrix).map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
        <div className="flex justify-end gap-2">
          <AwsButton onClick={onClose}>Cancel</AwsButton>
          <AwsButton variant="primary" onClick={onSend} disabled={!email}><Send className="size-3.5" />Send invitation</AwsButton>
        </div>
      </div>
    </div>
  );
}