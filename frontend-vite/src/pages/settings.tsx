import { useState, useEffect, FormEvent } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import {
  User, KeyRound, Bell, Plug, Save, Copy, Trash2, Plus,
  Eye, EyeOff, CheckCircle2, AlertCircle, Loader2,
} from "lucide-react";

const TABS = [
  { key: "profile",       label: "Profile",       icon: User     },
  { key: "password",      label: "Password",      icon: KeyRound },
  { key: "notifications", label: "Notifications", icon: Bell     },
  { key: "api",           label: "API Keys",      icon: KeyRound },
  { key: "integrations",  label: "Integrations",  icon: Plug     },
] as const;

type Tab = typeof TABS[number]["key"];

export default function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const [tab, setTab] = useState<Tab>("profile");

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Manage your profile, security, and API access."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Settings" }]}
      />
      <div className="p-6 grid grid-cols-12 gap-4">
        <aside className="col-span-12 md:col-span-3">
          <nav className="bg-white border border-[var(--aws-border)] rounded">
            {TABS.map((t) => {
              const Icon = t.icon;
              return (
                <button key={t.key} onClick={() => setTab(t.key)}
                  className={`w-full text-left flex items-center gap-2 px-3 py-2.5 text-sm border-l-2 ${tab === t.key
                    ? "border-[var(--aws-orange)] bg-[var(--aws-orange)]/5 text-[var(--aws-navy)] font-semibold"
                    : "border-transparent text-[var(--aws-text-muted)] hover:bg-[var(--aws-surface-alt)]"}`}>
                  <Icon className="size-4" /> {t.label}
                </button>
              );
            })}
          </nav>
        </aside>
        <section className="col-span-12 md:col-span-9 bg-white border border-[var(--aws-border)] rounded p-5">
          {tab === "profile"       && <ProfileTab user={user} refreshUser={refreshUser} />}
          {tab === "password"      && <PasswordTab user={user} />}
          {tab === "notifications" && <NotificationsTab />}
          {tab === "api"           && <ApiKeysTab />}
          {tab === "integrations"  && <IntegrationsTab />}
        </section>
      </div>
    </div>
  );
}

