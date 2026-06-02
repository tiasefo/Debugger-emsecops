import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { api } from "@/lib/api";
import { Search, AlertCircle, Info, AlertTriangle } from "lucide-react";

export default function SystemLogsPage() {
  const [logs, setLogs] = useState<any[]>([]);
  const [search, setSearch] = useState("");

  const load = () => api.logs("default", search).then((r: any) => setLogs(r.logs || []));
  useEffect(() => { load(); }, []);
  useEffect(() => { const t = setTimeout(load, 300); return () => clearTimeout(t); }, [search]);

  const levelIcon = (level: string) => {
    if (level === "ERROR") return <AlertCircle className="size-4 text-[var(--aws-danger)]" />;
    if (level === "WARN") return <AlertTriangle className="size-4 text-[var(--aws-warning)]" />;
    return <Info className="size-4 text-[var(--aws-info)]" />;
  };

  return (
    <div>
      <PageHeader title="System Logs" description="Real-time aggregated logs from all microservices across the fleet."
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Logs" }]} />

      <div className="p-6">
        <div className="flex items-center gap-2 mb-4">
          <div className="relative flex-1 max-w-md">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Filter logs by message, service, trace ID..."
              className="w-full border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
          </div>
        </div>

        <div className="bg-[#0B1220] border border-white/10 rounded overflow-hidden font-mono text-xs">
          <div className="grid grid-cols-[100px_60px_1fr_140px_120px] gap-2 px-4 py-2 border-b border-white/10 text-white/40 uppercase text-[10px]">
            <div>Timestamp</div><div>Level</div><div>Message</div><div>Service</div><div>Trace ID</div>
          </div>
          {logs.map((l: any, i: number) => (
            <div key={i} className="grid grid-cols-[100px_60px_1fr_140px_120px] gap-2 px-4 py-2 border-b border-white/5 hover:bg-white/5 text-white/80">
              <div className="text-white/40">{new Date(l.timestamp).toLocaleTimeString()}</div>
              <div className="flex items-center gap-1">{levelIcon(l.level)}</div>
              <div className="truncate">{l.message}</div>
              <div className="text-[var(--aws-blue)]">{l.service}</div>
              <div className="text-white/30 truncate">{l.traceId}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
