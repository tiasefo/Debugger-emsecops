import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { api } from "@/lib/api";
import { Bell, Plus, Send, Check, Trash2, Search } from "lucide-react";

export default function NotificationCenterPage() {
  const [notifications, setNotifications] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);

  const load = () => api.notifications().then((r: any) => setNotifications(r.notifications || []));
  useEffect(() => {
    load();
    api.tenants().then((r: any) => setTenants(r.data || [])).catch(() => {});
  }, []);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    await api.notify({ title: fd.get("title"), message: fd.get("message"), severity: fd.get("severity"), channels: [fd.get("channel")], projectId: fd.get("projectId") });
    setShowForm(false); load();
  };

  const markRead = async (id: string) => { await api.markRead(id); load(); };
  const remove = async (id: string) => { await api.deleteNotification(id); load(); };

  const filtered = notifications.filter((n: any) => (n.title + n.message).toLowerCase().includes(search.toLowerCase()));
  const unread = notifications.filter((n: any) => !n.read).length;

  return (
    <div>
      <PageHeader title="Notification Center" description={`Broadcast and manage system notifications. ${unread} unread.`}
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Notifications" }]}
        actions={
          <AwsButton variant="primary" onClick={() => setShowForm(true)}><Plus className="size-3.5" /> Broadcast</AwsButton>
        } />

      <div className="p-6">
        {showForm && (
          <form onSubmit={handleSend} className="bg-white border border-[var(--aws-border)] rounded p-4 mb-4 space-y-3 max-w-xl">
            <h3 className="font-semibold text-sm">Broadcast Notification</h3>
            <input name="title" placeholder="Title" required className="w-full border rounded h-8 px-3 text-sm" />
            <textarea name="message" placeholder="Message" rows={2} required className="w-full border rounded p-3 text-sm" />
            <select name="severity" className="w-full border rounded h-8 px-3 text-sm">
              <option value="info">Info</option><option value="warning">Warning</option><option value="high">High</option><option value="critical">Critical</option>
            </select>
            <select name="channel" className="w-full border rounded h-8 px-3 text-sm">
              <option value="email">Email</option><option value="slack">Slack</option><option value="webhook">Webhook</option>
            </select>
            <select name="projectId" className="w-full border rounded h-8 px-3 text-sm">
              <option value="">All tenants</option>
              {tenants.map((t: any) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            <div className="flex gap-2">
              <AwsButton variant="primary" type="submit"><Send className="size-3.5" /> Send</AwsButton>
              <AwsButton onClick={() => setShowForm(false)}>Cancel</AwsButton>
            </div>
          </form>
        )}

        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search notifications..."
              className="w-full border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
          </div>
        </div>

        <div className="space-y-2">
          {filtered.map((n: any) => (
            <div key={n.id} className={`bg-white border rounded p-4 flex items-start gap-3 ${n.read ? 'border-[var(--aws-border)] opacity-70' : 'border-[var(--aws-orange)]/40'}`}>
              <div className={`size-8 rounded flex items-center justify-center shrink-0 ${n.severity === 'high' || n.severity === 'critical' ? 'bg-[var(--aws-danger)]/10 text-[var(--aws-danger)]' : n.severity === 'warning' ? 'bg-[var(--aws-warning)]/10 text-[var(--aws-warning)]' : 'bg-[var(--aws-info)]/10 text-[var(--aws-info)]'}`}>
                <Bell className="size-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-[var(--aws-navy)]">{n.title}</span>
                  {!n.read && <span className="size-2 rounded-full bg-[var(--aws-orange)]" />}
                  <span className={`text-xs px-1.5 py-0.5 rounded font-semibold ${n.severity === 'high' || n.severity === 'critical' ? 'text-[var(--aws-danger)] bg-[var(--aws-danger)]/10' : n.severity === 'warning' ? 'text-[var(--aws-warning)] bg-[var(--aws-warning)]/10' : 'text-[var(--aws-info)] bg-[var(--aws-info)]/10'}`}>{n.severity}</span>
                </div>
                <div className="text-xs text-[var(--aws-text-muted)] mt-0.5">{n.message}</div>
                <div className="text-[10px] text-[var(--aws-text-muted)] mt-1">{new Date(n.timestamp).toLocaleString()} · {n.projectId}</div>
              </div>
              <div className="flex items-center gap-1">
                {!n.read && <button onClick={() => markRead(n.id)} title="Mark read"><Check className="size-4 text-[var(--aws-success)]" /></button>}
                <button onClick={() => remove(n.id)} title="Delete"><Trash2 className="size-4 text-[var(--aws-text-muted)]" /></button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
