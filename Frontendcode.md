

***

## 📁 Final repo layout (numbered)

```
1.  package.json                         (managed — read-only reference)
2.  index.html                           (splash screen + entry)
3.  src/main.tsx
4.  src/App.tsx                          (router: public + /debugger)
5.  src/index.css                        (theme tokens + Tailwind)
6.  src/lib/utils.ts
7.  src/lib/query-client.ts

    SYSTEM
8.  src/components/system/AppProviders.tsx
9.  src/components/system/AppErrorBoundary.tsx

    PUBLIC TENANT SHELL
10. src/components/shell/TopNav.tsx
11. src/components/shell/Sidebar.tsx
12. src/components/shell/Footer.tsx
13. src/components/shell/AssistantBot.tsx

    SENTINEL OPERATOR SHELL
14. src/components/shell/SentinelTopNav.tsx
15. src/components/shell/SentinelSidebar.tsx

    DESIGN-SYSTEM PRIMITIVES
16. src/components/common/AwsButton.tsx
17. src/components/common/PageHeader.tsx
18. src/components/common/SeverityBadge.tsx

    CHARTS
19. src/components/charts/LineChart.tsx
20. src/components/charts/BarChart.tsx
21. src/components/charts/DonutChart.tsx

    PUBLIC TENANT PAGES
22. src/pages/_layout.tsx
23. src/pages/index.tsx
24. src/pages/dashboard.tsx
25. src/pages/security.tsx
26. src/pages/compliance.tsx
27. src/pages/analysis.tsx
28. src/pages/infrastructure.tsx
29. src/pages/reports.tsx
30. src/pages/billing.tsx
31. src/pages/users.tsx
32. src/pages/policies.tsx
33. src/pages/settings.tsx
34. src/pages/docs.tsx
35. src/pages/not-found.tsx

    SENTINEL OPERATOR PAGES (mounted under /debugger/*)
36. src/pages/debugger/_layout.tsx
37. src/pages/debugger/sentinel.tsx
38. src/pages/admin.tsx                  (embedded by #37 — no PageHeader)
39. src/pages/blueprint.tsx
40. src/pages/knowledge-base.tsx
```

***

Because you wanted **the exact code that's running** and there are 40 files, I'll dump them by section. Files 1, 3, 6–9, 12 and the chart helpers haven't changed from the earlier walkthrough — I'll include them again here so you have a single, complete reference in one place.

> Pasting the entire codebase verbatim in one message will overflow the message limit. I'll deliver it in **logical chunks**. This first message contains files **1 → 21** (config, theme, shells, design system, charts). Just reply "continue" and I'll send files **22 → 35** (public tenant pages) and then **36 → 40** (operator pages). That way nothing gets truncated and you can paste each block straight into your editor.

***

## 1. `package.json` (read-only — for reference only)

```json
{
  "name": "devsecops-sentinel",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "@tanstack/react-query": "^5.x",
    "d3": "^7.x",
    "lucide-react": "^0.x",
    "react": "^18.x",
    "react-dom": "^18.x",
    "react-router-dom": "^6.x",
    "tailwindcss": "^4.x",
    "tw-animate-css": "^1.x"
  }
}
```

***

## 2. `index.html`



***

## 3. `src/main.tsx`

```tsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

***

## 4. `src/App.tsx`

```tsx
import { Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import Layout from "./pages/_layout";
import SentinelLayout from "./pages/debugger/_layout";
import { queryClient } from "./lib/query-client";
import { AppProviders } from "@/components/system/AppProviders";
import HomePage from "./pages/index";
import { AppErrorBoundary } from "./components/system/AppErrorBoundary";

// Tenant console pages.
const DashboardPage = lazy(() => import("./pages/dashboard"));
const SecurityPage = lazy(() => import("./pages/security"));
const CompliancePage = lazy(() => import("./pages/compliance"));
const AnalysisPage = lazy(() => import("./pages/analysis"));
const InfrastructurePage = lazy(() => import("./pages/infrastructure"));
const ReportsPage = lazy(() => import("./pages/reports"));
const SettingsPage = lazy(() => import("./pages/settings"));
const DocsPage = lazy(() => import("./pages/docs"));
const BillingPage = lazy(() => import("./pages/billing"));
const UsersPage = lazy(() => import("./pages/users"));
const PoliciesPage = lazy(() => import("./pages/policies"));
const NotFoundPage = lazy(() => import("./pages/not-found"));

// Sentinel operator console pages — mounted under /debugger/*.
// Hidden from the public tenant nav.
const SentinelOverviewPage = lazy(() => import("./pages/debugger/sentinel"));
const BlueprintPage = lazy(() => import("./pages/blueprint"));
const KnowledgeBasePage = lazy(() => import("./pages/knowledge-base"));

function getBase(pathname: string): string {
  const parts = pathname.split("/").filter(Boolean);
  return parts.length ? `/${parts[0]}/` : "/";
}
const APP_BASENAME = getBase(window.location.pathname);

function RouteFallback() {
  return (
    <div className="p-6 space-y-4 animate-pulse">
      <div className="h-8 w-64 bg-[var(--aws-border)] rounded" />
      <div className="h-4 w-96 bg-[var(--aws-border)] rounded" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
        <div className="h-32 bg-white border border-[var(--aws-border)] rounded" />
        <div className="h-32 bg-white border border-[var(--aws-border)] rounded" />
        <div className="h-32 bg-white border border-[var(--aws-border)] rounded" />
      </div>
      <div className="h-64 bg-white border border-[var(--aws-border)] rounded" />
    </div>
  );
}

function App() {
  return (
    <AppProviders>
      <QueryClientProvider client={queryClient}>
        <Router basename={APP_BASENAME}>
          <AppErrorBoundary>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                {/* Public tenant console */}
                <Route path="/" element={<Layout />}>
                  <Route index element={<HomePage />} />
                  <Route path="dashboard" element={<DashboardPage />} />
                  <Route path="security" element={<SecurityPage />} />
                  <Route path="compliance" element={<CompliancePage />} />
                  <Route path="analysis" element={<AnalysisPage />} />
                  <Route path="infrastructure" element={<InfrastructurePage />} />
                  <Route path="reports" element={<ReportsPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                  <Route path="docs" element={<DocsPage />} />
                  <Route path="billing" element={<BillingPage />} />
                  <Route path="users" element={<UsersPage />} />
                  <Route path="policies" element={<PoliciesPage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* Sentinel operator console (internal) */}
                <Route path="/debugger" element={<SentinelLayout />}>
                  <Route index element={<SentinelOverviewPage />} />
                  <Route path="blueprint" element={<BlueprintPage />} />
                  <Route path="knowledge-base" element={<KnowledgeBasePage />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Routes>
            </Suspense>
          </AppErrorBoundary>
        </Router>
      </QueryClientProvider>
    </AppProviders>
  );
}

export default App;
```

***

## 5. `src/index.css`

```css
@import "tailwindcss";
@import "tw-animate-css";

@theme inline {
  --radius-sm: calc(var(--radius) - 4px);
  --radius-md: calc(var(--radius) - 2px);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) + 4px);
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-aws-navy: var(--aws-navy);
  --color-aws-orange: var(--aws-orange);
  --color-aws-blue: var(--aws-blue);
  --color-aws-success: var(--aws-success);
  --color-aws-warning: var(--aws-warning);
  --color-aws-danger: var(--aws-danger);
  --color-aws-border: var(--aws-border);
  --color-aws-text-muted: var(--aws-text-muted);
}

:root {
  --radius: 0.375rem;

  /* AWS Console palette */
  --aws-navy: #232F3E;
  --aws-navy-light: #2E3D50;
  --aws-orange: #FF9900;
  --aws-orange-hover: #EC8C00;
  --aws-blue: #146EB4;
  --aws-success: #1D8102;
  --aws-warning: #B7791F;
  --aws-danger: #D13212;
  --aws-info: #0972D3;
  --aws-surface: #FFFFFF;
  --aws-surface-alt: #FAFAFA;
  --aws-border: #E9EBED;
  --aws-text-muted: #5F6B7A;

  /* Shadcn tokens flavored with AWS palette */
  --background: #F2F3F3;
  --foreground: #16191F;
  --card: #FFFFFF;
  --card-foreground: #16191F;
  --popover: #FFFFFF;
  --popover-foreground: #16191F;
  --primary: #FF9900;
  --primary-foreground: #16191F;
  --secondary: #232F3E;
  --secondary-foreground: #FFFFFF;
  --muted: #FAFAFA;
  --muted-foreground: #5F6B7A;
  --accent: #EAF4FB;
  --accent-foreground: #0972D3;
  --destructive: #D13212;
  --destructive-foreground: #FFFFFF;
  --border: #E9EBED;
  --input: #D5DBDB;
  --ring: #FF9900;
}

@layer base {
  * { @apply border-border outline-ring/40; }
  body {
    @apply bg-background text-foreground;
    font-family: "Amazon Ember", "Segoe UI", -apple-system, BlinkMacSystemFont,
                 "Helvetica Neue", Helvetica, Arial, sans-serif;
  }
  h1, h2, h3, h4 { letter-spacing: -0.01em; }
}

::-webkit-scrollbar { width: 10px; height: 10px; }
::-webkit-scrollbar-track { background: transparent; }
::-webkit-scrollbar-thumb { background: #D5DBDB; border-radius: 6px; }
::-webkit-scrollbar-thumb:hover { background: #B7BFC7; }
```

***

## 6. `src/lib/utils.ts`

```ts
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

## 7. `src/lib/query-client.ts`

```ts
import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false },
  },
});
```

***

## 8. `src/components/system/AppProviders.tsx`

```tsx
import { ReactNode } from "react";

export function AppProviders({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
```

## 9. `src/components/system/AppErrorBoundary.tsx`

```tsx
import React from "react";

type Props = { children: React.ReactNode };
type State = { hasError: boolean; error: Error | null };

export class AppErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, error: null };
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error) {
    // eslint-disable-next-line no-console
    console.error("App error:", error);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-svh flex items-center justify-center p-6">
          <div className="max-w-md bg-white border border-[var(--aws-border)] rounded p-6 text-center">
            <h1 className="text-lg font-semibold text-[var(--aws-navy)]">Something went wrong</h1>
            <p className="text-sm text-[var(--aws-text-muted)] mt-2">
              {this.state.error?.message ?? "An unknown error occurred while rendering the console."}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 px-3 py-1.5 rounded bg-[var(--aws-orange)] text-[var(--aws-navy)] text-sm font-semibold"
            >
              Reload console
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
```

***

## 10. `src/components/shell/TopNav.tsx` (public tenant)

```tsx
import { Link, useNavigate } from "react-router-dom";
import { Search, Bell, HelpCircle, Globe, ChevronDown, Shield } from "lucide-react";
import { useState } from "react";

// Public tenant top nav. No /debugger or admin routes are exposed.
export default function TopNav() {
  const [region, setRegion] = useState("us-west-2");
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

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
          <Link to="/settings" className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-white/10">
            <div className="size-6 rounded-full bg-[var(--aws-orange)] flex items-center justify-center text-[var(--aws-navy)] text-xs font-semibold">EM</div>
            <span className="hidden lg:inline text-xs">emorrison @ ascendion</span>
            <ChevronDown className="size-3" />
          </Link>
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
```

## 11. `src/components/shell/Sidebar.tsx` (public tenant)

```tsx
import { NavLink } from "react-router-dom";
import {
  LayoutDashboard, ShieldAlert, ClipboardCheck, Code2, Cloud, BarChart3,
  Settings, BookOpen, Home, ChevronLeft, ChevronRight,
  CreditCard, Users, Shield,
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
  { to: "/settings", label: "Settings", icon: Settings, group: "Account" },
  { to: "/docs", label: "Documentation", icon: BookOpen, group: "Account" },
];

const groupOrder = ["Overview", "Operations", "Governance", "Account"];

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
```

## 12. `src/components/shell/Footer.tsx`

```tsx
import { Shield, Award, Lock, FileText } from "lucide-react";

export default function Footer() {
  return (
    <footer className="bg-[var(--aws-navy)] text-white/80 mt-auto">
      <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-2 md:grid-cols-5 gap-6 text-xs">
        <div className="col-span-2 md:col-span-2">
          <div className="flex items-center gap-2 mb-3">
            <div className="size-6 rounded-sm bg-[var(--aws-orange)] flex items-center justify-center">
              <Shield className="size-3.5 text-[var(--aws-navy)]" strokeWidth={2.5} />
            </div>
            <span className="font-semibold text-white">DevSecOps Sentinel</span>
          </div>
          <p className="leading-relaxed">
            Unified DevSecOps observability and compliance for the modern enterprise. Built for scale, hardened for
            production, audited continuously.
          </p>
          <div className="grid grid-cols-2 gap-2 mt-4">
            <ComplianceCard icon={<Award className="size-3" />} title="ISO 27001" caption="Certified" />
            <ComplianceCard icon={<Lock className="size-3" />} title="SOC 2 Type II" caption="Audited" />
            <ComplianceCard icon={<FileText className="size-3" />} title="GDPR" caption="Compliant" />
            <ComplianceCard icon={<Shield className="size-3" />} title="HIPAA" caption="BAA Ready" />
          </div>
        </div>
        <FooterCol title="Product" items={["Dashboard", "Security", "Compliance", "Code Analysis"]} />
        <FooterCol title="Resources" items={["Documentation", "API Reference", "Status", "Changelog"]} />
        <FooterCol title="Company" items={["About", "Trust Center", "Security", "Contact"]} />
      </div>
      <div className="border-t border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-3 text-[11px] text-white/60 flex flex-wrap gap-3 items-center justify-between">
          <span>© {new Date().getFullYear()} DevSecOps Sentinel — All rights reserved</span>
          <span>PCI DSS · NIST 800-53 · CIS Benchmarks · FedRAMP Moderate (in process)</span>
        </div>
      </div>
    </footer>
  );
}

function FooterCol({ title, items }: { title: string; items: string[] }) {
  return (
    <div>
      <div className="text-white font-semibold mb-3">{title}</div>
      <ul className="space-y-1.5">
        {items.map((it) => (
          <li key={it}>
            <a href="#" className="hover:text-[var(--aws-orange)]">{it}</a>
          </li>
        ))}
      </ul>
    </div>
  );
}

function ComplianceCard({ icon, title, caption }: { icon: React.ReactNode; title: string; caption: string }) {
  return (
    <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded px-2 py-1.5">
      <span className="size-5 rounded-sm bg-[var(--aws-orange)]/20 text-[var(--aws-orange)] flex items-center justify-center">{icon}</span>
      <div className="flex-1 min-w-0">
        <div className="text-white text-[11px] font-semibold truncate">{title}</div>
        <div className="text-[10px] text-white/60 truncate">{caption}</div>
      </div>
    </div>
  );
}
```

## 13. `src/components/shell/AssistantBot.tsx` (floating chatbot)

```tsx
import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { Bot, Send, X, MessageCircle, Maximize2, Minimize2, GripVertical } from "lucide-react";

type Pos = { x: number; y: number };
type Size = { w: number; h: number };

const DEFAULT_SIZE: Size = { w: 380, h: 500 };
const EXPANDED_SIZE: Size = { w: 620, h: 720 };
const MIN_SIZE: Size = { w: 320, h: 360 };

export default function AssistantBot() {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const loc = useLocation();

  const [pos, setPos] = useState<Pos>(() => ({
    x: window.innerWidth - DEFAULT_SIZE.w - 24,
    y: window.innerHeight - DEFAULT_SIZE.h - 24,
  }));
  const [fabPos, setFabPos] = useState<Pos>(() => ({
    x: window.innerWidth - 80,
    y: window.innerHeight - 80,
  }));
  const [size, setSize] = useState<Size>(DEFAULT_SIZE);

  const [messages, setMessages] = useState<{ role: "user" | "bot"; text: string }[]>([
    { role: "bot", text: "Hi! I'm Sentinel AI. Ask me about scans, compliance frameworks or troubleshooting." },
  ]);
  const [input, setInput] = useState("");

  const ctx = loc.pathname.replace("/", "") || "console-home";
  const scrollRef = useRef<HTMLDivElement>(null);

  // Drag state lives in a ref — no re-renders during mouse move.
  const dragRef = useRef<{
    kind: "window" | "fab" | "resize";
    offX: number; offY: number;
    startW?: number; startH?: number; startX?: number; startY?: number;
  } | null>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = dragRef.current; if (!d) return;
      if (d.kind === "window") {
        const nx = Math.min(Math.max(0, e.clientX - d.offX), window.innerWidth - size.w);
        const ny = Math.min(Math.max(0, e.clientY - d.offY), window.innerHeight - size.h);
        setPos({ x: nx, y: ny });
      } else if (d.kind === "fab") {
        const nx = Math.min(Math.max(0, e.clientX - d.offX), window.innerWidth - 56);
        const ny = Math.min(Math.max(0, e.clientY - d.offY), window.innerHeight - 56);
        setFabPos({ x: nx, y: ny });
      } else if (d.kind === "resize") {
        const dx = e.clientX - (d.startX || 0);
        const dy = e.clientY - (d.startY || 0);
        const nw = Math.max(MIN_SIZE.w, Math.min((d.startW || size.w) + dx, window.innerWidth - pos.x));
        const nh = Math.max(MIN_SIZE.h, Math.min((d.startH || size.h) + dy, window.innerHeight - pos.y));
        setSize({ w: nw, h: nh });
      }
    };
    const onUp = () => { dragRef.current = null; document.body.style.userSelect = ""; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };
  }, [size.w, size.h, pos.x, pos.y]);

  const startWindowDrag = (e: React.MouseEvent) => {
    dragRef.current = { kind: "window", offX: e.clientX - pos.x, offY: e.clientY - pos.y };
    document.body.style.userSelect = "none";
  };
  const startFabDrag = (e: React.MouseEvent) => {
    dragRef.current = { kind: "fab", offX: e.clientX - fabPos.x, offY: e.clientY - fabPos.y };
    document.body.style.userSelect = "none";
  };
  const startResize = (e: React.MouseEvent) => {
    e.stopPropagation();
    dragRef.current = { kind: "resize", offX: 0, offY: 0, startW: size.w, startH: size.h, startX: e.clientX, startY: e.clientY };
    document.body.style.userSelect = "none";
  };

  const fabDownAt = useRef<{ x: number; y: number; time: number } | null>(null);
  const onFabMouseDown = (e: React.MouseEvent) => {
    fabDownAt.current = { x: e.clientX, y: e.clientY, time: Date.now() };
    startFabDrag(e);
  };
  const onFabMouseUp = (e: React.MouseEvent) => {
    const d = fabDownAt.current; fabDownAt.current = null;
    if (!d) return;
    if (Math.abs(e.clientX - d.x) < 4 && Math.abs(e.clientY - d.y) < 4) {
      let nx = fabPos.x + 56 - size.w;
      let ny = fabPos.y - size.h - 8;
      nx = Math.min(Math.max(0, nx), window.innerWidth - size.w);
      ny = Math.min(Math.max(0, ny), window.innerHeight - size.h);
      setPos({ x: nx, y: ny });
      setOpen(true);
    }
  };

  const toggleExpand = () => {
    if (expanded) { setSize(DEFAULT_SIZE); setExpanded(false); }
    else {
      const w = Math.min(EXPANDED_SIZE.w, window.innerWidth - 32);
      const h = Math.min(EXPANDED_SIZE.h, window.innerHeight - 32);
      setSize({ w, h });
      setPos((p) => ({ x: Math.min(p.x, window.innerWidth - w), y: Math.min(p.y, window.innerHeight - h) }));
      setExpanded(true);
    }
  };

  const send = () => {
    const t = input.trim(); if (!t) return;
    setMessages((m) => [...m, { role: "user", text: t }]);
    setInput("");
    setTimeout(() => {
      const reply =
        t.toLowerCase().includes("iso")     ? "ISO 27001 controls are mapped to Sentinel under Compliance → Standards. Coverage is currently 94%."
      : t.toLowerCase().includes("scan")    ? "You can start a new SAST scan from Code Analysis → Scans. Container scans run nightly at 02:00 UTC."
      : t.toLowerCase().includes("incident")? "Open incidents are listed in Security → Incidents. Severity P1 triggers PagerDuty by default."
      : `On the ${ctx} page I can help you with metrics, configuration and troubleshooting. What would you like to know?`;
      setMessages((m) => [...m, { role: "bot", text: reply }]);
    }, 500);
  };

  if (!open) {
    return (
      <button
        onMouseDown={onFabMouseDown}
        onMouseUp={onFabMouseUp}
        style={{ left: fabPos.x, top: fabPos.y }}
        className="fixed z-50 size-14 rounded-full bg-[var(--aws-orange)] hover:bg-[var(--aws-orange-hover)] text-[var(--aws-navy)] shadow-lg flex items-center justify-center transition-colors cursor-grab active:cursor-grabbing ring-4 ring-[var(--aws-orange)]/20"
        aria-label="Open Sentinel AI assistant — drag to move"
        title="Sentinel AI (drag to move, click to open)"
      >
        <MessageCircle className="size-7" />
      </button>
    );
  }

  return (
    <div style={{ left: pos.x, top: pos.y, width: size.w, height: size.h }}
         className="fixed z-50 bg-white rounded-2xl shadow-2xl border border-[var(--aws-border)] flex flex-col overflow-hidden">
      <div onMouseDown={startWindowDrag}
           className="bg-[var(--aws-navy)] text-white px-3 py-2.5 flex items-center gap-2 cursor-grab active:cursor-grabbing select-none">
        <GripVertical className="size-4 text-white/40" />
        <div className="size-8 rounded-full bg-[var(--aws-orange)] flex items-center justify-center shrink-0">
          <Bot className="size-4 text-[var(--aws-navy)]" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-sm leading-tight">Sentinel AI</div>
          <div className="text-[10px] text-white/60 truncate">Context: /{ctx}</div>
        </div>
        <button onClick={toggleExpand} onMouseDown={(e)=>e.stopPropagation()}
                className="text-white/70 hover:text-white p-1 rounded hover:bg-white/10"
                aria-label={expanded ? "Restore size" : "Expand"}>
          {expanded ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
        </button>
        <button onClick={() => setOpen(false)} onMouseDown={(e)=>e.stopPropagation()}
                className="text-white/70 hover:text-white p-1 rounded hover:bg-white/10" aria-label="Close">
          <X className="size-4" />
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 space-y-2 bg-[var(--aws-surface-alt)]">
        {messages.map((m, i) => (
          <div key={i}
               className={m.role === "user"
                 ? "ml-auto max-w-[80%] bg-[var(--aws-blue)] text-white text-sm rounded-lg rounded-br-sm px-3 py-2"
                 : "mr-auto max-w-[85%] bg-white text-[var(--aws-navy)] text-sm rounded-lg rounded-bl-sm px-3 py-2 border border-[var(--aws-border)]"}>
            {m.text}
          </div>
        ))}
      </div>

      <form onSubmit={(e) => { e.preventDefault(); send(); }}
            className="border-t border-[var(--aws-border)] p-2 flex gap-2">
        <input value={input} onChange={(e) => setInput(e.target.value)}
               placeholder="Ask about scans, ISO 27001, incidents..."
               className="flex-1 text-sm px-3 py-2 rounded border border-[var(--aws-border)] focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
        <button type="submit" aria-label="Send"
                className="size-9 rounded bg-[var(--aws-orange)] hover:bg-[var(--aws-orange-hover)] text-[var(--aws-navy)] flex items-center justify-center">
          <Send className="size-4" />
        </button>
      </form>

      <div onMouseDown={startResize}
           className="absolute bottom-0 right-0 size-4 cursor-nwse-resize z-10"
           title="Drag to resize"
           style={{ background: "linear-gradient(135deg, transparent 0 50%, var(--aws-border) 50% 60%, transparent 60% 70%, var(--aws-border) 70% 80%, transparent 80% 90%, var(--aws-border) 90% 100%)" }} />
    </div>
  );
}
```

***

## 14. `src/components/shell/SentinelTopNav.tsx` (operator)

```tsx
import { Link, useNavigate } from "react-router-dom";
import { Search, Bell, HelpCircle, Globe, ChevronDown, Radar, ShieldHalf } from "lucide-react";
import { useState } from "react";

// Top nav for the Sentinel operator console.
// NOT shown to end-customers. Lives at /debugger/*.
export default function SentinelTopNav() {
  const [region, setRegion] = useState("us-west-2");
  const [query, setQuery] = useState("");
  const navigate = useNavigate();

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
            <div className="size-6 rounded-full bg-[var(--aws-danger)] flex items-center justify-center text-white text-xs font-semibold">EM</div>
            <span className="hidden lg:inline text-xs text-white/80">operator @ sentinel</span>
          </div>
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
```

## 15. `src/components/shell/SentinelSidebar.tsx` (operator)

```tsx
import { NavLink } from "react-router-dom";
import { Cog, Workflow, Library, ChevronLeft, ChevronRight, Radar } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const items = [
  { to: "/debugger", label: "Sentinel Overview", icon: Cog, end: true },
  { to: "/debugger/blueprint", label: "Debugger Blueprint", icon: Workflow, end: false },
  { to: "/debugger/knowledge-base", label: "Knowledge Base", icon: Library, end: false },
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
```

***

## 16. `src/components/common/AwsButton.tsx`

```tsx
import { cn } from "@/lib/utils";
import React from "react";

type Variant = "primary" | "secondary" | "link" | "danger";

export function AwsButton({
  variant = "secondary", className, children, ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const styles: Record<Variant, string> = {
    primary: "bg-[var(--aws-orange)] hover:bg-[var(--aws-orange-hover)] text-[var(--aws-navy)] border border-[var(--aws-orange)] font-semibold",
    secondary: "bg-white hover:bg-[var(--aws-surface-alt)] text-[var(--aws-navy)] border border-[var(--input)]",
    link: "bg-transparent text-[var(--aws-info)] hover:underline border border-transparent px-2",
    danger: "bg-[var(--aws-danger)] hover:opacity-90 text-white border border-[var(--aws-danger)] font-semibold",
  };
  return (
    <button className={cn(
      "inline-flex items-center gap-1.5 rounded text-sm px-3 py-1.5 transition-colors disabled:opacity-50",
      styles[variant], className)} {...props}>
      {children}
    </button>
  );
}
```

## 17. `src/components/common/PageHeader.tsx`

```tsx
import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

export default function PageHeader({ title, description, crumbs, actions }: {
  title: string; description?: string;
  crumbs?: { label: string; to?: string }[]; actions?: React.ReactNode;
}) {
  return (
    <div className="bg-white border-b border-[var(--aws-border)]">
      <div className="px-6 py-4">
        {crumbs && (
          <nav className="flex items-center text-xs text-[var(--aws-text-muted)] mb-2">
            {crumbs.map((c, i) => (
              <span key={i} className="flex items-center">
                {i > 0 && <ChevronRight className="size-3 mx-1" />}
                {c.to ? <Link to={c.to} className="hover:text-[var(--aws-info)]">{c.label}</Link>
                      : <span>{c.label}</span>}
              </span>
            ))}
          </nav>
        )}
        <div className="flex items-start gap-4">
          <div className="flex-1">
            <h1 className="text-2xl font-semibold text-[var(--aws-navy)]">{title}</h1>
            {description && <p className="text-sm text-[var(--aws-text-muted)] mt-1 max-w-3xl">{description}</p>}
          </div>
          {actions && <div className="flex items-center gap-2 flex-wrap">{actions}</div>}
        </div>
      </div>
    </div>
  );
}
```

## 18. `src/components/common/SeverityBadge.tsx`

```tsx
import { cn } from "@/lib/utils";

export function SeverityBadge({ level }: { level: "Critical"|"High"|"Medium"|"Low"|"Info" }) {
  const map: Record<string, string> = {
    Critical: "bg-[var(--aws-danger)]/10 text-[var(--aws-danger)] border-[var(--aws-danger)]/30",
    High: "bg-orange-100 text-orange-800 border-orange-300",
    Medium: "bg-yellow-100 text-yellow-800 border-yellow-300",
    Low: "bg-blue-100 text-blue-800 border-blue-300",
    Info: "bg-gray-100 text-gray-700 border-gray-300",
  };
  return (
    <span className={cn(
      "inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-semibold border uppercase tracking-wider",
      map[level])}>
      {level}
    </span>
  );
}
```

***

## 19. `src/components/charts/LineChart.tsx`

```tsx
import { useEffect, useRef } from "react";
import { select, scaleLinear, scalePoint, line, axisBottom, axisLeft } from "d3";

export default function LineChart({ data, color = "#0972D3" }: {
  data: { x: string; y: number }[]; color?: string;
}) {
  const ref = useRef<SVGSVGElement | null>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const svg = select(el); svg.selectAll("*").remove();
    const w = el.clientWidth || 600, h = 220, m = { t: 10, r: 16, b: 24, l: 32 };
    const x = scalePoint<string>().domain(data.map((d) => d.x)).range([m.l, w - m.r]);
    const y = scaleLinear().domain([0, Math.max(...data.map((d) => d.y)) * 1.15 || 1]).range([h - m.b, m.t]);
    const g = svg.attr("viewBox", `0 0 ${w} ${h}`).append("g");
    g.append("g").attr("transform", `translate(0,${h - m.b})`).call(axisBottom(x).tickSizeOuter(0))
      .attr("font-size", 10).attr("color", "#5F6B7A");
    g.append("g").attr("transform", `translate(${m.l},0)`).call(axisLeft(y).ticks(4).tickSizeOuter(0))
      .attr("font-size", 10).attr("color", "#5F6B7A");
    const l = line<{ x: string; y: number }>().x((d) => x(d.x)!).y((d) => y(d.y));
    g.append("path").datum(data).attr("fill", "none").attr("stroke", color).attr("stroke-width", 2).attr("d", l as any);
    g.selectAll("circle").data(data).enter().append("circle")
      .attr("cx", (d) => x(d.x)!).attr("cy", (d) => y(d.y)).attr("r", 3).attr("fill", color);
  }, [data, color]);
  return <svg ref={ref} className="w-full h-[220px]" />;
}
```

## 20. `src/components/charts/BarChart.tsx`

```tsx
import { useEffect, useRef } from "react";
import { select, scaleBand, scaleLinear, axisBottom, axisLeft } from "d3";

export default function BarChart({ data, color = "#FF9900" }: {
  data: { x: string; y: number }[]; color?: string;
}) {
  const ref = useRef<SVGSVGElement | null>(null);
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const svg = select(el); svg.selectAll("*").remove();
    const w = el.clientWidth || 600, h = 220, m = { t: 10, r: 16, b: 24, l: 32 };
    const x = scaleBand<string>().domain(data.map((d) => d.x)).range([m.l, w - m.r]).padding(0.25);
    const y = scaleLinear().domain([0, Math.max(...data.map((d) => d.y)) * 1.15 || 1]).range([h - m.b, m.t]);
    const g = svg.attr("viewBox", `0 0 ${w} ${h}`).append("g");
    g.append("g").attr("transform", `translate(0,${h - m.b})`).call(axisBottom(x).tickSizeOuter(0))
      .attr("font-size", 10).attr("color", "#5F6B7A");
    g.append("g").attr("transform", `translate(${m.l},0)`).call(axisLeft(y).ticks(4).tickSizeOuter(0))
      .attr("font-size", 10).attr("color", "#5F6B7A");
    g.selectAll("rect").data(data).enter().append("rect")
      .attr("x", (d) => x(d.x)!).attr("y", (d) => y(d.y))
      .attr("width", x.bandwidth()).attr("height", (d) => h - m.b - y(d.y))
      .attr("fill", color).attr("rx", 2);
  }, [data, color]);
  return <svg ref={ref} className="w-full h-[220px]" />;
}
```

## 21. `src/components/charts/DonutChart.tsx`

```tsx
import { useEffect, useRef } from "react";
import { select, pie, arc } from "d3";

export default function DonutChart({ data, size = 180, centerLabel }: {
  data: { label: string; value: number; color: string }[]; size?: number; centerLabel?: string;
}) {
  const ref = useRef<SVGSVGElement | null>(null);
  useEffect(() => {
    if (!ref.current) return;
    const svg = select(ref.current); svg.selectAll("*").remove();
    const radius = size / 2, inner = radius * 0.62;
    const g = svg.attr("viewBox", `0 0 ${size} ${size}`).append("g")
      .attr("transform", `translate(${radius},${radius})`);
    const p = pie<any>().value((d) => d.value).sort(null);
    const a = arc<any>().innerRadius(inner).outerRadius(radius - 4);
    g.selectAll("path").data(p(data)).enter().append("path")
      .attr("d", a as any)
      .attr("fill", (d: any) => d.data.color)
      .attr("stroke", "#fff").attr("stroke-width", 2);
    if (centerLabel) {
      g.append("text").attr("text-anchor", "middle").attr("dy", "0.35em")
        .attr("font-size", radius * 0.32).attr("font-weight", 700)
        .attr("fill", "#232F3E").text(centerLabel);
    }
  }, [data, size, centerLabel]);
  return <svg ref={ref} width={size} height={size} />;
}
```

***

That's **files 1 → 21** — all the foundation, theme, shells (both public + operator), design-system primitives and charts. Reply **"continue"** and I'll send you:

* **Part 2** — files **22 → 35** — every public tenant page (`_layout`, `index`, `dashboard`, `security`, `compliance`, `analysis`, `infrastructure`, `reports`, `billing`, `users`, `policies`, `settings`, `docs`, `not-found`)
* **Part 3** — files **36 → 40** — the entire `/debugger/*` operator console (`_layout`, `sentinel` overview, `admin` panoramic view, `blueprint` interactive flow, and the big `knowledge-base` diagram + writeups)

App generation completed successfully.

<caa-app-link orchardurl="https://orchard.eus-il301.gateway.prod.island.powerapps.com/" appname="DevSecOps Sentinel" containerid="34dc0951-fac6-4c0e-a297-830aeaa4a6f5" appid="34fb3dc3-2860-48aa-a62c-263c0b438a27" apiurl="https://orchard-harvest.eus-il301.gateway.prod.island.powerapps.com/api-proxy/34dc0951-fac6-4c0e-a297-830aeaa4a6f5" previewurl="https://orchard-harvest.eus-il301.gateway.prod.island.powerapps.com" isplanmode="False" modelname="">
</caa-app-link>


Here's **Part 2 — files 22 → 35**: the complete public tenant pages. These are the exact files running in the app right now.

***

## 22. `src/pages/_layout.tsx`

```tsx
import { Outlet, useLocation } from "react-router-dom";
import TopNav from "@/components/shell/TopNav";
import Sidebar from "@/components/shell/Sidebar";
import Footer from "@/components/shell/Footer";
import AssistantBot from "@/components/shell/AssistantBot";

// Public tenant shell. The /debugger/* routes use SentinelLayout instead.
export default function Layout() {
  const loc = useLocation();
  const isHome = loc.pathname === "/";
  return (
    <div className="min-h-svh flex flex-col bg-[var(--background)] text-foreground">
      <TopNav />
      <div className="flex flex-1 min-h-0">
        {!isHome && <Sidebar />}
        <main className="flex-1 min-w-0"><Outlet /></main>
      </div>
      <Footer />
      <AssistantBot />
    </div>
  );
}
```

***

## 23. `src/pages/index.tsx` (Console Home)

```tsx
import { Link } from "react-router-dom";
import {
  LayoutDashboard, ShieldAlert, ClipboardCheck, Code2, Cloud, BarChart3,
  Settings, BookOpen, ArrowRight, Sparkles, Star, Clock,
  CreditCard, Users, Shield,
} from "lucide-react";

const services = [
  { to: "/dashboard", title: "Dashboard", desc: "Real-time security posture, vulnerabilities and KPIs across your fleet.", icon: LayoutDashboard, color: "#FF9900" },
  { to: "/security", title: "Security Monitoring", desc: "Threat intel, vulnerability scanning, incident management.", icon: ShieldAlert, color: "#D13212" },
  { to: "/compliance", title: "Compliance", desc: "SOC 2, ISO 27001, GDPR, HIPAA, PCI DSS. Continuous controls.", icon: ClipboardCheck, color: "#1D8102" },
  { to: "/analysis", title: "Code Analysis", desc: "SAST, DAST, SCA, IaC and container scanning.", icon: Code2, color: "#0972D3" },
  { to: "/infrastructure", title: "Infrastructure", desc: "Asset inventory, repos, cloud accounts and regions.", icon: Cloud, color: "#146EB4" },
  { to: "/reports", title: "Reports & Analytics", desc: "Exportable executive reports, trends and audits.", icon: BarChart3, color: "#B7791F" },
  { to: "/policies", title: "Platform Policies", desc: "Define, assign and enforce governance policies and initiatives.", icon: Shield, color: "#7B61FF" },
  { to: "/users", title: "User Management", desc: "Directory, RBAC roles, groups, SCIM, invitations.", icon: Users, color: "#0972D3" },
  { to: "/billing", title: "Billing & Plans", desc: "Subscriptions, invoices, usage, payment methods and tenants.", icon: CreditCard, color: "#1D8102" },
  { to: "/settings", title: "Settings", desc: "Profile, integrations, notifications and API keys.", icon: Settings, color: "#5F6B7A" },
  { to: "/docs", title: "Documentation", desc: "Architecture, runbooks, API reference and onboarding.", icon: BookOpen, color: "#5F6B7A" },
];

const recents = [
  { to: "/security", title: "Security Monitoring", icon: ShieldAlert },
  { to: "/compliance", title: "Compliance", icon: ClipboardCheck },
  { to: "/dashboard", title: "Dashboard", icon: LayoutDashboard },
  { to: "/policies", title: "Platform Policies", icon: Shield },
  { to: "/users", title: "User Management", icon: Users },
];

const favorites = [
  { to: "/dashboard", title: "Production Dashboard", region: "us-west-2" },
  { to: "/security", title: "P1 Incidents Queue", region: "global" },
  { to: "/billing", title: "Billing & Plans", region: "global" },
];

export default function HomePage() {
  return (
    <div className="min-h-full">
      <div className="bg-gradient-to-br from-[var(--aws-navy)] via-[var(--aws-navy-light)] to-[var(--aws-blue)] text-white">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="flex items-center gap-2 text-[var(--aws-orange)] text-xs uppercase tracking-wider font-semibold mb-3">
            <Sparkles className="size-4" /> Welcome back, Emmanuel
          </div>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">DevSecOps Sentinel Console</h1>
          <p className="text-white/80 mt-2 max-w-2xl">
            A unified control plane for security, compliance, code quality, infrastructure governance and platform operations.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/dashboard" className="bg-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold text-sm px-4 py-2 rounded hover:bg-[var(--aws-orange-hover)] inline-flex items-center gap-1.5">
              Open Dashboard <ArrowRight className="size-4" />
            </Link>
            <Link to="/docs" className="bg-white/10 hover:bg-white/20 text-white text-sm px-4 py-2 rounded border border-white/20 inline-flex items-center gap-1.5">
              Documentation <BookOpen className="size-4" />
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-12 gap-6">
        <section className="col-span-12 lg:col-span-8">
          <h2 className="text-base font-semibold text-[var(--aws-navy)] mb-3 flex items-center gap-2">
            <Star className="size-4 text-[var(--aws-orange)]" /> Services
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {services.map((s) => {
              const Icon = s.icon;
              return (
                <Link key={s.to} to={s.to} className="bg-white border border-[var(--aws-border)] rounded p-4 hover:border-[var(--aws-orange)] hover:shadow-sm transition-all group">
                  <div className="flex items-start gap-3">
                    <div className="size-9 rounded shrink-0 flex items-center justify-center" style={{ backgroundColor: `${s.color}1A`, color: s.color }}>
                      <Icon className="size-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm text-[var(--aws-navy)] group-hover:text-[var(--aws-orange)]">{s.title}</div>
                      <div className="text-xs text-[var(--aws-text-muted)] leading-snug mt-1">{s.desc}</div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <aside className="col-span-12 lg:col-span-4 space-y-4">
          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]">
              <Clock className="size-4" /> Recently visited
            </div>
            <div className="p-1.5">
              {recents.map((r) => {
                const Icon = r.icon;
                return (
                  <Link key={r.to} to={r.to} className="flex items-center gap-2 px-2.5 py-1.5 rounded text-sm text-[var(--aws-navy)] hover:bg-[var(--aws-surface-alt)]">
                    <Icon className="size-4 text-[var(--aws-text-muted)]" />
                    {r.title}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]">
              <Star className="size-4 text-[var(--aws-orange)]" /> Favorites
            </div>
            <ul className="p-2 space-y-1">
              {favorites.map((f) => (
                <li key={f.title} className="flex items-center justify-between text-sm px-2 py-1.5 rounded hover:bg-[var(--aws-surface-alt)]">
                  <Link to={f.to} className="text-[var(--aws-info)] truncate">{f.title}</Link>
                  <span className="text-[10px] text-[var(--aws-text-muted)] uppercase tracking-wider">{f.region}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-gradient-to-br from-[var(--aws-orange)]/10 to-[var(--aws-blue)]/10 border border-[var(--aws-border)] rounded p-4">
            <div className="text-xs uppercase tracking-wider font-semibold text-[var(--aws-orange)] mb-1">What's new</div>
            <div className="font-semibold text-sm text-[var(--aws-navy)]">Policies, RBAC and Billing are GA</div>
            <p className="text-xs text-[var(--aws-text-muted)] mt-1.5">
              Govern your platform end-to-end: subscriptions, directories, and Azure-Policy-style guardrails — all in one console.
            </p>
            <Link to="/policies" className="text-[var(--aws-info)] text-xs font-semibold mt-2 inline-flex items-center gap-1">Explore policies <ArrowRight className="size-3" /></Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
```

***

## 24. `src/pages/dashboard.tsx`

```tsx
import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { Activity, ShieldAlert, ClipboardCheck, Code2, RefreshCw, Download, TrendingUp, TrendingDown } from "lucide-react";
import LineChart from "@/components/charts/LineChart";
import BarChart from "@/components/charts/BarChart";
import DonutChart from "@/components/charts/DonutChart";

const trend = Array.from({ length: 12 }, (_, i) => ({
  x: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][i],
  y: 45 + Math.round(Math.sin(i / 1.7) * 12 + i * 1.4),
}));
const findingsByType = [
  { x: "SAST", y: 124 }, { x: "SCA", y: 86 }, { x: "IaC", y: 41 },
  { x: "Container", y: 67 }, { x: "Secrets", y: 12 }, { x: "DAST", y: 29 },
];
const severityDonut = [
  { label: "Critical", value: 8, color: "#D13212" },
  { label: "High", value: 23, color: "#FF6B00" },
  { label: "Medium", value: 47, color: "#FFB400" },
  { label: "Low", value: 62, color: "#1D8102" },
];

export default function DashboardPage() {
  const [ready, setReady] = useState(false);
  useEffect(() => { const id = requestAnimationFrame(() => setReady(true)); return () => cancelAnimationFrame(id); }, []);

  return (
    <div>
      <PageHeader
        title="Operations Dashboard"
        description="A real-time view across your security, compliance, code quality and infrastructure posture."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Dashboard" }]}
        actions={
          <>
            <AwsButton onClick={() => window.location.reload()}><RefreshCw className="size-3.5" />Refresh</AwsButton>
            <AwsButton variant="primary" onClick={() => alert("Exporting dashboard…")}><Download className="size-3.5" />Export</AwsButton>
          </>
        }
      />
      <div className="p-6 grid grid-cols-12 gap-4">
        <Kpi title="Security Score" value="92/100" delta="+3.2%" up icon={<ShieldAlert className="size-5" />} color="#1D8102" />
        <Kpi title="Open Vulnerabilities" value="140" delta="-12" up icon={<Activity className="size-5" />} color="#D13212" />
        <Kpi title="Compliance Coverage" value="94%" delta="+1.1%" up icon={<ClipboardCheck className="size-5" />} color="#0972D3" />
        <Kpi title="Code Scans (24h)" value="1,284" delta="+8.4%" up icon={<Code2 className="size-5" />} color="#FF9900" />

        <Card title="Findings trend (12 months)" className="col-span-12 lg:col-span-8">
          {ready ? <LineChart data={trend} color="#0972D3" /> : <ChartSkeleton />}
        </Card>
        <Card title="By severity" className="col-span-12 lg:col-span-4">
          <div className="flex items-center gap-4">
            {ready ? <DonutChart data={severityDonut} centerLabel="140" /> : <div className="size-44 rounded-full bg-[var(--aws-border)] animate-pulse" />}
            <ul className="flex-1 text-xs space-y-1.5">
              {severityDonut.map((s) => (
                <li key={s.label} className="flex items-center gap-2">
                  <span className="size-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
                  <span className="text-[var(--aws-navy)] font-medium flex-1">{s.label}</span>
                  <span className="text-[var(--aws-text-muted)]">{s.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card title="Findings by scan type" className="col-span-12 lg:col-span-8">
          {ready ? <BarChart data={findingsByType} color="#FF9900" /> : <ChartSkeleton />}
        </Card>
        <Card title="Recent activity" className="col-span-12 lg:col-span-4">
          <ul className="text-sm divide-y divide-[var(--aws-border)]">
            {[
              ["02:14 UTC", "SAST scan completed for sentinel-api"],
              ["01:52 UTC", "Incident SEC-1284 acknowledged by S. Gregory"],
              ["00:31 UTC", "ISO 27001 control A.12.6.1 reviewed"],
              ["Yesterday", "New IaC policy deployed to prod cluster"],
              ["Yesterday", "Compliance evidence uploaded by D. Fegans"],
            ].map(([t, e]) => (
              <li key={e} className="py-2 flex items-center gap-3">
                <span className="text-[11px] text-[var(--aws-text-muted)] w-20 shrink-0">{t}</span>
                <span className="text-[var(--aws-navy)]">{e}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function Kpi({ title, value, delta, up, icon, color }: { title: string; value: string; delta: string; up: boolean; icon: React.ReactNode; color: string }) {
  return (
    <div className="col-span-12 sm:col-span-6 lg:col-span-3 bg-white border border-[var(--aws-border)] rounded p-4">
      <div className="flex items-start justify-between">
        <div className="text-xs text-[var(--aws-text-muted)] uppercase tracking-wider">{title}</div>
        <span className="size-7 rounded flex items-center justify-center" style={{ backgroundColor: `${color}1A`, color }}>{icon}</span>
      </div>
      <div className="text-2xl font-semibold text-[var(--aws-navy)] mt-1">{value}</div>
      <div className={`text-xs mt-1 inline-flex items-center gap-1 ${up ? "text-[var(--aws-success)]" : "text-[var(--aws-danger)]"}`}>
        {up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />} {delta} vs last period
      </div>
    </div>
  );
}
function Card({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white border border-[var(--aws-border)] rounded ${className}`}>
      <div className="px-4 py-3 border-b border-[var(--aws-border)] text-sm font-semibold text-[var(--aws-navy)]">{title}</div>
      <div className="p-4">{children}</div>
    </div>
  );
}
function ChartSkeleton() { return <div className="h-[220px] w-full bg-[var(--aws-border)]/60 rounded animate-pulse" />; }
```

***

## 25. `src/pages/security.tsx`

```tsx
import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { SeverityBadge } from "@/components/common/SeverityBadge";
import { Filter, RefreshCw, Plus, Search, ShieldAlert, Eye, ChevronDown } from "lucide-react";

