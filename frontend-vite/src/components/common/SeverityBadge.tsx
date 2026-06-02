import { cn } from "@/lib/utils";

export function SeverityBadge({ level }: { level: "Critical"|"High"|"Medium"|"Low"|"Info" }) {
  const map: Record<string, string> = {
    Critical: "bg-[var(--aws-danger)]/10 text-[var(--aws-danger)] border-[var(--aws-danger)]/30",
    High: "bg-orange-100 text-orange-800 border-orange-300",
    Medium: "bg-yellow-100 text-yellow-800 border-yellow-300",
    Low: "bg-blue-100 text-blue-800 border-blue-300",
    Info: "bg-gray-100 text-gray-700 border-gray-300",
  };
  return (
    <span className={cn(
      "inline-flex items-center px-2 py-0.5 rounded-sm text-[11px] font-semibold border uppercase tracking-wider",
      map[level])}>
      {level}
    </span>
  );
}