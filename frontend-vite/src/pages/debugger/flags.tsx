import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { api } from "@/lib/api";
import { ToggleLeft, ToggleRight, Search } from "lucide-react";

export default function FeatureFlagsPage() {
  const [flags, setFlags] = useState<any[]>([]);
  const [search, setSearch] = useState("");

  const load = () => api.flags().then((r: any) => setFlags(r.flags || []));
  useEffect(() => { load(); }, []);

  const toggle = async (flag: any, env: string) => {
    await api.updateFlag(flag.name, { [env]: !flag[env] });
    load();
  };

  const filtered = flags.filter((f: any) => (f.name + f.description).toLowerCase().includes(search.toLowerCase()));

  return (
    <div>
      <PageHeader title="Feature Flags" description="Control feature rollouts across dev, staging, and production environments."
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Feature Flags" }]} />

      <div className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search flags..."
              className="w-full border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
          </div>
        </div>

        <div className="bg-white border border-[var(--aws-border)] rounded overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
              <tr><th className="text-left font-semibold px-4 py-2.5">Flag</th><th className="text-left font-semibold px-4 py-2.5">Description</th><th className="text-center font-semibold px-4 py-2.5">Dev</th><th className="text-center font-semibold px-4 py-2.5">Staging</th><th className="text-center font-semibold px-4 py-2.5">Production</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--aws-border)]">
              {filtered.map((f: any) => (
                <tr key={f.name} className="hover:bg-[var(--aws-surface-alt)]">
                  <td className="px-4 py-2.5"><div className="font-medium text-[var(--aws-navy)] font-mono text-xs">{f.name}</div></td>
                  <td className="px-4 py-2.5 text-xs text-[var(--aws-text-muted)]">{f.description}</td>
                  <td className="px-4 py-2.5 text-center">
                    <button onClick={() => toggle(f, 'dev')} className="inline-flex">
                      {f.dev ? <ToggleRight className="size-5 text-[var(--aws-success)]" /> : <ToggleLeft className="size-5 text-[var(--aws-text-muted)]" />}
                    </button>
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <button onClick={() => toggle(f, 'staging')} className="inline-flex">
                      {f.staging ? <ToggleRight className="size-5 text-[var(--aws-success)]" /> : <ToggleLeft className="size-5 text-[var(--aws-text-muted)]" />}
                    </button>
                  </td>
                  <td className="px-4 py-2.5 text-center">
                    <button onClick={() => toggle(f, 'prod')} className="inline-flex">
                      {f.prod ? <ToggleRight className="size-5 text-[var(--aws-success)]" /> : <ToggleLeft className="size-5 text-[var(--aws-text-muted)]" />}
                    </button>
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