const tabs = ["Incidents", "Vulnerabilities", "Threat Feed", "Scan Results"] as const;

const incidents = [
  { id: "SEC-1284", title: "Suspicious admin login from new geo", severity: "Critical", status: "Open", assignee: "S. Gregory", age: "12m" },
  { id: "SEC-1281", title: "Container image with CVE-2024-3094 in production", severity: "High", status: "Investigating", assignee: "D. Fegans", age: "3h" },
  { id: "SEC-1278", title: "Misconfigured S3 bucket exposure", severity: "High", status: "Open", assignee: "Unassigned", age: "6h" },
  { id: "SEC-1271", title: "Brute-force attempts against /auth endpoint", severity: "Medium", status: "Mitigated", assignee: "T. Atanda", age: "1d" },
  { id: "SEC-1265", title: "Outdated TLS configuration on edge.example.com", severity: "Low", status: "Resolved", assignee: "S. Elesho", age: "2d" },
];

const vulns = [
  { id: "CVE-2024-3094", title: "XZ Utils backdoor", severity: "Critical", asset: "build-runner-prod", patched: false },
  { id: "CVE-2024-21413", title: "Outlook RCE via crafted hyperlink", severity: "High", asset: "n/a (policy)", patched: true },
  { id: "CVE-2023-44487", title: "HTTP/2 Rapid Reset", severity: "High", asset: "api-gateway-prod", patched: true },
  { id: "CVE-2023-38545", title: "curl SOCKS5 heap buffer overflow", severity: "Medium", asset: "base-image:1.42", patched: false },
];

const feed = [
  { time: "12 min ago", source: "CISA KEV", text: "New entry: CVE-2024-3094 added to Known Exploited Vulnerabilities catalog." },
  { time: "2 h ago", source: "MITRE ATT&CK", text: "Updated technique T1098.001 with new sub-techniques for cloud accounts." },
  { time: "Yesterday", source: "GitHub Advisory", text: "GHSA-9w8q-6q3v: prototype pollution in popular templating library." },
];

const scans = [
  { id: "RUN-9831", repo: "sentinel-api", type: "SAST", findings: 12, status: "Completed", duration: "3m 41s" },
  { id: "RUN-9829", repo: "sentinel-web", type: "SCA", findings: 27, status: "Completed", duration: "1m 12s" },
  { id: "RUN-9826", repo: "sentinel-iac", type: "IaC", findings: 4, status: "Completed", duration: "48s" },
  { id: "RUN-9818", repo: "sentinel-runner", type: "Container", findings: 9, status: "Failed", duration: "—" },
];

