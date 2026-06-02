import { useState } from "react";
import PageHeader from "@/components/common/PageHeader";
import { AwsButton } from "@/components/common/AwsButton";
import { api } from "@/lib/api";
import { Ticket, AlertCircle, CheckCircle, Loader2, Send, Mail, MapPin, Phone } from "lucide-react";

export default function ContactPage() {
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [ticketId, setTicketId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setStatus("loading");
    const fd = new FormData(e.currentTarget);
    try {
      const res = await api.createSupportTicket({
        name: String(fd.get("name") || ""),
        email: String(fd.get("email") || ""),
        subject: String(fd.get("subject") || ""),
        message: String(fd.get("message") || ""),
        type: parseInt(String(fd.get("type") || "1")),
        urgency: parseInt(String(fd.get("urgency") || "3")),
      });
      setTicketId(String(res.ticketId));
      setStatus("success");
      e.currentTarget.reset();
    } catch (err: any) {
      setErrorMsg(err?.message || "Failed to create ticket. Please try again.");
      setStatus("error");
    }
  };

  return (
    <div>
      <PageHeader
        title="Support"
        description="Open a support ticket. No account or subscription required."
        crumbs={[{ label: "Console Home", to: "/" }, { label: "Support" }]}
      />
      <div className="p-6 max-w-5xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="md:col-span-1 space-y-4">
            <div className="bg-white border border-[var(--aws-border)] rounded p-4">
              <div className="flex items-center gap-2 text-[var(--aws-orange)] mb-1"><Mail className="size-4" /><span className="text-sm font-semibold text-[var(--aws-navy)]">Email</span></div>
              <div className="text-xs text-[var(--aws-text-muted)]">support@sentinel.devsecops.io</div>
            </div>
            <div className="bg-white border border-[var(--aws-border)] rounded p-4">
              <div className="flex items-center gap-2 text-[var(--aws-orange)] mb-1"><Phone className="size-4" /><span className="text-sm font-semibold text-[var(--aws-navy)]">Phone</span></div>
              <div className="text-xs text-[var(--aws-text-muted)]">+1 (206) 555-0147</div>
              <div className="text-[10px] text-[var(--aws-text-muted)]">Mon–Fri, 08:00–18:00 PT</div>
            </div>
            <div className="bg-white border border-[var(--aws-border)] rounded p-4">
              <div className="flex items-center gap-2 text-[var(--aws-orange)] mb-1"><MapPin className="size-4" /><span className="text-sm font-semibold text-[var(--aws-navy)]">Office</span></div>
              <div className="text-xs text-[var(--aws-text-muted)]">1918 8th Ave, Suite 400</div>
              <div className="text-xs text-[var(--aws-text-muted)]">Seattle, WA 98101</div>
            </div>
          </div>

          <div className="md:col-span-2 bg-white border border-[var(--aws-border)] rounded p-5">
            <div className="flex items-center gap-2 mb-4"><Ticket className="size-4 text-[var(--aws-orange)]" /><span className="text-sm font-semibold text-[var(--aws-navy)]">Create a support ticket</span></div>

            {status === "success" && (
              <div className="text-sm text-[var(--aws-success)] bg-[var(--aws-success)]/10 border border-[var(--aws-success)]/30 rounded p-3 mb-4 flex items-start gap-2">
                <CheckCircle className="size-4 mt-0.5 shrink-0" />
                <div>
                  Ticket created successfully.
                  {ticketId && <div className="font-mono text-xs mt-1">Ticket ID: {ticketId}</div>}
                </div>
              </div>
            )}

            {status === "error" && (
              <div className="text-sm text-[var(--aws-danger)] bg-[var(--aws-danger)]/10 border border-[var(--aws-danger)]/30 rounded p-3 mb-4 flex items-start gap-2">
                <AlertCircle className="size-4 mt-0.5 shrink-0" />
                <div>{errorMsg}</div>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)]">Name</span>
                  <input name="name" required className="w-full border border-[var(--input)] rounded h-9 px-3 text-sm mt-1" />
                </label>
                <label className="block">
                  <span className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)]">Email</span>
                  <input name="email" type="email" required className="w-full border border-[var(--input)] rounded h-9 px-3 text-sm mt-1" />
                </label>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <label className="block md:col-span-2">
                  <span className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)]">Subject</span>
                  <input name="subject" required className="w-full border border-[var(--input)] rounded h-9 px-3 text-sm mt-1" />
                </label>
                <label className="block">
                  <span className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)]">Type</span>
                  <select name="type" className="w-full border border-[var(--input)] rounded h-9 px-3 text-sm mt-1 bg-white">
                    <option value="1">Incident</option>
                    <option value="2">Request</option>
                  </select>
                </label>
              </div>

              <label className="block">
                <span className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)]">Urgency</span>
                <div className="flex gap-3 mt-1">
                  {[
                    { value: "2", label: "Low" },
                    { value: "3", label: "Medium" },
                    { value: "4", label: "High" },
                    { value: "5", label: "Critical" },
                  ].map((u) => (
                    <label key={u.value} className="flex items-center gap-1.5 text-sm cursor-pointer">
                      <input type="radio" name="urgency" value={u.value} defaultChecked={u.value === "3"} className="accent-[var(--aws-orange)]" />
                      {u.label}
                    </label>
                  ))}
                </div>
              </label>

              <label className="block">
                <span className="text-xs uppercase tracking-wider text-[var(--aws-text-muted)]">Message</span>
                <textarea name="message" required rows={5} className="w-full border border-[var(--input)] rounded p-3 text-sm mt-1" placeholder="Describe your issue or request in detail…" />
              </label>

              <AwsButton variant="primary" type="submit" disabled={status === "loading"}>
                {status === "loading" ? <Loader2 className="size-3.5 animate-spin" /> : <Send className="size-3.5" />}
                {status === "loading" ? "Creating ticket…" : "Create ticket"}
              </AwsButton>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
