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