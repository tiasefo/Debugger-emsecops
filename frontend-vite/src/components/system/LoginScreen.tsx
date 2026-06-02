import { useState, FormEvent } from "react";
import { Link } from "react-router-dom";
import { Shield, Eye, EyeOff, AlertCircle } from "lucide-react";
import { useAuth } from "@/lib/auth";

interface Props {
  /** If set, only allow users with this role to proceed */
  requiredRole?: "operator" | "admin";
  onSuccess?: () => void;
  title?: string;
  subtitle?: string;
}

export default function LoginScreen({ requiredRole, onSuccess, title, subtitle }: Props) {
  const { login } = useAuth();
  const [email, setEmail]       = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow]         = useState(false);
  const [error, setError]       = useState<string | null>(null);
  const [busy, setBusy]         = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await login(email.trim(), password);
      // role check after login
      const stored = localStorage.getItem("sentinel_user");
      if (stored && requiredRole) {
        const user = JSON.parse(stored);
        const isOp = user.isOperator === true || user.role === "super_admin";
        if (requiredRole === "operator" && !isOp) {
          throw new Error("Operator-level access required. Contact your administrator.");
        }
      }
      onSuccess?.();
    } catch (err: any) {
      setError(err.message || "Login failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--aws-navy)] px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="size-14 rounded-xl bg-[var(--aws-orange)] flex items-center justify-center mb-4 shadow-lg">
            <Shield className="size-8 text-[var(--aws-navy)]" strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-bold text-white">
            {title ?? "DevSecOps Sentinel"}
          </h1>
          <p className="text-sm text-white/60 mt-1 text-center">
            {subtitle ?? "Sign in to your account"}
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2 text-red-300 text-sm">
              <AlertCircle className="size-4 mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs text-white/60 mb-1">Email address</label>
            <input
              type="email"
              required
              autoFocus
              autoComplete="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] focus:border-transparent"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="block text-xs text-white/60 mb-1">Password</label>
            <div className="relative">
              <input
                type={show ? "text" : "password"}
                required
                autoComplete="current-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 pr-10 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] focus:border-transparent"
                placeholder="••••••••"
              />
              <button
                type="button"
                tabIndex={-1}
                onClick={() => setShow(s => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70"
              >
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full bg-[var(--aws-orange)] hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed text-[var(--aws-navy)] font-semibold rounded-lg py-2.5 text-sm transition-all"
          >
            {busy ? "Signing in…" : "Sign in"}
          </button>

          {/* Only show register link for non-operator logins */}
          {!requiredRole && (
            <p className="text-center text-xs text-white/50 pt-1">
              Don&apos;t have an account?{" "}
              <Link to="/register" className="text-[var(--aws-orange)] hover:underline">
                Create one free
              </Link>
            </p>
          )}
        </form>

        <p className="text-center text-xs text-white/30 mt-6">
          &copy; {new Date().getFullYear()} SSDC. All rights reserved.
        </p>
      </div>
    </div>
  );
}
