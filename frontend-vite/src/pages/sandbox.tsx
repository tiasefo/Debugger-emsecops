import { useState, useEffect } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { api } from "@/lib/api";
import { useToast } from "@/components/common/Toast";
import { Key, Copy, Trash2, Plus, CreditCard, Terminal, Code2, CheckCircle2, Loader2, Eye, EyeOff, RefreshCw } from "lucide-react";

interface SandboxKey {
  id: string;
  name: string;
  prefix: string;
  created_at: string;
  last_used_at?: string;
  expires_at?: string;
  is_active: boolean;
}

export default function SandboxPage() {
  const toast = useToast();
  const [info, setInfo] = useState<any>(null);
  const [keys, setKeys] = useState<SandboxKey[]>([]);
  const [credits, setCredits] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [newKeyName, setNewKeyName] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newKeyValue, setNewKeyValue] = useState<string | null>(null);
  const [revoking, setRevoking] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [i, k, c] = await Promise.all([
        api.sandboxInfo().catch(() => null),
        api.sandboxKeys().catch(() => ({ keys: [] })),
        api.sandboxCredits().catch(() => null),
      ]);
      setInfo(i);
      setKeys((k as any)?.keys || []);
      setCredits((c as any)?.creditsRemaining ?? null);
    } catch (_) {}
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleCreate = async () => {
    if (!newKeyName.trim()) return;
    setCreating(true);
    try {
      const r: any = await api.createSandboxKey(newKeyName.trim());
      if (r?.key) setNewKeyValue(r.key);
      setNewKeyName("");
      setShowCreateForm(false);
      await load();
    } catch (e: any) {
      toast.show("Failed to create key: " + (e.message || "Unknown error"), "error");
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    if (!confirm("Revoke this API key? This cannot be undone.")) return;
    setRevoking(id);
    try {
      await api.revokeSandboxKey(id);
      await load();
    } catch (e: any) {
      toast.show("Failed to revoke key: " + (e.message || "Unknown error"), "error");
    } finally {
      setRevoking(null);
    }
  };

  const copyKey = () => {
    if (!newKeyValue) return;
    navigator.clipboard.writeText(newKeyValue);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div>
      <PageHeader
        title="Developer Sandbox"
        description="Isolated sandbox environment for testing integrations. API keys, credits, and endpoints scoped to your org."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Developer Sandbox" }]}
        actions={
          <div className="flex items-center gap-2">
            {credits !== null && (
              <div className="flex items-center gap-1.5 text-sm text-[var(--aws-text-muted)] bg-white border border-[var(--aws-border)] rounded px-3 py-1.5">
                <CreditCard className="size-3.5 text-[var(--aws-navy)]" />
                <span className="font-medium text-[var(--aws-navy)]">{credits.toLocaleString()}</span>
                <span>sandbox credits</span>
              </div>
            )}
            <AwsButton onClick={load} variant="normal">
              <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />Refresh
            </AwsButton>
          </div>
        }
      />

      <div className="p-6 space-y-6">
        {/* New key revealed */}
        {newKeyValue && (
          <div className="bg-green-50 border border-green-200 rounded p-4">
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle2 className="size-4 text-green-600" />
              <span className="text-sm font-semibold text-green-800">API key created — copy it now, it won't be shown again.</span>
            </div>
            <div className="flex items-center gap-2 mt-2">
              <code className="flex-1 text-xs bg-white border border-green-200 rounded px-3 py-2 font-mono break-all text-green-900">{newKeyValue}</code>
              <button onClick={copyKey} className="shrink-0 px-3 py-2 border border-green-300 bg-white rounded text-xs font-medium text-green-800 hover:bg-green-50 flex items-center gap-1">
                {copied ? <CheckCircle2 className="size-3.5" /> : <Copy className="size-3.5" />}
                {copied ? "Copied!" : "Copy"}
              </button>
              <button onClick={() => setNewKeyValue(null)} className="shrink-0 px-3 py-2 border border-green-300 bg-white rounded text-xs font-medium text-green-800 hover:bg-green-50">
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Environment info */}
        {info && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-[var(--aws-border)] rounded px-5 py-4">
              <div className="text-xs text-[var(--aws-text-muted)] uppercase tracking-wider mb-1">Base URL</div>
              <code className="text-sm font-mono text-[var(--aws-navy)] break-all">{info.baseUrl || "https://api.sentinel.io/sandbox"}</code>
            </div>
            <div className="bg-white border border-[var(--aws-border)] rounded px-5 py-4">
              <div className="text-xs text-[var(--aws-text-muted)] uppercase tracking-wider mb-1">Environment</div>
              <span className="text-sm font-semibold text-[var(--aws-navy)] capitalize">{info.environment || "sandbox"}</span>
            </div>
            <div className="bg-white border border-[var(--aws-border)] rounded px-5 py-4">
              <div className="text-xs text-[var(--aws-text-muted)] uppercase tracking-wider mb-1">Rate Limit</div>
              <span className="text-sm font-semibold text-[var(--aws-navy)]">{info.rateLimit || "100 req/min"}</span>
            </div>
          </div>
        )}

        {/* Quick start */}
        <div className="bg-white border border-[var(--aws-border)] rounded overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2">
            <Terminal className="size-4 text-[var(--aws-navy)]" />
            <h2 className="text-sm font-semibold text-[var(--aws-navy)]">Quick Start</h2>
          </div>
          <div className="p-4 space-y-3">
            <div>
              <div className="text-xs font-medium text-[var(--aws-text-muted)] mb-1.5">Scan a repository</div>
              <pre className="text-xs bg-[#0B1220] text-green-400 rounded px-4 py-3 overflow-x-auto font-mono whitespace-pre-wrap">{`curl -X POST ${info?.baseUrl || "https://api.sentinel.io/sandbox"}/api/v1/analyze/repo \\
  -H "Authorization: Bearer dss_sb_<your_key>" \\
  -H "Content-Type: application/json" \\
  -d '{"repoUrl":"https://github.com/your/repo","scanTypes":["sast","secrets"]}'`}</pre>
            </div>
            <div>
              <div className="text-xs font-medium text-[var(--aws-text-muted)] mb-1.5">Check scan status</div>
              <pre className="text-xs bg-[#0B1220] text-green-400 rounded px-4 py-3 overflow-x-auto font-mono whitespace-pre-wrap">{`curl -H "Authorization: Bearer dss_sb_<your_key>" \\
  ${info?.baseUrl || "https://api.sentinel.io/sandbox"}/api/v1/scan/<scan_id>`}</pre>
            </div>
          </div>
        </div>

        {/* API Keys */}
        <div className="bg-white border border-[var(--aws-border)] rounded overflow-hidden">
          <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Key className="size-4 text-[var(--aws-navy)]" />
              <h2 className="text-sm font-semibold text-[var(--aws-navy)]">API Keys</h2>
              <span className="text-xs text-[var(--aws-text-muted)]">({keys.length})</span>
            </div>
            <AwsButton variant="primary" onClick={() => setShowCreateForm(true)}>
              <Plus className="size-3.5" />New key
            </AwsButton>
          </div>

          {showCreateForm && (
            <div className="px-4 py-3 border-b border-[var(--aws-border)] bg-[var(--aws-surface-alt)] flex items-center gap-2">
              <input
                autoFocus
                value={newKeyName}
                onChange={(e) => setNewKeyName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleCreate()}
                placeholder="Key name (e.g. CI pipeline, local dev)"
                className="flex-1 border border-[var(--input)] rounded h-8 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]"
              />
              <AwsButton variant="primary" onClick={handleCreate} disabled={creating || !newKeyName.trim()}>
                {creating ? <Loader2 className="size-3.5 animate-spin" /> : <Plus className="size-3.5" />}Create
              </AwsButton>
              <AwsButton variant="normal" onClick={() => { setShowCreateForm(false); setNewKeyName(""); }}>Cancel</AwsButton>
            </div>
          )}

          {loading && keys.length === 0 ? (
            <div className="px-4 py-8 text-center text-[var(--aws-text-muted)] text-sm">
              <Loader2 className="size-5 animate-spin mx-auto mb-2" />Loading keys…
            </div>
          ) : keys.length === 0 ? (
            <div className="px-4 py-8 text-center text-[var(--aws-text-muted)] text-sm">
              No API keys yet. Create one to start testing.
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                <tr>
                  <th className="text-left font-semibold px-4 py-2.5">Name</th>
                  <th className="text-left font-semibold px-4 py-2.5">Key prefix</th>
                  <th className="text-left font-semibold px-4 py-2.5">Created</th>
                  <th className="text-left font-semibold px-4 py-2.5">Last used</th>
                  <th className="text-left font-semibold px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--aws-border)]">
                {keys.map((k) => (
                  <tr key={k.id} className="hover:bg-[var(--aws-surface-alt)]">
                    <td className="px-4 py-2.5 font-medium text-[var(--aws-navy)]">{k.name}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-[var(--aws-text-muted)]">{k.prefix}…</td>
                    <td className="px-4 py-2.5 text-xs text-[var(--aws-text-muted)]">
                      {new Date(k.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-2.5 text-xs text-[var(--aws-text-muted)]">
                      {k.last_used_at ? new Date(k.last_used_at).toLocaleDateString() : "Never"}
                    </td>
                    <td className="px-4 py-2.5">
                      <span className={`text-xs px-2 py-0.5 rounded border font-medium ${k.is_active ? "bg-green-50 text-green-800 border-green-200" : "bg-red-50 text-red-800 border-red-200"}`}>
                        {k.is_active ? "Active" : "Revoked"}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      {k.is_active && (
                        <button
                          onClick={() => handleRevoke(k.id)}
                          disabled={revoking === k.id}
                          className="inline-flex items-center gap-1 text-xs text-[var(--aws-danger)] hover:underline disabled:opacity-50"
                        >
                          {revoking === k.id ? <Loader2 className="size-3 animate-spin" /> : <Trash2 className="size-3" />}
                          Revoke
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
