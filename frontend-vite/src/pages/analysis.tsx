import { useState, useEffect, useRef } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import {
  Code2, Play, GitBranch, Upload, FileArchive, Loader2, CheckCircle2,
  XCircle, Clock, Zap, Shield, Lock, Server, AlertTriangle, CreditCard
} from "lucide-react";
import { api } from "@/lib/api";

interface Finding {
  rule_id: string;
  severity: string;
  file_path: string;
  line_number?: number;
  message: string;
  scanner: string;
  can_auto_fix?: boolean;
}

interface Stage { key: string; label: string; icon: React.ReactNode; status: "pending"|"running"|"done"|"error"|"skipped"; }
type InputTab = "git" | "zip" | "files";

const SEVERITY_ORDER = ["critical", "high", "medium", "low", "info", "unknown"];
const SEVERITY_COLORS: Record<string,string> = {
  critical: "bg-red-100 text-red-800 border-red-200",
  high:     "bg-orange-100 text-orange-800 border-orange-200",
  medium:   "bg-yellow-100 text-yellow-800 border-yellow-200",
  low:      "bg-green-100 text-green-800 border-green-200",
  info:     "bg-blue-100 text-blue-800 border-blue-200",
  unknown:  "bg-gray-100 text-gray-800 border-gray-200",
};

function StageRow({ stage }: { stage: Stage }) {
  const statusIcon = {
    pending: <Clock className="size-4 text-gray-400" />,
    running: <Loader2 className="size-4 text-blue-500 animate-spin" />,
    done:    <CheckCircle2 className="size-4 text-green-500" />,
    error:   <XCircle className="size-4 text-red-500" />,
    skipped: <Clock className="size-4 text-gray-300" />,
  }[stage.status];
  const rowClass = {
    pending: "opacity-50", running: "bg-blue-50 border-l-2 border-blue-400",
    done: "bg-green-50 border-l-2 border-green-400", error: "bg-red-50 border-l-2 border-red-400",
    skipped: "opacity-30",
  }[stage.status];
  return (
    <div className={`flex items-center gap-3 px-4 py-2.5 rounded text-sm ${rowClass}`}>
      {statusIcon}
      <span className="text-[var(--aws-text-muted)]">{stage.icon}</span>
      <span className="font-medium text-[var(--aws-navy)]">{stage.label}</span>
      <span className="ml-auto capitalize text-xs text-[var(--aws-text-muted)]">{stage.status}</span>
    </div>
  );
}

