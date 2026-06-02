import { useState, FormEvent } from "react";
import { useNavigate, Link } from "react-router-dom";
import { Shield, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { useAuth } from "@/lib/auth";

const PLANS = [
  { id: "free",       label: "Free",       desc: "300 AI credits/mo \u00b7 1 seat" },
  { id: "starter",    label: "Starter",    desc: "2 000 credits/mo \u00b7 5 seats" },
  { id: "business",   label: "Business",   desc: "10 000 credits/mo \u00b7 25 seats" },
  { id: "enterprise", label: "Enterprise", desc: "Unlimited credits + seats" },
] as const;

type Plan = typeof PLANS[number]["id"];

export default function RegisterPage() {
  const { register, loading, user } = useAuth();
  const navigate = useNavigate();

  const [name,     setName]     = useState("");
  const [email,    setEmail]    = useState("");
  const [password, setPassword] = useState("");
  const [confirm,  setConfirm]  = useState("");
  const [plan,     setPlan]     = useState<Plan>("free");
  const [show,     setShow]     = useState(false);
  const [error,    setError]    = useState("");

  if (user) {
    navigate("/dashboard", { replace: true });
    return null;
  }

  const passwordOk = password.length >= 8;
  const confirmOk  = password === confirm && confirm.length > 0;
  const formValid  = name.trim().length >= 2 && email.includes("@") && passwordOk && confirmOk;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!formValid) return;
    try {
      await register(name.trim(), email.trim().toLowerCase(), password);
      navigate("/dashboard", { replace: true });
    } catch (err: any) {
      setError(err?.message || "Registration failed. Please try again.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--aws-navy)] px-4 py-10">
      <div className="w-full max-w-lg">
        <div className="flex flex-col items-center mb-8">
          <div className="size-14 rounded-xl bg-[var(--aws-orange)] flex items-center justify-center mb-4 shadow-lg">
            <Shield className="size-8 text-[var(--aws-navy)]" strokeWidth={2.5} />
          </div>
          <h1 className="text-2xl font-bold text-white">Create your account</h1>
          <p className="text-sm text-white/60 mt-1 text-center">
            Already have an account?{" "}
            <Link to="/login" className="text-[var(--aws-orange)] hover:underline">Sign in</Link>
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white/5 border border-white/10 rounded-xl p-6 space-y-4" noValidate>
          {error && (
            <div className="flex items-start gap-2 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2 text-red-300 text-sm">
              <AlertCircle className="size-4 mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs text-white/60 mb-1">Full name</label>
            <input
              type="text" value={name} onChange={(e) => setName(e.target.value)}
              placeholder="Jane Smith" autoComplete="name" autoFocus required
              className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-xs text-white/60 mb-1">Work email</label>
            <input
              type="email" value={email} onChange={(e) => setEmail(e.target.value)}
              placeholder="jane@yourcompany.com" autoComplete="email" required
              className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] focus:border-transparent"
            />
          </div>

          <div>
            <label className="block text-xs text-white/60 mb-1">Password</label>
            <div className="relative">
              <input
                type={show ? "text" : "password"} value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters" autoComplete="new-password" required
                className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 pr-10 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] focus:border-transparent"
              />
              <button type="button" tabIndex={-1} onClick={() => setShow(!show)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-white/40 hover:text-white/70">
                {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {password.length > 0 && (
              <p className={`flex items-center gap-1 mt-1 text-xs ${passwordOk ? "text-[var(--aws-success)]" : "text-[var(--aws-danger)]"}`}>
                <CheckCircle2 className="size-3" />
                {passwordOk ? "Looks good" : "At least 8 characters required"}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs text-white/60 mb-1">Confirm password</label>
            <input
              type={show ? "text" : "password"} value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="Re-enter password" autoComplete="new-password" required
              className="w-full bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-sm text-white placeholder:text-white/30 focus:outline-none focus:ring-2 focus:ring-[var(--aws-orange)] focus:border-transparent"
            />
            {confirm.length > 0 && (
              <p className={`flex items-center gap-1 mt-1 text-xs ${confirmOk ? "text-[var(--aws-success)]" : "text-[var(--aws-danger)]"}`}>
                <CheckCircle2 className="size-3" />
                {confirmOk ? "Passwords match" : "Passwords do not match"}
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs text-white/60 mb-2">Plan</label>
            <div className="grid grid-cols-2 gap-2">
              {PLANS.map((p) => (
                <button
                  key={p.id} type="button" onClick={() => setPlan(p.id)}
                  className={`text-left rounded-lg p-3 border transition-colors ${
                    plan === p.id
                      ? "border-[var(--aws-orange)] bg-[var(--aws-orange)]/10"
                      : "border-white/10 bg-white/5 hover:border-white/20"
                  }`}
                >
                  <div className={`text-sm font-semibold ${plan === p.id ? "text-[var(--aws-orange)]" : "text-white"}`}>
                    {p.label}
                  </div>
                  <div className="text-[10px] text-white/40 mt-0.5 leading-tight">{p.desc}</div>
                </button>
              ))}
            </div>
          </div>

          <button
            type="submit" disabled={!formValid || loading}
            className="w-full bg-[var(--aws-orange)] hover:brightness-110 disabled:opacity-50 disabled:cursor-not-allowed text-[var(--aws-navy)] font-semibold rounded-lg py-2.5 text-sm flex items-center justify-center gap-2 transition-all"
          >
            {loading ? <><Loader2 className="size-4 animate-spin" />Creating account\u2026</> : "Create account"}
          </button>

          <p className="text-center text-xs text-white/30">
            By signing up you agree to our{" "}
            <a href="/trust-center" className="text-white/50 hover:text-white/80">Terms</a>{" "}
            and{" "}
            <a href="/company-security" className="text-white/50 hover:text-white/80">Privacy Policy</a>.
          </p>
        </form>

        <p className="text-center text-xs text-white/30 mt-6">
          \u00a9 {new Date().getFullYear()} SSDC. All rights reserved.
        </p>
      </div>
    </div>
  );
}