/* ─── Profile tab ─────────────────────────────────────────────────────────── */
function ProfileTab({ user, refreshUser }: { user: any; refreshUser: any }) {
  const [name,  setName]  = useState(user?.name  || "");
  const [email, setEmail] = useState(user?.email || "");
  const [tz,    setTz]    = useState("America/Los_Angeles");
  const [busy,  setBusy]  = useState(false);
  const [ok,    setOk]    = useState(false);
  const [err,   setErr]   = useState("");

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setOk(false); setErr("");
    setBusy(true);
    try {
      const r: any = await api.updateUser(user.id, { name, timezone: tz });
      if (!r?.success && !r?.id) throw new Error(r?.message || "Update failed");
      refreshUser({ name });
      setOk(true);
    } catch (e: any) {
      setErr(e.message || "Update failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-4 max-w-lg">
      <h2 className="text-base font-semibold text-[var(--aws-navy)] mb-4">Profile</h2>

      {ok  && <Banner ok msg="Profile updated." />}
      {err && <Banner    msg={err} />}

      <Field label="Full name"   value={name}  onChange={setName}  />
      <Field label="Email"       value={email} onChange={setEmail} type="email" readOnly hint="Email cannot be changed here." />
      <Field label="Time zone"   value={tz}    onChange={setTz} />

      <div className="flex items-center gap-2">
        <AwsButton variant="primary" disabled={busy}>
          {busy ? <><Loader2 className="size-3.5 animate-spin" />Saving…</> : <><Save className="size-3.5" />Save profile</>}
        </AwsButton>
      </div>
    </form>
  );
}

/* ─── Password tab ────────────────────────────────────────────────────────── */
function PasswordTab({ user }: { user: any }) {
  const [current, setCurrent] = useState("");
  const [next,    setNext]    = useState("");
  const [confirm, setConfirm] = useState("");
  const [show,    setShow]    = useState(false);
  const [busy,    setBusy]    = useState(false);
  const [ok,      setOk]      = useState(false);
  const [err,     setErr]     = useState("");

  const nextOk    = next.length >= 8;
  const confirmOk = next === confirm && confirm.length > 0;
  const valid     = current.length > 0 && nextOk && confirmOk;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setOk(false); setErr("");
    setBusy(true);
    try {
      const r: any = await api.updateUser(user.id, { currentPassword: current, newPassword: next });
      if (!r?.success && !r?.id) throw new Error(r?.message || "Password change failed");
      setCurrent(""); setNext(""); setConfirm("");
      setOk(true);
    } catch (e: any) {
      setErr(e.message || "Password change failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 max-w-lg">
      <h2 className="text-base font-semibold text-[var(--aws-navy)] mb-4">Change password</h2>

      {ok  && <Banner ok msg="Password changed successfully." />}
      {err && <Banner    msg={err} />}

      <PasswordField label="Current password"  value={current} onChange={setCurrent} show={show} toggle={() => setShow(!show)} autoComplete="current-password" />
      <PasswordField label="New password"       value={next}    onChange={setNext}    show={show} toggle={() => setShow(!show)} autoComplete="new-password" />
      {next.length > 0 && (
        <p className={`flex items-center gap-1 text-xs ${nextOk ? "text-[var(--aws-success)]" : "text-[var(--aws-danger)]"}`}>
          <CheckCircle2 className="size-3" />
          {nextOk ? "Strength OK" : "At least 8 characters"}
        </p>
      )}
      <PasswordField label="Confirm new password" value={confirm} onChange={setConfirm} show={show} toggle={() => setShow(!show)} autoComplete="new-password" />
      {confirm.length > 0 && (
        <p className={`flex items-center gap-1 text-xs ${confirmOk ? "text-[var(--aws-success)]" : "text-[var(--aws-danger)]"}`}>
          <CheckCircle2 className="size-3" />
          {confirmOk ? "Passwords match" : "Passwords do not match"}
        </p>
      )}

      <AwsButton variant="primary" disabled={!valid || busy}>
        {busy ? <><Loader2 className="size-3.5 animate-spin" />Saving…</> : <><Save className="size-3.5" />Update password</>}
      </AwsButton>
    </form>
  );
}

/* ─── Notifications tab ───────────────────────────────────────────────────── */
function NotificationsTab() {
  const PREFS = [
    "P1 / P2 incidents — immediate",
    "Daily security digest — 09:00 local",
    "Weekly compliance summary — Mondays",
    "New vulnerability matching my services",
  ];
  const [checked, setChecked] = useState(() => PREFS.reduce((a, k) => ({ ...a, [k]: true }), {} as Record<string, boolean>));
  const [saved, setSaved] = useState(false);

  return (
    <div className="space-y-3 max-w-lg">
      <h2 className="text-base font-semibold text-[var(--aws-navy)] mb-4">Notification preferences</h2>
      {saved && <Banner ok msg="Preferences saved." />}
      {PREFS.map((n) => (
        <label key={n} className="flex items-center gap-3 text-sm cursor-pointer">
          <input type="checkbox" checked={checked[n]} onChange={(e) => setChecked(p => ({ ...p, [n]: e.target.checked }))}
            className="size-4 accent-[var(--aws-orange)]" />
          {n}
        </label>
      ))}
      <AwsButton variant="primary" onClick={() => setSaved(true)}><Save className="size-3.5" />Save preferences</AwsButton>
    </div>
  );
}

/* ─── API Keys tab ────────────────────────────────────────────────────────── */
function ApiKeysTab() {
  const [keys,    setKeys]    = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newName, setNewName]  = useState("");
  const [showForm, setShowForm] = useState(false);
  const [err, setErr] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      const r: any = await api.apiKeys();
      setKeys(r?.keys || r?.data || []);
    } catch { setKeys([]); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setErr(""); setCreating(true);
    try {
      const r: any = await api.createApiKey({ name: newName || "My key" });
      if (!r?.key && !r?.id) throw new Error(r?.message || "Create failed");
      setNewName(""); setShowForm(false);
      await load();
    } catch (e: any) {
      setErr(e.message);
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm("Revoke this key? All requests using it will stop working.")) return;
    try {
      await api.revokeApiKey(id);
      await load();
    } catch {}
  };

  return (
    <div className="space-y-4 max-w-2xl">
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-[var(--aws-navy)]">API Keys</h2>
        <AwsButton variant="primary" onClick={() => setShowForm(!showForm)}>
          <Plus className="size-3.5" />New key
        </AwsButton>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="border border-[var(--aws-border)] rounded p-4 space-y-3 bg-[var(--aws-surface-alt)]">
          {err && <Banner msg={err} />}
          <Field label="Key name" value={newName} onChange={setNewName} placeholder="e.g. CI/CD pipeline" />
          <div className="flex gap-2">
            <AwsButton variant="primary" disabled={creating}>
              {creating ? <><Loader2 className="size-3.5 animate-spin" />Creating…</> : "Create key"}
            </AwsButton>
            <AwsButton onClick={() => setShowForm(false)}>Cancel</AwsButton>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-[var(--aws-text-muted)]"><Loader2 className="size-4 animate-spin" />Loading keys…</div>
      ) : keys.length === 0 ? (
        <p className="text-sm text-[var(--aws-text-muted)]">No API keys yet. Create one to authenticate API calls.</p>
      ) : (
        <ul className="space-y-2">
          {keys.map((k: any) => (
            <li key={k.id} className="border border-[var(--aws-border)] rounded p-4 flex items-center justify-between gap-4">
              <div>
                <div className="font-semibold text-[var(--aws-navy)] text-sm">{k.name || "Unnamed"}</div>
                <code className="text-xs text-[var(--aws-text-muted)] font-mono">{k.prefix || k.key?.slice(0, 12) || k.id.slice(0, 12)}…</code>
                {k.createdAt && <div className="text-[10px] text-[var(--aws-text-muted)] mt-0.5">Created {new Date(k.createdAt).toLocaleDateString()}</div>}
              </div>
              <div className="flex gap-2 shrink-0">
                <AwsButton onClick={() => { navigator.clipboard?.writeText(k.key || k.id); }}>
                  <Copy className="size-3.5" />Copy
                </AwsButton>
                <AwsButton variant="danger" onClick={() => handleRevoke(k.id)}>
                  <Trash2 className="size-3.5" />Revoke
                </AwsButton>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ─── Integrations tab ────────────────────────────────────────────────────── */
function IntegrationsTab() {
  const INTEGRATIONS = [
    { name: "GitHub",    desc: "Source control + Actions integration" },
    { name: "GitLab",    desc: "Source control + Pipelines" },
    { name: "Jira",      desc: "Sync incidents and tickets" },
    { name: "Slack",     desc: "Alert delivery and approvals" },
    { name: "PagerDuty", desc: "On-call escalation for P1 incidents" },
    { name: "AWS",       desc: "Account discovery and inventory" },
  ];

  return (
    <div>
      <h2 className="text-base font-semibold text-[var(--aws-navy)] mb-4">Integrations</h2>
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {INTEGRATIONS.map((i) => (
          <li key={i.name} className="border border-[var(--aws-border)] rounded p-4">
            <div className="font-semibold text-[var(--aws-navy)]">{i.name}</div>
            <div className="text-xs text-[var(--aws-text-muted)] mt-1">{i.desc}</div>
            <AwsButton className="mt-3" onClick={() => alert(`Connect ${i.name} — coming soon`)}>Connect</AwsButton>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ─── Shared sub-components ───────────────────────────────────────────────── */
function Field({ label, value, onChange, type = "text", readOnly = false, hint = "", placeholder = "" }: {
  label: string; value: string; onChange?: (v: string) => void;
  type?: string; readOnly?: boolean; hint?: string; placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)]">{label}</span>
      <input type={type} value={value} readOnly={readOnly} placeholder={placeholder}
        onChange={(e) => onChange?.(e.target.value)}
        className="w-full bg-white border border-[var(--input)] rounded h-9 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] mt-1 disabled:opacity-60 read-only:opacity-60 read-only:cursor-default" />
      {hint && <p className="text-[10px] text-[var(--aws-text-muted)] mt-0.5">{hint}</p>}
    </label>
  );
}

function PasswordField({ label, value, onChange, show, toggle, autoComplete }: {
  label: string; value: string; onChange: (v: string) => void;
  show: boolean; toggle: () => void; autoComplete: string;
}) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)]">{label}</span>
      <div className="relative mt-1">
        <input type={show ? "text" : "password"} value={value} autoComplete={autoComplete}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-white border border-[var(--input)] rounded h-9 px-3 pr-9 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
        <button type="button" tabIndex={-1} onClick={toggle}
          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]">
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    </label>
  );
}

function Banner({ ok = false, msg }: { ok?: boolean; msg: string }) {
  return (
    <div className={`flex items-start gap-2 rounded-lg px-3 py-2 text-sm ${
      ok ? "bg-[var(--aws-success)]/10 border border-[var(--aws-success)]/30 text-[var(--aws-success)]"
         : "bg-[var(--aws-danger)]/10 border border-[var(--aws-danger)]/30 text-[var(--aws-danger)]"
    }`}>
      {ok ? <CheckCircle2 className="size-4 mt-0.5 shrink-0" /> : <AlertCircle className="size-4 mt-0.5 shrink-0" />}
      {msg}
    </div>
  );
}
