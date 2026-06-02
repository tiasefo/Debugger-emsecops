import { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/lib/auth";
import LoginScreen from "./LoginScreen";

interface Props {
  children: ReactNode;
  requireOperator?: boolean;
}

/**
 * Wraps protected routes.
 * - requireOperator=true → shows inline LoginScreen (operator-only console)
 * - requireOperator=false (default) → redirects to /login
 */
export default function RequireAuth({ children, requireOperator = false }: Props) {
  const { user } = useAuth();
  const location = useLocation();

  if (!user) {
    if (requireOperator) {
      // Operator console keeps inline login (no public /login page for /debugger)
      return (
        <LoginScreen
          title="Sentinel Admin Console"
          subtitle="Operator access required"
          requiredRole="operator"
        />
      );
    }
    // Regular protected routes → redirect to /login, return here after
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requireOperator) {
    const isOp = user.isOperator === true || user.role === "super_admin";
    if (!isOp) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[var(--aws-navy)]">
          <div className="text-center text-white/60">
            <p className="text-lg font-semibold text-white mb-2">Access Denied</p>
            <p className="text-sm">Operator-level access required.</p>
          </div>
        </div>
      );
    }
  }

  return <>{children}</>;
}
