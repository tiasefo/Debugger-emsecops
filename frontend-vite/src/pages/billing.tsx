import { useState, useEffect } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { useToast } from "@/components/common/Toast";
import {
  CreditCard, Download, Building2, Check, Star, AlertCircle, ArrowRight,
  ChevronDown, Receipt, PlusCircle, Trash2, Pencil, Loader2,
} from "lucide-react";
import { api } from "@/lib/api";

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
  const toast = useToast();
  const [tenants, setTenants] = useState<any[]>([]);
  const [tenant, setTenant] = useState<any>(null);
  const [tab, setTab] = useState<(typeof tabs)[number]>("Subscription");
  const [tenantPickerOpen, setTenantPickerOpen] = useState(false);
  const [subscribing, setSubscribing] = useState<string | null>(null);
  const [currentPlan, setCurrentPlan] = useState<string | null>("enterprise");
  const [_credits, setCredits] = useState<number | null>(null);

  useEffect(() => {
    api.credits().then((r: any) => setCredits(r?.creditsRemaining ?? null)).catch(() => {});
    api.subscription().then((r: any) => { if (r?.plan) setCurrentPlan(r.plan); }).catch(() => {});
    api.tenants().then((r: any) => {
      const list = r.data || [];
      setTenants(list);
      if (list.length > 0) setTenant(list[0]);
    }).catch(() => {});
  }, []);

  const handleSubscribe = async (planId: string) => {
    if (planId === currentPlan) return;
    setSubscribing(planId);
    try {
      const r: any = await api.subscribe({ planId });
      if (r?.approvalUrl) {
        window.location.href = r.approvalUrl; // redirect to PayPal
      } else {
        toast.show(r?.message || "Subscription updated", "success");
        setCurrentPlan(planId);
      }
    } catch (e: any) {
      toast.show("Subscription failed: " + (e.message || "Unknown error"), "error");
    } finally {
      setSubscribing(null);
    }
  };

  if (!tenant) {
    return (
      <div className="flex items-center justify-center h-64 text-[var(--aws-text-muted)] text-sm">
        Loading billing…
      </div>
    );
  }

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
            <AwsButton variant="primary" onClick={() => toast.show("Opening billing portal…", "info")}><CreditCard className="size-3.5" />Manage payment</AwsButton>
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
                <AwsButton onClick={() => toast.show("Switching billing cycle — coming soon", "info")}>Switch to annual (save 15%)</AwsButton>
                <AwsButton variant="link" onClick={() => toast.show("Cancellation request sent", "info")}>Cancel plan</AwsButton>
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
                  <button
                    onClick={() => handleSubscribe(p.id)}
                    disabled={p.id === currentPlan || subscribing !== null}
                    className={`mt-4 w-full inline-flex items-center justify-center gap-1 text-sm font-semibold rounded px-3 py-2 ${p.id === currentPlan
                      ? "bg-[var(--aws-surface-alt)] text-[var(--aws-text-muted)] cursor-default"
                      : "bg-[var(--aws-orange)] text-[var(--aws-navy)] hover:bg-[var(--aws-orange-hover)]"}`}>
                    {subscribing === p.id
                      ? <><Loader2 className="size-3.5 animate-spin" />Redirecting to PayPal…</>
                      : p.id === currentPlan
                        ? "Current plan"
                        : <>Choose {p.name} <ArrowRight className="size-3.5" /></>}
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
                      <button onClick={() => toast.show(`Downloading ${i.id}.pdf`, "info")} className="text-[var(--aws-info)] inline-flex items-center gap-1 text-xs"><Download className="size-3" />PDF</button>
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
              <AwsButton variant="primary" onClick={() => toast.show("Add card — coming soon", "info")}>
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
                  <button onClick={() => toast.show(`Editing ${c.brand} ****${c.last4}`, "info")} className="text-[var(--aws-info)] text-xs inline-flex items-center gap-1"><Pencil className="size-3" />Edit</button>
                  <button onClick={() => toast.show(`Removed ${c.brand} ****${c.last4}`, "success")} className="text-[var(--aws-danger)] text-xs inline-flex items-center gap-1"><Trash2 className="size-3" />Remove</button>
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
              <AwsButton onClick={() => toast.show("Billing details update — coming soon", "info")} className="mt-2">Edit details</AwsButton>
            </div>
            <div className="bg-white border border-[var(--aws-border)] rounded p-5">
              <div className="text-sm font-semibold text-[var(--aws-navy)] mb-3">Preferences</div>
              <Field label="Currency" value="USD ($)" />
              <Field label="Invoice delivery" value="Email + PDF download" />
              <Field label="PO number on invoices" value="ACS-PO-2026-04" />
              <Field label="Tax exempt" value="No" />
              <AwsButton onClick={() => toast.show("Preferences update — coming soon", "info")} className="mt-2">Edit preferences</AwsButton>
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