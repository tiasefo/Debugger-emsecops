import { Outlet } from "react-router-dom";
import SentinelTopNav from "@/components/shell/SentinelTopNav";
import SentinelSidebar from "@/components/shell/SentinelSidebar";

// Operator-only shell. Reachable only via /debugger/*. Has its own dark slate
// chrome with red accents so operators can never confuse it with the public
// tenant console.
export default function SentinelLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#0B1220] text-white">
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