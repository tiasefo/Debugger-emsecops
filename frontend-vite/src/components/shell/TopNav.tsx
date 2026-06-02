import { Link, useNavigate } from "react-router-dom";
import { Search, Bell, HelpCircle, Globe, ChevronDown, Shield, LogOut, Settings } from "lucide-react";
import { useState, useRef, useEffect } from "react";
import { useAuth } from "@/lib/auth";

// Public tenant top nav. No /debugger or admin routes are exposed.
export default function TopNav() {
  const [region, setRegion] = useState("us-west-2");
  const [query, setQuery] = useState("");
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.toLowerCase().trim();
    if (!q) return;
    if (q.includes("secur")) navigate("/security");
    else if (q.includes("compli")) navigate("/compliance");
    else if (q.includes("analy") || q.includes("code")) navigate("/analysis");
    else if (q.includes("infra")) navigate("/infrastructure");
    else if (q.includes("report")) navigate("/reports");
    else if (q.includes("bill") || q.includes("plan") || q.includes("invoice") || q.includes("subscri")) navigate("/billing");
    else if (q.includes("user") || q.includes("rbac") || q.includes("role") || q.includes("directory")) navigate("/users");
    else if (q.includes("polic") || q.includes("governance") || q.includes("initiative")) navigate("/policies");
    else if (q.includes("setting")) navigate("/settings");
    else if (q.includes("doc")) navigate("/docs");
    else navigate("/dashboard");
  };

  return (
    <header className="sticky top-0 z-50 bg-[var(--aws-navy)] text-white">
      <div className="flex items-center h-12 px-4 gap-4">
        <Link to="/" className="flex items-center gap-2 shrink-0">
          <div className="size-7 rounded-sm bg-[var(--aws-orange)] flex items-center justify-center">
            <Shield className="size-4 text-[var(--aws-navy)]" strokeWidth={2.5} />
          </div>
          <span className="font-semibold text-[15px] tracking-tight">
            DevSecOps <span className="text-[var(--aws-orange)]">Sentinel</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-1 text-sm">
          <Link to="/" className="px-3 py-1.5 rounded hover:bg-white/10">Console Home</Link>
          <Link to="/docs" className="px-3 py-1.5 rounded hover:bg-white/10">Documentation</Link>
        </nav>

        <form onSubmit={onSearch} className="flex-1 max-w-xl hidden md:flex">
          <div className="relative w-full">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for services, features and docs"
              className="w-full bg-white text-[var(--aws-navy)] placeholder:text-[var(--aws-text-muted)] text-sm rounded-sm h-8 pl-9 pr-3 focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]"
            />
          </div>
        </form>

        <div className="ml-auto flex items-center gap-1 text-sm">
          <button className="hidden sm:flex items-center gap-1 px-2 py-1.5 rounded hover:bg-white/10"><Bell className="size-4" /></button>
          <button className="hidden sm:flex items-center gap-1 px-2 py-1.5 rounded hover:bg-white/10"><HelpCircle className="size-4" /></button>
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
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setDropdownOpen(!dropdownOpen)}
              className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-white/10"
            >
              {user ? (
                <>
                  <div className="size-6 rounded-full bg-[var(--aws-orange)] flex items-center justify-center text-[var(--aws-navy)] text-xs font-semibold">
                    {user.name ? user.name.split(" ").map((p: string) => p[0]).join("").slice(0,2).toUpperCase() : user.email[0].toUpperCase()}
                  </div>
                  <span className="hidden lg:inline text-xs">{user.email}</span>
                </>
              ) : (
                <>
                  <div className="size-6 rounded-full bg-white/20 flex items-center justify-center text-white text-xs font-semibold">?</div>
                  <span className="hidden lg:inline text-xs">Sign in</span>
                </>
              )}
              <ChevronDown className="size-3" />
            </button>
            {dropdownOpen && (
              <div className="absolute right-0 top-full mt-1 w-48 bg-[var(--aws-navy-light)] border border-white/10 rounded-lg shadow-xl z-50 py-1">
                {user ? (
                  <>
                    <div className="px-3 py-2 border-b border-white/10">
                      <p className="text-xs font-medium text-white truncate">{user.name}</p>
                      <p className="text-xs text-white/50 truncate">{user.email}</p>
                    </div>
                    <Link
                      to="/settings"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 w-full px-3 py-2 text-xs text-white/80 hover:bg-white/10 hover:text-white"
                    >
                      <Settings className="size-3.5" />
                      Settings
                    </Link>
                    <button
                      onClick={() => { logout(); setDropdownOpen(false); navigate("/login"); }}
                      className="flex items-center gap-2 w-full px-3 py-2 text-xs text-white/80 hover:bg-white/10 hover:text-[var(--aws-danger)]"
                    >
                      <LogOut className="size-3.5" />
                      Sign out
                    </button>
                  </>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 w-full px-3 py-2 text-xs text-white/80 hover:bg-white/10 hover:text-white"
                    >
                      Sign in
                    </Link>
                    <Link
                      to="/register"
                      onClick={() => setDropdownOpen(false)}
                      className="flex items-center gap-2 w-full px-3 py-2 text-xs text-white/80 hover:bg-white/10 hover:text-white"
                    >
                      Create account
                    </Link>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="h-8 bg-[var(--aws-navy-light)] flex items-center px-4 text-xs text-white/80 gap-4 border-t border-white/5 overflow-x-auto">
        <Link to="/dashboard" className="hover:text-[var(--aws-orange)] whitespace-nowrap">Dashboard</Link>
        <Link to="/security" className="hover:text-[var(--aws-orange)] whitespace-nowrap">Security</Link>
        <Link to="/compliance" className="hover:text-[var(--aws-orange)] whitespace-nowrap">Compliance</Link>
        <Link to="/analysis" className="hover:text-[var(--aws-orange)] whitespace-nowrap">Code Analysis</Link>
        <Link to="/infrastructure" className="hover:text-[var(--aws-orange)] whitespace-nowrap">Infrastructure</Link>
        <Link to="/reports" className="hover:text-[var(--aws-orange)] whitespace-nowrap">Reports</Link>
        <Link to="/policies" className="hover:text-[var(--aws-orange)] whitespace-nowrap">Policies</Link>
        <Link to="/users" className="hover:text-[var(--aws-orange)] whitespace-nowrap">Users</Link>
        <Link to="/billing" className="hover:text-[var(--aws-orange)] whitespace-nowrap">Billing</Link>
        <span className="ml-auto hidden md:inline whitespace-nowrap">Trust Center: All systems operational</span>
      </div>
    </header>
  );
}