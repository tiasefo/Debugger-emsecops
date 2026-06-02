import { useState, FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Shield, Eye, EyeOff, Loader2, AlertCircle } from "lucide-react";
import { useAuth } from "@/lib/auth";

export default function LoginPage() {
  const { login, loading, user } = useAuth();
  const navigate = useNavigate();

  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [show,     setShow]     = useState(false);
  const [error,    setError]    = useState("");

  // Already signed in → go to dashboard
  if (user) {
    navigate("/dashboard", { replace: true });
    return null;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    try {
      await login(email.trim().toLowerCase(), password);
      navigate("/dashboard", { replace: true });
    } catch (err: any) {
      setError(err?.message || "Invalid email or password.");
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
          <h1 className="text-2xl font-bold text-white">DevSecOps Sentinel</h1>
          <p className="text-sm text-white/60 mt-1">Sign in to your account</p>
        </div>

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
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@yourcompany.com"
              autoComplete="email"
              autoFocus
              required
              className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-xs text-white/60 mb-1">Password</label>
            <div className="relative">
              <input
                type={show ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                autoComplete="current-password"
                required
                className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 pr-10 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] focus:border-transparent"
              />
              <button type="button" tabIndex={-1} onClick={() => setShow(!show)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70">
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={!email || !password || loading}
            className="w-full bg-[var(--aws-orange)] hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed text-[var(--aws-navy)] font-semibold rounded-lg py-2.5 text-sm flex items-center justify-center gap-2 transition-all"
          >
            {loading ? <><Loader2 className="size-4 animate-spin" />Signing in…</> : "Sign in"}
          </button>

          <p className="text-center text-xs text-white/50 pt-1">
            Don&apos;t have an account?{" "}
            <Link to="/register" className="text-[var(--aws-orange)] hover:underline">Create one free</Link>
          </p>
        </form>

        <p className="text-center text-xs text-white/30 mt-6">
          &copy; {new Date().getFullYear()} SSDC. All rights reserved.
        </p>
      </div>
    </div>
  );
}