export default function AnalysisPage() {
  const [tab, setTab] = useState<InputTab>("git");
  const [repoUrl, setRepoUrl] = useState("");
  const [branch, setBranch] = useState("main");
  const [repoToken, setRepoToken] = useState("");
  const [zipFile, setZipFile] = useState<File | null>(null);
  const [uploadFiles, setUploadFiles] = useState<FileList | null>(null);
  const [scanTypes, setScanTypes] = useState({ sast: true, secrets: true, sca: false, iac: false });
  const [credits, setCredits] = useState<number | null>(null);
  const [activeScanId, setActiveScanId] = useState<string | null>(null);
  const [stages, setStages] = useState<Stage[]>([]);
  const [findings, setFindings] = useState<Finding[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [scanComplete, setScanComplete] = useState(false);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    api.credits().then((d: any) => setCredits(d?.creditsRemaining ?? null)).catch(() => {});
  }, []);

  function buildStages() {
    return [
      { key: "prepare", label: tab === "git" ? "Clone Repository" : tab === "zip" ? "Extract Archive" : "Upload Files", icon: <GitBranch className="size-3.5" />, status: "pending" as const },
      ...(scanTypes.sast    ? [{ key: "sast",    label: "SAST (Semgrep / Bandit / ESLint)", icon: <Code2 className="size-3.5" />,    status: "pending" as const }] : []),
      ...(scanTypes.secrets ? [{ key: "secrets", label: "Secrets Detection",                icon: <Lock className="size-3.5" />,     status: "pending" as const }] : []),
      ...(scanTypes.sca     ? [{ key: "sca",     label: "SCA — Dependency Vulnerabilities", icon: <Shield className="size-3.5" />,   status: "pending" as const }] : []),
      ...(scanTypes.iac     ? [{ key: "iac",     label: "IaC Misconfiguration (Trivy)",     icon: <Server className="size-3.5" />,   status: "pending" as const }] : []),
      { key: "report", label: "Generate Report", icon: <Zap className="size-3.5" />, status: "pending" as const },
    ];
  }

  async function startScan() {
    setError(null); setScanComplete(false); setFindings([]); setLoading(true);
    const selectedTypes = Object.entries(scanTypes).filter(([,v])=>v).map(([k])=>k);
    const stageList = buildStages();
    setStages(stageList.map((s,i) => i===0 ? {...s, status:"running"} : s));
    try {
      let resp: any;
      if (tab === "git") {
        if (!repoUrl) throw new Error("Please enter a Git repository URL");
        resp = await api.analyzeRepo({ repoUrl, branch: branch||"main", token: repoToken||undefined, scanTypes: selectedTypes });
      } else if (tab === "zip") {
        if (!zipFile) throw new Error("Please select a ZIP file");
        const fd = new FormData(); fd.append("archive", zipFile); fd.append("scanTypes", JSON.stringify(selectedTypes));
        resp = await api.analyzeZip(fd);
      } else {
        if (!uploadFiles?.length) throw new Error("Please select files");
        const fd = new FormData(); Array.from(uploadFiles).forEach(f => fd.append("files", f)); fd.append("scanTypes", JSON.stringify(selectedTypes));
        resp = await api.analyzeFiles(fd);
      }
      if (!resp?.scanId) throw new Error(resp?.message || "Scan failed to start");
      setActiveScanId(resp.scanId);
      listenForUpdates(resp.scanId, stageList.length);
    } catch (err: any) {
      setError(err.message);
      setStages(prev => prev.map(s => s.status==="running" ? {...s,status:"error"} : s));
      setLoading(false);
    }
  }

  function listenForUpdates(scanId: string, totalStages: number) {
    esRef.current?.close();
    const es = api.scanStream(scanId);
    esRef.current = es;
    es.onmessage = (e: MessageEvent) => {
      try {
        const data = JSON.parse(e.data);
        if (data.event === "status") {
          setStages(prev => {
            const idx = prev.findIndex(s => s.status === "running");
            if (idx < 0) return prev;
            const next = [...prev];
            next[idx] = {...next[idx], status: "done"};
            if (idx + 1 < next.length - 1) next[idx+1] = {...next[idx+1], status: "running"};
            return next;
          });
        }
        if (data.event === "done") {
          es.close();
          setStages(prev => prev.map(s => ({...s, status: s.status==="pending"?"skipped": s.status==="running"?"done":s.status})));
          fetchFindings(scanId);
        }
        if (data.event === "error") {
          es.close();
          setError(data.message);
          setStages(prev => prev.map(s => s.status==="running" ? {...s,status:"error"} : s));
          setLoading(false);
        }
      } catch(_) {}
    };
    es.onerror = () => { es.close(); setTimeout(() => pollFallback(scanId), 3000); };
  }

  async function pollFallback(scanId: string) {
    const r: any = await api.scan(scanId).catch(() => null);
    if (!r) return;
    if (["completed","failed"].includes(r.status)) {
      setStages(prev => prev.map(s => ({...s, status: r.status==="completed"?"done":"error"})));
      if (r.status === "completed") fetchFindings(scanId);
      else { setError(r.error_message || "Scan failed"); setLoading(false); }
    } else setTimeout(() => pollFallback(scanId), 4000);
  }

  async function fetchFindings(scanId: string) {
    const r: any = await api.scan(scanId).catch(() => null);
    if (r?.findings) setFindings(r.findings);
    setScanComplete(true); setLoading(false);
    if (credits !== null) setCredits(c => (c ?? 0) - 100);
  }

  const severityCounts = findings.reduce((a,f) => { const s=(f.severity||"unknown").toLowerCase(); a[s]=(a[s]||0)+1; return a; }, {} as Record<string,number>);

  return (
    <div>
      <PageHeader
        title="Code Analysis"
        description="Scan Git repos, ZIP archives, or files for SAST, Secrets, SCA, and IaC vulnerabilities."
        crumbs={[{label:"Console Home",to:"/"},{label:"Code Analysis"}]}
        actions={credits !== null && (
          <div className="flex items-center gap-1.5 text-sm text-[var(--aws-text-muted)] bg-white border border-[var(--aws-border)] rounded px-3 py-1.5">
            <CreditCard className="size-3.5 text-[var(--aws-navy)]" />
            <span className="font-medium text-[var(--aws-navy)]">{credits.toLocaleString()}</span>
            <span>credits</span>
          </div>
        )}
      />
      <div className="p-6 space-y-6 max-w-5xl">
        {/* Input Card */}
        <div className="bg-white border border-[var(--aws-border)] rounded">
          <div className="px-4 py-3 border-b border-[var(--aws-border)] flex gap-1">
            {(["git","zip","files"] as InputTab[]).map(t => (
              <button key={t} onClick={() => setTab(t)}
                className={`text-sm px-3 py-1.5 rounded transition-colors ${tab===t ? "bg-[var(--aws-navy)] text-white" : "text-[var(--aws-text-muted)] hover:bg-[var(--aws-surface-alt)]"}`}>
                {t==="git" ? <><GitBranch className="inline size-3.5 mr-1"/>Git URL</> :
                 t==="zip" ? <><FileArchive className="inline size-3.5 mr-1"/>Upload ZIP</> :
                             <><Upload className="inline size-3.5 mr-1"/>Upload Files</>}
              </button>
            ))}
          </div>
          <div className="p-4 space-y-3">
            {tab === "git" && (
              <div className="space-y-2">
                <div className="flex gap-2">
                  <input className="flex-1 border border-[var(--aws-border)] rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--aws-navy)]"
                    placeholder="https://github.com/org/repo.git" value={repoUrl} onChange={e=>setRepoUrl(e.target.value)} />
                  <input className="w-28 border border-[var(--aws-border)] rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--aws-navy)]"
                    placeholder="Branch" value={branch} onChange={e=>setBranch(e.target.value)} />
                </div>
                <input type="password" className="w-full border border-[var(--aws-border)] rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-[var(--aws-navy)]"
                  placeholder="Personal access token (optional — private repos)" value={repoToken} onChange={e=>setRepoToken(e.target.value)} />
              </div>
            )}
            {tab === "zip" && (
              <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-[var(--aws-border)] rounded cursor-pointer hover:bg-[var(--aws-surface-alt)]">
                <FileArchive className="size-6 text-[var(--aws-text-muted)] mb-1" />
                <span className="text-sm text-[var(--aws-text-muted)]">{zipFile ? zipFile.name : "Click to select ZIP archive (max 100MB)"}</span>
                <input type="file" accept=".zip" className="hidden" onChange={e=>setZipFile(e.target.files?.[0]||null)} />
              </label>
            )}
            {tab === "files" && (
              <label className="flex flex-col items-center justify-center w-full h-28 border-2 border-dashed border-[var(--aws-border)] rounded cursor-pointer hover:bg-[var(--aws-surface-alt)]">
                <Upload className="size-6 text-[var(--aws-text-muted)] mb-1" />
                <span className="text-sm text-[var(--aws-text-muted)]">{uploadFiles?.length ? `${uploadFiles.length} file(s) selected` : "Click to select files (up to 10)"}</span>
                <input type="file" multiple className="hidden" onChange={e=>setUploadFiles(e.target.files)} />
              </label>
            )}
            <div className="flex flex-wrap gap-3 pt-1">
              <span className="text-xs text-[var(--aws-text-muted)] self-center">Scan types:</span>
              {(Object.keys(scanTypes) as (keyof typeof scanTypes)[]).map(k => (
                <label key={k} className="flex items-center gap-1.5 text-sm cursor-pointer">
                  <input type="checkbox" checked={scanTypes[k]} onChange={()=>setScanTypes(p=>({...p,[k]:!p[k]}))} className="rounded" />
                  <span className="uppercase text-xs font-semibold text-[var(--aws-navy)]">{k}</span>
                </label>
              ))}
            </div>
            {credits !== null && (
              <p className="text-xs text-[var(--aws-text-muted)]">
                <AlertTriangle className="inline size-3 mr-1 text-yellow-500" />
                This scan will consume <strong>100 credits</strong> ({credits} remaining)
              </p>
            )}
            {error && (
              <div className="text-sm text-red-700 bg-red-50 border border-red-200 rounded px-3 py-2 flex items-center gap-2">
                <XCircle className="size-4 shrink-0" />{error}
              </div>
            )}
            <AwsButton variant="primary" onClick={startScan} disabled={loading || Object.values(scanTypes).every(v=>!v)}>
              {loading ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3.5" />}
              {loading ? "Scanning…" : "Start Scan"}
            </AwsButton>
          </div>
        </div>

        {/* Pipeline */}
        {stages.length > 0 && (
          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] text-sm font-semibold text-[var(--aws-navy)] flex items-center gap-2">
              <Zap className="size-4" /> Scan Pipeline
              {activeScanId && <span className="ml-auto text-xs font-normal text-[var(--aws-text-muted)] font-mono">{activeScanId}</span>}
            </div>
            <div className="p-3 space-y-1">{stages.map(s => <StageRow key={s.key} stage={s} />)}</div>
          </div>
        )}

        {/* Findings */}
        {scanComplete && (
          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-3 text-sm font-semibold text-[var(--aws-navy)]">
              <Code2 className="size-4" /> Findings ({findings.length})
              <div className="ml-auto flex gap-2">
                {SEVERITY_ORDER.filter(s=>severityCounts[s]).map(s => (
                  <span key={s} className={`text-xs px-2 py-0.5 rounded-full border font-medium ${SEVERITY_COLORS[s]}`}>
                    {severityCounts[s]} {s}
                  </span>
                ))}
              </div>
            </div>
            {findings.length === 0 ? (
              <div className="p-8 text-center text-[var(--aws-text-muted)] text-sm">
                <CheckCircle2 className="size-8 text-green-500 mx-auto mb-2" />
                No findings — your code looks clean!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                    <tr>
                      <th className="text-left px-4 py-2.5 font-semibold">Rule</th>
                      <th className="text-left px-4 py-2.5 font-semibold">Severity</th>
                      <th className="text-left px-4 py-2.5 font-semibold">File : Line</th>
                      <th className="text-left px-4 py-2.5 font-semibold">Scanner</th>
                      <th className="text-left px-4 py-2.5 font-semibold">Description</th>
                      <th className="px-4 py-2.5"></th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...findings].sort((a,b) => SEVERITY_ORDER.indexOf(a.severity.toLowerCase()) - SEVERITY_ORDER.indexOf(b.severity.toLowerCase()))
                      .map((f,i) => (
                        <tr key={i} className="border-t border-[var(--aws-border)] hover:bg-[var(--aws-surface-alt)]">
                          <td className="px-4 py-3 font-mono text-xs text-[var(--aws-navy)] max-w-[160px] truncate">{f.rule_id}</td>
                          <td className="px-4 py-3"><span className={`text-xs px-2 py-0.5 rounded-full border font-medium capitalize ${SEVERITY_COLORS[f.severity?.toLowerCase()]||SEVERITY_COLORS.unknown}`}>{f.severity}</span></td>
                          <td className="px-4 py-3 font-mono text-xs text-[var(--aws-text-muted)] max-w-[160px] truncate">{f.file_path}{f.line_number?`:${f.line_number}`:""}</td>
                          <td className="px-4 py-3 text-xs text-[var(--aws-text-muted)] uppercase">{f.scanner}</td>
                          <td className="px-4 py-3 text-xs text-[var(--aws-text-muted)] max-w-[200px]">{f.message}</td>
                          <td className="px-4 py-3">{f.can_auto_fix && <AwsButton variant="primary" size="sm">Apply Fix</AwsButton>}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
