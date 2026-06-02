import { Link, useNavigate } from "react-router-dom";
import { Search, Bell, HelpCircle, Globe, ChevronDown, Radar, ShieldHalf, LogOut } from "lucide-react";
import { useState } from "react";
import { useAuth } from "@/lib/auth";

// Top nav for the Sentinel operator console.
// NOT shown to end-customers. Lives at /debugger/*.
export default function SentinelTopNav() {
  const [region, setRegion] = useState("us-west-2");
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const handleLogout = () => { logout(); navigate("/debugger"); };

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.toLowerCase().trim();
    if (!q) return;
    if (q.includes("blueprint") || q.includes("diagram") || q.includes("debug")) navigate("/debugger/blueprint");
    else if (q.includes("knowledge") || q.includes("kb") || q.includes("runbook") || q.includes("troublesh"))
      navigate("/debugger/knowledge-base");
    else navigate("/debugger");
  };

  return (
    <header className="sticky top-0 z-50 bg-[#0F172A] text-white border-b border-[var(--aws-danger)]/40">
      <div className="flex items-center h-12 px-4 gap-4">
        <Link to="/debugger" className="flex items-center gap-2 shrink-0">
          <div className="size-7 rounded-sm bg-[var(--aws-danger)] flex items-center justify-center">
            <Radar className="size-4 text-white" strokeWidth={2.5} />
          </div>
          <span className="font-semibold text-[15px] tracking-tight">
            Sentinel <span className="text-[var(--aws-danger)]">Operator</span>
          </span>
          <span className="ml-2 hidden sm:inline-flex items-center gap-1 text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-[var(--aws-danger)]/20 text-[var(--aws-danger)] font-bold border border-[var(--aws-danger)]/40">
            <ShieldHalf className="size-2.5" /> Internal
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 text-sm">
          <Link to="/debugger" className="px-3 py-1.5 rounded hover:bg-white/10">Overview</Link>
          <Link to="/debugger/blueprint" className="px-3 py-1.5 rounded hover:bg-white/10">Blueprint</Link>
          <Link to="/debugger/knowledge-base" className="px-3 py-1.5 rounded hover:bg-white/10">Knowledge Base</Link>
        </nav>

        <form onSubmit={onSearch} className="flex-1 max-w-xl hidden md:flex">
          <div className="relative w-full">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-white/60" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search operator tools (blueprint, kb, runbook…)"
              className="w-full bg-white/5 text-white placeholder:text-white/40 text-sm rounded-sm h-8 pl-9 pr-3 focus:outline-none focus:ring-2 focus:ring-[var(--aws-danger)] border border-white/10"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1 text-sm">
          <button className="hidden sm:flex items-center gap-1 px-2 py-1.5 rounded hover:bg-white/10" aria-label="Alerts"><Bell className="size-4" /></button>
          <button className="hidden sm:flex items-center gap-1 px-2 py-1.5 rounded hover:bg-white/10" aria-label="Help"><HelpCircle className="size-4" /></button>
          <button
            onClick={() => {
              const regions = ["us-east-1", "us-west-2", "eu-west-1", "ap-southeast-1"];
              const i = regions.indexOf(region);
              setRegion(regions[(i + 1) % regions.length]);
            }}
            className="hidden sm:flex items-center gap-1 px-2 py-1.5 rounded hover:bg-white/10"
          >
            <Globe className="size-4" />
            <span className="text-xs">{region}</span>
            <ChevronDown className="size-3" />
          </button>
          <div className="flex items-center gap-2 px-2 py-1.5 rounded">
            <div className="size-6 rounded-full bg-[var(--aws-danger)] flex items-center justify-center text-white text-xs font-semibold">
              {user?.name ? user.name.split(" ").map((p: string) => p[0]).join("").slice(0,2).toUpperCase() : "OP"}
            </div>
            <span className="hidden lg:inline text-xs text-white/80">{user?.email ?? "operator"}</span>
          </div>
          <button onClick={handleLogout} className="hidden sm:flex items-center gap-1 px-2 py-1.5 rounded hover:bg-white/10 text-white/60 hover:text-white" title="Sign out">
            <LogOut className="size-4" />
          </button>
        </div>
      </div>
      <div className="h-7 bg-[#0B1220] flex items-center px-4 text-[11px] text-white/70 gap-2 border-t border-white/5">
        <span className="text-[var(--aws-danger)] font-semibold uppercase tracking-wider">Operator mode</span>
        <span>— actions taken here are recorded in the cross-tenant audit log.</span>
        <span className="ml-auto hidden md:inline">Platform health: All systems operational</span>
      </div>
    </header>
  );
}