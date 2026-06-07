import PageHeader from "@/components/common/PageHeader";
import { useToast } from "@/components/common/Toast";
import { AwsButton } from "@/components/common/AwsButton";
import { Workflow, Library, Megaphone, ShieldHalf } from "lucide-react";
import { Link } from "react-router-dom";
import AdminConsoleEmbed from "@/pages/admin";

// Renamed from "Admin Console" → "Sentinel" overview.
// Lives at /debugger and renders the panoramic platform-fleet view that
// previously lived at /admin, but with operator-flavored header + actions.
export default function SentinelOverviewPage() {
  const toast = useToast();
  return (
    <div>
      <PageHeader
        title="Sentinel — Platform Overview"
        description="Panoramic control plane across every tenant, region, environment and background job. Operator-only view."
        crumbs={[{ label: "Sentinel", to: "/debugger" }, { label: "Overview" }]}
        actions={
          <>
            <AwsButton onClick={() => toast.show("Broadcast sent", "success")}>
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