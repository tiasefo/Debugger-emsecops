import { NavLink } from "react-router-dom";
import { Cog, Workflow, Library, ChevronLeft, ChevronRight, Radar, Users, Building2, ScanLine, Gavel, Bell, ClipboardList, Flag, FileText, GitBranch, PlayCircle, Activity } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const items = [
  { to: "/debugger", label: "Sentinel Overview", icon: Cog, end: true },
  { to: "/debugger/blueprint", label: "Debugger Blueprint", icon: Workflow, end: false },
  { to: "/debugger/knowledge-base", label: "Knowledge Base", icon: Library, end: false },
  { to: "/debugger/workflow", label: "Platform Workflow", icon: GitBranch, end: false },
  { to: "/debugger/process-flow", label: "Process Flow", icon: PlayCircle, end: false },
  { to: "/debugger/users", label: "User Management", icon: Users, end: false },
  { to: "/debugger/tenants", label: "Tenant Management", icon: Building2, end: false },
  { to: "/debugger/scans", label: "Scan Management", icon: ScanLine, end: false },
  { to: "/debugger/pipeline", label: "CI/CD Pipeline", icon: Activity, end: false },
  { to: "/debugger/rules", label: "Rule Engine", icon: Gavel, end: false },
  { to: "/debugger/notifications", label: "Notifications", icon: Bell, end: false },
  { to: "/debugger/audit", label: "Audit Log", icon: ClipboardList, end: false },
  { to: "/debugger/flags", label: "Feature Flags", icon: Flag, end: false },
  { to: "/debugger/logs", label: "System Logs", icon: FileText, end: false },
];

export default function SentinelSidebar() {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <aside className={cn("shrink-0 bg-[#0F172A] text-white border-r border-white/5 transition-all", collapsed ? "w-12" : "w-60")}>
      <div className="sticky top-20">
        <button onClick={() => setCollapsed((c) => !c)} className="w-full flex items-center justify-end px-2 py-2 text-white/60 hover:text-white" aria-label="Toggle sidebar">
          {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
        </button>
        {!collapsed && (
          <div className="px-3 mb-3 flex items-center gap-2 text-[var(--aws-danger)]">
            <Radar className="size-4" />
            <span className="text-[10px] uppercase tracking-wider font-bold">Operator console</span>
          </div>
        )}
        <nav className="flex flex-col gap-0.5 px-1 pb-4">
          {items.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-2.5 px-3 py-2 rounded text-sm transition-colors",
                  isActive ? "bg-[var(--aws-danger)] text-white font-semibold" : "text-white/85 hover:bg-white/10"
                )
              }>
              <Icon className="size-4 shrink-0" />
              {!collapsed && <span className="truncate">{label}</span>}
            </NavLink>
          ))}
        </nav>
        {!collapsed && (
          <div className="mx-3 mt-2 p-3 rounded border border-[var(--aws-danger)]/30 bg-[var(--aws-danger)]/10 text-xs text-white/80">
            <div className="font-semibold text-white mb-1">Privileged access</div>
            All operator actions are logged with immutable timestamps and replayable in the cross-tenant audit trail.
          </div>
        )}
      </div>
    </aside>
  );
}