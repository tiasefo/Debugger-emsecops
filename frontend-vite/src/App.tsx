import { Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import Layout from "./pages/_layout";
import SentinelLayout from "./pages/debugger/_layout";
import { queryClient } from "./lib/query-client";
import { AppProviders } from "@/components/system/AppProviders";
import HomePage from "./pages/index";
import { AppErrorBoundary } from "./components/system/AppErrorBoundary";
import RequireAuth from "@/components/system/RequireAuth";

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
const ApiReferencePage = lazy(() => import("./pages/api-reference"));
const StatusPage = lazy(() => import("./pages/status"));
const ChangelogPage = lazy(() => import("./pages/changelog"));
const AboutPage = lazy(() => import("./pages/about"));
const TrustCenterPage = lazy(() => import("./pages/trust-center"));
const CompanySecurityPage = lazy(() => import("./pages/company-security"));
const ContactPage = lazy(() => import("./pages/contact"));
const NotFoundPage = lazy(() => import("./pages/not-found"));
const SandboxPage = lazy(() => import("./pages/sandbox"));

// Auth pages — standalone full-screen routes (no Layout chrome).
const LoginPage    = lazy(() => import("./pages/login"));
const RegisterPage = lazy(() => import("./pages/register"));

// Sentinel operator console pages — mounted under /debugger/*.
// Hidden from the public tenant nav.
const SentinelOverviewPage = lazy(() => import("./pages/debugger/sentinel"));
const BlueprintPage = lazy(() => import("./pages/blueprint"));
const KnowledgeBasePage = lazy(() => import("./pages/knowledge-base"));
const AdminUsersPage = lazy(() => import("./pages/debugger/users"));
const AdminTenantsPage = lazy(() => import("./pages/debugger/tenants"));
const AdminScansPage = lazy(() => import("./pages/debugger/scans"));
const AdminRulesPage = lazy(() => import("./pages/debugger/rules"));
const AdminNotificationsPage = lazy(() => import("./pages/debugger/notifications"));
const AdminAuditPage = lazy(() => import("./pages/debugger/audit"));
const AdminFlagsPage = lazy(() => import("./pages/debugger/flags"));
const AdminLogsPage = lazy(() => import("./pages/debugger/logs"));
const WorkflowPage = lazy(() => import("./pages/debugger/workflow"));
const ProcessFlowPage = lazy(() => import("./pages/debugger/process-flow"));
const PipelinePage = lazy(() => import("./pages/debugger/pipeline"));

const APP_BASENAME = "/";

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
                {/* ── Standalone auth pages (no Layout chrome) ── */}
                <Route path="/login"    element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                {/* ── Public tenant console (marketing + docs) ── */}
                <Route path="/" element={<Layout />}>
                  <Route index element={<HomePage />} />

                  {/* Public marketing / info pages — no sign-in needed */}
                  <Route path="docs"             element={<DocsPage />} />
                  <Route path="api-reference"    element={<ApiReferencePage />} />
                  <Route path="status"           element={<StatusPage />} />
                  <Route path="changelog"        element={<ChangelogPage />} />
                  <Route path="about"            element={<AboutPage />} />
                  <Route path="trust-center"     element={<TrustCenterPage />} />
                  <Route path="company-security" element={<CompanySecurityPage />} />
                  <Route path="contact"          element={<ContactPage />} />

                  {/* ── Authenticated tenant console — sign-in required ── */}
                  <Route path="dashboard"    element={<RequireAuth><DashboardPage /></RequireAuth>} />
                  <Route path="security"     element={<RequireAuth><SecurityPage /></RequireAuth>} />
                  <Route path="compliance"   element={<RequireAuth><CompliancePage /></RequireAuth>} />
                  <Route path="analysis"     element={<RequireAuth><AnalysisPage /></RequireAuth>} />
                  <Route path="infrastructure" element={<RequireAuth><InfrastructurePage /></RequireAuth>} />
                  <Route path="reports"      element={<RequireAuth><ReportsPage /></RequireAuth>} />
                  <Route path="settings"     element={<RequireAuth><SettingsPage /></RequireAuth>} />
                  <Route path="billing"      element={<RequireAuth><BillingPage /></RequireAuth>} />
                  <Route path="users"        element={<RequireAuth><UsersPage /></RequireAuth>} />
                  <Route path="policies"     element={<RequireAuth><PoliciesPage /></RequireAuth>} />
                  <Route path="sandbox"      element={<RequireAuth><SandboxPage /></RequireAuth>} />

                  <Route path="*" element={<NotFoundPage />} />
                </Route>

                {/* ── Sentinel operator console — operator auth required ── */}
                <Route path="/debugger" element={<RequireAuth requireOperator><SentinelLayout /></RequireAuth>}>
                  <Route index element={<SentinelOverviewPage />} />
                  <Route path="blueprint" element={<BlueprintPage />} />
                  <Route path="knowledge-base" element={<KnowledgeBasePage />} />
                  <Route path="users" element={<AdminUsersPage />} />
                  <Route path="tenants" element={<AdminTenantsPage />} />
                  <Route path="scans" element={<AdminScansPage />} />
                  <Route path="rules" element={<AdminRulesPage />} />
                  <Route path="notifications" element={<AdminNotificationsPage />} />
                  <Route path="audit" element={<AdminAuditPage />} />
                  <Route path="flags" element={<AdminFlagsPage />} />
                  <Route path="logs" element={<AdminLogsPage />} />
                  <Route path="workflow" element={<WorkflowPage />} />
                  <Route path="process-flow" element={<ProcessFlowPage />} />
                  <Route path="pipeline" element={<PipelinePage />} />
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