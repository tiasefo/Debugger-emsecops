import { NavLink } from "react-router-dom";
import {
  LayoutDashboard, ShieldAlert, ClipboardCheck, Code2, Cloud, BarChart3,
  Settings, BookOpen, Home, ChevronLeft, ChevronRight,
  CreditCard, Users, Shield, Terminal,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

// Public tenant sidebar. NO operator/Sentinel entries are ever rendered here.
type Item = { to: string; label: string; icon: any; group: string };
const items: Item[] = [
  { to: "/", label: "Console Home", icon: Home, group: "Overview" },
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, group: "Overview" },
  { to: "/security", label: "Security Monitoring", icon: ShieldAlert, group: "Operations" },
  { to: "/compliance", label: "Compliance", icon: ClipboardCheck, group: "Operations" },
  { to: "/analysis", label: "Code Analysis", icon: Code2, group: "Operations" },
  { to: "/infrastructure", label: "Infrastructure", icon: Cloud, group: "Operations" },
  { to: "/reports", label: "Reports & Analytics", icon: BarChart3, group: "Operations" },
  { to: "/policies", label: "Platform Policies", icon: Shield, group: "Governance" },
  { to: "/users", label: "Users & RBAC", icon: Users, group: "Governance" },
  { to: "/billing", label: "Billing & Plans", icon: CreditCard, group: "Governance" },
  { to: "/sandbox", label: "Developer Sandbox", icon: Terminal, group: "Developer" },
  { to: "/settings", label: "Settings", icon: Settings, group: "Account" },
  { to: "/docs", label: "Documentation", icon: BookOpen, group: "Account" },
];

const groupOrder = ["Overview", "Operations", "Governance", "Developer", "Account"];

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <aside className={cn("shrink-0 bg-[var(--aws-navy)] text-white border-r border-white/5 transition-all", collapsed ? "w-12" : "w-60")}>
      <div className="sticky top-20">
        <button onClick={() => setCollapsed((c) => !c)} className="w-full flex items-center justify-end px-2 py-2 text-white/60 hover:text-white" aria-label="Toggle sidebar">
          {collapsed ? <ChevronRight className="size-4" /> : <ChevronLeft className="size-4" />}
        </button>
        <nav className="flex flex-col gap-0.5 px-1 pb-4">
          {groupOrder.map((g) => (
            <div key={g} className="mb-1">
              {!collapsed && (
                <div className="px-3 mt-2 mb-1 text-[10px] uppercase tracking-wider text-white/40 font-semibold">{g}</div>
              )}
              {items.filter((it) => it.group === g).map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === "/"}
                  className={({ isActive }) =>
                    cn(
                      "flex items-center gap-2.5 px-3 py-2 rounded text-sm transition-colors",
                      isActive ? "bg-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold" : "text-white/85 hover:bg-white/10"
                    )
                  }
                >
                  <Icon className="size-4 shrink-0" />
                  {!collapsed && <span className="truncate">{label}</span>}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        {!collapsed && (
          <div className="mx-3 mt-2 p-3 rounded border border-white/10 bg-white/5 text-xs text-white/80">
            <div className="font-semibold text-white mb-1">Plan: Enterprise</div>
            Multi-region, unlimited scans, 24/7 priority support.
          </div>
        )}
      </div>
    </aside>
  );
}