export default function SecurityPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Incidents");
  const [query, setQuery] = useState("");
  return (
    <div>
      <PageHeader
        title="Security Monitoring"
        description="Centralized view of incidents, vulnerabilities and threat intelligence across your fleet."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Security" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Refreshing…")}><RefreshCw className="size-3.5" />Refresh</AwsButton>
            <AwsButton variant="primary" onClick={() => alert("Creating new incident…")}><Plus className="size-3.5" />New Incident</AwsButton>
          </>
        }
      />

      <div className="bg-white border-b border-[var(--aws-border)] px-6">
        <div className="flex items-center gap-4 text-sm">
          {tabs.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-1 py-3 border-b-2 -mb-px transition-colors ${tab === t
                ? "border-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold"
                : "border-transparent text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <div className="relative flex-1 min-w-[240px] max-w-xl">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Filter ${tab.toLowerCase()}…`}
              className="w-full bg-white border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
          </div>
          <AwsButton onClick={() => alert("Filters")}><Filter className="size-3.5" />Filters <ChevronDown className="size-3" /></AwsButton>
        </div>

        {tab === "Incidents" && (
          <Table headers={["ID", "Title", "Severity", "Status", "Assignee", "Age", ""]}>
            {incidents.filter((i) => i.title.toLowerCase().includes(query.toLowerCase())).map((i) => (
              <tr key={i.id} className="hover:bg-[var(--aws-surface-alt)]">
                <Td className="text-[var(--aws-info)] font-mono">{i.id}</Td>
                <Td>{i.title}</Td>
                <Td><SeverityBadge level={i.severity as any} /></Td>
                <Td>{i.status}</Td>
                <Td className="text-[var(--aws-text-muted)]">{i.assignee}</Td>
                <Td>{i.age}</Td>
                <Td className="text-right">
                  <button onClick={() => alert(`Opening ${i.id}`)} className="text-[var(--aws-info)] inline-flex items-center gap-1 text-xs"><Eye className="size-3" />View</button>
                </Td>
              </tr>
            ))}
          </Table>
        )}

        {tab === "Vulnerabilities" && (
          <Table headers={["CVE", "Title", "Severity", "Affected Asset", "Patched"]}>
            {vulns.filter((v) => v.title.toLowerCase().includes(query.toLowerCase()) || v.id.toLowerCase().includes(query.toLowerCase())).map((v) => (
              <tr key={v.id} className="hover:bg-[var(--aws-surface-alt)]">
                <Td className="font-mono text-[var(--aws-info)]">{v.id}</Td>
                <Td>{v.title}</Td>
                <Td><SeverityBadge level={v.severity as any} /></Td>
                <Td className="text-[var(--aws-text-muted)]">{v.asset}</Td>
                <Td>{v.patched ? <span className="text-[var(--aws-success)] text-xs font-semibold">Yes</span> : <span className="text-[var(--aws-danger)] text-xs font-semibold">No</span>}</Td>
              </tr>
            ))}
          </Table>
        )}

        {tab === "Threat Feed" && (
          <div className="bg-white border border-[var(--aws-border)] rounded">
            {feed.map((f) => (
              <div key={f.text} className="px-4 py-3 border-b border-[var(--aws-border)] last:border-0 flex items-start gap-3">
                <ShieldAlert className="size-4 text-[var(--aws-danger)] mt-0.5 shrink-0" />
                <div className="flex-1">
                  <div className="text-xs text-[var(--aws-text-muted)]">{f.time} · {f.source}</div>
                  <div className="text-sm text-[var(--aws-navy)] mt-0.5">{f.text}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "Scan Results" && (
          <Table headers={["Run", "Repository", "Type", "Findings", "Status", "Duration"]}>
            {scans.filter((s) => s.repo.toLowerCase().includes(query.toLowerCase())).map((s) => (
              <tr key={s.id} className="hover:bg-[var(--aws-surface-alt)]">
                <Td className="font-mono text-[var(--aws-info)]">{s.id}</Td>
                <Td>{s.repo}</Td>
                <Td><span className="text-xs px-2 py-0.5 rounded-sm bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] border border-[var(--aws-blue)]/30 font-semibold">{s.type}</span></Td>
                <Td>{s.findings}</Td>
                <Td className={s.status === "Failed" ? "text-[var(--aws-danger)]" : "text-[var(--aws-success)]"}>{s.status}</Td>
                <Td>{s.duration}</Td>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </div>
  );
}

function Table({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-[var(--aws-border)] rounded overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
          <tr>{headers.map((h) => <th key={h} className="text-left font-semibold px-4 py-2.5">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-[var(--aws-border)]">{children}</tbody>
      </table>
    </div>
  );
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-2.5 align-middle ${className}`}>{children}</td>;
}
```

***

## 26. `src/pages/compliance.tsx`

```tsx
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { ClipboardCheck, Download, Plus, ShieldCheck, Award, Lock, FileText, Shield } from "lucide-react";

const frameworks = [
  { name: "SOC 2 Type II",   coverage: 96, status: "Audit-ready", icon: <Lock className="size-5" />, color: "#1D8102" },
  { name: "ISO 27001",       coverage: 94, status: "On track",    icon: <Award className="size-5" />, color: "#0972D3" },
  { name: "GDPR",            coverage: 98, status: "Compliant",   icon: <FileText className="size-5" />, color: "#1D8102" },
  { name: "HIPAA",           coverage: 89, status: "BAA Ready",   icon: <Shield className="size-5" />, color: "#B7791F" },
  { name: "PCI DSS 4.0",     coverage: 82, status: "Gap analysis",icon: <ShieldCheck className="size-5" />, color: "#B7791F" },
  { name: "NIST 800-53",     coverage: 91, status: "On track",    icon: <ShieldCheck className="size-5" />, color: "#0972D3" },
  { name: "CIS Benchmarks",  coverage: 97, status: "Compliant",   icon: <Award className="size-5" />, color: "#1D8102" },
  { name: "FedRAMP Moderate",coverage: 64, status: "In process",  icon: <Shield className="size-5" />, color: "#D13212" },
];

const controls = [
  { code: "A.9.2.1",  desc: "User registration and de-registration", framework: "ISO 27001", evidence: 42, status: "Passing" },
  { code: "CC6.1",    desc: "Logical access controls",               framework: "SOC 2",     evidence: 38, status: "Passing" },
  { code: "164.312(a)(1)", desc: "Access control standard",          framework: "HIPAA",     evidence: 22, status: "Passing" },
  { code: "8.3",      desc: "Multi-factor authentication",           framework: "PCI DSS",   evidence: 14, status: "Gap" },
  { code: "AC-17",    desc: "Remote access policies",                framework: "NIST",      evidence: 19, status: "Passing" },
];

export default function CompliancePage() {
  return (
    <div>
      <PageHeader
        title="Compliance"
        description="Continuous mapping of controls, automatic evidence collection, and audit-ready reports across major frameworks."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Compliance" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Generating audit report…")}><Download className="size-3.5" />Export</AwsButton>
            <AwsButton variant="primary" onClick={() => alert("Adding a new framework…")}><Plus className="size-3.5" />Add framework</AwsButton>
          </>
        }
      />

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {frameworks.map((f) => (
            <div key={f.name} className="bg-white border border-[var(--aws-border)] rounded p-4">
              <div className="flex items-center gap-2 text-[var(--aws-navy)]">
                <span className="size-8 rounded flex items-center justify-center" style={{ backgroundColor: `${f.color}1A`, color: f.color }}>{f.icon}</span>
                <div className="font-semibold text-sm flex-1">{f.name}</div>
              </div>
              <div className="text-xs text-[var(--aws-text-muted)] mt-2">{f.status}</div>
              <div className="mt-2">
                <div className="h-2 rounded bg-[var(--aws-border)] overflow-hidden">
                  <div className="h-full rounded" style={{ width: `${f.coverage}%`, backgroundColor: f.color }} />
                </div>
                <div className="text-xs mt-1 flex justify-between">
                  <span className="text-[var(--aws-text-muted)]">Coverage</span>
                  <span className="font-semibold text-[var(--aws-navy)]">{f.coverage}%</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white border border-[var(--aws-border)] rounded">
          <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]">
            <ClipboardCheck className="size-4" /> Controls
          </div>
          <table className="w-full text-sm">
            <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
              <tr>
                <th className="text-left px-4 py-2.5 font-semibold">Code</th>
                <th className="text-left px-4 py-2.5 font-semibold">Description</th>
                <th className="text-left px-4 py-2.5 font-semibold">Framework</th>
                <th className="text-left px-4 py-2.5 font-semibold">Evidence</th>
                <th className="text-left px-4 py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--aws-border)]">
              {controls.map((c) => (
                <tr key={c.code} className="hover:bg-[var(--aws-surface-alt)]">
                  <td className="px-4 py-2.5 font-mono text-[var(--aws-info)]">{c.code}</td>
                  <td className="px-4 py-2.5">{c.desc}</td>
                  <td className="px-4 py-2.5">{c.framework}</td>
                  <td className="px-4 py-2.5">{c.evidence} items</td>
                  <td className="px-4 py-2.5">
                    {c.status === "Passing"
                      ? <span className="text-[var(--aws-success)] font-semibold text-xs">● Passing</span>
                      : <span className="text-[var(--aws-warning)] font-semibold text-xs">● Gap</span>}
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
```

***

## 27. `src/pages/analysis.tsx`

```tsx
import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { SeverityBadge } from "@/components/common/SeverityBadge";
import { Code2, Play, Filter, GitBranch } from "lucide-react";

const findings = [
  { rule: "SQLi via tainted user input", severity: "Critical", file: "src/api/orders.ts:184", scanner: "SAST", repo: "sentinel-api" },
  { rule: "Outdated dependency: lodash@4.17.4 (CVE-2019-10744)", severity: "High", file: "package.json", scanner: "SCA", repo: "sentinel-web" },
  { rule: "Public S3 bucket policy", severity: "High", file: "iac/buckets.tf:42", scanner: "IaC", repo: "sentinel-iac" },
  { rule: "Container runs as root", severity: "Medium", file: "Dockerfile:12", scanner: "Container", repo: "sentinel-runner" },
  { rule: "Hardcoded secret in source", severity: "Critical", file: "src/config/db.ts:9", scanner: "Secrets", repo: "sentinel-api" },
  { rule: "Reflected XSS in search params", severity: "Medium", file: "src/web/search.tsx:73", scanner: "DAST", repo: "sentinel-web" },
];

export default function AnalysisPage() {
  const [scanner, setScanner] = useState<string>("All");
  const filtered = findings.filter((f) => scanner === "All" || f.scanner === scanner);
  const scanners = ["All", "SAST", "DAST", "SCA", "IaC", "Container", "Secrets"];
  return (
    <div>
      <PageHeader
        title="Code Analysis"
        description="Application security and quality findings from SAST, DAST, SCA, IaC, container and secret scans."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Code Analysis" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Choose repository to scan")}><GitBranch className="size-3.5" />Repositories</AwsButton>
            <AwsButton variant="primary" onClick={() => alert("Starting new scan…")}><Play className="size-3.5" />Run new scan</AwsButton>
          </>
        }
      />
      <div className="p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 text-sm text-[var(--aws-text-muted)] mr-2"><Filter className="size-3.5" />Scanner:</div>
          {scanners.map((s) => (
            <button key={s} onClick={() => setScanner(s)}
              className={`text-xs px-2.5 py-1 rounded-sm border ${scanner === s
                ? "bg-[var(--aws-navy)] text-white border-[var(--aws-navy)]"
                : "bg-white text-[var(--aws-navy)] border-[var(--aws-border)] hover:bg-[var(--aws-surface-alt)]"}`}>{s}</button>
          ))}
        </div>
        <div className="bg-white border border-[var(--aws-border)] rounded">
          <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]">
            <Code2 className="size-4" /> Findings ({filtered.length})
          </div>
          <table className="w-full text-sm">
            <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
              <tr>
                <th className="text-left px-4 py-2.5 font-semibold">Rule</th>
                <th className="text-left px-4 py-2.5 font-semibold">Severity</th>
                <th className="text-left px-4 py-2.5 font-semibold">Location</th>
                <th className="text-left px-4 py-2.5 font-semibold">Scanner</th>
                <th className="text-left px-4 py-2.5 font-semibold">Repository</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--aws-border)]">
              {filtered.map((f, i) => (
                <tr key={i} className="hover:bg-[var(--aws-surface-alt)]">
                  <td className="px-4 py-2.5">{f.rule}</td>
                  <td className="px-4 py-2.5"><SeverityBadge level={f.severity as any} /></td>
                  <td className="px-4 py-2.5 font-mono text-xs text-[var(--aws-info)]">{f.file}</td>
                  <td className="px-4 py-2.5">{f.scanner}</td>
                  <td className="px-4 py-2.5 text-[var(--aws-text-muted)]">{f.repo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
```

***

## 28. `src/pages/infrastructure.tsx`

```tsx
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { Cloud, Server, Database, Globe, Plus } from "lucide-react";

const assets = [
  { icon: <Server className="size-5" />,   name: "api-gateway-prod",  type: "EKS Cluster", region: "us-west-2", status: "Healthy" },
  { icon: <Server className="size-5" />,   name: "build-runner-prod", type: "EC2 ASG",     region: "us-west-2", status: "Healthy" },
  { icon: <Database className="size-5" />, name: "sentinel-pg-prod",  type: "RDS Postgres",region: "us-west-2", status: "Degraded" },
  { icon: <Database className="size-5" />, name: "sentinel-redis",    type: "ElastiCache", region: "us-west-2", status: "Healthy" },
  { icon: <Globe className="size-5" />,    name: "edge-cdn",          type: "CloudFront",  region: "global",    status: "Healthy" },
];

export default function InfrastructurePage() {
  return (
    <div>
      <PageHeader
        title="Infrastructure"
        description="Asset inventory across cloud accounts, regions and Kubernetes clusters."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Infrastructure" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Connecting cloud account…")}><Cloud className="size-3.5" />Connect account</AwsButton>
            <AwsButton variant="primary" onClick={() => alert("Adding asset…")}><Plus className="size-3.5" />Add asset</AwsButton>
          </>
        }
      />
      <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {assets.map((a) => (
          <div key={a.name} className="bg-white border border-[var(--aws-border)] rounded p-4">
            <div className="flex items-center gap-3">
              <span className="size-9 rounded bg-[var(--aws-navy)] text-white flex items-center justify-center">{a.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-[var(--aws-navy)] truncate">{a.name}</div>
                <div className="text-xs text-[var(--aws-text-muted)]">{a.type} · {a.region}</div>
              </div>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${a.status === "Healthy" ? "text-[var(--aws-success)] bg-[var(--aws-success)]/10" : "text-[var(--aws-warning)] bg-[var(--aws-warning)]/10"}`}>{a.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

***

## 29. `src/pages/reports.tsx`

```tsx
import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { Download, BarChart3 } from "lucide-react";
import LineChart from "@/components/charts/LineChart";
import BarChart from "@/components/charts/BarChart";

const monthly = Array.from({ length: 12 }, (_, i) => ({
  x: ["J","F","M","A","M","J","J","A","S","O","N","D"][i],
  y: 80 + Math.round(Math.cos(i / 2) * 20 + i * 1.7),
}));
const byTeam = [
  { x: "Platform", y: 41 }, { x: "AppSec", y: 28 }, { x: "Data", y: 19 },
  { x: "Web", y: 33 }, { x: "Mobile", y: 12 }, { x: "Infra", y: 24 },
];

export default function ReportsPage() {
  const [ready, setReady] = useState(false);
  useEffect(() => { const id = requestAnimationFrame(() => setReady(true)); return () => cancelAnimationFrame(id); }, []);

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        description="Trends, executive summaries and audit-ready reports."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Reports" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Generating PDF…")}><Download className="size-3.5" />Export PDF</AwsButton>
            <AwsButton variant="primary" onClick={() => alert("Generating exec summary…")}><BarChart3 className="size-3.5" />Executive summary</AwsButton>
          </>
        }
      />
      <div className="p-6 grid grid-cols-12 gap-4">
        <Card title="Monthly findings (auto-resolved + manual)" className="col-span-12 lg:col-span-7">
          {ready ? <LineChart data={monthly} color="#1D8102" /> : <Skel />}
        </Card>
        <Card title="By team" className="col-span-12 lg:col-span-5">
          {ready ? <BarChart data={byTeam} color="#0972D3" /> : <Skel />}
        </Card>
        <Card title="Quarterly compliance attestation" className="col-span-12">
          <p className="text-sm text-[var(--aws-text-muted)]">Latest report: <strong className="text-[var(--aws-navy)]">Q2-2026</strong> · 142 controls evaluated · 137 passing · 5 with documented exceptions.</p>
          <ul className="text-sm mt-3 space-y-1.5 list-disc pl-5 text-[var(--aws-navy)]">
            <li>SOC 2 Type II evidence package — refreshed June 24</li>
            <li>ISO 27001 internal audit — completed June 18</li>
            <li>HIPAA security risk assessment — scheduled July 15</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
function Card({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white border border-[var(--aws-border)] rounded ${className}`}>
      <div className="px-4 py-3 border-b border-[var(--aws-border)] text-sm font-semibold text-[var(--aws-navy)]">{title}</div>
      <div className="p-4">{children}</div>
    </div>
  );
}
function Skel() { return <div className="h-[220px] w-full bg-[var(--aws-border)]/60 rounded animate-pulse" />; }
```

***

## 30. `src/pages/billing.tsx`

```tsx
import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import {
  CreditCard, Download, Building2, Check, Star, AlertCircle, ArrowRight,
  ChevronDown, Receipt, PlusCircle, Trash2, Pencil,
} from "lucide-react";

const tenants = [
  { id: "t-prod",    name: "Ascendion — Production",  plan: "Enterprise", seats: 412, status: "Active",   region: "us-west-2" },
  { id: "t-stg",     name: "Ascendion — Staging",     plan: "Business",   seats: 86,  status: "Active",   region: "us-west-2" },
  { id: "t-sandbox", name: "Ascendion — Sandbox",     plan: "Developer",  seats: 12,  status: "Trial",    region: "us-east-1" },
  { id: "t-eu",     name: "Ascendion — EU Tenant",   plan: "Enterprise", seats: 178, status: "Active",   region: "eu-west-1" },
];

const plans = [
  { id: "developer",  name: "Developer",  price: 0,    cadence: "free forever",
    blurb: "Get hands-on with up to 5 users and 1 project.",
    features: ["Up to 5 users", "1 project", "Community support", "7-day log retention"],
    color: "#5F6B7A", current: false },
  { id: "business",   name: "Business",   price: 1490, cadence: "/month",
    blurb: "For growing teams. SOC 2 + audit logs + integrations.",
    features: ["Up to 200 users", "25 projects", "SOC 2 reporting", "30-day log retention", "8×5 support"],
    color: "#0972D3", current: false },
  { id: "enterprise", name: "Enterprise", price: 5990, cadence: "/month",
    blurb: "Multi-region, unlimited scale, dedicated SRE.",
    features: ["Unlimited users", "Unlimited projects", "All compliance frameworks", "365-day log retention", "24/7 priority support", "Private cloud / VPC"],
    color: "#FF9900", current: true },
];

const usage = [
  { label: "Code scans (this month)",        used: 84_120, limit: 200_000, unit: "scans" },
  { label: "Container images scanned",       used: 12_480, limit: 25_000,  unit: "images" },
  { label: "Log retention",                  used: 318,    limit: 365,     unit: "days" },
  { label: "Active seats",                   used: 412,    limit: 999,     unit: "users" },
];

const invoices = [
  { id: "INV-2026-0006", date: "Jun 1, 2026",  amount: "$5,990.00", status: "Paid" },
  { id: "INV-2026-0005", date: "May 1, 2026",  amount: "$5,990.00", status: "Paid" },
  { id: "INV-2026-0004", date: "Apr 1, 2026",  amount: "$5,990.00", status: "Paid" },
  { id: "INV-2026-0003", date: "Mar 1, 2026",  amount: "$5,690.00", status: "Paid" },
  { id: "INV-2026-0002", date: "Feb 1, 2026",  amount: "$5,690.00", status: "Paid" },
  { id: "INV-2026-0001", date: "Jan 1, 2026",  amount: "$5,690.00", status: "Paid" },
];

const cards = [
  { id: "pm-1", brand: "Visa",       last4: "4242", exp: "08/28", default: true  },
  { id: "pm-2", brand: "Mastercard", last4: "5555", exp: "11/27", default: false },
];

const tabs = ["Subscription", "Usage", "Invoices", "Payment methods", "Billing details"] as const;

export default function BillingPage() {
  const [tenant, setTenant] = useState(tenants[0]);
  const [tab, setTab] = useState<(typeof tabs)[number]>("Subscription");
  const [tenantPickerOpen, setTenantPickerOpen] = useState(false);

  return (
    <div>
      <PageHeader
        title="Billing & Plans"
        description="Subscriptions, usage, invoices and payment methods scoped per tenant."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Billing" }]}
        actions={
          <div className="flex items-center gap-2">
            <div className="relative">
              <button onClick={() => setTenantPickerOpen((o) => !o)}
                className="inline-flex items-center gap-2 bg-white border border-[var(--input)] rounded text-sm px-3 py-1.5 hover:bg-[var(--aws-surface-alt)]">
                <Building2 className="size-3.5 text-[var(--aws-text-muted)]" />
                <span className="font-semibold text-[var(--aws-navy)]">{tenant.name}</span>
                <span className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">{tenant.region}</span>
                <ChevronDown className="size-3" />
              </button>
              {tenantPickerOpen && (
                <div className="absolute right-0 mt-1 w-80 bg-white border border-[var(--aws-border)] rounded shadow-lg z-30">
                  <div className="px-3 py-2 text-[11px] uppercase tracking-wider text-[var(--aws-text-muted)] border-b border-[var(--aws-border)]">Tenants</div>
                  {tenants.map((t) => (
                    <button key={t.id} onClick={() => { setTenant(t); setTenantPickerOpen(false); }}
                      className={`w-full text-left px-3 py-2 hover:bg-[var(--aws-surface-alt)] flex items-center gap-2 ${t.id === tenant.id ? "bg-[var(--aws-surface-alt)]" : ""}`}>
                      <Building2 className="size-3.5 text-[var(--aws-text-muted)]" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-[var(--aws-navy)] truncate">{t.name}</div>
                        <div className="text-[10px] text-[var(--aws-text-muted)]">{t.plan} · {t.seats} seats · {t.region}</div>
                      </div>
                      {t.id === tenant.id && <Check className="size-3.5 text-[var(--aws-success)]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <AwsButton variant="primary" onClick={() => alert("Opening billing portal…")}><CreditCard className="size-3.5" />Manage payment</AwsButton>
          </div>
        }
      />

      <div className="bg-white border-b border-[var(--aws-border)] px-6">
        <div className="flex items-center gap-4 text-sm overflow-x-auto">
          {tabs.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-1 py-3 border-b-2 -mb-px transition-colors whitespace-nowrap ${tab === t
                ? "border-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold"
                : "border-transparent text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 space-y-6">
        {tab === "Subscription" && (
          <>
            <div className="bg-white border border-[var(--aws-border)] rounded p-5 flex flex-wrap gap-4 items-center">
              <div className="flex-1 min-w-[220px]">
                <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">Current plan</div>
                <div className="text-xl font-semibold text-[var(--aws-navy)] flex items-center gap-2">
                  Enterprise <Star className="size-4 text-[var(--aws-orange)] fill-[var(--aws-orange)]" />
                </div>
                <div className="text-xs text-[var(--aws-text-muted)] mt-1">Tenant: <strong className="text-[var(--aws-navy)]">{tenant.name}</strong> · {tenant.seats} seats</div>
              </div>
              <div className="flex-1 min-w-[180px]">
                <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">Next invoice</div>
                <div className="text-xl font-semibold text-[var(--aws-navy)]">$5,990.00</div>
                <div className="text-xs text-[var(--aws-text-muted)] mt-1">Due Jul 1, 2026</div>
              </div>
              <div className="flex-1 min-w-[180px]">
                <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">Billing cycle</div>
                <div className="text-xl font-semibold text-[var(--aws-navy)]">Monthly</div>
                <div className="text-xs text-[var(--aws-text-muted)] mt-1">Auto-renews</div>
              </div>
              <div className="flex gap-2">
                <AwsButton onClick={() => alert("Switching billing cycle…")}>Switch to annual (save 15%)</AwsButton>
                <AwsButton variant="link" onClick={() => alert("Cancelling…")}>Cancel plan</AwsButton>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {plans.map((p) => (
                <div key={p.id}
                  className={`bg-white rounded border ${p.current ? "border-[var(--aws-orange)] ring-2 ring-[var(--aws-orange)]/20" : "border-[var(--aws-border)]"} p-5 flex flex-col`}>
                  <div className="flex items-center gap-2">
                    <span className="size-8 rounded flex items-center justify-center" style={{ backgroundColor: `${p.color}1A`, color: p.color }}>
                      <Star className="size-4" />
                    </span>
                    <h3 className="font-semibold text-[var(--aws-navy)]">{p.name}</h3>
                    {p.current && <span className="ml-auto text-[10px] uppercase tracking-wider font-bold text-[var(--aws-orange)]">Current</span>}
                  </div>
                  <div className="mt-3">
                    <span className="text-3xl font-semibold text-[var(--aws-navy)]">${p.price.toLocaleString()}</span>
                    <span className="text-xs text-[var(--aws-text-muted)] ml-1">{p.cadence}</span>
                  </div>
                  <p className="text-xs text-[var(--aws-text-muted)] mt-2 min-h-[32px]">{p.blurb}</p>
                  <ul className="text-sm text-[var(--aws-navy)] mt-3 space-y-1.5 flex-1">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2"><Check className="size-3.5 text-[var(--aws-success)] mt-0.5 shrink-0" /><span>{f}</span></li>
                    ))}
                  </ul>
                  <button onClick={() => alert(`Selecting plan: ${p.name}`)}
                    className={`mt-4 w-full inline-flex items-center justify-center gap-1 text-sm font-semibold rounded px-3 py-2 ${p.current
                      ? "bg-[var(--aws-surface-alt)] text-[var(--aws-text-muted)] cursor-default"
                      : "bg-[var(--aws-orange)] text-[var(--aws-navy)] hover:bg-[var(--aws-orange-hover)]"}`}>
                    {p.current ? "Current plan" : <>Choose {p.name} <ArrowRight className="size-3.5" /></>}
                  </button>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[var(--aws-border)] rounded">
              <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]">
                <Building2 className="size-4" /> Tenants
              </div>
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">Tenant</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Plan</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Seats</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Region</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {tenants.map((t) => (
                    <tr key={t.id} className="hover:bg-[var(--aws-surface-alt)]">
                      <td className="px-4 py-2.5 text-[var(--aws-navy)] font-semibold">{t.name}</td>
                      <td className="px-4 py-2.5">{t.plan}</td>
                      <td className="px-4 py-2.5">{t.seats}</td>
                      <td className="px-4 py-2.5 font-mono text-xs">{t.region}</td>
                      <td className="px-4 py-2.5">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${t.status === "Active" ? "text-[var(--aws-success)] bg-[var(--aws-success)]/10" : "text-[var(--aws-warning)] bg-[var(--aws-warning)]/10"}`}>{t.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "Usage" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {usage.map((u) => {
              const pct = Math.round((u.used / u.limit) * 100);
              const color = pct > 85 ? "var(--aws-danger)" : pct > 65 ? "var(--aws-warning)" : "var(--aws-success)";
              return (
                <div key={u.label} className="bg-white border border-[var(--aws-border)] rounded p-4">
                  <div className="flex items-baseline justify-between">
                    <div className="text-sm text-[var(--aws-navy)] font-semibold">{u.label}</div>
                    <div className="text-xs text-[var(--aws-text-muted)]">{u.used.toLocaleString()} / {u.limit.toLocaleString()} {u.unit}</div>
                  </div>
                  <div className="h-2 bg-[var(--aws-border)] rounded mt-2 overflow-hidden">
                    <div className="h-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                  </div>
                  <div className="text-[11px] text-[var(--aws-text-muted)] mt-1">{pct}% used</div>
                </div>
              );
            })}
            <div className="bg-[var(--aws-warning)]/10 border border-[var(--aws-warning)]/30 rounded p-4 flex items-start gap-3 md:col-span-2">
              <AlertCircle className="size-4 text-[var(--aws-warning)] mt-0.5" />
              <div className="text-sm text-[var(--aws-navy)]">
                Overage policy: when a meter exceeds the limit, additional usage is billed at the on-demand rate (see Settings → Billing).
              </div>
            </div>
          </div>
        )}

        {tab === "Invoices" && (
          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]">
              <Receipt className="size-4" /> Invoice history
            </div>
            <table className="w-full text-sm">
              <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-semibold">Invoice</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Date</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Amount</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Status</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--aws-border)]">
                {invoices.map((i) => (
                  <tr key={i.id} className="hover:bg-[var(--aws-surface-alt)]">
                    <td className="px-4 py-2.5 font-mono text-[var(--aws-info)]">{i.id}</td>
                    <td className="px-4 py-2.5">{i.date}</td>
                    <td className="px-4 py-2.5">{i.amount}</td>
                    <td className="px-4 py-2.5"><span className="text-xs font-semibold text-[var(--aws-success)] bg-[var(--aws-success)]/10 px-2 py-0.5 rounded-sm">{i.status}</span></td>
                    <td className="px-4 py-2.5 text-right">
                      <button onClick={() => alert(`Downloading ${i.id}.pdf`)} className="text-[var(--aws-info)] inline-flex items-center gap-1 text-xs"><Download className="size-3" />PDF</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "Payment methods" && (
          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]"><CreditCard className="size-4" /> Cards on file</div>
              <AwsButton variant="primary" onClick={() => alert("Adding new card")}>
                <PlusCircle className="size-3.5" /> Add card
              </AwsButton>
            </div>
            <ul className="divide-y divide-[var(--aws-border)]">
              {cards.map((c) => (
                <li key={c.id} className="px-4 py-3 flex items-center gap-3">
                  <div className="size-10 bg-[var(--aws-navy)] text-white rounded flex items-center justify-center text-xs font-semibold">{c.brand.slice(0, 2)}</div>
                  <div className="flex-1">
                    <div className="text-sm text-[var(--aws-navy)] font-semibold">{c.brand} ending in {c.last4}</div>
                    <div className="text-xs text-[var(--aws-text-muted)]">Expires {c.exp}</div>
                  </div>
                  {c.default && <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--aws-orange)] bg-[var(--aws-orange)]/10 px-2 py-0.5 rounded-sm">Default</span>}
                  <button onClick={() => alert(`Editing ${c.brand} ${c.last4}`)} className="text-[var(--aws-info)] text-xs inline-flex items-center gap-1"><Pencil className="size-3" />Edit</button>
                  <button onClick={() => alert(`Removing ${c.brand} ${c.last4}`)} className="text-[var(--aws-danger)] text-xs inline-flex items-center gap-1"><Trash2 className="size-3" />Remove</button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === "Billing details" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-[var(--aws-border)] rounded p-5">
              <div className="text-sm font-semibold text-[var(--aws-navy)] mb-3">Billing entity</div>
              <Field label="Company name" value="Ascendion Inc." />
              <Field label="Tax ID / VAT" value="US-99-1234567" />
              <Field label="Billing address" value={"125 Park Ave, 25th Floor\nNew York, NY 10017\nUnited States"} />
              <Field label="Billing email" value="billing@ascendion.com" />
              <AwsButton onClick={() => alert("Updating billing details…")} className="mt-2">Edit details</AwsButton>
            </div>
            <div className="bg-white border border-[var(--aws-border)] rounded p-5">
              <div className="text-sm font-semibold text-[var(--aws-navy)] mb-3">Preferences</div>
              <Field label="Currency" value="USD ($)" />
              <Field label="Invoice delivery" value="Email + PDF download" />
              <Field label="PO number on invoices" value="ACS-PO-2026-04" />
              <Field label="Tax exempt" value="No" />
              <AwsButton onClick={() => alert("Updating preferences…")} className="mt-2">Edit preferences</AwsButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-3 gap-2 py-1.5 text-sm">
      <div className="text-xs text-[var(--aws-text-muted)] uppercase tracking-wider col-span-1 self-center">{label}</div>
      <div className="col-span-2 whitespace-pre-line text-[var(--aws-navy)]">{value}</div>
    </div>
  );
}
```

***

## 31. `src/pages/users.tsx`

```tsx
import { useMemo, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import {
  Users, UserPlus, Search, MoreHorizontal, Shield, Building2,
  X, Check, Mail, Send, ChevronDown,
} from "lucide-react";

type Role = "Owner" | "Admin" | "Security Lead" | "Compliance Lead" | "Developer" | "Auditor" | "Viewer";

const directory: { id: string; name: string; email: string; role: Role; group: string; tenant: string; status: "Active"|"Suspended"|"Pending"; lastSeen: string }[] = [
  { id: "u-1",  name: "Emmanuel Morrison", email: "emorrison@ascendion.com", role: "Owner",          group: "Platform",   tenant: "Ascendion — Production", status: "Active",  lastSeen: "just now" },
  { id: "u-2",  name: "Steven Gregory",     email: "sgregory@ascendion.com", role: "Admin",          group: "AppSec",     tenant: "Ascendion — Production", status: "Active",  lastSeen: "2 min ago" },
  { id: "u-3",  name: "Denarius E Fegans",  email: "dfegans@ascendion.com",  role: "Security Lead",  group: "AppSec",     tenant: "Ascendion — Production", status: "Active",  lastSeen: "12 min ago" },
  { id: "u-4",  name: "Temitope Atanda",    email: "tatanda@ascendion.com",  role: "Compliance Lead",group: "GRC",        tenant: "Ascendion — Production", status: "Active",  lastSeen: "1 h ago" },
  { id: "u-5",  name: "Segun Elesho",       email: "selesho@ascendion.com",  role: "Developer",      group: "Web",        tenant: "Ascendion — Production", status: "Active",  lastSeen: "3 h ago" },
  { id: "u-6",  name: "Abdur Rehman",       email: "alakdawala@ascendion.com",role: "Developer",      group: "Mobile",     tenant: "Ascendion — Staging",    status: "Active",  lastSeen: "yesterday" },
  { id: "u-7",  name: "Tony Brzoskowski",   email: "tbrzo@ascendion.com",    role: "Auditor",        group: "GRC",        tenant: "Ascendion — Production", status: "Active",  lastSeen: "yesterday" },
  { id: "u-8",  name: "Adam Kraft",         email: "akraft@ascendion.com",   role: "Developer",      group: "Platform",   tenant: "Ascendion — Staging",    status: "Active",  lastSeen: "2 days ago" },
  { id: "u-9",  name: "Eric Landry",        email: "elandry@ascendion.com",  role: "Viewer",         group: "Data",       tenant: "Ascendion — Production", status: "Suspended", lastSeen: "1 wk ago" },
  { id: "u-10", name: "Tasneem Wajid",      email: "twajid@ascendion.com",   role: "Developer",      group: "Data",       tenant: "Ascendion — Production", status: "Pending",   lastSeen: "—" },
  { id: "u-11", name: "Joe Zamora",         email: "jzamora@ascendion.com",  role: "Developer",      group: "Infra",      tenant: "Ascendion — Production", status: "Active",  lastSeen: "5 h ago" },
  { id: "u-12", name: "Robert Crane",       email: "rcrane@ascendion.com",   role: "Viewer",         group: "Infra",      tenant: "Ascendion — Sandbox",    status: "Active",  lastSeen: "3 days ago" },
];

const rolesMatrix: Record<Role, { description: string; perms: Record<string, boolean> }> = {
  Owner:            { description: "Full control across all tenants. Cannot be removed by another role.", perms: { read: true,  write: true,  manageUsers: true,  manageBilling: true,  manageTenants: true,  managePolicies: true,  impersonate: true } },
  Admin:            { description: "Manage users, settings and integrations within a tenant.",            perms: { read: true,  write: true,  manageUsers: true,  manageBilling: false, manageTenants: false, managePolicies: true,  impersonate: false } },
  "Security Lead":  { description: "Manage incidents, vulnerabilities and policies.",                    perms: { read: true,  write: true,  manageUsers: false, manageBilling: false, manageTenants: false, managePolicies: true,  impersonate: false } },
  "Compliance Lead":{ description: "Manage compliance frameworks, controls and evidence.",                perms: { read: true,  write: true,  manageUsers: false, manageBilling: false, manageTenants: false, managePolicies: false, impersonate: false } },
  Developer:        { description: "Trigger scans, view findings, manage their own repos.",              perms: { read: true,  write: true,  manageUsers: false, manageBilling: false, manageTenants: false, managePolicies: false, impersonate: false } },
  Auditor:          { description: "Read-only access to evidence and audit-relevant data.",               perms: { read: true,  write: false, manageUsers: false, manageBilling: false, manageTenants: false, managePolicies: false, impersonate: false } },
  Viewer:           { description: "Read-only access to dashboards.",                                     perms: { read: true,  write: false, manageUsers: false, manageBilling: false, manageTenants: false, managePolicies: false, impersonate: false } },
};

const groups = [
  { name: "Platform",  members: 18, description: "Platform engineering and core infrastructure." },
  { name: "AppSec",    members: 9,  description: "Application security and code analysis." },
  { name: "GRC",       members: 6,  description: "Governance, risk and compliance." },
  { name: "Web",       members: 14, description: "Web frontend and developer experience." },
  { name: "Mobile",    members: 7,  description: "Mobile applications." },
  { name: "Data",      members: 12, description: "Data platform and analytics." },
  { name: "Infra",     members: 11, description: "Cloud and Kubernetes infrastructure." },
];

const invitations = [
  { email: "anewhire@ascendion.com",  role: "Developer", invited: "2 days ago", status: "Pending" },
  { email: "auditor@partner.io",      role: "Auditor",   invited: "5 days ago", status: "Pending" },
];

const tabs = ["Directory", "Roles & RBAC", "Groups", "Invitations"] as const;

export default function UsersPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Directory");
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<Role | "All">("All");
  const [statusFilter, setStatusFilter] = useState<"All"|"Active"|"Suspended"|"Pending">("All");
  const [selected, setSelected] = useState<typeof directory[number] | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("Developer");

  const filtered = useMemo(() => directory.filter((u) => {
    if (roleFilter !== "All" && u.role !== roleFilter) return false;
    if (statusFilter !== "All" && u.status !== statusFilter) return false;
    if (q && !(u.name.toLowerCase().includes(q.toLowerCase()) || u.email.toLowerCase().includes(q.toLowerCase()))) return false;
    return true;
  }), [q, roleFilter, statusFilter]);

  return (
    <div>
      <PageHeader
        title="User Management"
        description="Tenant directory, RBAC roles, groups and invitations."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Users" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Opening SCIM configuration…")}>Configure SCIM</AwsButton>
            <AwsButton variant="primary" onClick={() => setInviteOpen(true)}><UserPlus className="size-3.5" />Invite user</AwsButton>
          </>
        }
      />

      <div className="bg-white border-b border-[var(--aws-border)] px-6">
        <div className="flex items-center gap-4 text-sm overflow-x-auto">
          {tabs.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-1 py-3 border-b-2 -mb-px whitespace-nowrap ${tab === t
                ? "border-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold"
                : "border-transparent text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 space-y-4">
        {tab === "Directory" && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[240px] max-w-md">
                <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search users…"
                  className="w-full bg-white border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
              </div>
              <Select label="Role" value={roleFilter} onChange={(v) => setRoleFilter(v as any)} options={["All", ...Object.keys(rolesMatrix)] as string[]} />
              <Select label="Status" value={statusFilter} onChange={(v) => setStatusFilter(v as any)} options={["All", "Active", "Suspended", "Pending"]} />
              <span className="text-xs text-[var(--aws-text-muted)] ml-auto">{filtered.length} of {directory.length} users</span>
            </div>

            <div className="bg-white border border-[var(--aws-border)] rounded overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">User</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Role</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Group</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Tenant</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Status</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Last seen</th>
                    <th />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {filtered.map((u) => (
                    <tr key={u.id} className="hover:bg-[var(--aws-surface-alt)] cursor-pointer" onClick={() => setSelected(u)}>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="size-7 rounded-full bg-[var(--aws-navy)] text-white text-[11px] font-semibold flex items-center justify-center">{initials(u.name)}</div>
                          <div className="min-w-0">
                            <div className="text-[var(--aws-navy)] font-semibold truncate">{u.name}</div>
                            <div className="text-xs text-[var(--aws-text-muted)] truncate">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5"><span className="text-xs font-semibold px-2 py-0.5 rounded-sm bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] border border-[var(--aws-blue)]/30">{u.role}</span></td>
                      <td className="px-4 py-2.5">{u.group}</td>
                      <td className="px-4 py-2.5 text-xs">{u.tenant}</td>
                      <td className="px-4 py-2.5">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${u.status === "Active" ? "text-[var(--aws-success)] bg-[var(--aws-success)]/10"
                          : u.status === "Suspended" ? "text-[var(--aws-danger)] bg-[var(--aws-danger)]/10"
                          : "text-[var(--aws-warning)] bg-[var(--aws-warning)]/10"}`}>{u.status}</span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[var(--aws-text-muted)]">{u.lastSeen}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button onClick={(e) => { e.stopPropagation(); alert(`Actions for ${u.name}`); }} className="p-1 text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)] rounded hover:bg-[var(--aws-border)]"><MoreHorizontal className="size-4" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "Roles & RBAC" && (
          <div className="space-y-3">
            <div className="bg-white border border-[var(--aws-border)] rounded p-4 text-sm text-[var(--aws-text-muted)]">
              Role-based access control matrix. Each role grants the permissions listed across the system. Owners can create custom roles per tenant.
            </div>
            <div className="bg-white border border-[var(--aws-border)] rounded overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">Role</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Description</th>
                    {["Read", "Write", "Users", "Billing", "Tenants", "Policies", "Impersonate"].map((h) => (<th key={h} className="text-center px-2 py-2.5 font-semibold">{h}</th>))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {(Object.entries(rolesMatrix) as [Role, typeof rolesMatrix[Role]][]).map(([role, info]) => (
                    <tr key={role} className="hover:bg-[var(--aws-surface-alt)]">
                      <td className="px-4 py-2.5 font-semibold text-[var(--aws-navy)] whitespace-nowrap"><Shield className="size-3.5 inline mr-1 text-[var(--aws-blue)]" />{role}</td>
                      <td className="px-4 py-2.5 text-[var(--aws-text-muted)]">{info.description}</td>
                      {["read","write","manageUsers","manageBilling","manageTenants","managePolicies","impersonate"].map((k) => (
                        <td key={k} className="text-center px-2 py-2.5">
                          {info.perms[k] ? <Check className="size-4 inline text-[var(--aws-success)]" /> : <X className="size-4 inline text-[var(--aws-text-muted)]" />}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end">
              <AwsButton onClick={() => alert("Creating custom role…")}>Create custom role</AwsButton>
            </div>
          </div>
        )}

        {tab === "Groups" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {groups.map((g) => (
              <div key={g.name} className="bg-white border border-[var(--aws-border)] rounded p-4">
                <div className="flex items-center gap-2 text-[var(--aws-navy)] font-semibold"><Users className="size-4 text-[var(--aws-blue)]" />{g.name}</div>
                <div className="text-xs text-[var(--aws-text-muted)] mt-1">{g.description}</div>
                <div className="flex items-center justify-between mt-3">
                  <div className="text-xs text-[var(--aws-text-muted)]"><Building2 className="size-3 inline mr-1" />{g.members} members</div>
                  <button onClick={() => alert(`Opening group ${g.name}`)} className="text-xs text-[var(--aws-info)] font-semibold">View</button>
                </div>
              </div>
            ))}
            <div onClick={() => alert("Creating group…")} className="bg-white border-2 border-dashed border-[var(--aws-border)] rounded p-4 flex items-center justify-center text-sm text-[var(--aws-text-muted)] cursor-pointer hover:border-[var(--aws-orange)] hover:text-[var(--aws-orange)]">
              <UserPlus className="size-4 mr-2" /> Create new group
            </div>
          </div>
        )}

        {tab === "Invitations" && (
          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]"><Mail className="size-4" /> Pending invitations</div>
              <AwsButton variant="primary" onClick={() => setInviteOpen(true)}><UserPlus className="size-3.5" />Invite user</AwsButton>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-semibold">Email</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Role</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Sent</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Status</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--aws-border)]">
                {invitations.map((i) => (
                  <tr key={i.email} className="hover:bg-[var(--aws-surface-alt)]">
                    <td className="px-4 py-2.5">{i.email}</td>
                    <td className="px-4 py-2.5">{i.role}</td>
                    <td className="px-4 py-2.5 text-[var(--aws-text-muted)]">{i.invited}</td>
                    <td className="px-4 py-2.5"><span className="text-xs font-semibold text-[var(--aws-warning)] bg-[var(--aws-warning)]/10 px-2 py-0.5 rounded-sm">{i.status}</span></td>
                    <td className="px-4 py-2.5 text-right text-xs">
                      <button onClick={() => alert(`Resending ${i.email}`)} className="text-[var(--aws-info)] mr-3 inline-flex items-center gap-1"><Send className="size-3" />Resend</button>
                      <button onClick={() => alert(`Revoking ${i.email}`)} className="text-[var(--aws-danger)] inline-flex items-center gap-1"><X className="size-3" />Revoke</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && <UserDrawer user={selected} onClose={() => setSelected(null)} />}
      {inviteOpen && (
        <InviteDialog
          email={inviteEmail} role={inviteRole}
          onEmail={setInviteEmail} onRole={setInviteRole}
          onClose={() => setInviteOpen(false)}
          onSend={() => { alert(`Invitation sent to ${inviteEmail} as ${inviteRole}`); setInviteOpen(false); setInviteEmail(""); }}
        />
      )}
    </div>
  );
}

function initials(name: string) { return name.split(" ").map((p) => p[0]).slice(0, 2).join(""); }

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <label className="text-xs text-[var(--aws-text-muted)] inline-flex items-center gap-1.5">
      {label}:
      <span className="relative">
        <select value={value} onChange={(e) => onChange(e.target.value)} className="appearance-none bg-white border border-[var(--input)] rounded text-sm pl-2 pr-7 py-1 focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] text-[var(--aws-navy)]">
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        <ChevronDown className="size-3 absolute right-1.5 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)] pointer-events-none" />
      </span>
    </label>
  );
}

function UserDrawer({ user, onClose }: { user: typeof directory[number]; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40 flex">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <aside className="ml-auto bg-white w-full max-w-md h-full shadow-2xl relative z-10 flex flex-col">
        <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-3">
          <div className="size-9 rounded-full bg-[var(--aws-navy)] text-white text-xs font-semibold flex items-center justify-center">{initials(user.name)}</div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-[var(--aws-navy)] truncate">{user.name}</div>
            <div className="text-xs text-[var(--aws-text-muted)] truncate">{user.email}</div>
          </div>
          <button onClick={onClose} className="p-1 text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)] rounded hover:bg-[var(--aws-border)]"><X className="size-4" /></button>
        </div>
        <div className="p-4 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Role" value={user.role} />
            <Stat label="Status" value={user.status} />
            <Stat label="Group" value={user.group} />
            <Stat label="Tenant" value={user.tenant} />
            <Stat label="Last seen" value={user.lastSeen} />
            <Stat label="User ID" value={user.id} mono />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Effective permissions</div>
            <ul className="text-sm space-y-1 mt-2">
              {Object.entries(rolesMatrix[user.role].perms).map(([k, v]) => (
                <li key={k} className="flex items-center gap-2"><span className={v ? "text-[var(--aws-success)]" : "text-[var(--aws-text-muted)]"}>{v ? <Check className="size-3.5" /> : <X className="size-3.5" />}</span>{k}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t border-[var(--aws-border)] p-3 flex gap-2 justify-end">
          <AwsButton onClick={() => alert(`Resetting password for ${user.name}`)}>Reset password</AwsButton>
          <AwsButton variant="danger" onClick={() => alert(`Suspending ${user.name}`)}>{user.status === "Suspended" ? "Reactivate" : "Suspend"}</AwsButton>
        </div>
      </aside>
    </div>
  );
}
function Stat({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="bg-[var(--aws-surface-alt)] border border-[var(--aws-border)] rounded p-2">
      <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">{label}</div>
      <div className={`text-sm text-[var(--aws-navy)] ${mono ? "font-mono" : "font-semibold"}`}>{value}</div>
    </div>
  );
}

function InviteDialog({ email, role, onEmail, onRole, onClose, onSend }: {
  email: string; role: Role; onEmail: (v: string) => void; onRole: (v: Role) => void; onClose: () => void; onSend: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="bg-white rounded-lg max-w-md w-full p-5 relative z-10">
        <div className="flex items-center gap-2 mb-3">
          <UserPlus className="size-5 text-[var(--aws-orange)]" />
          <h2 className="text-lg font-semibold text-[var(--aws-navy)]">Invite user</h2>
        </div>
        <p className="text-xs text-[var(--aws-text-muted)] mb-4">The user will receive a magic-link to join the tenant.</p>
        <label className="block mb-3">
          <span className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)]">Email</span>
          <input value={email} onChange={(e) => onEmail(e.target.value)} placeholder="person@company.com"
            className="w-full bg-white border border-[var(--input)] rounded h-9 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] mt-1" />
        </label>
        <label className="block mb-4">
          <span className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)]">Role</span>
          <select value={role} onChange={(e) => onRole(e.target.value as Role)} className="w-full bg-white border border-[var(--input)] rounded h-9 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] mt-1">
            {Object.keys(rolesMatrix).map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
        <div className="flex justify-end gap-2">
          <AwsButton onClick={onClose}>Cancel</AwsButton>
          <AwsButton variant="primary" onClick={onSend} disabled={!email}><Send className="size-3.5" />Send invitation</AwsButton>
        </div>
      </div>
    </div>
  );
}
```

***

## 32. `src/pages/policies.tsx`

```tsx
import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { SeverityBadge } from "@/components/common/SeverityBadge";
import {
  Shield, Plus, FileCode2, Layers, Target, Ban, CheckCircle2, AlertTriangle, ChevronDown, Search,
} from "lucide-react";

type Effect = "Deny" | "Audit" | "Append" | "Modify" | "DeployIfNotExists";

const definitions: { id: string; name: string; category: string; effect: Effect; description: string; mode: "All"|"Indexed" }[] = [
  { id: "POL-001", name: "Require MFA on admin login",                category: "Identity",       effect: "Deny",              description: "Reject any admin sign-in attempt without a valid MFA assertion.", mode: "All" },
  { id: "POL-002", name: "Block public S3 buckets",                   category: "Infrastructure", effect: "Deny",              description: "Prevent creation of S3 buckets with public ACLs or bucket policies that grant public access.", mode: "All" },
  { id: "POL-003", name: "Enforce encryption at rest",                category: "Data",           effect: "Deny",              description: "Require AES-256 (or KMS-managed) encryption on all newly created storage resources.", mode: "All" },
  { id: "POL-004", name: "Tag resources with cost-center",            category: "Governance",     effect: "Append",            description: "Append the cost-center tag inherited from the resource group if missing.", mode: "Indexed" },
  { id: "POL-005", name: "Audit containers running as root",          category: "Containers",     effect: "Audit",             description: "Flag pods whose containers run with runAsNonRoot=false.", mode: "All" },
  { id: "POL-006", name: "Deploy log forwarder to new clusters",      category: "Observability",  effect: "DeployIfNotExists", description: "Automatically install the OTel collector and forwarder DaemonSet on new EKS clusters.", mode: "All" },
  { id: "POL-007", name: "Forbid use of deprecated cipher suites",    category: "Network",        effect: "Deny",              description: "Block TLS 1.0 / 1.1 and weak cipher suites at the ingress layer.", mode: "All" },
  { id: "POL-008", name: "Restrict regions to allowed list",          category: "Governance",     effect: "Deny",              description: "Only allow deployments in approved regions (us-west-2, eu-west-1, ap-southeast-1).", mode: "All" },
];

const initiatives = [
  { id: "INI-001", name: "SOC 2 Type II — Security Baseline", policies: 24, compliance: 96, owner: "GRC" },
  { id: "INI-002", name: "ISO 27001 — Access Control",        policies: 18, compliance: 92, owner: "GRC" },
  { id: "INI-003", name: "Cloud Foundation Hardening",        policies: 12, compliance: 88, owner: "Platform" },
  { id: "INI-004", name: "Container & K8s Security",          policies: 16, compliance: 81, owner: "AppSec" },
];

const assignments = [
  { id: "AS-001", scope: "Tenant: Ascendion — Production", initiative: "SOC 2 Type II — Security Baseline", enforcement: "Enforce", compliance: 97, exemptions: 0 },
  { id: "AS-002", scope: "Tenant: Ascendion — Staging",    initiative: "Cloud Foundation Hardening",         enforcement: "Audit",   compliance: 84, exemptions: 2 },
  { id: "AS-003", scope: "Subscription: prod-aws-001",     initiative: "Container & K8s Security",            enforcement: "Enforce", compliance: 79, exemptions: 1 },
  { id: "AS-004", scope: "Tenant: Ascendion — EU Tenant",  initiative: "ISO 27001 — Access Control",          enforcement: "Enforce", compliance: 94, exemptions: 0 },
];

const exemptions = [
  { id: "EX-001", policy: "POL-005 Audit containers running as root", scope: "ns: legacy-batch",  expires: "Aug 30, 2026", reason: "Vendor image dependency; migration in progress" },
  { id: "EX-002", policy: "POL-008 Restrict regions",                 scope: "subscription: data-archive-eu-central-1", expires: "Permanent", reason: "Long-term cold archive in eu-central-1 — approved by GRC" },
];

const effectStyles: Record<Effect, string> = {
  Deny:              "bg-[var(--aws-danger)]/10 text-[var(--aws-danger)] border-[var(--aws-danger)]/30",
  Audit:             "bg-[var(--aws-warning)]/10 text-[var(--aws-warning)] border-[var(--aws-warning)]/30",
  Append:            "bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] border-[var(--aws-blue)]/30",
  Modify:            "bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] border-[var(--aws-blue)]/30",
  DeployIfNotExists: "bg-[var(--aws-success)]/10 text-[var(--aws-success)] border-[var(--aws-success)]/30",
};

const tabs = ["Overview", "Definitions", "Initiatives", "Assignments", "Exemptions"] as const;

export default function PoliciesPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Overview");
  const [q, setQ] = useState("");
  const [editor, setEditor] = useState<string | null>(null);

  return (
    <div>
      <PageHeader
        title="Platform Policies"
        description="Govern your platform with deny / audit / append / modify policies, group them into initiatives and assign them at any scope."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Policies" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Importing policies…")}>Import JSON</AwsButton>
            <AwsButton variant="primary" onClick={() => setEditor("new-policy")}><Plus className="size-3.5" />New policy</AwsButton>
          </>
        }
      />

      <div className="bg-white border-b border-[var(--aws-border)] px-6">
        <div className="flex items-center gap-4 text-sm overflow-x-auto">
          {tabs.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-1 py-3 border-b-2 -mb-px whitespace-nowrap ${tab === t
                ? "border-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold"
                : "border-transparent text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 space-y-6">
        {tab === "Overview" && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <Kpi color="#1D8102" icon={<CheckCircle2 className="size-5" />} title="Compliant resources" value="14,308" sub="92% of 15,556 evaluated" />
              <Kpi color="#D13212" icon={<Ban className="size-5" />} title="Non-compliant" value="1,248" sub="↓ 8% from last week" />
              <Kpi color="#B7791F" icon={<AlertTriangle className="size-5" />} title="Active exemptions" value="3" sub="2 expire in next 30 days" />
              <Kpi color="#0972D3" icon={<Shield className="size-5" />} title="Policies enforced" value="46" sub="Across 4 initiatives" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="bg-white border border-[var(--aws-border)] rounded">
                <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]"><Layers className="size-4" />Top initiatives by coverage</div>
                <ul className="divide-y divide-[var(--aws-border)]">
                  {initiatives.map((i) => (
                    <li key={i.id} className="px-4 py-3 flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-[var(--aws-navy)] truncate">{i.name}</div>
                        <div className="text-xs text-[var(--aws-text-muted)]">{i.policies} policies · Owner: {i.owner}</div>
                      </div>
                      <div className="w-40">
                        <div className="h-2 bg-[var(--aws-border)] rounded overflow-hidden">
                          <div className="h-full bg-[var(--aws-success)]" style={{ width: `${i.compliance}%` }} />
                        </div>
                      </div>
                      <div className="w-12 text-right text-sm font-semibold text-[var(--aws-navy)]">{i.compliance}%</div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-white border border-[var(--aws-border)] rounded">
                <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]"><Target className="size-4" />Most violated policies</div>
                <ul className="divide-y divide-[var(--aws-border)]">
                  {[
                    { p: "POL-005 Audit containers running as root",   sev: "Medium", count: 247 },
                    { p: "POL-004 Tag resources with cost-center",     sev: "Low",    count: 198 },
                    { p: "POL-002 Block public S3 buckets",            sev: "High",   count: 36 },
                    { p: "POL-001 Require MFA on admin login",          sev: "Critical", count: 12 },
                  ].map((v) => (
                    <li key={v.p} className="px-4 py-3 flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-[var(--aws-navy)] truncate">{v.p}</div>
                        <div className="text-xs text-[var(--aws-text-muted)]"><SeverityBadge level={v.sev as any} /></div>
                      </div>
                      <div className="text-sm font-semibold text-[var(--aws-danger)]">{v.count}</div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}

        {tab === "Definitions" && (
          <>
            <div className="flex items-center gap-2 max-w-md">
              <div className="relative flex-1">
                <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search policies…" className="w-full bg-white border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm" />
              </div>
            </div>
            <div className="bg-white border border-[var(--aws-border)] rounded overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">ID</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Name</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Category</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Effect</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Mode</th>
                    <th />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {definitions.filter((d) => d.name.toLowerCase().includes(q.toLowerCase()) || d.id.toLowerCase().includes(q.toLowerCase())).map((d) => (
                    <tr key={d.id} className="hover:bg-[var(--aws-surface-alt)]">
                      <td className="px-4 py-2.5 font-mono text-[var(--aws-info)]">{d.id}</td>
                      <td className="px-4 py-2.5">
                        <div className="text-[var(--aws-navy)] font-semibold">{d.name}</div>
                        <div className="text-xs text-[var(--aws-text-muted)] mt-0.5 line-clamp-1">{d.description}</div>
                      </td>
                      <td className="px-4 py-2.5">{d.category}</td>
                      <td className="px-4 py-2.5">
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-sm border uppercase tracking-wider ${effectStyles[d.effect]}`}>{d.effect}</span>
                      </td>
                      <td className="px-4 py-2.5">{d.mode}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button onClick={() => setEditor(d.id)} className="text-xs text-[var(--aws-info)] inline-flex items-center gap-1"><FileCode2 className="size-3" />Edit JSON</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "Initiatives" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {initiatives.map((i) => (
              <div key={i.id} className="bg-white border border-[var(--aws-border)] rounded p-4">
                <div className="flex items-center gap-2 text-[var(--aws-navy)] font-semibold"><Layers className="size-4 text-[var(--aws-blue)]" />{i.name}</div>
                <div className="text-xs text-[var(--aws-text-muted)] mt-1">{i.policies} policies · Owner: {i.owner}</div>
                <div className="mt-3 h-2 bg-[var(--aws-border)] rounded overflow-hidden">
                  <div className="h-full bg-[var(--aws-success)]" style={{ width: `${i.compliance}%` }} />
                </div>
                <div className="text-xs mt-1 flex justify-between">
                  <span className="text-[var(--aws-text-muted)]">Compliance</span>
                  <span className="font-semibold text-[var(--aws-navy)]">{i.compliance}%</span>
                </div>
                <div className="flex justify-end mt-3">
                  <button onClick={() => alert(`Opening ${i.id}`)} className="text-xs text-[var(--aws-info)] font-semibold inline-flex items-center gap-1">View definition <ChevronDown className="size-3 -rotate-90" /></button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "Assignments" && (
          <div className="bg-white border border-[var(--aws-border)] rounded overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-semibold">Scope</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Initiative</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Enforcement</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Compliance</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Exemptions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--aws-border)]">
                {assignments.map((a) => (
                  <tr key={a.id} className="hover:bg-[var(--aws-surface-alt)]">
                    <td className="px-4 py-2.5">{a.scope}</td>
                    <td className="px-4 py-2.5 text-[var(--aws-navy)] font-semibold">{a.initiative}</td>
                    <td className="px-4 py-2.5">
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-sm border uppercase tracking-wider ${a.enforcement === "Enforce" ? "bg-[var(--aws-danger)]/10 text-[var(--aws-danger)] border-[var(--aws-danger)]/30" : "bg-[var(--aws-warning)]/10 text-[var(--aws-warning)] border-[var(--aws-warning)]/30"}`}>{a.enforcement}</span>
                    </td>
                    <td className="px-4 py-2.5 w-56">
                      <div className="h-2 bg-[var(--aws-border)] rounded overflow-hidden"><div className="h-full bg-[var(--aws-success)]" style={{ width: `${a.compliance}%` }} /></div>
                      <div className="text-xs text-[var(--aws-text-muted)] mt-0.5">{a.compliance}%</div>
                    </td>
                    <td className="px-4 py-2.5">{a.exemptions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "Exemptions" && (
          <div className="space-y-2">
            {exemptions.map((e) => (
              <div key={e.id} className="bg-white border border-[var(--aws-border)] rounded p-4 flex items-start gap-3">
                <Ban className="size-4 text-[var(--aws-warning)] mt-0.5" />
                <div className="flex-1">
                  <div className="text-sm font-semibold text-[var(--aws-navy)]">{e.policy}</div>
                  <div className="text-xs text-[var(--aws-text-muted)] mt-0.5">Scope: <code>{e.scope}</code> · Expires {e.expires}</div>
                  <div className="text-sm mt-2 text-[var(--aws-navy)]"><strong>Reason:</strong> {e.reason}</div>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--aws-warning)] bg-[var(--aws-warning)]/10 px-2 py-0.5 rounded-sm self-start">Active</span>
              </div>
            ))}
            <div className="flex justify-end">
              <AwsButton variant="primary" onClick={() => alert("Requesting new exemption…")}><Plus className="size-3.5" />Request exemption</AwsButton>
            </div>
          </div>
        )}
      </div>

      {editor && <PolicyEditor id={editor} onClose={() => setEditor(null)} />}
    </div>
  );
}

function Kpi({ title, value, sub, icon, color }: { title: string; value: string; sub: string; icon: React.ReactNode; color: string }) {
  return (
    <div className="bg-white border border-[var(--aws-border)] rounded p-4">
      <div className="flex items-start justify-between">
        <div className="text-xs text-[var(--aws-text-muted)] uppercase tracking-wider">{title}</div>
        <span className="size-7 rounded flex items-center justify-center" style={{ backgroundColor: `${color}1A`, color }}>{icon}</span>
      </div>
      <div className="text-2xl font-semibold text-[var(--aws-navy)] mt-1">{value}</div>
      <div className="text-xs text-[var(--aws-text-muted)] mt-1">{sub}</div>
    </div>
  );
}

function PolicyEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const def = definitions.find((d) => d.id === id);
  const sample = `{
  "policyId": "${def?.id ?? "POL-NEW"}",
  "displayName": "${def?.name ?? "New policy"}",
  "mode": "${def?.mode ?? "All"}",
  "policyRule": {
    "if": {
      "allOf": [
        { "field": "type", "equals": "AWS::S3::Bucket" },
        { "field": "AWS::S3::Bucket/publicAccessBlockConfiguration", "exists": "false" }
      ]
    },
    "then": { "effect": "${def?.effect ?? "Deny"}" }
  }
}`;
  return (
    <div className="fixed inset-0 z-40 flex">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside className="ml-auto w-full max-w-2xl h-full bg-white relative z-10 flex flex-col shadow-2xl">
        <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2">
          <FileCode2 className="size-4 text-[var(--aws-orange)]" />
          <div className="font-semibold text-[var(--aws-navy)]">{def?.name ?? "New policy"}</div>
          <span className="ml-auto text-xs text-[var(--aws-text-muted)]">{id}</span>
          <button onClick={onClose} className="ml-2 text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]">✕</button>
        </div>
        <div className="p-4 flex-1 overflow-auto">
          <textarea defaultValue={sample} className="w-full h-full font-mono text-[12.5px] leading-relaxed bg-[#0F172A] text-[#E5E7EB] p-3 rounded focus:outline-none" spellCheck={false} />
        </div>
        <div className="border-t border-[var(--aws-border)] p-3 flex gap-2 justify-end">
          <AwsButton onClick={() => alert("Validating policy…")}>Validate</AwsButton>
          <AwsButton variant="primary" onClick={() => { alert("Policy saved"); onClose(); }}>Save policy</AwsButton>
        </div>
      </aside>
    </div>
  );
}
```

***

## 33. `src/pages/settings.tsx`

```tsx
import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { User, KeyRound, Bell, Plug, Save, Copy, RefreshCw } from "lucide-react";

const tabs = [
  { key: "profile",       label: "Profile",       icon: User       },
  { key: "integrations",  label: "Integrations",  icon: Plug       },
  { key: "notifications", label: "Notifications", icon: Bell       },
  { key: "api",           label: "API Keys",      icon: KeyRound   },
] as const;

export default function SettingsPage() {
  const [tab, setTab] = useState<typeof tabs[number]["key"]>("profile");
  return (
    <div>
      <PageHeader
        title="Settings"
        description="Manage your profile, integrations, alert preferences and API access."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Settings" }]}
      />
      <div className="p-6 grid grid-cols-12 gap-4">
        <aside className="col-span-12 md:col-span-3">
          <nav className="bg-white border border-[var(--aws-border)] rounded">
            {tabs.map((t) => {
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
          {tab === "profile" && (
            <form onSubmit={(e) => { e.preventDefault(); alert("Profile saved"); }} className="space-y-4 max-w-lg">
              <Field label="Full name" defaultValue="Emmanuel Jijita Morrison" />
              <Field label="Email" type="email" defaultValue="emorrison@ascendion.com" />
              <Field label="Time zone" defaultValue="America/Los_Angeles" />
              <AwsButton variant="primary"><Save className="size-3.5" />Save profile</AwsButton>
            </form>
          )}
          {tab === "integrations" && (
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                { name: "GitHub",    desc: "Source control + Actions integration" },
                { name: "GitLab",    desc: "Source control + Pipelines" },
                { name: "Jira",      desc: "Sync incidents and tickets" },
                { name: "Slack",     desc: "Alert delivery and approvals" },
                { name: "PagerDuty", desc: "On-call escalation for P1 incidents" },
                { name: "AWS",       desc: "Account discovery and inventory" },
              ].map((i) => (
                <li key={i.name} className="border border-[var(--aws-border)] rounded p-4">
                  <div className="font-semibold text-[var(--aws-navy)]">{i.name}</div>
                  <div className="text-xs text-[var(--aws-text-muted)] mt-1">{i.desc}</div>
                  <AwsButton className="mt-3" onClick={() => alert(`Connecting ${i.name}`)}>Connect</AwsButton>
                </li>
              ))}
            </ul>
          )}
          {tab === "notifications" && (
            <div className="space-y-3 max-w-lg">
              {[
                "P1 / P2 incidents — immediate",
                "Daily security digest — 09:00 local",
                "Weekly compliance summary — Mondays",
                "New vulnerability matching my services",
              ].map((n) => (
                <label key={n} className="flex items-center gap-3 text-sm">
                  <input type="checkbox" defaultChecked className="size-4 accent-[var(--aws-orange)]" />
                  {n}
                </label>
              ))}
              <AwsButton variant="primary" onClick={() => alert("Preferences saved")}><Save className="size-3.5" />Save preferences</AwsButton>
            </div>
          )}
          {tab === "api" && (
            <div className="space-y-3 max-w-2xl">
              <div className="border border-[var(--aws-border)] rounded p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-[var(--aws-navy)]">Primary key</div>
                    <code className="text-xs text-[var(--aws-text-muted)]">sk_live_a83f…•••</code>
                  </div>
                  <div className="flex items-center gap-2">
                    <AwsButton onClick={() => { navigator.clipboard?.writeText("sk_live_a83f"); alert("Copied"); }}><Copy className="size-3.5" />Copy</AwsButton>
                    <AwsButton variant="danger" onClick={() => alert("Rotated key")}><RefreshCw className="size-3.5" />Rotate</AwsButton>
                  </div>
                </div>
              </div>
              <AwsButton variant="primary" onClick={() => alert("Created new key")}>Create new key</AwsButton>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
function Field({ label, type = "text", defaultValue }: { label: string; type?: string; defaultValue?: string }) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)]">{label}</span>
      <input type={type} defaultValue={defaultValue}
        className="w-full bg-white border border-[var(--input)] rounded h-9 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] mt-1" />
    </label>
  );
}
```

***

## 34. `src/pages/docs.tsx`

```tsx
import { useState, useRef } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { BookOpen, Sparkles, Search, ExternalLink, Copy } from "lucide-react";

const sections = [
  { id: "overview",  label: "Overview" },
  { id: "architecture", label: "Architecture" },
  { id: "onboarding", label: "Onboarding" },
  { id: "scans",     label: "Running Scans" },
  { id: "policies",  label: "Policies" },
  { id: "api",       label: "API reference" },
  { id: "faq",       label: "FAQ" },
  { id: "changelog", label: "Changelog" },
];

export default function DocsPage() {
  const [q, setQ] = useState("");
  const refs = useRef<Record<string, HTMLDivElement | null>>({});
  const jump = (id: string) => refs.current[id]?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div>
      <PageHeader
        title="Documentation"
        description="Everything you need to ship securely with Sentinel — onboarding, architecture, runbooks, API reference and FAQ."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Documentation" }]}
        actions={
          <AwsButton variant="primary" onClick={() => alert("Opening AI helper…")}>
            <Sparkles className="size-3.5" />Ask the docs
          </AwsButton>
        }
      />

      <div className="p-6 grid grid-cols-12 gap-6">
        <aside className="col-span-12 md:col-span-3 lg:col-span-3">
          <div className="sticky top-24 space-y-3">
            <div className="relative">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search docs…"
                className="w-full bg-white border border-[var(--input)] rounded h-9 pl-9 pr-3 text-sm" />
            </div>
            <nav className="bg-white border border-[var(--aws-border)] rounded">
              {sections.filter((s) => !q || s.label.toLowerCase().includes(q.toLowerCase())).map((s) => (
                <button key={s.id} onClick={() => jump(s.id)} className="w-full text-left px-3 py-2 text-sm hover:bg-[var(--aws-surface-alt)] text-[var(--aws-navy)] border-b border-[var(--aws-border)] last:border-0">{s.label}</button>
              ))}
            </nav>
          </div>
        </aside>

        <main className="col-span-12 md:col-span-9 lg:col-span-9 space-y-8">
          <Section id="overview" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)] flex items-center gap-2"><BookOpen className="size-5 text-[var(--aws-orange)]" /> Overview</h2>
            <p className="text-sm text-[var(--aws-text-muted)] mt-2">
              DevSecOps Sentinel unifies security monitoring, compliance, code analysis and infrastructure governance in a single
              console designed for production scale. This documentation walks you through onboarding, scanning, policies and the public API.
            </p>
            <Callout title="What's new">
              The platform now ships with Billing, RBAC and Azure-Policy-style governance. Operator views live separately at <code>/debugger</code>.
            </Callout>
          </Section>

          <Section id="architecture" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">Architecture</h2>
            <p className="text-sm text-[var(--aws-text-muted)] mt-2">
              Sentinel runs on Kubernetes with a Kong / Envoy gateway, a microservices core, PostgreSQL + Redis + Elasticsearch for state, and an observability stack
              (Prometheus, Grafana, Jaeger). For a complete interactive view, operators can use the Knowledge Base diagram.
            </p>
          </Section>

          <Section id="onboarding" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">Onboarding</h2>
            <ol className="text-sm text-[var(--aws-navy)] mt-2 space-y-2 list-decimal pl-5">
              <li>Connect at least one source control provider in <strong>Settings → Integrations</strong>.</li>
              <li>Invite teammates from <strong>Users</strong> and assign roles.</li>
              <li>Define enforcement policies or import an initiative from <strong>Policies</strong>.</li>
              <li>Trigger a scan from <strong>Code Analysis</strong> and review the findings.</li>
            </ol>
          </Section>

          <Section id="scans" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">Running Scans</h2>
            <p className="text-sm text-[var(--aws-text-muted)] mt-2">Sentinel ships SAST, SCA, IaC, container and secrets scanners. Trigger any of them via the UI or the public API.</p>
            <CodeBlock>{`curl -X POST https://api.sentinel.example/v1/scans \\
  -H "Authorization: Bearer $SENTINEL_TOKEN" \\
  -d '{ "type": "SAST", "repo": "github.com/acme/api" }'`}</CodeBlock>
          </Section>

          <Section id="policies" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">Policies</h2>
            <p className="text-sm text-[var(--aws-text-muted)] mt-2">
              Policy effects are <code>Deny</code>, <code>Audit</code>, <code>Append</code>, <code>Modify</code> and <code>DeployIfNotExists</code>. Group them into
              initiatives, assign at any scope, and request exemptions when needed.
            </p>
          </Section>

          <Section id="api" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">API reference</h2>
            <Table headers={["Method", "Endpoint", "Description"]}>
              <tr><Td>GET</Td><Td><code>/v1/findings</code></Td><Td>List findings for the current tenant.</Td></tr>
              <tr><Td>POST</Td><Td><code>/v1/scans</code></Td><Td>Trigger a new scan.</Td></tr>
              <tr><Td>GET</Td><Td><code>/v1/policies</code></Td><Td>List policy definitions.</Td></tr>
              <tr><Td>POST</Td><Td><code>/v1/policies/assignments</code></Td><Td>Assign a policy to a scope.</Td></tr>
            </Table>
          </Section>

          <Section id="faq" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">FAQ</h2>
            <FAQ q="How are tenants isolated?" a="Each tenant has its own logical schema with row-level security and a dedicated KMS key envelope." />
            <FAQ q="Can I run Sentinel in my own VPC?" a="Yes, the Enterprise plan supports VPC peering and BYOK key management." />
            <FAQ q="Are old logs accessible?" a="Up to 365 days on Enterprise, 30 days on Business and 7 days on Developer." />
          </Section>

          <Section id="changelog" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">Changelog</h2>
            <ChangelogItem version="2026.06.0" date="Jun 1, 2026">
              Operator console split into <code>/debugger</code>. Knowledge Base diagram added.
            </ChangelogItem>
            <ChangelogItem version="2026.05.0" date="May 4, 2026">
              Billing, RBAC and Platform Policies promoted to GA.
            </ChangelogItem>
            <ChangelogItem version="2026.04.0" date="Apr 3, 2026">
              Floating AI assistant; movable, resizable and expandable.
            </ChangelogItem>
            #View full changelog <ExternalLink className="size-3.5" /></a>
          </Section>
        </main>
      </div>
    </div>
  );
}

function Section({ id, children, refs }: { id: string; children: React.ReactNode; refs: React.MutableRefObject<Record<string, HTMLDivElement | null>> }) {
  return <div id={id} ref={(el) => { refs.current[id] = el; }} className="bg-white border border-[var(--aws-border)] rounded p-5">{children}</div>;
}
function Callout({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-3 p-3 rounded border border-[var(--aws-orange)]/30 bg-[var(--aws-orange)]/10 text-sm text-[var(--aws-navy)]">
      <div className="font-semibold text-[var(--aws-orange)] mb-1">{title}</div>
      {children}
    </div>
  );
}
function CodeBlock({ children }: { children: string }) {
  return (
    <div className="relative mt-3">
      <pre className="bg-[#0F172A] text-[#E5E7EB] text-[12.5px] leading-relaxed p-3 rounded overflow-x-auto"><code>{children}</code></pre>
      <button onClick={() => { navigator.clipboard?.writeText(children); alert("Copied"); }}
        className="absolute top-2 right-2 inline-flex items-center gap-1 text-xs text-white/70 hover:text-white bg-white/5 rounded px-2 py-1">
        <Copy className="size-3" />Copy
      </button>
    </div>
  );
}
function Table({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div className="mt-3 border border-[var(--aws-border)] rounded overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
          <tr>{headers.map((h) => <th key={h} className="text-left font-semibold px-4 py-2.5">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-[var(--aws-border)]">{children}</tbody>
      </table>
    </div>
  );
}
function Td({ children }: { children: React.ReactNode }) { return <td className="px-4 py-2.5 align-middle">{children}</td>; }
function FAQ({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-[var(--aws-border)] last:border-0">
      <button onClick={() => setOpen((o) => !o)} className="w-full text-left py-3 font-semibold text-[var(--aws-navy)] flex items-center justify-between">
        {q} <span className="text-[var(--aws-text-muted)]">{open ? "−" : "+"}</span>
      </button>
      {open && <p className="text-sm text-[var(--aws-text-muted)] pb-3">{a}</p>}
    </div>
  );
}
function ChangelogItem({ version, date, children }: { version: string; date: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 py-3 border-b border-[var(--aws-border)] last:border-0">
      <div className="w-32 shrink-0">
        <div className="font-mono text-xs font-semibold text-[var(--aws-info)]">{version}</div>
        <div className="text-[11px] text-[var(--aws-text-muted)]">{date}</div>
      </div>
      <div className="text-sm text-[var(--aws-navy)] flex-1">{children}</div>
    </div>
  );
}
```

***

## 35. `src/pages/not-found.tsx`

```tsx
import { Link } from "react-router-dom";
import { AwsButton } from "@/components/common/AwsButton";
import { ArrowLeft, Search } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md text-center bg-white border border-[var(--aws-border)] rounded p-8">
        <div className="text-6xl font-bold text-[var(--aws-orange)]">404</div>
        <h1 className="text-xl font-semibold text-[var(--aws-navy)] mt-2">Resource not found</h1>
        <p className="text-sm text-[var(--aws-text-muted)] mt-2">The page you're looking for doesn't exist or has been moved.</p>
        <div className="flex justify-center gap-2 mt-5">
          <Link to="/"><AwsButton variant="primary"><ArrowLeft className="size-3.5" />Console Home</AwsButton></Link>
          <Link to="/dashboard"><AwsButton><Search className="size-3.5" />Dashboard</AwsButton></Link>
        </div>
      </div>
    </div>
  );
}
```

***

That's the entire **public tenant console** — files **22 → 35**. Reply **"continue"** and I'll send the final **Part 3 — files 36 → 40**, which is the whole `/debugger/*` operator console: the layout, the Sentinel overview that wraps the panoramic admin view, the embedded `admin.tsx` itself, the interactive Debugger Blueprint, and the big Knowledge Base architecture diagram + writeups.

App generation completed successfully.

<caa-app-link orchardurl="https://orchard.eus-il301.gateway.prod.island.powerapps.com/" appname="DevSecOps Sentinel" containerid="34dc0951-fac6-4c0e-a297-830aeaa4a6f5" appid="34fb3dc3-2860-48aa-a62c-263c0b438a27" apiurl="https://orchard-harvest.eus-il301.gateway.prod.island.powerapps.com/api-proxy/34dc0951-fac6-4c0e-a297-830aeaa4a6f5" previewurl="https://orchard-harvest.eus-il301.gateway.prod.island.powerapps.com" isplanmode="False" modelname="">
</caa-app-link>


Here's **Part 2 — files 22 → 35**: the complete public tenant pages. These are the exact files running in the app right now.

***

## 22. `src/pages/_layout.tsx`

```tsx
import { Outlet, useLocation } from "react-router-dom";
import TopNav from "@/components/shell/TopNav";
import Sidebar from "@/components/shell/Sidebar";
import Footer from "@/components/shell/Footer";
import AssistantBot from "@/components/shell/AssistantBot";

// Public tenant shell. The /debugger/* routes use SentinelLayout instead.
export default function Layout() {
  const loc = useLocation();
  const isHome = loc.pathname === "/";
  return (
    <div className="min-h-svh flex flex-col bg-[var(--background)] text-foreground">
      <TopNav />
      <div className="flex flex-1 min-h-0">
        {!isHome && <Sidebar />}
        <main className="flex-1 min-w-0"><Outlet /></main>
      </div>
      <Footer />
      <AssistantBot />
    </div>
  );
}
```

***

## 23. `src/pages/index.tsx` (Console Home)

```tsx
import { Link } from "react-router-dom";
import {
  LayoutDashboard, ShieldAlert, ClipboardCheck, Code2, Cloud, BarChart3,
  Settings, BookOpen, ArrowRight, Sparkles, Star, Clock,
  CreditCard, Users, Shield,
} from "lucide-react";

const services = [
  { to: "/dashboard", title: "Dashboard", desc: "Real-time security posture, vulnerabilities and KPIs across your fleet.", icon: LayoutDashboard, color: "#FF9900" },
  { to: "/security", title: "Security Monitoring", desc: "Threat intel, vulnerability scanning, incident management.", icon: ShieldAlert, color: "#D13212" },
  { to: "/compliance", title: "Compliance", desc: "SOC 2, ISO 27001, GDPR, HIPAA, PCI DSS. Continuous controls.", icon: ClipboardCheck, color: "#1D8102" },
  { to: "/analysis", title: "Code Analysis", desc: "SAST, DAST, SCA, IaC and container scanning.", icon: Code2, color: "#0972D3" },
  { to: "/infrastructure", title: "Infrastructure", desc: "Asset inventory, repos, cloud accounts and regions.", icon: Cloud, color: "#146EB4" },
  { to: "/reports", title: "Reports & Analytics", desc: "Exportable executive reports, trends and audits.", icon: BarChart3, color: "#B7791F" },
  { to: "/policies", title: "Platform Policies", desc: "Define, assign and enforce governance policies and initiatives.", icon: Shield, color: "#7B61FF" },
  { to: "/users", title: "User Management", desc: "Directory, RBAC roles, groups, SCIM, invitations.", icon: Users, color: "#0972D3" },
  { to: "/billing", title: "Billing & Plans", desc: "Subscriptions, invoices, usage, payment methods and tenants.", icon: CreditCard, color: "#1D8102" },
  { to: "/settings", title: "Settings", desc: "Profile, integrations, notifications and API keys.", icon: Settings, color: "#5F6B7A" },
  { to: "/docs", title: "Documentation", desc: "Architecture, runbooks, API reference and onboarding.", icon: BookOpen, color: "#5F6B7A" },
];

const recents = [
  { to: "/security", title: "Security Monitoring", icon: ShieldAlert },
  { to: "/compliance", title: "Compliance", icon: ClipboardCheck },
  { to: "/dashboard", title: "Dashboard", icon: LayoutDashboard },
  { to: "/policies", title: "Platform Policies", icon: Shield },
  { to: "/users", title: "User Management", icon: Users },
];

const favorites = [
  { to: "/dashboard", title: "Production Dashboard", region: "us-west-2" },
  { to: "/security", title: "P1 Incidents Queue", region: "global" },
  { to: "/billing", title: "Billing & Plans", region: "global" },
];

export default function HomePage() {
  return (
    <div className="min-h-full">
      <div className="bg-gradient-to-br from-[var(--aws-navy)] via-[var(--aws-navy-light)] to-[var(--aws-blue)] text-white">
        <div className="max-w-7xl mx-auto px-6 py-10">
          <div className="flex items-center gap-2 text-[var(--aws-orange)] text-xs uppercase tracking-wider font-semibold mb-3">
            <Sparkles className="size-4" /> Welcome back, Emmanuel
          </div>
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight">DevSecOps Sentinel Console</h1>
          <p className="text-white/80 mt-2 max-w-2xl">
            A unified control plane for security, compliance, code quality, infrastructure governance and platform operations.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/dashboard" className="bg-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold text-sm px-4 py-2 rounded hover:bg-[var(--aws-orange-hover)] inline-flex items-center gap-1.5">
              Open Dashboard <ArrowRight className="size-4" />
            </Link>
            <Link to="/docs" className="bg-white/10 hover:bg-white/20 text-white text-sm px-4 py-2 rounded border border-white/20 inline-flex items-center gap-1.5">
              Documentation <BookOpen className="size-4" />
            </Link>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-8 grid grid-cols-12 gap-6">
        <section className="col-span-12 lg:col-span-8">
          <h2 className="text-base font-semibold text-[var(--aws-navy)] mb-3 flex items-center gap-2">
            <Star className="size-4 text-[var(--aws-orange)]" /> Services
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {services.map((s) => {
              const Icon = s.icon;
              return (
                <Link key={s.to} to={s.to} className="bg-white border border-[var(--aws-border)] rounded p-4 hover:border-[var(--aws-orange)] hover:shadow-sm transition-all group">
                  <div className="flex items-start gap-3">
                    <div className="size-9 rounded shrink-0 flex items-center justify-center" style={{ backgroundColor: `${s.color}1A`, color: s.color }}>
                      <Icon className="size-5" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-sm text-[var(--aws-navy)] group-hover:text-[var(--aws-orange)]">{s.title}</div>
                      <div className="text-xs text-[var(--aws-text-muted)] leading-snug mt-1">{s.desc}</div>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        <aside className="col-span-12 lg:col-span-4 space-y-4">
          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]">
              <Clock className="size-4" /> Recently visited
            </div>
            <div className="p-1.5">
              {recents.map((r) => {
                const Icon = r.icon;
                return (
                  <Link key={r.to} to={r.to} className="flex items-center gap-2 px-2.5 py-1.5 rounded text-sm text-[var(--aws-navy)] hover:bg-[var(--aws-surface-alt)]">
                    <Icon className="size-4 text-[var(--aws-text-muted)]" />
                    {r.title}
                  </Link>
                );
              })}
            </div>
          </div>

          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]">
              <Star className="size-4 text-[var(--aws-orange)]" /> Favorites
            </div>
            <ul className="p-2 space-y-1">
              {favorites.map((f) => (
                <li key={f.title} className="flex items-center justify-between text-sm px-2 py-1.5 rounded hover:bg-[var(--aws-surface-alt)]">
                  <Link to={f.to} className="text-[var(--aws-info)] truncate">{f.title}</Link>
                  <span className="text-[10px] text-[var(--aws-text-muted)] uppercase tracking-wider">{f.region}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-gradient-to-br from-[var(--aws-orange)]/10 to-[var(--aws-blue)]/10 border border-[var(--aws-border)] rounded p-4">
            <div className="text-xs uppercase tracking-wider font-semibold text-[var(--aws-orange)] mb-1">What's new</div>
            <div className="font-semibold text-sm text-[var(--aws-navy)]">Policies, RBAC and Billing are GA</div>
            <p className="text-xs text-[var(--aws-text-muted)] mt-1.5">
              Govern your platform end-to-end: subscriptions, directories, and Azure-Policy-style guardrails — all in one console.
            </p>
            <Link to="/policies" className="text-[var(--aws-info)] text-xs font-semibold mt-2 inline-flex items-center gap-1">Explore policies <ArrowRight className="size-3" /></Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
```

***

## 24. `src/pages/dashboard.tsx`

```tsx
import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { Activity, ShieldAlert, ClipboardCheck, Code2, RefreshCw, Download, TrendingUp, TrendingDown } from "lucide-react";
import LineChart from "@/components/charts/LineChart";
import BarChart from "@/components/charts/BarChart";
import DonutChart from "@/components/charts/DonutChart";

const trend = Array.from({ length: 12 }, (_, i) => ({
  x: ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][i],
  y: 45 + Math.round(Math.sin(i / 1.7) * 12 + i * 1.4),
}));
const findingsByType = [
  { x: "SAST", y: 124 }, { x: "SCA", y: 86 }, { x: "IaC", y: 41 },
  { x: "Container", y: 67 }, { x: "Secrets", y: 12 }, { x: "DAST", y: 29 },
];
const severityDonut = [
  { label: "Critical", value: 8, color: "#D13212" },
  { label: "High", value: 23, color: "#FF6B00" },
  { label: "Medium", value: 47, color: "#FFB400" },
  { label: "Low", value: 62, color: "#1D8102" },
];

export default function DashboardPage() {
  const [ready, setReady] = useState(false);
  useEffect(() => { const id = requestAnimationFrame(() => setReady(true)); return () => cancelAnimationFrame(id); }, []);

  return (
    <div>
      <PageHeader
        title="Operations Dashboard"
        description="A real-time view across your security, compliance, code quality and infrastructure posture."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Dashboard" }]}
        actions={
          <>
            <AwsButton onClick={() => window.location.reload()}><RefreshCw className="size-3.5" />Refresh</AwsButton>
            <AwsButton variant="primary" onClick={() => alert("Exporting dashboard…")}><Download className="size-3.5" />Export</AwsButton>
          </>
        }
      />
      <div className="p-6 grid grid-cols-12 gap-4">
        <Kpi title="Security Score" value="92/100" delta="+3.2%" up icon={<ShieldAlert className="size-5" />} color="#1D8102" />
        <Kpi title="Open Vulnerabilities" value="140" delta="-12" up icon={<Activity className="size-5" />} color="#D13212" />
        <Kpi title="Compliance Coverage" value="94%" delta="+1.1%" up icon={<ClipboardCheck className="size-5" />} color="#0972D3" />
        <Kpi title="Code Scans (24h)" value="1,284" delta="+8.4%" up icon={<Code2 className="size-5" />} color="#FF9900" />

        <Card title="Findings trend (12 months)" className="col-span-12 lg:col-span-8">
          {ready ? <LineChart data={trend} color="#0972D3" /> : <ChartSkeleton />}
        </Card>
        <Card title="By severity" className="col-span-12 lg:col-span-4">
          <div className="flex items-center gap-4">
            {ready ? <DonutChart data={severityDonut} centerLabel="140" /> : <div className="size-44 rounded-full bg-[var(--aws-border)] animate-pulse" />}
            <ul className="flex-1 text-xs space-y-1.5">
              {severityDonut.map((s) => (
                <li key={s.label} className="flex items-center gap-2">
                  <span className="size-2.5 rounded-sm" style={{ backgroundColor: s.color }} />
                  <span className="text-[var(--aws-navy)] font-medium flex-1">{s.label}</span>
                  <span className="text-[var(--aws-text-muted)]">{s.value}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>

        <Card title="Findings by scan type" className="col-span-12 lg:col-span-8">
          {ready ? <BarChart data={findingsByType} color="#FF9900" /> : <ChartSkeleton />}
        </Card>
        <Card title="Recent activity" className="col-span-12 lg:col-span-4">
          <ul className="text-sm divide-y divide-[var(--aws-border)]">
            {[
              ["02:14 UTC", "SAST scan completed for sentinel-api"],
              ["01:52 UTC", "Incident SEC-1284 acknowledged by S. Gregory"],
              ["00:31 UTC", "ISO 27001 control A.12.6.1 reviewed"],
              ["Yesterday", "New IaC policy deployed to prod cluster"],
              ["Yesterday", "Compliance evidence uploaded by D. Fegans"],
            ].map(([t, e]) => (
              <li key={e} className="py-2 flex items-center gap-3">
                <span className="text-[11px] text-[var(--aws-text-muted)] w-20 shrink-0">{t}</span>
                <span className="text-[var(--aws-navy)]">{e}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}

function Kpi({ title, value, delta, up, icon, color }: { title: string; value: string; delta: string; up: boolean; icon: React.ReactNode; color: string }) {
  return (
    <div className="col-span-12 sm:col-span-6 lg:col-span-3 bg-white border border-[var(--aws-border)] rounded p-4">
      <div className="flex items-start justify-between">
        <div className="text-xs text-[var(--aws-text-muted)] uppercase tracking-wider">{title}</div>
        <span className="size-7 rounded flex items-center justify-center" style={{ backgroundColor: `${color}1A`, color }}>{icon}</span>
      </div>
      <div className="text-2xl font-semibold text-[var(--aws-navy)] mt-1">{value}</div>
      <div className={`text-xs mt-1 inline-flex items-center gap-1 ${up ? "text-[var(--aws-success)]" : "text-[var(--aws-danger)]"}`}>
        {up ? <TrendingUp className="size-3" /> : <TrendingDown className="size-3" />} {delta} vs last period
      </div>
    </div>
  );
}
function Card({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white border border-[var(--aws-border)] rounded ${className}`}>
      <div className="px-4 py-3 border-b border-[var(--aws-border)] text-sm font-semibold text-[var(--aws-navy)]">{title}</div>
      <div className="p-4">{children}</div>
    </div>
  );
}
function ChartSkeleton() { return <div className="h-[220px] w-full bg-[var(--aws-border)]/60 rounded animate-pulse" />; }
```

***

## 25. `src/pages/security.tsx`

```tsx
import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { SeverityBadge } from "@/components/common/SeverityBadge";
import { Filter, RefreshCw, Plus, Search, ShieldAlert, Eye, ChevronDown } from "lucide-react";

const tabs = ["Incidents", "Vulnerabilities", "Threat Feed", "Scan Results"] as const;

const incidents = [
  { id: "SEC-1284", title: "Suspicious admin login from new geo", severity: "Critical", status: "Open", assignee: "S. Gregory", age: "12m" },
  { id: "SEC-1281", title: "Container image with CVE-2024-3094 in production", severity: "High", status: "Investigating", assignee: "D. Fegans", age: "3h" },
  { id: "SEC-1278", title: "Misconfigured S3 bucket exposure", severity: "High", status: "Open", assignee: "Unassigned", age: "6h" },
  { id: "SEC-1271", title: "Brute-force attempts against /auth endpoint", severity: "Medium", status: "Mitigated", assignee: "T. Atanda", age: "1d" },
  { id: "SEC-1265", title: "Outdated TLS configuration on edge.example.com", severity: "Low", status: "Resolved", assignee: "S. Elesho", age: "2d" },
];

const vulns = [
  { id: "CVE-2024-3094", title: "XZ Utils backdoor", severity: "Critical", asset: "build-runner-prod", patched: false },
  { id: "CVE-2024-21413", title: "Outlook RCE via crafted hyperlink", severity: "High", asset: "n/a (policy)", patched: true },
  { id: "CVE-2023-44487", title: "HTTP/2 Rapid Reset", severity: "High", asset: "api-gateway-prod", patched: true },
  { id: "CVE-2023-38545", title: "curl SOCKS5 heap buffer overflow", severity: "Medium", asset: "base-image:1.42", patched: false },
];

const feed = [
  { time: "12 min ago", source: "CISA KEV", text: "New entry: CVE-2024-3094 added to Known Exploited Vulnerabilities catalog." },
  { time: "2 h ago", source: "MITRE ATT&CK", text: "Updated technique T1098.001 with new sub-techniques for cloud accounts." },
  { time: "Yesterday", source: "GitHub Advisory", text: "GHSA-9w8q-6q3v: prototype pollution in popular templating library." },
];

const scans = [
  { id: "RUN-9831", repo: "sentinel-api", type: "SAST", findings: 12, status: "Completed", duration: "3m 41s" },
  { id: "RUN-9829", repo: "sentinel-web", type: "SCA", findings: 27, status: "Completed", duration: "1m 12s" },
  { id: "RUN-9826", repo: "sentinel-iac", type: "IaC", findings: 4, status: "Completed", duration: "48s" },
  { id: "RUN-9818", repo: "sentinel-runner", type: "Container", findings: 9, status: "Failed", duration: "—" },
];

export default function SecurityPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Incidents");
  const [query, setQuery] = useState("");
  return (
    <div>
      <PageHeader
        title="Security Monitoring"
        description="Centralized view of incidents, vulnerabilities and threat intelligence across your fleet."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Security" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Refreshing…")}><RefreshCw className="size-3.5" />Refresh</AwsButton>
            <AwsButton variant="primary" onClick={() => alert("Creating new incident…")}><Plus className="size-3.5" />New Incident</AwsButton>
          </>
        }
      />

      <div className="bg-white border-b border-[var(--aws-border)] px-6">
        <div className="flex items-center gap-4 text-sm">
          {tabs.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-1 py-3 border-b-2 -mb-px transition-colors ${tab === t
                ? "border-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold"
                : "border-transparent text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6">
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <div className="relative flex-1 min-w-[240px] max-w-xl">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Filter ${tab.toLowerCase()}…`}
              className="w-full bg-white border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
          </div>
          <AwsButton onClick={() => alert("Filters")}><Filter className="size-3.5" />Filters <ChevronDown className="size-3" /></AwsButton>
        </div>

        {tab === "Incidents" && (
          <Table headers={["ID", "Title", "Severity", "Status", "Assignee", "Age", ""]}>
            {incidents.filter((i) => i.title.toLowerCase().includes(query.toLowerCase())).map((i) => (
              <tr key={i.id} className="hover:bg-[var(--aws-surface-alt)]">
                <Td className="text-[var(--aws-info)] font-mono">{i.id}</Td>
                <Td>{i.title}</Td>
                <Td><SeverityBadge level={i.severity as any} /></Td>
                <Td>{i.status}</Td>
                <Td className="text-[var(--aws-text-muted)]">{i.assignee}</Td>
                <Td>{i.age}</Td>
                <Td className="text-right">
                  <button onClick={() => alert(`Opening ${i.id}`)} className="text-[var(--aws-info)] inline-flex items-center gap-1 text-xs"><Eye className="size-3" />View</button>
                </Td>
              </tr>
            ))}
          </Table>
        )}

        {tab === "Vulnerabilities" && (
          <Table headers={["CVE", "Title", "Severity", "Affected Asset", "Patched"]}>
            {vulns.filter((v) => v.title.toLowerCase().includes(query.toLowerCase()) || v.id.toLowerCase().includes(query.toLowerCase())).map((v) => (
              <tr key={v.id} className="hover:bg-[var(--aws-surface-alt)]">
                <Td className="font-mono text-[var(--aws-info)]">{v.id}</Td>
                <Td>{v.title}</Td>
                <Td><SeverityBadge level={v.severity as any} /></Td>
                <Td className="text-[var(--aws-text-muted)]">{v.asset}</Td>
                <Td>{v.patched ? <span className="text-[var(--aws-success)] text-xs font-semibold">Yes</span> : <span className="text-[var(--aws-danger)] text-xs font-semibold">No</span>}</Td>
              </tr>
            ))}
          </Table>
        )}

        {tab === "Threat Feed" && (
          <div className="bg-white border border-[var(--aws-border)] rounded">
            {feed.map((f) => (
              <div key={f.text} className="px-4 py-3 border-b border-[var(--aws-border)] last:border-0 flex items-start gap-3">
                <ShieldAlert className="size-4 text-[var(--aws-danger)] mt-0.5 shrink-0" />
                <div className="flex-1">
                  <div className="text-xs text-[var(--aws-text-muted)]">{f.time} · {f.source}</div>
                  <div className="text-sm text-[var(--aws-navy)] mt-0.5">{f.text}</div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "Scan Results" && (
          <Table headers={["Run", "Repository", "Type", "Findings", "Status", "Duration"]}>
            {scans.filter((s) => s.repo.toLowerCase().includes(query.toLowerCase())).map((s) => (
              <tr key={s.id} className="hover:bg-[var(--aws-surface-alt)]">
                <Td className="font-mono text-[var(--aws-info)]">{s.id}</Td>
                <Td>{s.repo}</Td>
                <Td><span className="text-xs px-2 py-0.5 rounded-sm bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] border border-[var(--aws-blue)]/30 font-semibold">{s.type}</span></Td>
                <Td>{s.findings}</Td>
                <Td className={s.status === "Failed" ? "text-[var(--aws-danger)]" : "text-[var(--aws-success)]"}>{s.status}</Td>
                <Td>{s.duration}</Td>
              </tr>
            ))}
          </Table>
        )}
      </div>
    </div>
  );
}

function Table({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div className="bg-white border border-[var(--aws-border)] rounded overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
          <tr>{headers.map((h) => <th key={h} className="text-left font-semibold px-4 py-2.5">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-[var(--aws-border)]">{children}</tbody>
      </table>
    </div>
  );
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-4 py-2.5 align-middle ${className}`}>{children}</td>;
}
```

***

## 26. `src/pages/compliance.tsx`

```tsx
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { ClipboardCheck, Download, Plus, ShieldCheck, Award, Lock, FileText, Shield } from "lucide-react";

const frameworks = [
  { name: "SOC 2 Type II",   coverage: 96, status: "Audit-ready", icon: <Lock className="size-5" />, color: "#1D8102" },
  { name: "ISO 27001",       coverage: 94, status: "On track",    icon: <Award className="size-5" />, color: "#0972D3" },
  { name: "GDPR",            coverage: 98, status: "Compliant",   icon: <FileText className="size-5" />, color: "#1D8102" },
  { name: "HIPAA",           coverage: 89, status: "BAA Ready",   icon: <Shield className="size-5" />, color: "#B7791F" },
  { name: "PCI DSS 4.0",     coverage: 82, status: "Gap analysis",icon: <ShieldCheck className="size-5" />, color: "#B7791F" },
  { name: "NIST 800-53",     coverage: 91, status: "On track",    icon: <ShieldCheck className="size-5" />, color: "#0972D3" },
  { name: "CIS Benchmarks",  coverage: 97, status: "Compliant",   icon: <Award className="size-5" />, color: "#1D8102" },
  { name: "FedRAMP Moderate",coverage: 64, status: "In process",  icon: <Shield className="size-5" />, color: "#D13212" },
];

const controls = [
  { code: "A.9.2.1",  desc: "User registration and de-registration", framework: "ISO 27001", evidence: 42, status: "Passing" },
  { code: "CC6.1",    desc: "Logical access controls",               framework: "SOC 2",     evidence: 38, status: "Passing" },
  { code: "164.312(a)(1)", desc: "Access control standard",          framework: "HIPAA",     evidence: 22, status: "Passing" },
  { code: "8.3",      desc: "Multi-factor authentication",           framework: "PCI DSS",   evidence: 14, status: "Gap" },
  { code: "AC-17",    desc: "Remote access policies",                framework: "NIST",      evidence: 19, status: "Passing" },
];

export default function CompliancePage() {
  return (
    <div>
      <PageHeader
        title="Compliance"
        description="Continuous mapping of controls, automatic evidence collection, and audit-ready reports across major frameworks."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Compliance" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Generating audit report…")}><Download className="size-3.5" />Export</AwsButton>
            <AwsButton variant="primary" onClick={() => alert("Adding a new framework…")}><Plus className="size-3.5" />Add framework</AwsButton>
          </>
        }
      />

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {frameworks.map((f) => (
            <div key={f.name} className="bg-white border border-[var(--aws-border)] rounded p-4">
              <div className="flex items-center gap-2 text-[var(--aws-navy)]">
                <span className="size-8 rounded flex items-center justify-center" style={{ backgroundColor: `${f.color}1A`, color: f.color }}>{f.icon}</span>
                <div className="font-semibold text-sm flex-1">{f.name}</div>
              </div>
              <div className="text-xs text-[var(--aws-text-muted)] mt-2">{f.status}</div>
              <div className="mt-2">
                <div className="h-2 rounded bg-[var(--aws-border)] overflow-hidden">
                  <div className="h-full rounded" style={{ width: `${f.coverage}%`, backgroundColor: f.color }} />
                </div>
                <div className="text-xs mt-1 flex justify-between">
                  <span className="text-[var(--aws-text-muted)]">Coverage</span>
                  <span className="font-semibold text-[var(--aws-navy)]">{f.coverage}%</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white border border-[var(--aws-border)] rounded">
          <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]">
            <ClipboardCheck className="size-4" /> Controls
          </div>
          <table className="w-full text-sm">
            <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
              <tr>
                <th className="text-left px-4 py-2.5 font-semibold">Code</th>
                <th className="text-left px-4 py-2.5 font-semibold">Description</th>
                <th className="text-left px-4 py-2.5 font-semibold">Framework</th>
                <th className="text-left px-4 py-2.5 font-semibold">Evidence</th>
                <th className="text-left px-4 py-2.5 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--aws-border)]">
              {controls.map((c) => (
                <tr key={c.code} className="hover:bg-[var(--aws-surface-alt)]">
                  <td className="px-4 py-2.5 font-mono text-[var(--aws-info)]">{c.code}</td>
                  <td className="px-4 py-2.5">{c.desc}</td>
                  <td className="px-4 py-2.5">{c.framework}</td>
                  <td className="px-4 py-2.5">{c.evidence} items</td>
                  <td className="px-4 py-2.5">
                    {c.status === "Passing"
                      ? <span className="text-[var(--aws-success)] font-semibold text-xs">● Passing</span>
                      : <span className="text-[var(--aws-warning)] font-semibold text-xs">● Gap</span>}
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
```

***

## 27. `src/pages/analysis.tsx`

```tsx
import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { SeverityBadge } from "@/components/common/SeverityBadge";
import { Code2, Play, Filter, GitBranch } from "lucide-react";

const findings = [
  { rule: "SQLi via tainted user input", severity: "Critical", file: "src/api/orders.ts:184", scanner: "SAST", repo: "sentinel-api" },
  { rule: "Outdated dependency: lodash@4.17.4 (CVE-2019-10744)", severity: "High", file: "package.json", scanner: "SCA", repo: "sentinel-web" },
  { rule: "Public S3 bucket policy", severity: "High", file: "iac/buckets.tf:42", scanner: "IaC", repo: "sentinel-iac" },
  { rule: "Container runs as root", severity: "Medium", file: "Dockerfile:12", scanner: "Container", repo: "sentinel-runner" },
  { rule: "Hardcoded secret in source", severity: "Critical", file: "src/config/db.ts:9", scanner: "Secrets", repo: "sentinel-api" },
  { rule: "Reflected XSS in search params", severity: "Medium", file: "src/web/search.tsx:73", scanner: "DAST", repo: "sentinel-web" },
];

export default function AnalysisPage() {
  const [scanner, setScanner] = useState<string>("All");
  const filtered = findings.filter((f) => scanner === "All" || f.scanner === scanner);
  const scanners = ["All", "SAST", "DAST", "SCA", "IaC", "Container", "Secrets"];
  return (
    <div>
      <PageHeader
        title="Code Analysis"
        description="Application security and quality findings from SAST, DAST, SCA, IaC, container and secret scans."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Code Analysis" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Choose repository to scan")}><GitBranch className="size-3.5" />Repositories</AwsButton>
            <AwsButton variant="primary" onClick={() => alert("Starting new scan…")}><Play className="size-3.5" />Run new scan</AwsButton>
          </>
        }
      />
      <div className="p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 text-sm text-[var(--aws-text-muted)] mr-2"><Filter className="size-3.5" />Scanner:</div>
          {scanners.map((s) => (
            <button key={s} onClick={() => setScanner(s)}
              className={`text-xs px-2.5 py-1 rounded-sm border ${scanner === s
                ? "bg-[var(--aws-navy)] text-white border-[var(--aws-navy)]"
                : "bg-white text-[var(--aws-navy)] border-[var(--aws-border)] hover:bg-[var(--aws-surface-alt)]"}`}>{s}</button>
          ))}
        </div>
        <div className="bg-white border border-[var(--aws-border)] rounded">
          <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]">
            <Code2 className="size-4" /> Findings ({filtered.length})
          </div>
          <table className="w-full text-sm">
            <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
              <tr>
                <th className="text-left px-4 py-2.5 font-semibold">Rule</th>
                <th className="text-left px-4 py-2.5 font-semibold">Severity</th>
                <th className="text-left px-4 py-2.5 font-semibold">Location</th>
                <th className="text-left px-4 py-2.5 font-semibold">Scanner</th>
                <th className="text-left px-4 py-2.5 font-semibold">Repository</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--aws-border)]">
              {filtered.map((f, i) => (
                <tr key={i} className="hover:bg-[var(--aws-surface-alt)]">
                  <td className="px-4 py-2.5">{f.rule}</td>
                  <td className="px-4 py-2.5"><SeverityBadge level={f.severity as any} /></td>
                  <td className="px-4 py-2.5 font-mono text-xs text-[var(--aws-info)]">{f.file}</td>
                  <td className="px-4 py-2.5">{f.scanner}</td>
                  <td className="px-4 py-2.5 text-[var(--aws-text-muted)]">{f.repo}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
```

***

## 28. `src/pages/infrastructure.tsx`

```tsx
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { Cloud, Server, Database, Globe, Plus } from "lucide-react";

const assets = [
  { icon: <Server className="size-5" />,   name: "api-gateway-prod",  type: "EKS Cluster", region: "us-west-2", status: "Healthy" },
  { icon: <Server className="size-5" />,   name: "build-runner-prod", type: "EC2 ASG",     region: "us-west-2", status: "Healthy" },
  { icon: <Database className="size-5" />, name: "sentinel-pg-prod",  type: "RDS Postgres",region: "us-west-2", status: "Degraded" },
  { icon: <Database className="size-5" />, name: "sentinel-redis",    type: "ElastiCache", region: "us-west-2", status: "Healthy" },
  { icon: <Globe className="size-5" />,    name: "edge-cdn",          type: "CloudFront",  region: "global",    status: "Healthy" },
];

export default function InfrastructurePage() {
  return (
    <div>
      <PageHeader
        title="Infrastructure"
        description="Asset inventory across cloud accounts, regions and Kubernetes clusters."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Infrastructure" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Connecting cloud account…")}><Cloud className="size-3.5" />Connect account</AwsButton>
            <AwsButton variant="primary" onClick={() => alert("Adding asset…")}><Plus className="size-3.5" />Add asset</AwsButton>
          </>
        }
      />
      <div className="p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {assets.map((a) => (
          <div key={a.name} className="bg-white border border-[var(--aws-border)] rounded p-4">
            <div className="flex items-center gap-3">
              <span className="size-9 rounded bg-[var(--aws-navy)] text-white flex items-center justify-center">{a.icon}</span>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-sm text-[var(--aws-navy)] truncate">{a.name}</div>
                <div className="text-xs text-[var(--aws-text-muted)]">{a.type} · {a.region}</div>
              </div>
              <span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${a.status === "Healthy" ? "text-[var(--aws-success)] bg-[var(--aws-success)]/10" : "text-[var(--aws-warning)] bg-[var(--aws-warning)]/10"}`}>{a.status}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
```

***

## 29. `src/pages/reports.tsx`

```tsx
import { useEffect, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { Download, BarChart3 } from "lucide-react";
import LineChart from "@/components/charts/LineChart";
import BarChart from "@/components/charts/BarChart";

const monthly = Array.from({ length: 12 }, (_, i) => ({
  x: ["J","F","M","A","M","J","J","A","S","O","N","D"][i],
  y: 80 + Math.round(Math.cos(i / 2) * 20 + i * 1.7),
}));
const byTeam = [
  { x: "Platform", y: 41 }, { x: "AppSec", y: 28 }, { x: "Data", y: 19 },
  { x: "Web", y: 33 }, { x: "Mobile", y: 12 }, { x: "Infra", y: 24 },
];

export default function ReportsPage() {
  const [ready, setReady] = useState(false);
  useEffect(() => { const id = requestAnimationFrame(() => setReady(true)); return () => cancelAnimationFrame(id); }, []);

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        description="Trends, executive summaries and audit-ready reports."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Reports" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Generating PDF…")}><Download className="size-3.5" />Export PDF</AwsButton>
            <AwsButton variant="primary" onClick={() => alert("Generating exec summary…")}><BarChart3 className="size-3.5" />Executive summary</AwsButton>
          </>
        }
      />
      <div className="p-6 grid grid-cols-12 gap-4">
        <Card title="Monthly findings (auto-resolved + manual)" className="col-span-12 lg:col-span-7">
          {ready ? <LineChart data={monthly} color="#1D8102" /> : <Skel />}
        </Card>
        <Card title="By team" className="col-span-12 lg:col-span-5">
          {ready ? <BarChart data={byTeam} color="#0972D3" /> : <Skel />}
        </Card>
        <Card title="Quarterly compliance attestation" className="col-span-12">
          <p className="text-sm text-[var(--aws-text-muted)]">Latest report: <strong className="text-[var(--aws-navy)]">Q2-2026</strong> · 142 controls evaluated · 137 passing · 5 with documented exceptions.</p>
          <ul className="text-sm mt-3 space-y-1.5 list-disc pl-5 text-[var(--aws-navy)]">
            <li>SOC 2 Type II evidence package — refreshed June 24</li>
            <li>ISO 27001 internal audit — completed June 18</li>
            <li>HIPAA security risk assessment — scheduled July 15</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
function Card({ title, children, className }: { title: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-white border border-[var(--aws-border)] rounded ${className}`}>
      <div className="px-4 py-3 border-b border-[var(--aws-border)] text-sm font-semibold text-[var(--aws-navy)]">{title}</div>
      <div className="p-4">{children}</div>
    </div>
  );
}
function Skel() { return <div className="h-[220px] w-full bg-[var(--aws-border)]/60 rounded animate-pulse" />; }
```

***

## 30. `src/pages/billing.tsx`

```tsx
import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import {
  CreditCard, Download, Building2, Check, Star, AlertCircle, ArrowRight,
  ChevronDown, Receipt, PlusCircle, Trash2, Pencil,
} from "lucide-react";

const tenants = [
  { id: "t-prod",    name: "Ascendion — Production",  plan: "Enterprise", seats: 412, status: "Active",   region: "us-west-2" },
  { id: "t-stg",     name: "Ascendion — Staging",     plan: "Business",   seats: 86,  status: "Active",   region: "us-west-2" },
  { id: "t-sandbox", name: "Ascendion — Sandbox",     plan: "Developer",  seats: 12,  status: "Trial",    region: "us-east-1" },
  { id: "t-eu",     name: "Ascendion — EU Tenant",   plan: "Enterprise", seats: 178, status: "Active",   region: "eu-west-1" },
];

const plans = [
  { id: "developer",  name: "Developer",  price: 0,    cadence: "free forever",
    blurb: "Get hands-on with up to 5 users and 1 project.",
    features: ["Up to 5 users", "1 project", "Community support", "7-day log retention"],
    color: "#5F6B7A", current: false },
  { id: "business",   name: "Business",   price: 1490, cadence: "/month",
    blurb: "For growing teams. SOC 2 + audit logs + integrations.",
    features: ["Up to 200 users", "25 projects", "SOC 2 reporting", "30-day log retention", "8×5 support"],
    color: "#0972D3", current: false },
  { id: "enterprise", name: "Enterprise", price: 5990, cadence: "/month",
    blurb: "Multi-region, unlimited scale, dedicated SRE.",
    features: ["Unlimited users", "Unlimited projects", "All compliance frameworks", "365-day log retention", "24/7 priority support", "Private cloud / VPC"],
    color: "#FF9900", current: true },
];

const usage = [
  { label: "Code scans (this month)",        used: 84_120, limit: 200_000, unit: "scans" },
  { label: "Container images scanned",       used: 12_480, limit: 25_000,  unit: "images" },
  { label: "Log retention",                  used: 318,    limit: 365,     unit: "days" },
  { label: "Active seats",                   used: 412,    limit: 999,     unit: "users" },
];

const invoices = [
  { id: "INV-2026-0006", date: "Jun 1, 2026",  amount: "$5,990.00", status: "Paid" },
  { id: "INV-2026-0005", date: "May 1, 2026",  amount: "$5,990.00", status: "Paid" },
  { id: "INV-2026-0004", date: "Apr 1, 2026",  amount: "$5,990.00", status: "Paid" },
  { id: "INV-2026-0003", date: "Mar 1, 2026",  amount: "$5,690.00", status: "Paid" },
  { id: "INV-2026-0002", date: "Feb 1, 2026",  amount: "$5,690.00", status: "Paid" },
  { id: "INV-2026-0001", date: "Jan 1, 2026",  amount: "$5,690.00", status: "Paid" },
];

const cards = [
  { id: "pm-1", brand: "Visa",       last4: "4242", exp: "08/28", default: true  },
  { id: "pm-2", brand: "Mastercard", last4: "5555", exp: "11/27", default: false },
];

const tabs = ["Subscription", "Usage", "Invoices", "Payment methods", "Billing details"] as const;

export default function BillingPage() {
  const [tenant, setTenant] = useState(tenants[0]);
  const [tab, setTab] = useState<(typeof tabs)[number]>("Subscription");
  const [tenantPickerOpen, setTenantPickerOpen] = useState(false);

  return (
    <div>
      <PageHeader
        title="Billing & Plans"
        description="Subscriptions, usage, invoices and payment methods scoped per tenant."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Billing" }]}
        actions={
          <div className="flex items-center gap-2">
            <div className="relative">
              <button onClick={() => setTenantPickerOpen((o) => !o)}
                className="inline-flex items-center gap-2 bg-white border border-[var(--input)] rounded text-sm px-3 py-1.5 hover:bg-[var(--aws-surface-alt)]">
                <Building2 className="size-3.5 text-[var(--aws-text-muted)]" />
                <span className="font-semibold text-[var(--aws-navy)]">{tenant.name}</span>
                <span className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">{tenant.region}</span>
                <ChevronDown className="size-3" />
              </button>
              {tenantPickerOpen && (
                <div className="absolute right-0 mt-1 w-80 bg-white border border-[var(--aws-border)] rounded shadow-lg z-30">
                  <div className="px-3 py-2 text-[11px] uppercase tracking-wider text-[var(--aws-text-muted)] border-b border-[var(--aws-border)]">Tenants</div>
                  {tenants.map((t) => (
                    <button key={t.id} onClick={() => { setTenant(t); setTenantPickerOpen(false); }}
                      className={`w-full text-left px-3 py-2 hover:bg-[var(--aws-surface-alt)] flex items-center gap-2 ${t.id === tenant.id ? "bg-[var(--aws-surface-alt)]" : ""}`}>
                      <Building2 className="size-3.5 text-[var(--aws-text-muted)]" />
                      <div className="flex-1 min-w-0">
                        <div className="text-sm text-[var(--aws-navy)] truncate">{t.name}</div>
                        <div className="text-[10px] text-[var(--aws-text-muted)]">{t.plan} · {t.seats} seats · {t.region}</div>
                      </div>
                      {t.id === tenant.id && <Check className="size-3.5 text-[var(--aws-success)]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <AwsButton variant="primary" onClick={() => alert("Opening billing portal…")}><CreditCard className="size-3.5" />Manage payment</AwsButton>
          </div>
        }
      />

      <div className="bg-white border-b border-[var(--aws-border)] px-6">
        <div className="flex items-center gap-4 text-sm overflow-x-auto">
          {tabs.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-1 py-3 border-b-2 -mb-px transition-colors whitespace-nowrap ${tab === t
                ? "border-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold"
                : "border-transparent text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 space-y-6">
        {tab === "Subscription" && (
          <>
            <div className="bg-white border border-[var(--aws-border)] rounded p-5 flex flex-wrap gap-4 items-center">
              <div className="flex-1 min-w-[220px]">
                <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">Current plan</div>
                <div className="text-xl font-semibold text-[var(--aws-navy)] flex items-center gap-2">
                  Enterprise <Star className="size-4 text-[var(--aws-orange)] fill-[var(--aws-orange)]" />
                </div>
                <div className="text-xs text-[var(--aws-text-muted)] mt-1">Tenant: <strong className="text-[var(--aws-navy)]">{tenant.name}</strong> · {tenant.seats} seats</div>
              </div>
              <div className="flex-1 min-w-[180px]">
                <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">Next invoice</div>
                <div className="text-xl font-semibold text-[var(--aws-navy)]">$5,990.00</div>
                <div className="text-xs text-[var(--aws-text-muted)] mt-1">Due Jul 1, 2026</div>
              </div>
              <div className="flex-1 min-w-[180px]">
                <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">Billing cycle</div>
                <div className="text-xl font-semibold text-[var(--aws-navy)]">Monthly</div>
                <div className="text-xs text-[var(--aws-text-muted)] mt-1">Auto-renews</div>
              </div>
              <div className="flex gap-2">
                <AwsButton onClick={() => alert("Switching billing cycle…")}>Switch to annual (save 15%)</AwsButton>
                <AwsButton variant="link" onClick={() => alert("Cancelling…")}>Cancel plan</AwsButton>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {plans.map((p) => (
                <div key={p.id}
                  className={`bg-white rounded border ${p.current ? "border-[var(--aws-orange)] ring-2 ring-[var(--aws-orange)]/20" : "border-[var(--aws-border)]"} p-5 flex flex-col`}>
                  <div className="flex items-center gap-2">
                    <span className="size-8 rounded flex items-center justify-center" style={{ backgroundColor: `${p.color}1A`, color: p.color }}>
                      <Star className="size-4" />
                    </span>
                    <h3 className="font-semibold text-[var(--aws-navy)]">{p.name}</h3>
                    {p.current && <span className="ml-auto text-[10px] uppercase tracking-wider font-bold text-[var(--aws-orange)]">Current</span>}
                  </div>
                  <div className="mt-3">
                    <span className="text-3xl font-semibold text-[var(--aws-navy)]">${p.price.toLocaleString()}</span>
                    <span className="text-xs text-[var(--aws-text-muted)] ml-1">{p.cadence}</span>
                  </div>
                  <p className="text-xs text-[var(--aws-text-muted)] mt-2 min-h-[32px]">{p.blurb}</p>
                  <ul className="text-sm text-[var(--aws-navy)] mt-3 space-y-1.5 flex-1">
                    {p.features.map((f) => (
                      <li key={f} className="flex items-start gap-2"><Check className="size-3.5 text-[var(--aws-success)] mt-0.5 shrink-0" /><span>{f}</span></li>
                    ))}
                  </ul>
                  <button onClick={() => alert(`Selecting plan: ${p.name}`)}
                    className={`mt-4 w-full inline-flex items-center justify-center gap-1 text-sm font-semibold rounded px-3 py-2 ${p.current
                      ? "bg-[var(--aws-surface-alt)] text-[var(--aws-text-muted)] cursor-default"
                      : "bg-[var(--aws-orange)] text-[var(--aws-navy)] hover:bg-[var(--aws-orange-hover)]"}`}>
                    {p.current ? "Current plan" : <>Choose {p.name} <ArrowRight className="size-3.5" /></>}
                  </button>
                </div>
              ))}
            </div>

            <div className="bg-white border border-[var(--aws-border)] rounded">
              <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]">
                <Building2 className="size-4" /> Tenants
              </div>
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">Tenant</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Plan</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Seats</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Region</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {tenants.map((t) => (
                    <tr key={t.id} className="hover:bg-[var(--aws-surface-alt)]">
                      <td className="px-4 py-2.5 text-[var(--aws-navy)] font-semibold">{t.name}</td>
                      <td className="px-4 py-2.5">{t.plan}</td>
                      <td className="px-4 py-2.5">{t.seats}</td>
                      <td className="px-4 py-2.5 font-mono text-xs">{t.region}</td>
                      <td className="px-4 py-2.5">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${t.status === "Active" ? "text-[var(--aws-success)] bg-[var(--aws-success)]/10" : "text-[var(--aws-warning)] bg-[var(--aws-warning)]/10"}`}>{t.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "Usage" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {usage.map((u) => {
              const pct = Math.round((u.used / u.limit) * 100);
              const color = pct > 85 ? "var(--aws-danger)" : pct > 65 ? "var(--aws-warning)" : "var(--aws-success)";
              return (
                <div key={u.label} className="bg-white border border-[var(--aws-border)] rounded p-4">
                  <div className="flex items-baseline justify-between">
                    <div className="text-sm text-[var(--aws-navy)] font-semibold">{u.label}</div>
                    <div className="text-xs text-[var(--aws-text-muted)]">{u.used.toLocaleString()} / {u.limit.toLocaleString()} {u.unit}</div>
                  </div>
                  <div className="h-2 bg-[var(--aws-border)] rounded mt-2 overflow-hidden">
                    <div className="h-full" style={{ width: `${pct}%`, backgroundColor: color }} />
                  </div>
                  <div className="text-[11px] text-[var(--aws-text-muted)] mt-1">{pct}% used</div>
                </div>
              );
            })}
            <div className="bg-[var(--aws-warning)]/10 border border-[var(--aws-warning)]/30 rounded p-4 flex items-start gap-3 md:col-span-2">
              <AlertCircle className="size-4 text-[var(--aws-warning)] mt-0.5" />
              <div className="text-sm text-[var(--aws-navy)]">
                Overage policy: when a meter exceeds the limit, additional usage is billed at the on-demand rate (see Settings → Billing).
              </div>
            </div>
          </div>
        )}

        {tab === "Invoices" && (
          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]">
              <Receipt className="size-4" /> Invoice history
            </div>
            <table className="w-full text-sm">
              <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-semibold">Invoice</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Date</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Amount</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Status</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--aws-border)]">
                {invoices.map((i) => (
                  <tr key={i.id} className="hover:bg-[var(--aws-surface-alt)]">
                    <td className="px-4 py-2.5 font-mono text-[var(--aws-info)]">{i.id}</td>
                    <td className="px-4 py-2.5">{i.date}</td>
                    <td className="px-4 py-2.5">{i.amount}</td>
                    <td className="px-4 py-2.5"><span className="text-xs font-semibold text-[var(--aws-success)] bg-[var(--aws-success)]/10 px-2 py-0.5 rounded-sm">{i.status}</span></td>
                    <td className="px-4 py-2.5 text-right">
                      <button onClick={() => alert(`Downloading ${i.id}.pdf`)} className="text-[var(--aws-info)] inline-flex items-center gap-1 text-xs"><Download className="size-3" />PDF</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "Payment methods" && (
          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]"><CreditCard className="size-4" /> Cards on file</div>
              <AwsButton variant="primary" onClick={() => alert("Adding new card")}>
                <PlusCircle className="size-3.5" /> Add card
              </AwsButton>
            </div>
            <ul className="divide-y divide-[var(--aws-border)]">
              {cards.map((c) => (
                <li key={c.id} className="px-4 py-3 flex items-center gap-3">
                  <div className="size-10 bg-[var(--aws-navy)] text-white rounded flex items-center justify-center text-xs font-semibold">{c.brand.slice(0, 2)}</div>
                  <div className="flex-1">
                    <div className="text-sm text-[var(--aws-navy)] font-semibold">{c.brand} ending in {c.last4}</div>
                    <div className="text-xs text-[var(--aws-text-muted)]">Expires {c.exp}</div>
                  </div>
                  {c.default && <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--aws-orange)] bg-[var(--aws-orange)]/10 px-2 py-0.5 rounded-sm">Default</span>}
                  <button onClick={() => alert(`Editing ${c.brand} ${c.last4}`)} className="text-[var(--aws-info)] text-xs inline-flex items-center gap-1"><Pencil className="size-3" />Edit</button>
                  <button onClick={() => alert(`Removing ${c.brand} ${c.last4}`)} className="text-[var(--aws-danger)] text-xs inline-flex items-center gap-1"><Trash2 className="size-3" />Remove</button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {tab === "Billing details" && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-[var(--aws-border)] rounded p-5">
              <div className="text-sm font-semibold text-[var(--aws-navy)] mb-3">Billing entity</div>
              <Field label="Company name" value="Ascendion Inc." />
              <Field label="Tax ID / VAT" value="US-99-1234567" />
              <Field label="Billing address" value={"125 Park Ave, 25th Floor\nNew York, NY 10017\nUnited States"} />
              <Field label="Billing email" value="billing@ascendion.com" />
              <AwsButton onClick={() => alert("Updating billing details…")} className="mt-2">Edit details</AwsButton>
            </div>
            <div className="bg-white border border-[var(--aws-border)] rounded p-5">
              <div className="text-sm font-semibold text-[var(--aws-navy)] mb-3">Preferences</div>
              <Field label="Currency" value="USD ($)" />
              <Field label="Invoice delivery" value="Email + PDF download" />
              <Field label="PO number on invoices" value="ACS-PO-2026-04" />
              <Field label="Tax exempt" value="No" />
              <AwsButton onClick={() => alert("Updating preferences…")} className="mt-2">Edit preferences</AwsButton>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="grid grid-cols-3 gap-2 py-1.5 text-sm">
      <div className="text-xs text-[var(--aws-text-muted)] uppercase tracking-wider col-span-1 self-center">{label}</div>
      <div className="col-span-2 whitespace-pre-line text-[var(--aws-navy)]">{value}</div>
    </div>
  );
}
```

***

## 31. `src/pages/users.tsx`

```tsx
import { useMemo, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import {
  Users, UserPlus, Search, MoreHorizontal, Shield, Building2,
  X, Check, Mail, Send, ChevronDown,
} from "lucide-react";

type Role = "Owner" | "Admin" | "Security Lead" | "Compliance Lead" | "Developer" | "Auditor" | "Viewer";

const directory: { id: string; name: string; email: string; role: Role; group: string; tenant: string; status: "Active"|"Suspended"|"Pending"; lastSeen: string }[] = [
  { id: "u-1",  name: "Emmanuel Morrison", email: "emorrison@ascendion.com", role: "Owner",          group: "Platform",   tenant: "Ascendion — Production", status: "Active",  lastSeen: "just now" },
  { id: "u-2",  name: "Steven Gregory",     email: "sgregory@ascendion.com", role: "Admin",          group: "AppSec",     tenant: "Ascendion — Production", status: "Active",  lastSeen: "2 min ago" },
  { id: "u-3",  name: "Denarius E Fegans",  email: "dfegans@ascendion.com",  role: "Security Lead",  group: "AppSec",     tenant: "Ascendion — Production", status: "Active",  lastSeen: "12 min ago" },
  { id: "u-4",  name: "Temitope Atanda",    email: "tatanda@ascendion.com",  role: "Compliance Lead",group: "GRC",        tenant: "Ascendion — Production", status: "Active",  lastSeen: "1 h ago" },
  { id: "u-5",  name: "Segun Elesho",       email: "selesho@ascendion.com",  role: "Developer",      group: "Web",        tenant: "Ascendion — Production", status: "Active",  lastSeen: "3 h ago" },
  { id: "u-6",  name: "Abdur Rehman",       email: "alakdawala@ascendion.com",role: "Developer",      group: "Mobile",     tenant: "Ascendion — Staging",    status: "Active",  lastSeen: "yesterday" },
  { id: "u-7",  name: "Tony Brzoskowski",   email: "tbrzo@ascendion.com",    role: "Auditor",        group: "GRC",        tenant: "Ascendion — Production", status: "Active",  lastSeen: "yesterday" },
  { id: "u-8",  name: "Adam Kraft",         email: "akraft@ascendion.com",   role: "Developer",      group: "Platform",   tenant: "Ascendion — Staging",    status: "Active",  lastSeen: "2 days ago" },
  { id: "u-9",  name: "Eric Landry",        email: "elandry@ascendion.com",  role: "Viewer",         group: "Data",       tenant: "Ascendion — Production", status: "Suspended", lastSeen: "1 wk ago" },
  { id: "u-10", name: "Tasneem Wajid",      email: "twajid@ascendion.com",   role: "Developer",      group: "Data",       tenant: "Ascendion — Production", status: "Pending",   lastSeen: "—" },
  { id: "u-11", name: "Joe Zamora",         email: "jzamora@ascendion.com",  role: "Developer",      group: "Infra",      tenant: "Ascendion — Production", status: "Active",  lastSeen: "5 h ago" },
  { id: "u-12", name: "Robert Crane",       email: "rcrane@ascendion.com",   role: "Viewer",         group: "Infra",      tenant: "Ascendion — Sandbox",    status: "Active",  lastSeen: "3 days ago" },
];

const rolesMatrix: Record<Role, { description: string; perms: Record<string, boolean> }> = {
  Owner:            { description: "Full control across all tenants. Cannot be removed by another role.", perms: { read: true,  write: true,  manageUsers: true,  manageBilling: true,  manageTenants: true,  managePolicies: true,  impersonate: true } },
  Admin:            { description: "Manage users, settings and integrations within a tenant.",            perms: { read: true,  write: true,  manageUsers: true,  manageBilling: false, manageTenants: false, managePolicies: true,  impersonate: false } },
  "Security Lead":  { description: "Manage incidents, vulnerabilities and policies.",                    perms: { read: true,  write: true,  manageUsers: false, manageBilling: false, manageTenants: false, managePolicies: true,  impersonate: false } },
  "Compliance Lead":{ description: "Manage compliance frameworks, controls and evidence.",                perms: { read: true,  write: true,  manageUsers: false, manageBilling: false, manageTenants: false, managePolicies: false, impersonate: false } },
  Developer:        { description: "Trigger scans, view findings, manage their own repos.",              perms: { read: true,  write: true,  manageUsers: false, manageBilling: false, manageTenants: false, managePolicies: false, impersonate: false } },
  Auditor:          { description: "Read-only access to evidence and audit-relevant data.",               perms: { read: true,  write: false, manageUsers: false, manageBilling: false, manageTenants: false, managePolicies: false, impersonate: false } },
  Viewer:           { description: "Read-only access to dashboards.",                                     perms: { read: true,  write: false, manageUsers: false, manageBilling: false, manageTenants: false, managePolicies: false, impersonate: false } },
};

const groups = [
  { name: "Platform",  members: 18, description: "Platform engineering and core infrastructure." },
  { name: "AppSec",    members: 9,  description: "Application security and code analysis." },
  { name: "GRC",       members: 6,  description: "Governance, risk and compliance." },
  { name: "Web",       members: 14, description: "Web frontend and developer experience." },
  { name: "Mobile",    members: 7,  description: "Mobile applications." },
  { name: "Data",      members: 12, description: "Data platform and analytics." },
  { name: "Infra",     members: 11, description: "Cloud and Kubernetes infrastructure." },
];

const invitations = [
  { email: "anewhire@ascendion.com",  role: "Developer", invited: "2 days ago", status: "Pending" },
  { email: "auditor@partner.io",      role: "Auditor",   invited: "5 days ago", status: "Pending" },
];

const tabs = ["Directory", "Roles & RBAC", "Groups", "Invitations"] as const;

export default function UsersPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Directory");
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState<Role | "All">("All");
  const [statusFilter, setStatusFilter] = useState<"All"|"Active"|"Suspended"|"Pending">("All");
  const [selected, setSelected] = useState<typeof directory[number] | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<Role>("Developer");

  const filtered = useMemo(() => directory.filter((u) => {
    if (roleFilter !== "All" && u.role !== roleFilter) return false;
    if (statusFilter !== "All" && u.status !== statusFilter) return false;
    if (q && !(u.name.toLowerCase().includes(q.toLowerCase()) || u.email.toLowerCase().includes(q.toLowerCase()))) return false;
    return true;
  }), [q, roleFilter, statusFilter]);

  return (
    <div>
      <PageHeader
        title="User Management"
        description="Tenant directory, RBAC roles, groups and invitations."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Users" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Opening SCIM configuration…")}>Configure SCIM</AwsButton>
            <AwsButton variant="primary" onClick={() => setInviteOpen(true)}><UserPlus className="size-3.5" />Invite user</AwsButton>
          </>
        }
      />

      <div className="bg-white border-b border-[var(--aws-border)] px-6">
        <div className="flex items-center gap-4 text-sm overflow-x-auto">
          {tabs.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-1 py-3 border-b-2 -mb-px whitespace-nowrap ${tab === t
                ? "border-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold"
                : "border-transparent text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 space-y-4">
        {tab === "Directory" && (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[240px] max-w-md">
                <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search users…"
                  className="w-full bg-white border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
              </div>
              <Select label="Role" value={roleFilter} onChange={(v) => setRoleFilter(v as any)} options={["All", ...Object.keys(rolesMatrix)] as string[]} />
              <Select label="Status" value={statusFilter} onChange={(v) => setStatusFilter(v as any)} options={["All", "Active", "Suspended", "Pending"]} />
              <span className="text-xs text-[var(--aws-text-muted)] ml-auto">{filtered.length} of {directory.length} users</span>
            </div>

            <div className="bg-white border border-[var(--aws-border)] rounded overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">User</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Role</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Group</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Tenant</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Status</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Last seen</th>
                    <th />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {filtered.map((u) => (
                    <tr key={u.id} className="hover:bg-[var(--aws-surface-alt)] cursor-pointer" onClick={() => setSelected(u)}>
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2">
                          <div className="size-7 rounded-full bg-[var(--aws-navy)] text-white text-[11px] font-semibold flex items-center justify-center">{initials(u.name)}</div>
                          <div className="min-w-0">
                            <div className="text-[var(--aws-navy)] font-semibold truncate">{u.name}</div>
                            <div className="text-xs text-[var(--aws-text-muted)] truncate">{u.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5"><span className="text-xs font-semibold px-2 py-0.5 rounded-sm bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] border border-[var(--aws-blue)]/30">{u.role}</span></td>
                      <td className="px-4 py-2.5">{u.group}</td>
                      <td className="px-4 py-2.5 text-xs">{u.tenant}</td>
                      <td className="px-4 py-2.5">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${u.status === "Active" ? "text-[var(--aws-success)] bg-[var(--aws-success)]/10"
                          : u.status === "Suspended" ? "text-[var(--aws-danger)] bg-[var(--aws-danger)]/10"
                          : "text-[var(--aws-warning)] bg-[var(--aws-warning)]/10"}`}>{u.status}</span>
                      </td>
                      <td className="px-4 py-2.5 text-xs text-[var(--aws-text-muted)]">{u.lastSeen}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button onClick={(e) => { e.stopPropagation(); alert(`Actions for ${u.name}`); }} className="p-1 text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)] rounded hover:bg-[var(--aws-border)]"><MoreHorizontal className="size-4" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "Roles & RBAC" && (
          <div className="space-y-3">
            <div className="bg-white border border-[var(--aws-border)] rounded p-4 text-sm text-[var(--aws-text-muted)]">
              Role-based access control matrix. Each role grants the permissions listed across the system. Owners can create custom roles per tenant.
            </div>
            <div className="bg-white border border-[var(--aws-border)] rounded overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">Role</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Description</th>
                    {["Read", "Write", "Users", "Billing", "Tenants", "Policies", "Impersonate"].map((h) => (<th key={h} className="text-center px-2 py-2.5 font-semibold">{h}</th>))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {(Object.entries(rolesMatrix) as [Role, typeof rolesMatrix[Role]][]).map(([role, info]) => (
                    <tr key={role} className="hover:bg-[var(--aws-surface-alt)]">
                      <td className="px-4 py-2.5 font-semibold text-[var(--aws-navy)] whitespace-nowrap"><Shield className="size-3.5 inline mr-1 text-[var(--aws-blue)]" />{role}</td>
                      <td className="px-4 py-2.5 text-[var(--aws-text-muted)]">{info.description}</td>
                      {["read","write","manageUsers","manageBilling","manageTenants","managePolicies","impersonate"].map((k) => (
                        <td key={k} className="text-center px-2 py-2.5">
                          {info.perms[k] ? <Check className="size-4 inline text-[var(--aws-success)]" /> : <X className="size-4 inline text-[var(--aws-text-muted)]" />}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end">
              <AwsButton onClick={() => alert("Creating custom role…")}>Create custom role</AwsButton>
            </div>
          </div>
        )}

        {tab === "Groups" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {groups.map((g) => (
              <div key={g.name} className="bg-white border border-[var(--aws-border)] rounded p-4">
                <div className="flex items-center gap-2 text-[var(--aws-navy)] font-semibold"><Users className="size-4 text-[var(--aws-blue)]" />{g.name}</div>
                <div className="text-xs text-[var(--aws-text-muted)] mt-1">{g.description}</div>
                <div className="flex items-center justify-between mt-3">
                  <div className="text-xs text-[var(--aws-text-muted)]"><Building2 className="size-3 inline mr-1" />{g.members} members</div>
                  <button onClick={() => alert(`Opening group ${g.name}`)} className="text-xs text-[var(--aws-info)] font-semibold">View</button>
                </div>
              </div>
            ))}
            <div onClick={() => alert("Creating group…")} className="bg-white border-2 border-dashed border-[var(--aws-border)] rounded p-4 flex items-center justify-center text-sm text-[var(--aws-text-muted)] cursor-pointer hover:border-[var(--aws-orange)] hover:text-[var(--aws-orange)]">
              <UserPlus className="size-4 mr-2" /> Create new group
            </div>
          </div>
        )}

        {tab === "Invitations" && (
          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]"><Mail className="size-4" /> Pending invitations</div>
              <AwsButton variant="primary" onClick={() => setInviteOpen(true)}><UserPlus className="size-3.5" />Invite user</AwsButton>
            </div>
            <table className="w-full text-sm">
              <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-semibold">Email</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Role</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Sent</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Status</th>
                  <th className="text-right px-4 py-2.5 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--aws-border)]">
                {invitations.map((i) => (
                  <tr key={i.email} className="hover:bg-[var(--aws-surface-alt)]">
                    <td className="px-4 py-2.5">{i.email}</td>
                    <td className="px-4 py-2.5">{i.role}</td>
                    <td className="px-4 py-2.5 text-[var(--aws-text-muted)]">{i.invited}</td>
                    <td className="px-4 py-2.5"><span className="text-xs font-semibold text-[var(--aws-warning)] bg-[var(--aws-warning)]/10 px-2 py-0.5 rounded-sm">{i.status}</span></td>
                    <td className="px-4 py-2.5 text-right text-xs">
                      <button onClick={() => alert(`Resending ${i.email}`)} className="text-[var(--aws-info)] mr-3 inline-flex items-center gap-1"><Send className="size-3" />Resend</button>
                      <button onClick={() => alert(`Revoking ${i.email}`)} className="text-[var(--aws-danger)] inline-flex items-center gap-1"><X className="size-3" />Revoke</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && <UserDrawer user={selected} onClose={() => setSelected(null)} />}
      {inviteOpen && (
        <InviteDialog
          email={inviteEmail} role={inviteRole}
          onEmail={setInviteEmail} onRole={setInviteRole}
          onClose={() => setInviteOpen(false)}
          onSend={() => { alert(`Invitation sent to ${inviteEmail} as ${inviteRole}`); setInviteOpen(false); setInviteEmail(""); }}
        />
      )}
    </div>
  );
}

function initials(name: string) { return name.split(" ").map((p) => p[0]).slice(0, 2).join(""); }

function Select({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: string[] }) {
  return (
    <label className="text-xs text-[var(--aws-text-muted)] inline-flex items-center gap-1.5">
      {label}:
      <span className="relative">
        <select value={value} onChange={(e) => onChange(e.target.value)} className="appearance-none bg-white border border-[var(--input)] rounded text-sm pl-2 pr-7 py-1 focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] text-[var(--aws-navy)]">
          {options.map((o) => <option key={o} value={o}>{o}</option>)}
        </select>
        <ChevronDown className="size-3 absolute right-1.5 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)] pointer-events-none" />
      </span>
    </label>
  );
}

function UserDrawer({ user, onClose }: { user: typeof directory[number]; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-40 flex">
      <div className="absolute inset-0 bg-black/30" onClick={onClose} />
      <aside className="ml-auto bg-white w-full max-w-md h-full shadow-2xl relative z-10 flex flex-col">
        <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-3">
          <div className="size-9 rounded-full bg-[var(--aws-navy)] text-white text-xs font-semibold flex items-center justify-center">{initials(user.name)}</div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-[var(--aws-navy)] truncate">{user.name}</div>
            <div className="text-xs text-[var(--aws-text-muted)] truncate">{user.email}</div>
          </div>
          <button onClick={onClose} className="p-1 text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)] rounded hover:bg-[var(--aws-border)]"><X className="size-4" /></button>
        </div>
        <div className="p-4 space-y-4 overflow-y-auto">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Role" value={user.role} />
            <Stat label="Status" value={user.status} />
            <Stat label="Group" value={user.group} />
            <Stat label="Tenant" value={user.tenant} />
            <Stat label="Last seen" value={user.lastSeen} />
            <Stat label="User ID" value={user.id} mono />
          </div>
          <div>
            <div className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Effective permissions</div>
            <ul className="text-sm space-y-1 mt-2">
              {Object.entries(rolesMatrix[user.role].perms).map(([k, v]) => (
                <li key={k} className="flex items-center gap-2"><span className={v ? "text-[var(--aws-success)]" : "text-[var(--aws-text-muted)]"}>{v ? <Check className="size-3.5" /> : <X className="size-3.5" />}</span>{k}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="border-t border-[var(--aws-border)] p-3 flex gap-2 justify-end">
          <AwsButton onClick={() => alert(`Resetting password for ${user.name}`)}>Reset password</AwsButton>
          <AwsButton variant="danger" onClick={() => alert(`Suspending ${user.name}`)}>{user.status === "Suspended" ? "Reactivate" : "Suspend"}</AwsButton>
        </div>
      </aside>
    </div>
  );
}
function Stat({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="bg-[var(--aws-surface-alt)] border border-[var(--aws-border)] rounded p-2">
      <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">{label}</div>
      <div className={`text-sm text-[var(--aws-navy)] ${mono ? "font-mono" : "font-semibold"}`}>{value}</div>
    </div>
  );
}

function InviteDialog({ email, role, onEmail, onRole, onClose, onSend }: {
  email: string; role: Role; onEmail: (v: string) => void; onRole: (v: Role) => void; onClose: () => void; onSend: () => void;
}) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="bg-white rounded-lg max-w-md w-full p-5 relative z-10">
        <div className="flex items-center gap-2 mb-3">
          <UserPlus className="size-5 text-[var(--aws-orange)]" />
          <h2 className="text-lg font-semibold text-[var(--aws-navy)]">Invite user</h2>
        </div>
        <p className="text-xs text-[var(--aws-text-muted)] mb-4">The user will receive a magic-link to join the tenant.</p>
        <label className="block mb-3">
          <span className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)]">Email</span>
          <input value={email} onChange={(e) => onEmail(e.target.value)} placeholder="person@company.com"
            className="w-full bg-white border border-[var(--input)] rounded h-9 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] mt-1" />
        </label>
        <label className="block mb-4">
          <span className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)]">Role</span>
          <select value={role} onChange={(e) => onRole(e.target.value as Role)} className="w-full bg-white border border-[var(--input)] rounded h-9 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] mt-1">
            {Object.keys(rolesMatrix).map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
        </label>
        <div className="flex justify-end gap-2">
          <AwsButton onClick={onClose}>Cancel</AwsButton>
          <AwsButton variant="primary" onClick={onSend} disabled={!email}><Send className="size-3.5" />Send invitation</AwsButton>
        </div>
      </div>
    </div>
  );
}
```

***

## 32. `src/pages/policies.tsx`

```tsx
import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { SeverityBadge } from "@/components/common/SeverityBadge";
import {
  Shield, Plus, FileCode2, Layers, Target, Ban, CheckCircle2, AlertTriangle, ChevronDown, Search,
} from "lucide-react";

type Effect = "Deny" | "Audit" | "Append" | "Modify" | "DeployIfNotExists";

const definitions: { id: string; name: string; category: string; effect: Effect; description: string; mode: "All"|"Indexed" }[] = [
  { id: "POL-001", name: "Require MFA on admin login",                category: "Identity",       effect: "Deny",              description: "Reject any admin sign-in attempt without a valid MFA assertion.", mode: "All" },
  { id: "POL-002", name: "Block public S3 buckets",                   category: "Infrastructure", effect: "Deny",              description: "Prevent creation of S3 buckets with public ACLs or bucket policies that grant public access.", mode: "All" },
  { id: "POL-003", name: "Enforce encryption at rest",                category: "Data",           effect: "Deny",              description: "Require AES-256 (or KMS-managed) encryption on all newly created storage resources.", mode: "All" },
  { id: "POL-004", name: "Tag resources with cost-center",            category: "Governance",     effect: "Append",            description: "Append the cost-center tag inherited from the resource group if missing.", mode: "Indexed" },
  { id: "POL-005", name: "Audit containers running as root",          category: "Containers",     effect: "Audit",             description: "Flag pods whose containers run with runAsNonRoot=false.", mode: "All" },
  { id: "POL-006", name: "Deploy log forwarder to new clusters",      category: "Observability",  effect: "DeployIfNotExists", description: "Automatically install the OTel collector and forwarder DaemonSet on new EKS clusters.", mode: "All" },
  { id: "POL-007", name: "Forbid use of deprecated cipher suites",    category: "Network",        effect: "Deny",              description: "Block TLS 1.0 / 1.1 and weak cipher suites at the ingress layer.", mode: "All" },
  { id: "POL-008", name: "Restrict regions to allowed list",          category: "Governance",     effect: "Deny",              description: "Only allow deployments in approved regions (us-west-2, eu-west-1, ap-southeast-1).", mode: "All" },
];

const initiatives = [
  { id: "INI-001", name: "SOC 2 Type II — Security Baseline", policies: 24, compliance: 96, owner: "GRC" },
  { id: "INI-002", name: "ISO 27001 — Access Control",        policies: 18, compliance: 92, owner: "GRC" },
  { id: "INI-003", name: "Cloud Foundation Hardening",        policies: 12, compliance: 88, owner: "Platform" },
  { id: "INI-004", name: "Container & K8s Security",          policies: 16, compliance: 81, owner: "AppSec" },
];

const assignments = [
  { id: "AS-001", scope: "Tenant: Ascendion — Production", initiative: "SOC 2 Type II — Security Baseline", enforcement: "Enforce", compliance: 97, exemptions: 0 },
  { id: "AS-002", scope: "Tenant: Ascendion — Staging",    initiative: "Cloud Foundation Hardening",         enforcement: "Audit",   compliance: 84, exemptions: 2 },
  { id: "AS-003", scope: "Subscription: prod-aws-001",     initiative: "Container & K8s Security",            enforcement: "Enforce", compliance: 79, exemptions: 1 },
  { id: "AS-004", scope: "Tenant: Ascendion — EU Tenant",  initiative: "ISO 27001 — Access Control",          enforcement: "Enforce", compliance: 94, exemptions: 0 },
];

const exemptions = [
  { id: "EX-001", policy: "POL-005 Audit containers running as root", scope: "ns: legacy-batch",  expires: "Aug 30, 2026", reason: "Vendor image dependency; migration in progress" },
  { id: "EX-002", policy: "POL-008 Restrict regions",                 scope: "subscription: data-archive-eu-central-1", expires: "Permanent", reason: "Long-term cold archive in eu-central-1 — approved by GRC" },
];

const effectStyles: Record<Effect, string> = {
  Deny:              "bg-[var(--aws-danger)]/10 text-[var(--aws-danger)] border-[var(--aws-danger)]/30",
  Audit:             "bg-[var(--aws-warning)]/10 text-[var(--aws-warning)] border-[var(--aws-warning)]/30",
  Append:            "bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] border-[var(--aws-blue)]/30",
  Modify:            "bg-[var(--aws-blue)]/10 text-[var(--aws-blue)] border-[var(--aws-blue)]/30",
  DeployIfNotExists: "bg-[var(--aws-success)]/10 text-[var(--aws-success)] border-[var(--aws-success)]/30",
};

const tabs = ["Overview", "Definitions", "Initiatives", "Assignments", "Exemptions"] as const;

export default function PoliciesPage() {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Overview");
  const [q, setQ] = useState("");
  const [editor, setEditor] = useState<string | null>(null);

  return (
    <div>
      <PageHeader
        title="Platform Policies"
        description="Govern your platform with deny / audit / append / modify policies, group them into initiatives and assign them at any scope."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Policies" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Importing policies…")}>Import JSON</AwsButton>
            <AwsButton variant="primary" onClick={() => setEditor("new-policy")}><Plus className="size-3.5" />New policy</AwsButton>
          </>
        }
      />

      <div className="bg-white border-b border-[var(--aws-border)] px-6">
        <div className="flex items-center gap-4 text-sm overflow-x-auto">
          {tabs.map((t) => (
            <button key={t} onClick={() => setTab(t)}
              className={`px-1 py-3 border-b-2 -mb-px whitespace-nowrap ${tab === t
                ? "border-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold"
                : "border-transparent text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"}`}>
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="p-6 space-y-6">
        {tab === "Overview" && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <Kpi color="#1D8102" icon={<CheckCircle2 className="size-5" />} title="Compliant resources" value="14,308" sub="92% of 15,556 evaluated" />
              <Kpi color="#D13212" icon={<Ban className="size-5" />} title="Non-compliant" value="1,248" sub="↓ 8% from last week" />
              <Kpi color="#B7791F" icon={<AlertTriangle className="size-5" />} title="Active exemptions" value="3" sub="2 expire in next 30 days" />
              <Kpi color="#0972D3" icon={<Shield className="size-5" />} title="Policies enforced" value="46" sub="Across 4 initiatives" />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="bg-white border border-[var(--aws-border)] rounded">
                <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]"><Layers className="size-4" />Top initiatives by coverage</div>
                <ul className="divide-y divide-[var(--aws-border)]">
                  {initiatives.map((i) => (
                    <li key={i.id} className="px-4 py-3 flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-[var(--aws-navy)] truncate">{i.name}</div>
                        <div className="text-xs text-[var(--aws-text-muted)]">{i.policies} policies · Owner: {i.owner}</div>
                      </div>
                      <div className="w-40">
                        <div className="h-2 bg-[var(--aws-border)] rounded overflow-hidden">
                          <div className="h-full bg-[var(--aws-success)]" style={{ width: `${i.compliance}%` }} />
                        </div>
                      </div>
                      <div className="w-12 text-right text-sm font-semibold text-[var(--aws-navy)]">{i.compliance}%</div>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="bg-white border border-[var(--aws-border)] rounded">
                <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2 text-sm font-semibold text-[var(--aws-navy)]"><Target className="size-4" />Most violated policies</div>
                <ul className="divide-y divide-[var(--aws-border)]">
                  {[
                    { p: "POL-005 Audit containers running as root",   sev: "Medium", count: 247 },
                    { p: "POL-004 Tag resources with cost-center",     sev: "Low",    count: 198 },
                    { p: "POL-002 Block public S3 buckets",            sev: "High",   count: 36 },
                    { p: "POL-001 Require MFA on admin login",          sev: "Critical", count: 12 },
                  ].map((v) => (
                    <li key={v.p} className="px-4 py-3 flex items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-[var(--aws-navy)] truncate">{v.p}</div>
                        <div className="text-xs text-[var(--aws-text-muted)]"><SeverityBadge level={v.sev as any} /></div>
                      </div>
                      <div className="text-sm font-semibold text-[var(--aws-danger)]">{v.count}</div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </>
        )}

        {tab === "Definitions" && (
          <>
            <div className="flex items-center gap-2 max-w-md">
              <div className="relative flex-1">
                <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search policies…" className="w-full bg-white border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm" />
              </div>
            </div>
            <div className="bg-white border border-[var(--aws-border)] rounded overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">ID</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Name</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Category</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Effect</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Mode</th>
                    <th />
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {definitions.filter((d) => d.name.toLowerCase().includes(q.toLowerCase()) || d.id.toLowerCase().includes(q.toLowerCase())).map((d) => (
                    <tr key={d.id} className="hover:bg-[var(--aws-surface-alt)]">
                      <td className="px-4 py-2.5 font-mono text-[var(--aws-info)]">{d.id}</td>
                      <td className="px-4 py-2.5">
                        <div className="text-[var(--aws-navy)] font-semibold">{d.name}</div>
                        <div className="text-xs text-[var(--aws-text-muted)] mt-0.5 line-clamp-1">{d.description}</div>
                      </td>
                      <td className="px-4 py-2.5">{d.category}</td>
                      <td className="px-4 py-2.5">
                        <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-sm border uppercase tracking-wider ${effectStyles[d.effect]}`}>{d.effect}</span>
                      </td>
                      <td className="px-4 py-2.5">{d.mode}</td>
                      <td className="px-4 py-2.5 text-right">
                        <button onClick={() => setEditor(d.id)} className="text-xs text-[var(--aws-info)] inline-flex items-center gap-1"><FileCode2 className="size-3" />Edit JSON</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "Initiatives" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {initiatives.map((i) => (
              <div key={i.id} className="bg-white border border-[var(--aws-border)] rounded p-4">
                <div className="flex items-center gap-2 text-[var(--aws-navy)] font-semibold"><Layers className="size-4 text-[var(--aws-blue)]" />{i.name}</div>
                <div className="text-xs text-[var(--aws-text-muted)] mt-1">{i.policies} policies · Owner: {i.owner}</div>
                <div className="mt-3 h-2 bg-[var(--aws-border)] rounded overflow-hidden">
                  <div className="h-full bg-[var(--aws-success)]" style={{ width: `${i.compliance}%` }} />
                </div>
                <div className="text-xs mt-1 flex justify-between">
                  <span className="text-[var(--aws-text-muted)]">Compliance</span>
                  <span className="font-semibold text-[var(--aws-navy)]">{i.compliance}%</span>
                </div>
                <div className="flex justify-end mt-3">
                  <button onClick={() => alert(`Opening ${i.id}`)} className="text-xs text-[var(--aws-info)] font-semibold inline-flex items-center gap-1">View definition <ChevronDown className="size-3 -rotate-90" /></button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === "Assignments" && (
          <div className="bg-white border border-[var(--aws-border)] rounded overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                <tr>
                  <th className="text-left px-4 py-2.5 font-semibold">Scope</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Initiative</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Enforcement</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Compliance</th>
                  <th className="text-left px-4 py-2.5 font-semibold">Exemptions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--aws-border)]">
                {assignments.map((a) => (
                  <tr key={a.id} className="hover:bg-[var(--aws-surface-alt)]">
                    <td className="px-4 py-2.5">{a.scope}</td>
                    <td className="px-4 py-2.5 text-[var(--aws-navy)] font-semibold">{a.initiative}</td>
                    <td className="px-4 py-2.5">
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-sm border uppercase tracking-wider ${a.enforcement === "Enforce" ? "bg-[var(--aws-danger)]/10 text-[var(--aws-danger)] border-[var(--aws-danger)]/30" : "bg-[var(--aws-warning)]/10 text-[var(--aws-warning)] border-[var(--aws-warning)]/30"}`}>{a.enforcement}</span>
                    </td>
                    <td className="px-4 py-2.5 w-56">
                      <div className="h-2 bg-[var(--aws-border)] rounded overflow-hidden"><div className="h-full bg-[var(--aws-success)]" style={{ width: `${a.compliance}%` }} /></div>
                      <div className="text-xs text-[var(--aws-text-muted)] mt-0.5">{a.compliance}%</div>
                    </td>
                    <td className="px-4 py-2.5">{a.exemptions}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === "Exemptions" && (
          <div className="space-y-2">
            {exemptions.map((e) => (
              <div key={e.id} className="bg-white border border-[var(--aws-border)] rounded p-4 flex items-start gap-3">
                <Ban className="size-4 text-[var(--aws-warning)] mt-0.5" />
                <div className="flex-1">
                  <div className="text-sm font-semibold text-[var(--aws-navy)]">{e.policy}</div>
                  <div className="text-xs text-[var(--aws-text-muted)] mt-0.5">Scope: <code>{e.scope}</code> · Expires {e.expires}</div>
                  <div className="text-sm mt-2 text-[var(--aws-navy)]"><strong>Reason:</strong> {e.reason}</div>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--aws-warning)] bg-[var(--aws-warning)]/10 px-2 py-0.5 rounded-sm self-start">Active</span>
              </div>
            ))}
            <div className="flex justify-end">
              <AwsButton variant="primary" onClick={() => alert("Requesting new exemption…")}><Plus className="size-3.5" />Request exemption</AwsButton>
            </div>
          </div>
        )}
      </div>

      {editor && <PolicyEditor id={editor} onClose={() => setEditor(null)} />}
    </div>
  );
}

function Kpi({ title, value, sub, icon, color }: { title: string; value: string; sub: string; icon: React.ReactNode; color: string }) {
  return (
    <div className="bg-white border border-[var(--aws-border)] rounded p-4">
      <div className="flex items-start justify-between">
        <div className="text-xs text-[var(--aws-text-muted)] uppercase tracking-wider">{title}</div>
        <span className="size-7 rounded flex items-center justify-center" style={{ backgroundColor: `${color}1A`, color }}>{icon}</span>
      </div>
      <div className="text-2xl font-semibold text-[var(--aws-navy)] mt-1">{value}</div>
      <div className="text-xs text-[var(--aws-text-muted)] mt-1">{sub}</div>
    </div>
  );
}

function PolicyEditor({ id, onClose }: { id: string; onClose: () => void }) {
  const def = definitions.find((d) => d.id === id);
  const sample = `{
  "policyId": "${def?.id ?? "POL-NEW"}",
  "displayName": "${def?.name ?? "New policy"}",
  "mode": "${def?.mode ?? "All"}",
  "policyRule": {
    "if": {
      "allOf": [
        { "field": "type", "equals": "AWS::S3::Bucket" },
        { "field": "AWS::S3::Bucket/publicAccessBlockConfiguration", "exists": "false" }
      ]
    },
    "then": { "effect": "${def?.effect ?? "Deny"}" }
  }
}`;
  return (
    <div className="fixed inset-0 z-40 flex">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <aside className="ml-auto w-full max-w-2xl h-full bg-white relative z-10 flex flex-col shadow-2xl">
        <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2">
          <FileCode2 className="size-4 text-[var(--aws-orange)]" />
          <div className="font-semibold text-[var(--aws-navy)]">{def?.name ?? "New policy"}</div>
          <span className="ml-auto text-xs text-[var(--aws-text-muted)]">{id}</span>
          <button onClick={onClose} className="ml-2 text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]">✕</button>
        </div>
        <div className="p-4 flex-1 overflow-auto">
          <textarea defaultValue={sample} className="w-full h-full font-mono text-[12.5px] leading-relaxed bg-[#0F172A] text-[#E5E7EB] p-3 rounded focus:outline-none" spellCheck={false} />
        </div>
        <div className="border-t border-[var(--aws-border)] p-3 flex gap-2 justify-end">
          <AwsButton onClick={() => alert("Validating policy…")}>Validate</AwsButton>
          <AwsButton variant="primary" onClick={() => { alert("Policy saved"); onClose(); }}>Save policy</AwsButton>
        </div>
      </aside>
    </div>
  );
}
```

***

## 33. `src/pages/settings.tsx`

```tsx
import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { User, KeyRound, Bell, Plug, Save, Copy, RefreshCw } from "lucide-react";

const tabs = [
  { key: "profile",       label: "Profile",       icon: User       },
  { key: "integrations",  label: "Integrations",  icon: Plug       },
  { key: "notifications", label: "Notifications", icon: Bell       },
  { key: "api",           label: "API Keys",      icon: KeyRound   },
] as const;

export default function SettingsPage() {
  const [tab, setTab] = useState<typeof tabs[number]["key"]>("profile");
  return (
    <div>
      <PageHeader
        title="Settings"
        description="Manage your profile, integrations, alert preferences and API access."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Settings" }]}
      />
      <div className="p-6 grid grid-cols-12 gap-4">
        <aside className="col-span-12 md:col-span-3">
          <nav className="bg-white border border-[var(--aws-border)] rounded">
            {tabs.map((t) => {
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
          {tab === "profile" && (
            <form onSubmit={(e) => { e.preventDefault(); alert("Profile saved"); }} className="space-y-4 max-w-lg">
              <Field label="Full name" defaultValue="Emmanuel Jijita Morrison" />
              <Field label="Email" type="email" defaultValue="emorrison@ascendion.com" />
              <Field label="Time zone" defaultValue="America/Los_Angeles" />
              <AwsButton variant="primary"><Save className="size-3.5" />Save profile</AwsButton>
            </form>
          )}
          {tab === "integrations" && (
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {[
                { name: "GitHub",    desc: "Source control + Actions integration" },
                { name: "GitLab",    desc: "Source control + Pipelines" },
                { name: "Jira",      desc: "Sync incidents and tickets" },
                { name: "Slack",     desc: "Alert delivery and approvals" },
                { name: "PagerDuty", desc: "On-call escalation for P1 incidents" },
                { name: "AWS",       desc: "Account discovery and inventory" },
              ].map((i) => (
                <li key={i.name} className="border border-[var(--aws-border)] rounded p-4">
                  <div className="font-semibold text-[var(--aws-navy)]">{i.name}</div>
                  <div className="text-xs text-[var(--aws-text-muted)] mt-1">{i.desc}</div>
                  <AwsButton className="mt-3" onClick={() => alert(`Connecting ${i.name}`)}>Connect</AwsButton>
                </li>
              ))}
            </ul>
          )}
          {tab === "notifications" && (
            <div className="space-y-3 max-w-lg">
              {[
                "P1 / P2 incidents — immediate",
                "Daily security digest — 09:00 local",
                "Weekly compliance summary — Mondays",
                "New vulnerability matching my services",
              ].map((n) => (
                <label key={n} className="flex items-center gap-3 text-sm">
                  <input type="checkbox" defaultChecked className="size-4 accent-[var(--aws-orange)]" />
                  {n}
                </label>
              ))}
              <AwsButton variant="primary" onClick={() => alert("Preferences saved")}><Save className="size-3.5" />Save preferences</AwsButton>
            </div>
          )}
          {tab === "api" && (
            <div className="space-y-3 max-w-2xl">
              <div className="border border-[var(--aws-border)] rounded p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-[var(--aws-navy)]">Primary key</div>
                    <code className="text-xs text-[var(--aws-text-muted)]">sk_live_a83f…•••</code>
                  </div>
                  <div className="flex items-center gap-2">
                    <AwsButton onClick={() => { navigator.clipboard?.writeText("sk_live_a83f"); alert("Copied"); }}><Copy className="size-3.5" />Copy</AwsButton>
                    <AwsButton variant="danger" onClick={() => alert("Rotated key")}><RefreshCw className="size-3.5" />Rotate</AwsButton>
                  </div>
                </div>
              </div>
              <AwsButton variant="primary" onClick={() => alert("Created new key")}>Create new key</AwsButton>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
function Field({ label, type = "text", defaultValue }: { label: string; type?: string; defaultValue?: string }) {
  return (
    <label className="block">
      <span className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)]">{label}</span>
      <input type={type} defaultValue={defaultValue}
        className="w-full bg-white border border-[var(--input)] rounded h-9 px-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] mt-1" />
    </label>
  );
}
```

***

## 34. `src/pages/docs.tsx`

```tsx
import { useState, useRef } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { BookOpen, Sparkles, Search, ExternalLink, Copy } from "lucide-react";

const sections = [
  { id: "overview",  label: "Overview" },
  { id: "architecture", label: "Architecture" },
  { id: "onboarding", label: "Onboarding" },
  { id: "scans",     label: "Running Scans" },
  { id: "policies",  label: "Policies" },
  { id: "api",       label: "API reference" },
  { id: "faq",       label: "FAQ" },
  { id: "changelog", label: "Changelog" },
];

export default function DocsPage() {
  const [q, setQ] = useState("");
  const refs = useRef<Record<string, HTMLDivElement | null>>({});
  const jump = (id: string) => refs.current[id]?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <div>
      <PageHeader
        title="Documentation"
        description="Everything you need to ship securely with Sentinel — onboarding, architecture, runbooks, API reference and FAQ."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Documentation" }]}
        actions={
          <AwsButton variant="primary" onClick={() => alert("Opening AI helper…")}>
            <Sparkles className="size-3.5" />Ask the docs
          </AwsButton>
        }
      />

      <div className="p-6 grid grid-cols-12 gap-6">
        <aside className="col-span-12 md:col-span-3 lg:col-span-3">
          <div className="sticky top-24 space-y-3">
            <div className="relative">
              <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search docs…"
                className="w-full bg-white border border-[var(--input)] rounded h-9 pl-9 pr-3 text-sm" />
            </div>
            <nav className="bg-white border border-[var(--aws-border)] rounded">
              {sections.filter((s) => !q || s.label.toLowerCase().includes(q.toLowerCase())).map((s) => (
                <button key={s.id} onClick={() => jump(s.id)} className="w-full text-left px-3 py-2 text-sm hover:bg-[var(--aws-surface-alt)] text-[var(--aws-navy)] border-b border-[var(--aws-border)] last:border-0">{s.label}</button>
              ))}
            </nav>
          </div>
        </aside>

        <main className="col-span-12 md:col-span-9 lg:col-span-9 space-y-8">
          <Section id="overview" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)] flex items-center gap-2"><BookOpen className="size-5 text-[var(--aws-orange)]" /> Overview</h2>
            <p className="text-sm text-[var(--aws-text-muted)] mt-2">
              DevSecOps Sentinel unifies security monitoring, compliance, code analysis and infrastructure governance in a single
              console designed for production scale. This documentation walks you through onboarding, scanning, policies and the public API.
            </p>
            <Callout title="What's new">
              The platform now ships with Billing, RBAC and Azure-Policy-style governance. Operator views live separately at <code>/debugger</code>.
            </Callout>
          </Section>

          <Section id="architecture" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">Architecture</h2>
            <p className="text-sm text-[var(--aws-text-muted)] mt-2">
              Sentinel runs on Kubernetes with a Kong / Envoy gateway, a microservices core, PostgreSQL + Redis + Elasticsearch for state, and an observability stack
              (Prometheus, Grafana, Jaeger). For a complete interactive view, operators can use the Knowledge Base diagram.
            </p>
          </Section>

          <Section id="onboarding" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">Onboarding</h2>
            <ol className="text-sm text-[var(--aws-navy)] mt-2 space-y-2 list-decimal pl-5">
              <li>Connect at least one source control provider in <strong>Settings → Integrations</strong>.</li>
              <li>Invite teammates from <strong>Users</strong> and assign roles.</li>
              <li>Define enforcement policies or import an initiative from <strong>Policies</strong>.</li>
              <li>Trigger a scan from <strong>Code Analysis</strong> and review the findings.</li>
            </ol>
          </Section>

          <Section id="scans" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">Running Scans</h2>
            <p className="text-sm text-[var(--aws-text-muted)] mt-2">Sentinel ships SAST, SCA, IaC, container and secrets scanners. Trigger any of them via the UI or the public API.</p>
            <CodeBlock>{`curl -X POST https://api.sentinel.example/v1/scans \\
  -H "Authorization: Bearer $SENTINEL_TOKEN" \\
  -d '{ "type": "SAST", "repo": "github.com/acme/api" }'`}</CodeBlock>
          </Section>

          <Section id="policies" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">Policies</h2>
            <p className="text-sm text-[var(--aws-text-muted)] mt-2">
              Policy effects are <code>Deny</code>, <code>Audit</code>, <code>Append</code>, <code>Modify</code> and <code>DeployIfNotExists</code>. Group them into
              initiatives, assign at any scope, and request exemptions when needed.
            </p>
          </Section>

          <Section id="api" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">API reference</h2>
            <Table headers={["Method", "Endpoint", "Description"]}>
              <tr><Td>GET</Td><Td><code>/v1/findings</code></Td><Td>List findings for the current tenant.</Td></tr>
              <tr><Td>POST</Td><Td><code>/v1/scans</code></Td><Td>Trigger a new scan.</Td></tr>
              <tr><Td>GET</Td><Td><code>/v1/policies</code></Td><Td>List policy definitions.</Td></tr>
              <tr><Td>POST</Td><Td><code>/v1/policies/assignments</code></Td><Td>Assign a policy to a scope.</Td></tr>
            </Table>
          </Section>

          <Section id="faq" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">FAQ</h2>
            <FAQ q="How are tenants isolated?" a="Each tenant has its own logical schema with row-level security and a dedicated KMS key envelope." />
            <FAQ q="Can I run Sentinel in my own VPC?" a="Yes, the Enterprise plan supports VPC peering and BYOK key management." />
            <FAQ q="Are old logs accessible?" a="Up to 365 days on Enterprise, 30 days on Business and 7 days on Developer." />
          </Section>

          <Section id="changelog" refs={refs}>
            <h2 className="text-xl font-semibold text-[var(--aws-navy)]">Changelog</h2>
            <ChangelogItem version="2026.06.0" date="Jun 1, 2026">
              Operator console split into <code>/debugger</code>. Knowledge Base diagram added.
            </ChangelogItem>
            <ChangelogItem version="2026.05.0" date="May 4, 2026">
              Billing, RBAC and Platform Policies promoted to GA.
            </ChangelogItem>
            <ChangelogItem version="2026.04.0" date="Apr 3, 2026">
              Floating AI assistant; movable, resizable and expandable.
            </ChangelogItem>
            #View full changelog <ExternalLink className="size-3.5" /></a>
          </Section>
        </main>
      </div>
    </div>
  );
}

function Section({ id, children, refs }: { id: string; children: React.ReactNode; refs: React.MutableRefObject<Record<string, HTMLDivElement | null>> }) {
  return <div id={id} ref={(el) => { refs.current[id] = el; }} className="bg-white border border-[var(--aws-border)] rounded p-5">{children}</div>;
}
function Callout({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-3 p-3 rounded border border-[var(--aws-orange)]/30 bg-[var(--aws-orange)]/10 text-sm text-[var(--aws-navy)]">
      <div className="font-semibold text-[var(--aws-orange)] mb-1">{title}</div>
      {children}
    </div>
  );
}
function CodeBlock({ children }: { children: string }) {
  return (
    <div className="relative mt-3">
      <pre className="bg-[#0F172A] text-[#E5E7EB] text-[12.5px] leading-relaxed p-3 rounded overflow-x-auto"><code>{children}</code></pre>
      <button onClick={() => { navigator.clipboard?.writeText(children); alert("Copied"); }}
        className="absolute top-2 right-2 inline-flex items-center gap-1 text-xs text-white/70 hover:text-white bg-white/5 rounded px-2 py-1">
        <Copy className="size-3" />Copy
      </button>
    </div>
  );
}
function Table({ headers, children }: { headers: string[]; children: React.ReactNode }) {
  return (
    <div className="mt-3 border border-[var(--aws-border)] rounded overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
          <tr>{headers.map((h) => <th key={h} className="text-left font-semibold px-4 py-2.5">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-[var(--aws-border)]">{children}</tbody>
      </table>
    </div>
  );
}
function Td({ children }: { children: React.ReactNode }) { return <td className="px-4 py-2.5 align-middle">{children}</td>; }
function FAQ({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-[var(--aws-border)] last:border-0">
      <button onClick={() => setOpen((o) => !o)} className="w-full text-left py-3 font-semibold text-[var(--aws-navy)] flex items-center justify-between">
        {q} <span className="text-[var(--aws-text-muted)]">{open ? "−" : "+"}</span>
      </button>
      {open && <p className="text-sm text-[var(--aws-text-muted)] pb-3">{a}</p>}
    </div>
  );
}
function ChangelogItem({ version, date, children }: { version: string; date: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 py-3 border-b border-[var(--aws-border)] last:border-0">
      <div className="w-32 shrink-0">
        <div className="font-mono text-xs font-semibold text-[var(--aws-info)]">{version}</div>
        <div className="text-[11px] text-[var(--aws-text-muted)]">{date}</div>
      </div>
      <div className="text-sm text-[var(--aws-navy)] flex-1">{children}</div>
    </div>
  );
}
```

***

## 35. `src/pages/not-found.tsx`

```tsx
import { Link } from "react-router-dom";
import { AwsButton } from "@/components/common/AwsButton";
import { ArrowLeft, Search } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md text-center bg-white border border-[var(--aws-border)] rounded p-8">
        <div className="text-6xl font-bold text-[var(--aws-orange)]">404</div>
        <h1 className="text-xl font-semibold text-[var(--aws-navy)] mt-2">Resource not found</h1>
        <p className="text-sm text-[var(--aws-text-muted)] mt-2">The page you're looking for doesn't exist or has been moved.</p>
        <div className="flex justify-center gap-2 mt-5">
          <Link to="/"><AwsButton variant="primary"><ArrowLeft className="size-3.5" />Console Home</AwsButton></Link>
          <Link to="/dashboard"><AwsButton><Search className="size-3.5" />Dashboard</AwsButton></Link>
        </div>
      </div>
    </div>
  );
}
```

***

That's the entire **public tenant console** — files **22 → 35**. Reply **"continue"** and I'll send the final **Part 3 — files 36 → 40**, which is the whole `/debugger/*` operator console: the layout, the Sentinel overview that wraps the panoramic admin view, the embedded `admin.tsx` itself, the interactive Debugger Blueprint, and the big Knowledge Base architecture diagram + writeups.

App generation completed successfully.

<caa-app-link orchardurl="https://orchard.eus-il301.gateway.prod.island.powerapps.com/" appname="DevSecOps Sentinel" containerid="34dc0951-fac6-4c0e-a297-830aeaa4a6f5" appid="34fb3dc3-2860-48aa-a62c-263c0b438a27" apiurl="https://orchard-harvest.eus-il301.gateway.prod.island.powerapps.com/api-proxy/34dc0951-fac6-4c0e-a297-830aeaa4a6f5" previewurl="https://orchard-harvest.eus-il301.gateway.prod.island.powerapps.com" isplanmode="False" modelname="">
</caa-app-link>
Here's the final **Part 3 — files 36 → 40**: the entire `/debugger/*` operator console (Sentinel). These are the exact files running in your app.

***

## 36. `src/pages/debugger/_layout.tsx`

```tsx
import { Outlet } from "react-router-dom";
import SentinelTopNav from "@/components/shell/SentinelTopNav";
import SentinelSidebar from "@/components/shell/SentinelSidebar";

// Operator-only shell. Reachable only via /debugger/*. Has its own dark slate
// chrome with red accents so operators can never confuse it with the public
// tenant console.
export default function SentinelLayout() {
  return (
    <div className="min-h-svh flex flex-col bg-[#0B1220] text-white">
      <SentinelTopNav />
      <div className="flex flex-1 min-h-0">
        <SentinelSidebar />
        <main className="flex-1 min-w-0 bg-[var(--background)] text-foreground">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
```

***

## 37. `src/pages/debugger/sentinel.tsx`

```tsx
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { Workflow, Library, Megaphone, ShieldHalf } from "lucide-react";
import { Link } from "react-router-dom";
import AdminConsoleEmbed from "@/pages/admin";

// Renamed from "Admin Console" → "Sentinel" overview.
// Lives at /debugger and renders the panoramic platform-fleet view that
// previously lived at /admin, but with operator-flavored header + actions.
export default function SentinelOverviewPage() {
  return (
    <div>
      <PageHeader
        title="Sentinel — Platform Overview"
        description="Panoramic control plane across every tenant, region, environment and background job. Operator-only view."
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Overview" }]}
        actions={
          <>
            <AwsButton onClick={() => alert("Broadcast a system-wide announcement…")}>
              <Megaphone className="size-3.5" /> Broadcast
            </AwsButton>
            <Link to="/debugger/blueprint">
              <AwsButton>
                <Workflow className="size-3.5" /> Debugger Blueprint
              </AwsButton>
            </Link>
            <Link to="/debugger/knowledge-base">
              <AwsButton variant="primary">
                <Library className="size-3.5" /> Knowledge Base
              </AwsButton>
            </Link>
          </>
        }
      />

      <div className="bg-[var(--aws-danger)]/5 border-b border-[var(--aws-danger)]/30 px-6 py-2 flex items-center gap-2 text-xs text-[var(--aws-danger)]">
        <ShieldHalf className="size-3.5" />
        <span className="font-semibold uppercase tracking-wider">Operator mode</span>
        <span className="text-[var(--aws-text-muted)]">— this view is hidden from end customers. All actions are recorded in the cross-tenant audit log.</span>
      </div>

      {/* The actual panoramic view lives in src/pages/admin.tsx and is reused
          here. It renders WITHOUT its own PageHeader (mode="embedded") so the
          operator chrome above is the only top-level header. */}
      <AdminConsoleEmbed mode="embedded" />
    </div>
  );
}
```

***

## 38. `src/pages/admin.tsx` (panoramic view; embedded by `/debugger`)

```tsx
import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import {
  Activity, Megaphone, Server, Globe, Users, Building2, Flag, AlertOctagon,
  PlayCircle, PauseCircle, RotateCcw, Eye, Search, ChevronDown, ListChecks,
  ScrollText, Clock, X,
} from "lucide-react";

// This module is reused in two ways:
//   1. Standalone admin route — kept for backwards-compat link safety only;
//      not linked from any public surface anymore.
//   2. Embedded inside /debugger (Sentinel overview) — pass `mode="embedded"`
//      so the embedding page can control the header chrome.
type Props = { mode?: "standalone" | "embedded" };

const platformKpis = [
  { label: "Active tenants",      value: "284",      delta: "+6 this week",   icon: Building2, color: "#0972D3" },
  { label: "Active seats",        value: "9,841",    delta: "+312 MoM",       icon: Users,     color: "#1D8102" },
  { label: "Requests / sec",      value: "12.4k",    delta: "p99 84ms",       icon: Activity,  color: "#FF9900" },
  { label: "Open incidents (P1)", value: "1",        delta: "across fleet",   icon: AlertOctagon, color: "#D13212" },
];

const regions = [
  { code: "us-west-2",      status: "Healthy",  load: 64, latency: "84ms", incidents: 0 },
  { code: "us-east-1",      status: "Healthy",  load: 51, latency: "92ms", incidents: 0 },
  { code: "eu-west-1",      status: "Degraded", load: 73, latency: "121ms", incidents: 1 },
  { code: "ap-southeast-1", status: "Healthy",  load: 38, latency: "104ms", incidents: 0 },
];

const tenants = [
  { id: "t-prod",    name: "Ascendion — Production",  plan: "Enterprise", seats: 412, region: "us-west-2", health: "Healthy",  mrr: "$5,990" },
  { id: "t-eu",      name: "Ascendion — EU Tenant",   plan: "Enterprise", seats: 178, region: "eu-west-1", health: "Degraded", mrr: "$5,990" },
  { id: "t-stg",     name: "Ascendion — Staging",     plan: "Business",   seats: 86,  region: "us-west-2", health: "Healthy",  mrr: "$1,490" },
  { id: "t-orion",   name: "Orion Labs",              plan: "Enterprise", seats: 248, region: "us-east-1", health: "Healthy",  mrr: "$5,990" },
  { id: "t-finch",   name: "Finch & Co.",             plan: "Business",   seats: 64,  region: "us-east-1", health: "Healthy",  mrr: "$1,490" },
  { id: "t-sandbox", name: "Ascendion — Sandbox",     plan: "Developer",  seats: 12,  region: "us-east-1", health: "Trial",    mrr: "$0"     },
];

const flags = [
  { name: "ai.copilot.streaming",            dev: true,  staging: true,  prod: true  },
  { name: "billing.annual-discount",         dev: true,  staging: true,  prod: false },
  { name: "rbac.custom-roles",               dev: true,  staging: true,  prod: true  },
  { name: "policies.deploy-if-not-exists",   dev: true,  staging: false, prod: false },
  { name: "observability.opentelemetry-v2",  dev: true,  staging: true,  prod: false },
];

const quotas = [
  { service: "API Gateway",     limit: "200k req/min", used: "118k req/min", pct: 59 },
  { service: "Scan Workers",    limit: "1,500 jobs/min", used: "612 jobs/min", pct: 41 },
  { service: "Postgres (prod)", limit: "16 vCPU",      used: "11 vCPU",       pct: 69 },
  { service: "Object storage",  limit: "120 TB",       used: "84 TB",         pct: 70 },
];

const jobs = [
  { id: "JOB-9123", name: "nightly-compliance-evidence", started: "02:00 UTC", status: "Succeeded", duration: "12m" },
  { id: "JOB-9120", name: "tenant-usage-rollup",         started: "02:15 UTC", status: "Succeeded", duration: "4m"  },
  { id: "JOB-9119", name: "kev-feed-sync",               started: "02:18 UTC", status: "Running",   duration: "—"   },
  { id: "JOB-9117", name: "policy-eval-fleet",           started: "02:20 UTC", status: "Failed",    duration: "—"   },
];

const audit = [
  { time: "07:21 UTC", actor: "operator @ sentinel", action: "Impersonated", target: "Ascendion — Production" },
  { time: "07:14 UTC", actor: "Steven Gregory",      action: "Updated policy", target: "POL-002 Block public S3 buckets" },
  { time: "06:58 UTC", actor: "system",              action: "Auto-rotated",   target: "billing-stripe-webhook-secret" },
  { time: "06:42 UTC", actor: "Tasneem Wajid",       action: "Created user",   target: "twajid@ascendion.com" },
];

const runbooks = [
  { title: "P1 — Region failover (us-west-2 → us-east-1)", category: "Incident response", duration: "15 min" },
  { title: "Rotate Stripe webhook secret",                  category: "Billing",           duration: "5 min"  },
  { title: "Drain a worker node + redeploy",                category: "Infrastructure",    duration: "10 min" },
  { title: "Restore tenant from PITR backup",               category: "Data",              duration: "20 min" },
];

const tabs = ["Tenants", "Regions", "Feature flags", "Quotas", "Jobs", "Audit log", "Runbooks"] as const;

export default function AdminConsoleEmbed({ mode = "standalone" }: Props) {
  const [tab, setTab] = useState<(typeof tabs)[number]>("Tenants");
  const [search, setSearch] = useState("");
  const [banner, setBanner] = useState<string | null>("Scheduled maintenance in eu-west-1 on Jun 9, 02:00 UTC. 15-minute brownout expected.");

  return (
    <div>
      {mode === "standalone" && (
        <PageHeader
          title="Admin Console"
          description="Panoramic control plane across every tenant, region, environment and background job."
          crumbs={[{ label: "Console Home", to: "/" }, { label: "Admin" }]}
          actions={
            <>
              <AwsButton onClick={() => alert("Broadcasting a system-wide announcement…")}>
                <Megaphone className="size-3.5" /> Broadcast
              </AwsButton>
              <AwsButton variant="primary" onClick={() => alert("Opening operator runbook…")}>
                <ScrollText className="size-3.5" /> New runbook
              </AwsButton>
            </>
          }
        />
      )}

      {banner && (
        <div className="bg-[var(--aws-warning)]/10 border-b border-[var(--aws-warning)]/30 px-6 py-2 text-sm text-[var(--aws-navy)] flex items-center gap-3">
          <Megaphone className="size-4 text-[var(--aws-warning)]" />
          <div className="flex-1">{banner}</div>
          <button onClick={() => setBanner(null)} className="text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"><X className="size-4" /></button>
        </div>
      )}

      <div className="p-6 space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {platformKpis.map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className="bg-white border border-[var(--aws-border)] rounded p-4">
                <div className="flex items-start justify-between">
                  <div className="text-xs text-[var(--aws-text-muted)] uppercase tracking-wider">{k.label}</div>
                  <span className="size-7 rounded flex items-center justify-center" style={{ backgroundColor: `${k.color}1A`, color: k.color }}>
                    <Icon className="size-4" />
                  </span>
                </div>
                <div className="text-2xl font-semibold text-[var(--aws-navy)] mt-1">{k.value}</div>
                <div className="text-xs text-[var(--aws-text-muted)] mt-1">{k.delta}</div>
              </div>
            );
          })}
        </div>

        <div className="bg-white border border-[var(--aws-border)] rounded">
          <div className="px-4 border-b border-[var(--aws-border)] flex items-center gap-4 text-sm overflow-x-auto">
            {tabs.map((t) => (
              <button key={t} onClick={() => setTab(t)}
                className={`py-3 border-b-2 -mb-px whitespace-nowrap ${tab === t
                  ? "border-[var(--aws-orange)] text-[var(--aws-navy)] font-semibold"
                  : "border-transparent text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"}`}>{t}</button>
            ))}
          </div>

          {tab === "Tenants" && (
            <div className="p-4 space-y-3">
              <div className="flex items-center gap-2 max-w-md">
                <div className="relative flex-1">
                  <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tenants…"
                    className="w-full bg-white border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm" />
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                    <tr>
                      <th className="text-left px-4 py-2.5 font-semibold">Tenant</th>
                      <th className="text-left px-4 py-2.5 font-semibold">Plan</th>
                      <th className="text-left px-4 py-2.5 font-semibold">Seats</th>
                      <th className="text-left px-4 py-2.5 font-semibold">Region</th>
                      <th className="text-left px-4 py-2.5 font-semibold">Health</th>
                      <th className="text-left px-4 py-2.5 font-semibold">MRR</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--aws-border)]">
                    {tenants.filter((t) => t.name.toLowerCase().includes(search.toLowerCase())).map((t) => (
                      <tr key={t.id} className="hover:bg-[var(--aws-surface-alt)]">
                        <td className="px-4 py-2.5 text-[var(--aws-navy)] font-semibold">{t.name}</td>
                        <td className="px-4 py-2.5">{t.plan}</td>
                        <td className="px-4 py-2.5">{t.seats}</td>
                        <td className="px-4 py-2.5 font-mono text-xs">{t.region}</td>
                        <td className="px-4 py-2.5">
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${t.health === "Healthy"
                            ? "text-[var(--aws-success)] bg-[var(--aws-success)]/10"
                            : t.health === "Degraded"
                              ? "text-[var(--aws-danger)] bg-[var(--aws-danger)]/10"
                              : "text-[var(--aws-warning)] bg-[var(--aws-warning)]/10"}`}>{t.health}</span>
                        </td>
                        <td className="px-4 py-2.5 font-mono">{t.mrr}</td>
                        <td className="px-4 py-2.5 text-right">
                          <button onClick={() => alert(`Impersonating ${t.name}`)} className="text-xs text-[var(--aws-info)] inline-flex items-center gap-1"><Eye className="size-3" />Impersonate</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === "Regions" && (
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {regions.map((r) => (
                <div key={r.code} className="border border-[var(--aws-border)] rounded p-4">
                  <div className="flex items-center gap-2">
                    <Globe className="size-4 text-[var(--aws-blue)]" />
                    <div className="font-semibold text-[var(--aws-navy)] font-mono">{r.code}</div>
                    <span className={`ml-auto text-xs font-semibold px-2 py-0.5 rounded-sm ${r.status === "Healthy"
                      ? "text-[var(--aws-success)] bg-[var(--aws-success)]/10"
                      : "text-[var(--aws-danger)] bg-[var(--aws-danger)]/10"}`}>{r.status}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 mt-3 text-xs">
                    <Stat label="Load" value={`${r.load}%`} />
                    <Stat label="p99" value={r.latency} />
                    <Stat label="Incidents" value={String(r.incidents)} />
                  </div>
                  <div className="h-2 bg-[var(--aws-border)] mt-3 rounded overflow-hidden">
                    <div className="h-full" style={{ width: `${r.load}%`, backgroundColor: r.load > 70 ? "var(--aws-danger)" : r.load > 50 ? "var(--aws-warning)" : "var(--aws-success)" }} />
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === "Feature flags" && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">Flag</th>
                    <th className="text-center px-4 py-2.5 font-semibold">Dev</th>
                    <th className="text-center px-4 py-2.5 font-semibold">Staging</th>
                    <th className="text-center px-4 py-2.5 font-semibold">Prod</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {flags.map((f) => (
                    <tr key={f.name} className="hover:bg-[var(--aws-surface-alt)]">
                      <td className="px-4 py-2.5 font-mono text-xs">
                        <Flag className="size-3.5 inline mr-1 text-[var(--aws-orange)]" />{f.name}
                      </td>
                      {(["dev", "staging", "prod"] as const).map((env) => (
                        <td key={env} className="text-center px-4 py-2.5">
                          <button onClick={() => alert(`Toggling ${f.name} in ${env}`)} className={`inline-block w-9 h-5 rounded-full relative ${f[env] ? "bg-[var(--aws-success)]" : "bg-[var(--aws-border)]"}`}>
                            <span className={`absolute top-0.5 ${f[env] ? "right-0.5" : "left-0.5"} size-4 bg-white rounded-full shadow`} />
                          </button>
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "Quotas" && (
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {quotas.map((q) => (
                <div key={q.service} className="border border-[var(--aws-border)] rounded p-4">
                  <div className="flex items-center gap-2">
                    <Server className="size-4 text-[var(--aws-blue)]" />
                    <div className="text-sm font-semibold text-[var(--aws-navy)]">{q.service}</div>
                    <span className="ml-auto text-xs text-[var(--aws-text-muted)]">{q.used} / {q.limit}</span>
                  </div>
                  <div className="h-2 bg-[var(--aws-border)] mt-3 rounded overflow-hidden">
                    <div className="h-full" style={{ width: `${q.pct}%`, backgroundColor: q.pct > 80 ? "var(--aws-danger)" : q.pct > 60 ? "var(--aws-warning)" : "var(--aws-success)" }} />
                  </div>
                  <div className="text-xs text-[var(--aws-text-muted)] mt-1">{q.pct}% used</div>
                </div>
              ))}
            </div>
          )}

          {tab === "Jobs" && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-4 py-2.5 font-semibold">ID</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Job</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Started</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Status</th>
                    <th className="text-left px-4 py-2.5 font-semibold">Duration</th>
                    <th className="text-right px-4 py-2.5 font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {jobs.map((j) => (
                    <tr key={j.id} className="hover:bg-[var(--aws-surface-alt)]">
                      <td className="px-4 py-2.5 font-mono text-[var(--aws-info)]">{j.id}</td>
                      <td className="px-4 py-2.5">{j.name}</td>
                      <td className="px-4 py-2.5 text-xs text-[var(--aws-text-muted)]">{j.started}</td>
                      <td className="px-4 py-2.5">
                        <span className={`text-xs font-semibold px-2 py-0.5 rounded-sm ${
                          j.status === "Succeeded" ? "text-[var(--aws-success)] bg-[var(--aws-success)]/10"
                          : j.status === "Failed"  ? "text-[var(--aws-danger)] bg-[var(--aws-danger)]/10"
                          : "text-[var(--aws-warning)] bg-[var(--aws-warning)]/10"
                        }`}>{j.status}</span>
                      </td>
                      <td className="px-4 py-2.5 text-xs">{j.duration}</td>
                      <td className="px-4 py-2.5 text-right text-xs">
                        <button onClick={() => alert(`Re-running ${j.id}`)} className="text-[var(--aws-info)] mr-3 inline-flex items-center gap-1"><RotateCcw className="size-3" />Re-run</button>
                        {j.status === "Running" ? (
                          <button onClick={() => alert(`Pausing ${j.id}`)} className="text-[var(--aws-warning)] inline-flex items-center gap-1"><PauseCircle className="size-3" />Pause</button>
                        ) : (
                          <button onClick={() => alert(`Starting ${j.id}`)} className="text-[var(--aws-success)] inline-flex items-center gap-1"><PlayCircle className="size-3" />Start</button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {tab === "Audit log" && (
            <ul className="divide-y divide-[var(--aws-border)]">
              {audit.map((a, i) => (
                <li key={i} className="px-4 py-3 flex items-start gap-3">
                  <Clock className="size-4 text-[var(--aws-text-muted)] mt-0.5" />
                  <div className="text-xs text-[var(--aws-text-muted)] w-20 shrink-0">{a.time}</div>
                  <div className="flex-1">
                    <div className="text-sm text-[var(--aws-navy)]">
                      <strong>{a.actor}</strong> {a.action.toLowerCase()} <span className="text-[var(--aws-info)]">{a.target}</span>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}

          {tab === "Runbooks" && (
            <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
              {runbooks.map((r) => (
                <div key={r.title} className="border border-[var(--aws-border)] rounded p-4">
                  <div className="flex items-start gap-2">
                    <ListChecks className="size-4 text-[var(--aws-orange)] mt-0.5" />
                    <div className="flex-1">
                      <div className="font-semibold text-[var(--aws-navy)]">{r.title}</div>
                      <div className="text-xs text-[var(--aws-text-muted)] mt-0.5">{r.category} · ~{r.duration}</div>
                    </div>
                  </div>
                  <div className="flex justify-end mt-3">
                    <AwsButton onClick={() => alert(`Opening runbook: ${r.title}`)}>Open runbook <ChevronDown className="size-3 -rotate-90" /></AwsButton>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[var(--aws-surface-alt)] border border-[var(--aws-border)] rounded p-2">
      <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">{label}</div>
      <div className="text-sm text-[var(--aws-navy)] font-semibold">{value}</div>
    </div>
  );
}
```

***

## 39. `src/pages/blueprint.tsx` (interactive Debugger Blueprint)

```tsx
import { useEffect, useMemo, useRef, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import {
  Workflow, Play, Pause, RotateCcw, ChevronLeft, ChevronRight,
  Globe, Server, Database, Cloud, Shield, ShieldAlert, ClipboardCheck,
  Bot, GitBranch, Mail, Activity, Eye, Lock, KeyRound, MessageCircle,
  Filter, Boxes, Cpu, Bell, Container, FileSearch, Network, Webhook, X,
} from "lucide-react";

// ---------- Domain model -----------------------------------------------------

type LayerId = "frontend" | "gateway" | "services" | "data" | "external" | "infra";
type Node = {
  id: string;
  label: string;
  sub?: string;
  icon: React.ComponentType<any>;
  layer: LayerId;
  stack: string;
  responsibilities: string[];
  capabilities: string[];
  metrics: { label: string; value: string }[];
  goto?: string;
};

const layers: { id: LayerId; title: string; tint: string }[] = [
  { id: "frontend", title: "Frontend",        tint: "#0972D3" },
  { id: "gateway",  title: "API Gateway",     tint: "#FF9900" },
  { id: "services", title: "Microservices",   tint: "#146EB4" },
  { id: "data",     title: "Data & Storage",  tint: "#1D8102" },
  { id: "external", title: "External",        tint: "#B7791F" },
  { id: "infra",    title: "Infra",           tint: "#5F6B7A" },
];

const nodes: Node[] = [
  // Frontend
  { id: "web",     label: "Web App",       sub: "Next.js / React", icon: Globe,        layer: "frontend",
    stack: "Next.js · React · Tailwind", responsibilities: ["Renders the tenant console UI", "Hydrates with API responses", "Wires React Router routes"],
    capabilities: ["Lazy-loaded routes", "Real-time dashboards", "Shadcn UI"], metrics: [{label:"p99 TTI",value:"1.6s"},{label:"Bundle",value:"310 KB"}],
    goto: "/dashboard" },
  { id: "mobile",  label: "Mobile App",    sub: "React Native",    icon: Cpu,          layer: "frontend",
    stack: "React Native · Hermes", responsibilities: ["Push notifications", "On-the-go incident response"], capabilities: ["Biometric login","Offline cache"],
    metrics: [{label:"Crash-free",value:"99.94%"}] },
  { id: "admin",   label: "Sentinel",      sub: "Operator console", icon: Eye,         layer: "frontend",
    stack: "React · Internal-only chrome", responsibilities: ["Cross-tenant operator view", "Feature flags & quotas"],
    capabilities: ["Impersonation","Banner broadcast","Audit replay"], metrics: [{label:"Sessions /d",value:"34"}], goto: "/debugger" },
  { id: "bot",     label: "AI Chatbot",    sub: "Floating",         icon: MessageCircle, layer: "frontend",
    stack: "React · Ollama WS", responsibilities: ["Context-aware Q&A", "Streamed responses"], capabilities: ["Draggable","Resizable","Page-aware"],
    metrics: [{label:"Tokens/s",value:"42"}] },

  // Gateway
  { id: "gateway", label: "API Gateway",   sub: "Kong / Envoy",     icon: Network,      layer: "gateway",
    stack: "Envoy · Kong", responsibilities: ["AuthN + AuthZ", "Rate limiting", "Routing"],
    capabilities: ["mTLS","WAF","Quotas per plan"], metrics: [{label:"RPS",value:"12.4k"},{label:"p99",value:"84ms"}] },

  // Services
  { id: "security", label: "Security Analyzer", sub: "Threat & vuln", icon: ShieldAlert, layer: "services",
    stack: "Go · Kafka consumers", responsibilities: ["Threat intel ingestion","Vulnerability correlation","Incident lifecycle"],
    capabilities: ["KEV feed sync","CVE → asset map","SLA tracking"], metrics: [{label:"Open incidents",value:"7"}], goto: "/security" },
  { id: "compliance", label: "Compliance Manager", sub: "Frameworks", icon: ClipboardCheck, layer: "services",
    stack: "Node · Temporal", responsibilities: ["Control mapping","Evidence collection","Audit-ready reports"],
    capabilities: ["SOC 2","ISO 27001","HIPAA","PCI DSS"], metrics: [{label:"Coverage",value:"94%"}], goto: "/compliance" },
  { id: "analysis", label: "Analysis Engine", sub: "SAST/SCA/IaC", icon: FileSearch, layer: "services",
    stack: "Rust workers", responsibilities: ["Static / IaC / container scans","Findings normalization"],
    capabilities: ["Parallel sharding","SBOM gen","Dependency graph"], metrics: [{label:"Scans/d",value:"3,182"}], goto: "/analysis" },
  { id: "incident", label: "Incident Response", sub: "Playbooks", icon: Bell, layer: "services",
    stack: "Temporal workflows", responsibilities: ["Playbook execution","Pager escalation","Post-mortems"],
    capabilities: ["PagerDuty","Slack","Status pages"], metrics: [{label:"MTTR",value:"38 min"}] },
  { id: "rules",    label: "Rules Engine",    sub: "Correlation", icon: Shield, layer: "services",
    stack: "Flink · CEL", responsibilities: ["Custom rule evaluation","ML-aided correlation","Event enrichment"],
    capabilities: ["Streaming joins","ML scoring"], metrics: [{label:"Events/s",value:"58k"}] },
  { id: "notifier", label: "Notifier",        sub: "Multi-channel", icon: Mail, layer: "services",
    stack: "Node · BullMQ", responsibilities: ["Email / Slack / SMS","Templates","Throttling"],
    capabilities: ["Per-tenant DKIM","Deduping"], metrics: [{label:"Sent/d",value:"21k"}] },
  { id: "observ",   label: "Observability",   sub: "OTel collector", icon: Activity, layer: "services",
    stack: "OpenTelemetry", responsibilities: ["Metrics/logs/traces collection","Forwarding to backends"],
    capabilities: ["Tail-sampling","Resource detection"], metrics: [{label:"Spans/s",value:"94k"}] },

  // Data
  { id: "pg",       label: "PostgreSQL",      sub: "Primary",        icon: Database, layer: "data",
    stack: "PostgreSQL 16", responsibilities: ["Tenants/users/findings","Row-level isolation","PITR"],
    capabilities: ["Logical replication","BYOK KMS"], metrics: [{label:"Storage",value:"4.1 TB"}] },
  { id: "redis",    label: "Redis",           sub: "Cache/Sessions", icon: Boxes,    layer: "data",
    stack: "Redis 7 cluster", responsibilities: ["Sessions","API cache","Realtime counters"], capabilities: ["Cluster mode","TLS"], metrics: [{label:"Hit ratio",value:"96%"}] },
  { id: "es",       label: "Elasticsearch",   sub: "Logs/Search",    icon: FileSearch, layer: "data",
    stack: "Elasticsearch 8", responsibilities: ["Log storage","Full-text search","Aggregations"], capabilities: ["ILM","Cold tier"], metrics: [{label:"Index size",value:"18 TB"}] },
  { id: "s3",       label: "Object Storage",  sub: "S3-compatible",  icon: Cloud,    layer: "data",
    stack: "AWS S3 + KMS", responsibilities: ["Evidence files","SBOMs","Reports"], capabilities: ["Versioning","Object Lock"], metrics: [{label:"Objects",value:"112M"}] },

  // External
  { id: "ollama",   label: "Ollama AI",       sub: "Chatbot model",  icon: Bot,       layer: "external",
    stack: "Ollama", responsibilities: ["LLM hosting","Streaming"], capabilities: ["Multi-model","On-prem"], metrics: [{label:"Avg latency",value:"230 ms"}] },
  { id: "glpi",     label: "GLPI",            sub: "Ticketing",       icon: Webhook,  layer: "external",
    stack: "GLPI", responsibilities: ["Ticket sync","Bi-directional updates"], capabilities: ["Webhooks","Field mapping"], metrics: [{label:"Synced",value:"99.7%"}] },
  { id: "git",      label: "Git / CI/CD",     sub: "GitHub / GitLab", icon: GitBranch, layer: "external",
    stack: "GitHub Actions · GitLab CI", responsibilities: ["Scan triggers","SBOM ingestion"], capabilities: ["OIDC","Status checks"], metrics: [{label:"Repos",value:"312"}] },
  { id: "cloud",    label: "Cloud Providers", sub: "AWS / Azure / GCP", icon: Cloud,   layer: "external",
    stack: "AWS · Azure · GCP", responsibilities: ["Asset discovery","Policy evaluation"], capabilities: ["Cross-account roles","SCPs"], metrics: [{label:"Accounts",value:"58"}] },

  // Infra
  { id: "k8s",      label: "Kubernetes",      sub: "EKS / AKS / GKE", icon: Container, layer: "infra",
    stack: "EKS · Istio", responsibilities: ["Workload orchestration","mTLS mesh","Autoscaling"], capabilities: ["HPA","KEDA"], metrics: [{label:"Pods",value:"942"}] },
  { id: "prom",     label: "Prometheus",      sub: "Metrics",         icon: Activity,  layer: "infra",
    stack: "Prometheus + Thanos", responsibilities: ["Scrape metrics","Long-term storage"], capabilities: ["Federation","Downsampling"], metrics: [{label:"Series",value:"9.8M"}] },
  { id: "grafana",  label: "Grafana",         sub: "Dashboards",      icon: Eye,       layer: "infra",
    stack: "Grafana", responsibilities: ["Dashboards","Alerting"], capabilities: ["Unified data sources"], metrics: [{label:"Dashboards",value:"127"}] },
  { id: "jaeger",   label: "Jaeger",          sub: "Traces",          icon: Activity,  layer: "infra",
    stack: "Jaeger", responsibilities: ["Distributed tracing","Span storage"], capabilities: ["Adaptive sampling"], metrics: [{label:"Spans/d",value:"4.2B"}] },
];

// ---------- Flows ------------------------------------------------------------

type Flow = { id: string; name: string; description: string; icon: React.ComponentType<any>; color: string;
  steps: { node: string; title: string; description: string }[] };

const flows: Flow[] = [
  { id: "scan", name: "Security Scan", icon: ShieldAlert, color: "#D13212",
    description: "End-to-end path of a code-scan request, from UI to findings displayed back.",
    steps: [
      { node: "web",      title: "User triggers scan",     description: "Operator hits 'Run scan' in the Code Analysis page." },
      { node: "gateway",  title: "Gateway authorizes",     description: "Envoy validates JWT, applies rate limits and forwards." },
      { node: "security", title: "Security Analyzer routes",description: "Security Analyzer enqueues a job for the requested scan type." },
      { node: "analysis", title: "Analysis Engine runs",    description: "Workers run SAST/SCA/IaC/container scans in parallel." },
      { node: "rules",    title: "Rules Engine correlates", description: "Findings are correlated, deduped and severity-scored." },
      { node: "pg",       title: "Findings persisted",      description: "Normalized findings are written to PostgreSQL." },
      { node: "notifier", title: "Notifier alerts",         description: "If thresholds exceeded, alerts go out via Slack/email." },
      { node: "web",      title: "Dashboard updates",       description: "Realtime UI updates the findings table for the user." },
    ] },
  { id: "compliance", name: "Compliance Assessment", icon: ClipboardCheck, color: "#1D8102",
    description: "Scheduled control assessment with automated evidence collection.",
    steps: [
      { node: "observ",     title: "Scheduler fires",        description: "OTel collector triggers the daily assessment workflow." },
      { node: "compliance", title: "Compliance Manager runs", description: "Walks every framework's control mapping." },
      { node: "analysis",   title: "Evidence collected",      description: "Reuses recent scan output as evidence artifacts." },
      { node: "s3",         title: "Evidence stored",         description: "Immutable evidence stored in object storage with Object Lock." },
      { node: "pg",         title: "Scores written",          description: "Per-control + framework-level scores written." },
      { node: "notifier",   title: "Stakeholders notified",   description: "GRC owners receive the weekly summary." },
    ] },
  { id: "incident", name: "Incident Response", icon: Bell, color: "#FF9900",
    description: "From threat detection to resolution and post-mortem.",
    steps: [
      { node: "rules",    title: "Threat detected",       description: "Rules Engine correlates an event into a P1 alert." },
      { node: "incident", title: "Playbook runs",          description: "Temporal workflow executes the matching playbook." },
      { node: "notifier", title: "Pager fires",            description: "PagerDuty pages on-call; Slack channel opened." },
      { node: "admin",    title: "Operator triages",       description: "Operator console shows the cross-tenant blast radius." },
      { node: "pg",       title: "Timeline persisted",     description: "Full incident timeline persisted for audit + replay." },
    ] },
  { id: "chat", name: "AI Chat", icon: MessageCircle, color: "#0972D3",
    description: "Floating chatbot answer flow.",
    steps: [
      { node: "bot",      title: "User asks",             description: "Floating bot captures the message and current context." },
      { node: "gateway",  title: "Gateway routes",         description: "Auth, rate limiting, then forwarded to Ollama." },
      { node: "ollama",   title: "LLM streams",            description: "Ollama streams tokens back over a WebSocket." },
      { node: "bot",      title: "UI renders",             description: "Bot renders the streamed answer in the bubble." },
    ] },
  { id: "auth", name: "Authentication", icon: KeyRound, color: "#7B61FF",
    description: "Login + JWT-based authorization for an API request.",
    steps: [
      { node: "web",      title: "User submits creds",     description: "Login form posts to the gateway." },
      { node: "gateway",  title: "Validates + signs",      description: "Issues a short-lived JWT; refresh stored as httpOnly cookie." },
      { node: "redis",    title: "Session cached",          description: "Session metadata stored in Redis with TTL." },
      { node: "pg",       title: "User read",               description: "User row + roles fetched from PostgreSQL." },
      { node: "web",      title: "Console loads",           description: "App resumes with the new session." },
    ] },
  { id: "obs", name: "Observability Pipeline", icon: Activity, color: "#146EB4",
    description: "Telemetry from every service flows to backends.",
    steps: [
      { node: "k8s",     title: "Sidecars emit",          description: "OTel sidecars batch metrics/logs/traces." },
      { node: "observ",  title: "Collector enriches",      description: "Tail-sampled, enriched with resource attributes." },
      { node: "prom",    title: "Metrics stored",          description: "Metrics shipped to Prometheus + Thanos for long-term." },
      { node: "es",      title: "Logs indexed",            description: "Logs indexed in Elasticsearch with ILM policies." },
      { node: "jaeger",  title: "Traces stored",           description: "Spans stored in Jaeger with adaptive sampling." },
      { node: "grafana", title: "Dashboards updated",      description: "Grafana dashboards reflect new data within seconds." },
    ] },
];

// ---------- Page -------------------------------------------------------------

export default function BlueprintPage() {
  const [flowId, setFlowId] = useState<string>(flows[0].id);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<0.5 | 1 | 2 | 4>(1);
  const [hoverLayer, setHoverLayer] = useState<LayerId | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);

  const flow = useMemo(() => flows.find((f) => f.id === flowId)!, [flowId]);
  const activeNode = flow.steps[step]?.node;
  const prevNode = step > 0 ? flow.steps[step - 1].node : null;

  // Autoplay through steps when playing.
  useEffect(() => {
    if (!playing) return;
    const interval = 1500 / speed;
    const id = window.setTimeout(() => {
      setStep((s) => (s + 1 < flow.steps.length ? s + 1 : (setPlaying(false), s)));
    }, interval);
    return () => clearTimeout(id);
  }, [playing, step, speed, flow.steps.length]);

  // Capture an SVG ref to draw connector arrows between layers.
  const containerRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const [edge, setEdge] = useState<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  useEffect(() => {
    if (!prevNode || !activeNode) { setEdge(null); return; }
    const a = nodeRefs.current[prevNode]; const b = nodeRefs.current[activeNode];
    const c = containerRef.current; if (!a || !b || !c) { setEdge(null); return; }
    const ra = a.getBoundingClientRect(); const rb = b.getBoundingClientRect(); const rc = c.getBoundingClientRect();
    setEdge({
      x1: ra.left + ra.width / 2 - rc.left,
      y1: ra.top + ra.height / 2 - rc.top,
      x2: rb.left + rb.width / 2 - rc.left,
      y2: rb.top + rb.height / 2 - rc.top,
    });
  }, [prevNode, activeNode]);

  // Pick the node that is currently highlighted/visible to the side panel.
  const focusedNodeId = selectedNode ?? activeNode;
  const focusedNode = nodes.find((n) => n.id === focusedNodeId) ?? null;
  const FocusedIcon = focusedNode?.icon ?? Workflow;

  return (
    <div>
      <PageHeader
        title="Debugger Blueprint"
        description="Icon-driven, interactive architectural map of the entire Sentinel platform — pick a scenario and watch the request flow."
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Debugger Blueprint" }]}
        actions={
          <>
            <AwsButton onClick={() => { setStep(0); setPlaying(false); }}><RotateCcw className="size-3.5" />Reset</AwsButton>
            {playing
              ? <AwsButton variant="primary" onClick={() => setPlaying(false)}><Pause className="size-3.5" />Pause</AwsButton>
              : <AwsButton variant="primary" onClick={() => { if (step === flow.steps.length - 1) setStep(0); setPlaying(true); }}><Play className="size-3.5" />Simulate</AwsButton>}
          </>
        }
      />

      <div className="p-6 grid grid-cols-12 gap-4">
        <div className="col-span-12 lg:col-span-3 space-y-3">
          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] text-sm font-semibold text-[var(--aws-navy)] flex items-center gap-2"><Filter className="size-4" />Scenarios</div>
            <ul className="p-1.5">
              {flows.map((f) => {
                const Icon = f.icon;
                return (
                  <li key={f.id}>
                    <button onClick={() => { setFlowId(f.id); setStep(0); setPlaying(false); setSelectedNode(null); }}
                      className={`w-full text-left flex items-center gap-2 px-2.5 py-2 rounded text-sm ${flowId === f.id
                        ? "bg-[var(--aws-orange)]/10 text-[var(--aws-navy)] font-semibold"
                        : "text-[var(--aws-navy)] hover:bg-[var(--aws-surface-alt)]"}`}>
                      <span className="size-7 rounded flex items-center justify-center" style={{ backgroundColor: `${f.color}1A`, color: f.color }}><Icon className="size-4" /></span>
                      <span className="flex-1">{f.name}</span>
                      <span className="text-[10px] text-[var(--aws-text-muted)]">{f.steps.length} steps</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="bg-white border border-[var(--aws-border)] rounded p-4">
            <div className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Active flow</div>
            <div className="text-sm font-semibold text-[var(--aws-navy)] flex items-center gap-2"><flow.icon className="size-4" style={{ color: flow.color }} />{flow.name}</div>
            <p className="text-xs text-[var(--aws-text-muted)] mt-2">{flow.description}</p>
            <div className="flex items-center gap-2 mt-3">
              <AwsButton onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}><ChevronLeft className="size-3.5" />Back</AwsButton>
              <AwsButton onClick={() => setStep((s) => Math.min(flow.steps.length - 1, s + 1))} disabled={step === flow.steps.length - 1}>Next<ChevronRight className="size-3.5" /></AwsButton>
            </div>
            <div className="mt-3">
              <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Speed</div>
              <div className="flex gap-1">
                {[0.5, 1, 2, 4].map((s) => (
                  <button key={s} onClick={() => setSpeed(s as any)}
                    className={`text-xs px-2 py-1 rounded border ${speed === s ? "bg-[var(--aws-navy)] text-white border-[var(--aws-navy)]" : "bg-white text-[var(--aws-navy)] border-[var(--aws-border)]"}`}>{s}×</button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div ref={containerRef} className="col-span-12 lg:col-span-6 relative bg-white border border-[var(--aws-border)] rounded p-4 overflow-hidden">
          <svg className="absolute inset-0 w-full h-full pointer-events-none" style={{ overflow: "visible" }}>
            <defs>
              <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                <path d="M0,0 L10,5 L0,10 z" fill="#FF9900" />
              </marker>
            </defs>
            {edge && (
              <line x1={edge.x1} y1={edge.y1} x2={edge.x2} y2={edge.y2}
                stroke="#FF9900" strokeWidth="2" strokeDasharray="6 5"
                markerEnd="url(#arrow)" className="animate-pulse" />
            )}
          </svg>

          <div className="space-y-3 relative">
            {layers.map((layer) => {
              const dim = hoverLayer && hoverLayer !== layer.id;
              return (
                <div key={layer.id} onMouseEnter={() => setHoverLayer(layer.id)} onMouseLeave={() => setHoverLayer(null)}
                     className={`rounded border ${dim ? "opacity-30" : "opacity-100"} transition-opacity`}
                     style={{ borderColor: `${layer.tint}40`, backgroundColor: `${layer.tint}08` }}>
                  <div className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider" style={{ color: layer.tint }}>{layer.title}</div>
                  <div className="px-3 pb-3 grid grid-cols-2 md:grid-cols-4 gap-2">
                    {nodes.filter((n) => n.layer === layer.id).map((n) => {
                      const Icon = n.icon;
                      const isActive = n.id === activeNode;
                      const isPrev = n.id === prevNode;
                      const isSelected = selectedNode === n.id;
                      return (
                        <button key={n.id} ref={(el) => { nodeRefs.current[n.id] = el; }}
                          onClick={() => setSelectedNode((s) => (s === n.id ? null : n.id))}
                          className={`text-left p-2 rounded border bg-white transition-all
                            ${isActive ? "ring-2 ring-[var(--aws-orange)] border-[var(--aws-orange)] shadow-md scale-[1.02]" : ""}
                            ${isPrev && !isActive ? "ring-1 ring-[var(--aws-orange)]/60 border-[var(--aws-orange)]/50" : ""}
                            ${isSelected && !isActive ? "ring-2 ring-[var(--aws-info)] border-[var(--aws-info)]" : ""}
                            ${!isActive && !isPrev && !isSelected ? "border-[var(--aws-border)] hover:border-[var(--aws-navy)]" : ""}`}>
                          <div className="flex items-center gap-1.5">
                            <span className="size-7 rounded shrink-0 flex items-center justify-center text-white" style={{ backgroundColor: layer.tint }}>
                              <Icon className="size-3.5" />
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="text-[12px] font-semibold text-[var(--aws-navy)] truncate">{n.label}</div>
                              {n.sub && <div className="text-[10px] text-[var(--aws-text-muted)] truncate">{n.sub}</div>}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="col-span-12 lg:col-span-3 space-y-3">
          <div className="bg-white border border-[var(--aws-border)] rounded">
            <div className="px-4 py-3 border-b border-[var(--aws-border)] text-sm font-semibold text-[var(--aws-navy)] flex items-center gap-2"><Workflow className="size-4" />Flow steps</div>
            <ol className="p-1.5 space-y-0.5">
              {flow.steps.map((s, i) => {
                const node = nodes.find((n) => n.id === s.node);
                const Icon = node?.icon ?? Workflow;
                return (
                  <li key={i}>
                    <button onClick={() => { setStep(i); setPlaying(false); }}
                      className={`w-full text-left flex items-start gap-2 px-2.5 py-2 rounded ${step === i
                        ? "bg-[var(--aws-orange)]/10 text-[var(--aws-navy)]"
                        : "text-[var(--aws-navy)] hover:bg-[var(--aws-surface-alt)]"}`}>
                      <span className={`size-6 shrink-0 rounded-full flex items-center justify-center text-[11px] font-bold ${step === i ? "bg-[var(--aws-orange)] text-[var(--aws-navy)]" : "bg-[var(--aws-border)] text-[var(--aws-text-muted)]"}`}>{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold inline-flex items-center gap-1"><Icon className="size-3.5 text-[var(--aws-text-muted)]" />{s.title}</div>
                        <div className="text-xs text-[var(--aws-text-muted)] mt-0.5">{s.description}</div>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>

          {focusedNode && (
            <div className="bg-white border border-[var(--aws-border)] rounded">
              <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2">
                <span className="size-7 rounded text-white flex items-center justify-center" style={{ backgroundColor: layers.find((l) => l.id === focusedNode.layer)!.tint }}>
                  <FocusedIcon className="size-3.5" />
                </span>
                <div className="flex-1">
                  <div className="text-sm font-semibold text-[var(--aws-navy)]">{focusedNode.label}</div>
                  <div className="text-[11px] text-[var(--aws-text-muted)]">{focusedNode.sub} · {focusedNode.stack}</div>
                </div>
                <button onClick={() => setSelectedNode(null)} className="text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"><X className="size-3.5" /></button>
              </div>
              <div className="p-3 space-y-3 text-xs">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Responsibilities</div>
                  <ul className="list-disc pl-4 space-y-0.5 text-[var(--aws-navy)]">
                    {focusedNode.responsibilities.map((r) => <li key={r}>{r}</li>)}
                  </ul>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Key capabilities</div>
                  <div className="flex flex-wrap gap-1">
                    {focusedNode.capabilities.map((c) => (
                      <span key={c} className="text-[10px] px-1.5 py-0.5 rounded-sm bg-[var(--aws-surface-alt)] border border-[var(--aws-border)] text-[var(--aws-navy)]">{c}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Live metrics</div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {focusedNode.metrics.map((m) => (
                      <div key={m.label} className="bg-[var(--aws-surface-alt)] border border-[var(--aws-border)] rounded p-1.5">
                        <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)]">{m.label}</div>
                        <div className="text-sm font-semibold text-[var(--aws-navy)]">{m.value}</div>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Used in flows</div>
                  <ul className="space-y-0.5">
                    {flows.filter((fl) => fl.steps.some((s) => s.node === focusedNode.id)).map((fl) => (
                      <li key={fl.id}>
                        <button onClick={() => { setFlowId(fl.id); const idx = fl.steps.findIndex((s) => s.node === focusedNode.id); setStep(Math.max(0, idx)); setPlaying(false); }}
                          className="text-[var(--aws-info)] underline-offset-2 hover:underline">{fl.name}</button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
```

***

## 40. `src/pages/knowledge-base.tsx` (big architectural diagram + writeups)

```tsx
import { useEffect, useMemo, useRef, useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import {
  Library, Search, ZoomIn, ZoomOut, Maximize2, Printer, Download, ChevronRight, X,
  Globe, Smartphone, Eye, MessageCircle, Network, Shield, ClipboardCheck, FileSearch,
  Bell, ShieldHalf, Mail, Activity, Database, Boxes, Cloud, Bot, Webhook, GitBranch,
  Container, Cpu,
} from "lucide-react";

// ---------- Diagram data -----------------------------------------------------

type LayerId = "edge" | "frontend" | "gateway" | "services" | "data" | "external" | "infra";
type Node = {
  id: string; label: string; sub?: string; icon: React.ComponentType<any>;
  layer: LayerId; row: number; col: number;
  description: string; upstream: string[]; downstream: string[]; failures: string[]; goto?: string;
};

const layers: { id: LayerId; title: string; tint: string; y: number; height: number }[] = [
  { id: "edge",     title: "Edge & Identity",   tint: "#7B61FF", y: 0,    height: 130 },
  { id: "frontend", title: "Frontend",          tint: "#0972D3", y: 140,  height: 170 },
  { id: "gateway",  title: "API Gateway",       tint: "#FF9900", y: 320,  height: 110 },
  { id: "services", title: "Microservices",     tint: "#146EB4", y: 440,  height: 260 },
  { id: "data",     title: "Data & Storage",    tint: "#1D8102", y: 710,  height: 170 },
  { id: "external", title: "External systems",  tint: "#B7791F", y: 890,  height: 130 },
  { id: "infra",    title: "Infra & Observability", tint: "#5F6B7A", y: 1030, height: 60 },
];

const nodes: Node[] = [
  // Edge & Identity
  { id: "users", label: "End users", sub: "Browser / Mobile", icon: Cpu, layer: "edge", row: 0, col: 0,
    description: "Tenant operators, developers, auditors and AppSec engineers using the console.",
    upstream: [], downstream: ["waf"],
    failures: ["DNS resolution issues","Captive portal blocks WebSockets"] },
  { id: "waf", label: "Edge / CDN / WAF", sub: "CloudFront + WAF", icon: Globe, layer: "edge", row: 0, col: 1,
    description: "Terminates TLS, blocks common attacks, caches static assets, geo-routes to nearest region.",
    upstream: ["users"], downstream: ["web","mobile","admin","gateway"],
    failures: ["Bot rules false positives","Cache-poisoning suspected"] },
  { id: "idp", label: "Identity Provider", sub: "Okta / Azure AD", icon: ShieldHalf, layer: "edge", row: 0, col: 2,
    description: "External IdP via OIDC; issues short-lived JWTs that the gateway verifies.",
    upstream: ["users"], downstream: ["gateway"],
    failures: ["Clock skew between IdP and gateway","SCIM throttling"] },

  // Frontend
  { id: "web",    label: "Web App",         sub: "React + Vite",      icon: Globe,         layer: "frontend", row: 0, col: 0,
    description: "The tenant console (this app). Lazy-loaded routes, Shadcn UI, AWS-style chrome.",
    upstream: ["waf"], downstream: ["gateway"], failures: ["Browser cache stale","CSP blocks 3rd-party"],
    goto: "/" },
  { id: "mobile", label: "Mobile App",      sub: "React Native",      icon: Smartphone,    layer: "frontend", row: 0, col: 1,
    description: "Companion mobile app for on-call response and push notifications.",
    upstream: ["waf"], downstream: ["gateway"], failures: ["Token refresh loops","Background fetch killed"] },
  { id: "admin",  label: "Sentinel Console",sub: "Operator-only",     icon: Eye,           layer: "frontend", row: 0, col: 2,
    description: "Internal operator app. Lives at /debugger and is hidden from the tenant nav.",
    upstream: ["waf"], downstream: ["gateway"], failures: ["Impersonation token leak","Broadcast rate-limit"], goto: "/debugger" },
  { id: "bot",    label: "AI Chatbot",      sub: "Floating widget",   icon: MessageCircle, layer: "frontend", row: 0, col: 3,
    description: "Draggable, resizable AI assistant that streams answers contextually.",
    upstream: ["waf"], downstream: ["gateway","ollama"], failures: ["WebSocket disconnects","Model cold-start"] },

  // Gateway
  { id: "gateway", label: "API Gateway", sub: "Kong / Envoy", icon: Network, layer: "gateway", row: 0, col: 0,
    description: "AuthN/Z, rate limits, request shaping, blue/green traffic split.",
    upstream: ["web","mobile","admin","bot","idp","waf"],
    downstream: ["security","compliance","analysis","incident","rules","notifier","observ"],
    failures: ["Token validation failure","Per-plan rate limit hit","Upstream timeout"] },

  // Microservices
  { id: "security",   label: "Security Analyzer",  sub: "Threat & vuln",    icon: Shield,         layer: "services", row: 0, col: 0,
    description: "Threat intel ingestion, vulnerability lifecycle, incident bookkeeping.",
    upstream: ["gateway","rules"], downstream: ["pg","es","notifier"], failures: ["KEV feed lag","Asset mapping drift"], goto: "/security" },
  { id: "compliance", label: "Compliance Manager", sub: "Frameworks",       icon: ClipboardCheck, layer: "services", row: 0, col: 1,
    description: "Control mapping, evidence collection, audit-ready reports.",
    upstream: ["gateway","analysis"], downstream: ["pg","s3","notifier"], failures: ["Stale framework version","Evidence schema mismatch"], goto: "/compliance" },
  { id: "analysis",   label: "Analysis Engine",    sub: "SAST/SCA/IaC",     icon: FileSearch,     layer: "services", row: 0, col: 2,
    description: "Runs scanners in workers; emits normalized findings.",
    upstream: ["gateway","git"], downstream: ["pg","s3","rules"], failures: ["Scanner OOM","SBOM corruption"], goto: "/analysis" },
  { id: "incident",   label: "Incident Response",  sub: "Playbooks",         icon: Bell,           layer: "services", row: 0, col: 3,
    description: "Temporal workflows, paging, post-mortems and replays.",
    upstream: ["rules","security"], downstream: ["notifier","pg"], failures: ["PagerDuty webhook 5xx","Playbook deadlock"] },
  { id: "rules",      label: "Rules Engine",       sub: "Correlation",       icon: ShieldHalf,     layer: "services", row: 1, col: 0,
    description: "Streaming correlation, ML scoring, event enrichment.",
    upstream: ["analysis","security","observ"], downstream: ["incident","notifier"], failures: ["Backpressure on Kafka","ML drift"] },
  { id: "notifier",   label: "Notifier",           sub: "Multi-channel",     icon: Mail,           layer: "services", row: 1, col: 1,
    description: "Sends email/Slack/SMS; throttling and templates per tenant.",
    upstream: ["security","incident","compliance"], downstream: ["external-mail","glpi"], failures: ["DKIM rotation","Per-tenant rate limit"] },
  { id: "observ",     label: "Observability",      sub: "OTel collector",    icon: Activity,       layer: "services", row: 1, col: 2,
    description: "Collects metrics/logs/traces from every service, tail-samples, forwards.",
    upstream: ["security","compliance","analysis","incident","rules","notifier","gateway","admin"],
    downstream: ["prom","es","jaeger"], failures: ["Backpressure","Sampling misconfig"] },
  { id: "billing",    label: "Billing Service",    sub: "Plans & invoices",  icon: ClipboardCheck, layer: "services", row: 1, col: 3,
    description: "Plans, subscriptions, usage rollups, Stripe integration.",
    upstream: ["gateway"], downstream: ["pg","stripe"], failures: ["Stripe webhook replay","Usage drift"] },

  // Data
  { id: "pg",     label: "PostgreSQL",     sub: "Primary store",   icon: Database, layer: "data", row: 0, col: 0,
    description: "Tenants, users, findings, controls, billing rows. RLS per tenant.",
    upstream: ["security","compliance","analysis","incident","billing"], downstream: ["pg-replica"], failures: ["Replication lag","Long-running transactions"] },
  { id: "redis",  label: "Redis",          sub: "Cache + sessions",icon: Boxes,    layer: "data", row: 0, col: 1,
    description: "Session store, hot caches, realtime counters.",
    upstream: ["gateway","security","analysis"], downstream: [], failures: ["Eviction storms","Cluster slot rebalance"] },
  { id: "es",     label: "Elasticsearch",  sub: "Logs & search",   icon: FileSearch, layer: "data", row: 0, col: 2,
    description: "Log indices with ILM, full-text search.",
    upstream: ["observ","security"], downstream: [], failures: ["Index shards yellow","Disk watermark"] },
  { id: "s3",     label: "Object Storage", sub: "S3 + Object Lock",icon: Cloud,    layer: "data", row: 0, col: 3,
    description: "Evidence, SBOMs, reports. Object Lock for compliance.",
    upstream: ["compliance","analysis"], downstream: [], failures: ["KMS key revoke","Lifecycle misconfig"] },
  { id: "pg-replica", label: "PG Read Replicas", sub: "3 nodes", icon: Database, layer: "data", row: 1, col: 0,
    description: "Read scaling + HA + cross-region replicas.",
    upstream: ["pg"], downstream: [], failures: ["Replica lag > threshold"] },

  // External
  { id: "ollama", label: "Ollama AI",       sub: "Chatbot LLM",        icon: Bot,        layer: "external", row: 0, col: 0,
    description: "Self-hosted LLM; streams responses to the chatbot.",
    upstream: ["bot","gateway"], downstream: [], failures: ["Model OOM","Cold-start lag"] },
  { id: "glpi",   label: "GLPI",             sub: "Ticketing",          icon: Webhook,    layer: "external", row: 0, col: 1,
    description: "Bi-directional sync of incidents and tickets.",
    upstream: ["notifier"], downstream: [], failures: ["Webhook 5xx","Field mapping drift"] },
  { id: "git",    label: "Git / CI / CD",    sub: "GitHub / GitLab",     icon: GitBranch,  layer: "external", row: 0, col: 2,
    description: "Source of truth for code; triggers scans via OIDC.",
    upstream: [], downstream: ["analysis"], failures: ["OIDC token rotation","Rate-limit on PR comments"] },
  { id: "stripe", label: "Stripe",            sub: "Payments",           icon: Webhook,    layer: "external", row: 0, col: 3,
    description: "Card payments and invoices for billing.",
    upstream: ["billing"], downstream: [], failures: ["Webhook secret rotation","Disputes lifecycle"] },
  { id: "external-mail", label: "SMTP / Slack", sub: "Outbound channels", icon: Mail,     layer: "external", row: 1, col: 0,
    description: "Email gateway and Slack workspace integrations.",
    upstream: ["notifier"], downstream: [], failures: ["Slack token rotation","SPF/DKIM drift"] },

  // Infra & Observability
  { id: "k8s",     label: "Kubernetes",   sub: "EKS + Istio",   icon: Container, layer: "infra", row: 0, col: 0,
    description: "Orchestrates all services, mTLS mesh, HPA/KEDA autoscaling.",
    upstream: [], downstream: ["observ"], failures: ["Node not ready","CNI misconfig"] },
  { id: "prom",    label: "Prometheus",   sub: "+ Thanos",      icon: Activity,  layer: "infra", row: 0, col: 1,
    description: "Metrics scraping and long-term storage.",
    upstream: ["observ"], downstream: ["grafana"], failures: ["TSDB compaction","Scrape gaps"] },
  { id: "grafana", label: "Grafana",      sub: "Dashboards",    icon: Eye,       layer: "infra", row: 0, col: 2,
    description: "Unified dashboards and alerting on top of Prom/Loki/Jaeger.",
    upstream: ["prom","jaeger"], downstream: [], failures: ["Dashboard provisioning lag","Alert routing misconfig"] },
  { id: "jaeger",  label: "Jaeger",       sub: "Tracing",       icon: Activity,  layer: "infra", row: 0, col: 3,
    description: "Distributed tracing store with adaptive sampling.",
    upstream: ["observ"], downstream: ["grafana"], failures: ["Span drop > threshold"] },
];

// All edges in the diagram.
const edges: { from: string; to: string }[] = [
  ["users","waf"],["users","idp"],
  ["waf","web"],["waf","mobile"],["waf","admin"],["waf","bot"],["waf","gateway"],
  ["idp","gateway"],
  ["web","gateway"],["mobile","gateway"],["admin","gateway"],["bot","gateway"],["bot","ollama"],
  ["gateway","security"],["gateway","compliance"],["gateway","analysis"],["gateway","incident"],["gateway","rules"],["gateway","notifier"],["gateway","observ"],["gateway","billing"],
  ["security","pg"],["security","es"],["security","notifier"],["security","rules"],
  ["compliance","pg"],["compliance","s3"],["compliance","notifier"],
  ["analysis","pg"],["analysis","s3"],["analysis","rules"],
  ["rules","incident"],["rules","notifier"],
  ["incident","notifier"],["incident","pg"],
  ["notifier","external-mail"],["notifier","glpi"],
  ["billing","pg"],["billing","stripe"],
  ["observ","prom"],["observ","es"],["observ","jaeger"],
  ["pg","pg-replica"],
  ["k8s","observ"],["prom","grafana"],["jaeger","grafana"],
  ["git","analysis"],
].map(([from,to]) => ({ from, to }));

// ---------- Layout helpers ---------------------------------------------------

const W = 1600;
const H = 1100;
const COL_W = 360;
const NODE_W = 240;
const NODE_H = 56;

function nodePos(n: Node) {
  const layer = layers.find((l) => l.id === n.layer)!;
  const cols = Math.max(...nodes.filter((m) => m.layer === n.layer).map((m) => m.col)) + 1;
  const totalW = cols * COL_W;
  const xStart = (W - totalW) / 2 + COL_W / 2 - NODE_W / 2;
  return {
    x: xStart + n.col * COL_W,
    y: layer.y + 36 + n.row * (NODE_H + 14),
    cx: xStart + n.col * COL_W + NODE_W / 2,
    cy: layer.y + 36 + n.row * (NODE_H + 14) + NODE_H / 2,
  };
}

// ---------- Page -------------------------------------------------------------

export default function KnowledgeBasePage() {
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [fullscreen, setFullscreen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const dragRef = useRef<{ ox: number; oy: number } | null>(null);

  const filtered = useMemo(() => {
    if (!filter.trim()) return new Set(nodes.map((n) => n.id));
    const q = filter.toLowerCase();
    return new Set(nodes.filter((n) =>
      n.label.toLowerCase().includes(q) ||
      n.sub?.toLowerCase().includes(q) ||
      n.layer.toLowerCase().includes(q) ||
      n.id.toLowerCase().includes(q)
    ).map((n) => n.id));
  }, [filter]);

  const selectedNode = selected ? nodes.find((n) => n.id === selected) ?? null : null;
  const relatedEdges = useMemo(() => {
    if (!selected) return new Set<number>();
    const out = new Set<number>();
    edges.forEach((e, i) => { if (e.from === selected || e.to === selected) out.add(i); });
    return out;
  }, [selected]);

  // Drag-to-pan.
  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const d = dragRef.current; if (!d) return;
      setPan({ x: e.clientX - d.ox, y: e.clientY - d.oy });
    };
    const onUp = () => { dragRef.current = null; document.body.style.userSelect = ""; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    return () => { window.removeEventListener("mousemove", onMove); window.removeEventListener("mouseup", onUp); };
  }, []);

  const startPan = (e: React.MouseEvent) => {
    dragRef.current = { ox: e.clientX - pan.x, oy: e.clientY - pan.y };
    document.body.style.userSelect = "none";
  };

  const exportSvg = () => {
    if (!svgRef.current) return;
    const blob = new Blob([svgRef.current.outerHTML], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "sentinel-architecture.svg"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <PageHeader
        title="Knowledge Base"
        description="The full, real architectural diagram of the Sentinel platform plus operator-grade writeups for troubleshooting."
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Knowledge Base" }]}
        actions={
          <>
            <AwsButton onClick={exportSvg}><Download className="size-3.5" /> Export SVG</AwsButton>
            <AwsButton onClick={() => window.print()}><Printer className="size-3.5" /> Print runbook</AwsButton>
          </>
        }
      />

      <div className="p-6 space-y-6">
        {/* Toolbar */}
        <div className="bg-white border border-[var(--aws-border)] rounded p-3 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 max-w-md">
            <Search className="size-4 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--aws-text-muted)]" />
            <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter nodes (try 'postgres', 'gateway', 'redis')…"
              className="w-full bg-white border border-[var(--input)] rounded h-8 pl-9 pr-3 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)]" />
          </div>
          <AwsButton onClick={() => setZoom((z) => Math.min(2, z + 0.1))}><ZoomIn className="size-3.5" />Zoom in</AwsButton>
          <AwsButton onClick={() => setZoom((z) => Math.max(0.4, z - 0.1))}><ZoomOut className="size-3.5" />Zoom out</AwsButton>
          <AwsButton onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}>Reset view</AwsButton>
          <AwsButton onClick={() => setFullscreen((f) => !f)}><Maximize2 className="size-3.5" />{fullscreen ? "Exit fullscreen" : "Fullscreen"}</AwsButton>
        </div>

        {/* Diagram canvas */}
        <div ref={wrapperRef} className={`bg-[#0F172A] border border-[var(--aws-border)] rounded overflow-hidden ${fullscreen ? "fixed inset-4 z-40" : ""}`}>
          <div onMouseDown={startPan} className="w-full h-[680px] cursor-grab active:cursor-grabbing relative overflow-hidden">
            <svg ref={svgRef} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet"
              className="w-full h-full" style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: "center center" }}>
              <defs>
                <marker id="kb-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                  <path d="M0,0 L10,5 L0,10 z" fill="#9CA3AF" />
                </marker>
                <marker id="kb-arrow-hi" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0,0 L10,5 L0,10 z" fill="#FF9900" />
                </marker>
              </defs>

              {/* Layer bands */}
              {layers.map((l) => (
                <g key={l.id}>
                  <rect x={20} y={l.y} width={W - 40} height={l.height} rx={12}
                    fill={`${l.tint}10`} stroke={`${l.tint}40`} />
                  <text x={36} y={l.y + 22} fill={l.tint} fontSize="13" fontWeight={700} style={{ textTransform: "uppercase", letterSpacing: 1.5 }}>{l.title}</text>
                </g>
              ))}

              {/* Edges */}
              {edges.map((e, i) => {
                const a = nodes.find((n) => n.id === e.from); const b = nodes.find((n) => n.id === e.to);
                if (!a || !b) return null;
                const pa = nodePos(a); const pb = nodePos(b);
                const hi = relatedEdges.has(i);
                return (
                  <line key={i} x1={pa.cx} y1={pa.cy + NODE_H/2} x2={pb.cx} y2={pb.cy - NODE_H/2}
                    stroke={hi ? "#FF9900" : "#374151"} strokeWidth={hi ? 2.2 : 1.2}
                    markerEnd={hi ? "url(#kb-arrow-hi)" : "url(#kb-arrow)"}
                    opacity={hi ? 1 : 0.55} />
                );
              })}

              {/* Nodes */}
              {nodes.map((n) => {
                const p = nodePos(n);
                const layer = layers.find((l) => l.id === n.layer)!;
                const isSelected = selected === n.id;
                const dim = filter.trim() && !filtered.has(n.id);
                return (
                  <g key={n.id} transform={`translate(${p.x},${p.y})`} style={{ cursor: "pointer", opacity: dim ? 0.25 : 1 }}
                     onClick={() => setSelected((s) => (s === n.id ? null : n.id))}>
                    <rect width={NODE_W} height={NODE_H} rx={10}
                      fill="#FFFFFF"
                      stroke={isSelected ? "#FF9900" : layer.tint}
                      strokeWidth={isSelected ? 3 : 1.5} />
                    <rect x={0} y={0} width={6} height={NODE_H} rx={3} fill={layer.tint} />
                    <foreignObject x={16} y={8} width={NODE_W - 24} height={NODE_H - 16}>
                      <NodeIcon node={n} tint={layer.tint} />
                    </foreignObject>
                    <text x={NODE_W - 10} y={16} textAnchor="end" fontSize="9" fill="#5F6B7A" style={{ letterSpacing: 1.2, textTransform: "uppercase", fontWeight: 700 }}>{n.id}</text>
                  </g>
                );
              })}
            </svg>
            {fullscreen && (
              <button onClick={() => setFullscreen(false)} className="absolute top-3 right-3 size-8 rounded-full bg-white text-[var(--aws-navy)] shadow flex items-center justify-center"><X className="size-4" /></button>
            )}
          </div>
        </div>

        {/* Layer legend */}
        <div className="flex flex-wrap gap-2">
          {layers.map((l) => (
            <span key={l.id} className="inline-flex items-center gap-1.5 text-xs px-2 py-1 rounded border" style={{ borderColor: `${l.tint}60`, color: l.tint }}>
              <span className="size-2 rounded-full" style={{ backgroundColor: l.tint }} />
              {l.title}
            </span>
          ))}
        </div>

        {/* Writeups */}
        <div className="grid grid-cols-12 gap-4">
          <article className="col-span-12 lg:col-span-8 bg-white border border-[var(--aws-border)] rounded p-5 space-y-4">
            <h2 className="text-lg font-semibold text-[var(--aws-navy)] flex items-center gap-2"><Library className="size-5 text-[var(--aws-orange)]" /> Platform overview</h2>
            <p className="text-sm text-[var(--aws-navy)] leading-relaxed">
              Sentinel runs three logical planes — <strong>data plane</strong> (microservices that process workloads),
              <strong> control plane</strong> (gateway + identity + policy) and <strong>user plane</strong> (tenant console + operator console + chatbot).
              A request from a tenant browser hits the WAF, gets authenticated against the IdP, is routed by the gateway, and fans out to one or more
              microservices that read/write the data layer. Cross-cutting concerns (audit, telemetry, policy evaluation) are handled by the platform itself
              without each service re-implementing them.
            </p>

            <h3 className="font-semibold text-[var(--aws-navy)] mt-4">Quick-fact cheat sheet</h3>
            <ul className="text-sm list-disc pl-5 space-y-1 text-[var(--aws-navy)]">
              <li><strong>Stack:</strong> React/Vite (UI), Node + Go + Rust (services), PostgreSQL + Redis + Elasticsearch + S3 (data), Kubernetes (compute), OTel + Prom + Grafana + Jaeger (observability).</li>
              <li><strong>Regions:</strong> us-west-2 (primary), us-east-1, eu-west-1, ap-southeast-1. Active-active for stateless services, active-passive for PG.</li>
              <li><strong>Isolation:</strong> Tenant per Postgres schema with row-level security; per-tenant KMS envelope keys.</li>
            </ul>

            <h3 className="font-semibold text-[var(--aws-navy)] mt-4">Layer-by-layer reference</h3>
            {layers.map((l) => (
              <div key={l.id}>
                <div className="text-[11px] uppercase tracking-wider font-bold" style={{ color: l.tint }}>{l.title}</div>
                <p className="text-sm text-[var(--aws-text-muted)] mt-0.5">{layerBlurbs[l.id]}</p>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {nodes.filter((n) => n.layer === l.id).map((n) => (
                    <button key={n.id} onClick={() => { setSelected(n.id); wrapperRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                      className="text-xs px-2 py-0.5 rounded-sm border bg-white text-[var(--aws-navy)]" style={{ borderColor: `${l.tint}60` }}>
                      {n.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}

            <h3 className="font-semibold text-[var(--aws-navy)] mt-4">Key data flows</h3>
            <ol className="text-sm list-decimal pl-5 space-y-1 text-[var(--aws-navy)]">
              <li><strong>Security Scan:</strong> User → Gateway → Security Analyzer → Analysis Engine → Rules Engine → PostgreSQL → Notifier → UI.</li>
              <li><strong>Compliance Assessment:</strong> Scheduler → Compliance Manager → Analysis Engine (evidence) → S3 → PostgreSQL → Notifier.</li>
              <li><strong>Incident Response:</strong> Rules → Incident Response → Notifier → Operator → PostgreSQL (timeline).</li>
              <li><strong>AI Chat:</strong> Chatbot → Gateway → Ollama → Streamed reply.</li>
              <li><strong>Authentication:</strong> Web → Gateway (IdP) → Redis (session) → PostgreSQL (user roles).</li>
              <li><strong>Observability:</strong> K8s sidecars → OTel collector → Prometheus + Elasticsearch + Jaeger → Grafana.</li>
            </ol>

            <h3 className="font-semibold text-[var(--aws-navy)] mt-4">Troubleshooting matrix</h3>
            <div className="border border-[var(--aws-border)] rounded overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-[var(--aws-surface-alt)] text-xs uppercase text-[var(--aws-text-muted)]">
                  <tr>
                    <th className="text-left px-3 py-2">Symptom</th>
                    <th className="text-left px-3 py-2">Most likely component</th>
                    <th className="text-left px-3 py-2">First check</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--aws-border)]">
                  {troubleMatrix.map((row) => (
                    <tr key={row.symptom}>
                      <td className="px-3 py-2">{row.symptom}</td>
                      <td className="px-3 py-2">
                        <button onClick={() => { setSelected(row.componentId); wrapperRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }}
                          className="text-[var(--aws-info)] underline-offset-2 hover:underline">
                          {nodes.find((n) => n.id === row.componentId)?.label ?? row.componentId}
                        </button>
                      </td>
                      <td className="px-3 py-2 text-[var(--aws-text-muted)]">{row.check}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <h3 className="font-semibold text-[var(--aws-navy)] mt-4">Operator triage checklist</h3>
            <ol className="text-sm list-decimal pl-5 space-y-1 text-[var(--aws-navy)]">
              <li>Confirm scope in <em>Sentinel → Regions</em> — global or single-region?</li>
              <li>Check the <em>System announcement banner</em>; is there a known incident already?</li>
              <li>Open <em>Debugger Blueprint</em>, pick the relevant flow, walk the steps.</li>
              <li>Drill into the suspected component here in the Knowledge Base; review failure modes.</li>
              <li>Capture audit log entries (Sentinel → Audit log) before any mitigation.</li>
              <li>Apply runbook from <em>Sentinel → Runbooks</em>. Log every action.</li>
            </ol>
          </article>

          <aside className="col-span-12 lg:col-span-4">
            {!selectedNode ? (
              <div className="bg-white border border-[var(--aws-border)] rounded p-5 text-sm text-[var(--aws-text-muted)]">
                Select a node on the diagram to inspect it. Use the filter box above to highlight only the components relevant to your investigation.
              </div>
            ) : (
              <div className="bg-white border border-[var(--aws-border)] rounded">
                <div className="px-4 py-3 border-b border-[var(--aws-border)] flex items-center gap-2">
                  <span className="size-7 rounded text-white flex items-center justify-center" style={{ backgroundColor: layers.find((l) => l.id === selectedNode.layer)!.tint }}>
                    <selectedNode.icon className="size-3.5" />
                  </span>
                  <div className="flex-1">
                    <div className="text-sm font-semibold text-[var(--aws-navy)]">{selectedNode.label}</div>
                    <div className="text-[11px] text-[var(--aws-text-muted)]">{selectedNode.sub} · layer: {selectedNode.layer}</div>
                  </div>
                  <button onClick={() => setSelected(null)} className="text-[var(--aws-text-muted)] hover:text-[var(--aws-navy)]"><X className="size-3.5" /></button>
                </div>
                <div className="p-4 space-y-3 text-sm">
                  <p className="text-[var(--aws-navy)]">{selectedNode.description}</p>
                  <Block title="Upstream callers" items={selectedNode.upstream} onClick={(id) => setSelected(id)} />
                  <Block title="Downstream dependencies" items={selectedNode.downstream} onClick={(id) => setSelected(id)} />
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">Common failure modes</div>
                    <ul className="list-disc pl-4 space-y-0.5 text-[var(--aws-navy)] text-sm">
                      {selectedNode.failures.map((f) => <li key={f}>{f}</li>)}
                    </ul>
                  </div>
                  {selectedNode.goto && (
                    #Go to {selectedNode.label} <ChevronRight className="size-3.5" /></a>
                  )}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

const layerBlurbs: Record<LayerId, string> = {
  edge:     "Everything before the gateway: users, the CDN/WAF, and the external identity provider.",
  frontend: "The Vite/React tenant console, the React Native mobile companion, the operator-only console, and the floating AI assistant.",
  gateway:  "The single ingress for all services. Centralizes authN/Z, rate limits, blue/green and per-plan quotas.",
  services: "All business logic. Stateless, horizontally scalable, communicates via Kafka + HTTP and writes only to its owned data store.",
  data:     "The system of record. PostgreSQL primary with read replicas, Redis for hot paths, Elasticsearch for search/logs, and S3 for blobs.",
  external: "Third-party systems Sentinel integrates with via signed webhooks or OIDC.",
  infra:    "The platform substrate — Kubernetes and the observability stack that surfaces health, metrics, traces and logs.",
};

const troubleMatrix = [
  { symptom: "Login spinner / 401s storm",            componentId: "gateway", check: "Validate JWT signature + clock skew with IdP; check rate-limit counters per tenant." },
  { symptom: "Slow dashboards / charts blank",        componentId: "pg",      check: "Check primary-replica lag and slow query log; verify Redis hit ratio (>90%)." },
  { symptom: "AI chat not streaming",                  componentId: "ollama", check: "Test WS handshake at gateway; verify model isn't cold-starting; check WAF rules." },
  { symptom: "Invoices not generated",                componentId: "stripe", check: "Replay last Stripe webhook in Sentinel → Audit log; verify signing secret was rotated correctly." },
  { symptom: "No new findings after scan",            componentId: "analysis", check: "Check worker pod logs in K8s; confirm SBOM upload to S3 succeeded; look for OOM kills." },
  { symptom: "Pages render but no metrics in Grafana",componentId: "observ", check: "Verify OTel collector has not back-pressured; check Prom scrape config and Jaeger sampling." },
  { symptom: "ISO 27001 evidence missing",            componentId: "compliance", check: "Confirm Compliance Manager nightly workflow succeeded; check S3 Object Lock retention." },
  { symptom: "Pager not firing on P1",                componentId: "incident", check: "Check Temporal workflow status; verify PagerDuty webhook reachable from cluster." },
];

function Block({ title, items, onClick }: { title: string; items: string[]; onClick: (id: string) => void }) {
  if (!items.length) return null;
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-[var(--aws-text-muted)] mb-1">{title}</div>
      <div className="flex flex-wrap gap-1">
        {items.map((id) => {
          const n = nodes.find((nn) => nn.id === id);
          if (!n) return null;
          return (
            <button key={id} onClick={() => onClick(id)}
              className="text-xs px-1.5 py-0.5 rounded-sm bg-[var(--aws-surface-alt)] border border-[var(--aws-border)] text-[var(--aws-navy)] hover:border-[var(--aws-orange)]">
              {n.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function NodeIcon({ node, tint }: { node: Node; tint: string }) {
  const Icon = node.icon;
  return (
    <div style={{ fontFamily: "inherit", display: "flex", alignItems: "center", gap: 8, height: "100%" }}>
      <div style={{ width: 28, height: 28, borderRadius: 6, background: `${tint}20`, color: tint, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon style={{ width: 14, height: 14 }} />
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 12, color: "#16191F", whiteSpace: "nowrap", textOverflow: "ellipsis", overflow: "hidden" }}>{node.label}</div>
        {node.sub && <div style={{ fontSize: 10, color: "#5F6B7A", whiteSpace: "nowrap" }}>{node.sub}</div>}
      </div>
    </div>
  );
}
```

***

## 🎓 What you've now got, end-to-end

That's the full repo — **40 files** numbered exactly the way they sit on disk. To summarise the separation you asked for in the last two requests:

1. **Public tenant console** (`/`, `/dashboard`, `/security`, `/compliance`, `/analysis`, `/infrastructure`, `/reports`, `/policies`, `/users`, `/billing`, `/settings`, `/docs`) is wrapped by `src/pages/_layout.tsx` and uses the **navy/orange AWS chrome** (`TopNav` + `Sidebar` + `Footer`). It does **not** link to anything under `/debugger`.
2. **Operator console** (`/debugger`, `/debugger/blueprint`, `/debugger/knowledge-base`) is wrapped by `src/pages/debugger/_layout.tsx` and uses the **dark-slate + red "Sentinel Operator"** chrome (`SentinelTopNav` + `SentinelSidebar`). The header carries the `Internal` pill, the red "Operator mode" banner, and the panoramic admin view is renamed to **"Sentinel — Platform Overview"**.
3. `src/pages/admin.tsx` exports a single component used in *two* ways via the `mode` prop:
   * `mode="standalone"` (still mounted internally for backwards compatibility if you ever wire it elsewhere) — renders its own `<PageHeader>`.
   * `mode="embedded"` (used by `/debugger`) — skips the header so the Sentinel chrome owns the top of the page.

Happy reviewing — the app is running, all four planes (public tenant, operator overview, Debugger Blueprint, Knowledge Base) are healthy, and the build is green. If anything looks off when you eyeball a specific file, just point at it and I'll explain or rework.

App generation completed successfully.

App generation completed successfully.

<caa-app-link orchardurl="https://orchard.eus-il301.gateway.prod.island.powerapps.com/" appname="DevSecOps Sentinel" containerid="34dc0951-fac6-4c0e-a297-830aeaa4a6f5" appid="34fb3dc3-2860-48aa-a62c-263c0b438a27" apiurl="https://orchard-harvest.eus-il301.gateway.prod.island.powerapps.com/api-proxy/34dc0951-fac6-4c0e-a297-830aeaa4a6f5" previewurl="https://orchard-harvest.eus-il301.gateway.prod.island.powerapps.com" isplanmode="False" modelname="">
</caa-app-link>

