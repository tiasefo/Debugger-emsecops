import { Link } from "react-router-dom";
import { AwsButton } from "@/components/common/AwsButton";
import { ArrowLeft, Search } from "lucide-react";

export default function NotFoundPage() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <div className="max-w-md text-center bg-white border border-[var(--aws-border)] rounded p-8">
        <div className="text-6xl font-bold text-[var(--aws-orange)]">404</div>
        <h1 className="text-xl font-semibold text-[var(--aws-navy)] mt-2">Resource not found</h1>
        <p className="text-sm text-[var(--aws-text-muted)] mt-2">The page you're looking for doesn't exist or has been moved.</p>
        <div className="flex justify-center gap-2 mt-5">
          <Link to="/"><AwsButton variant="primary"><ArrowLeft className="size-3.5" />Console Home</AwsButton></Link>
          <Link to="/dashboard"><AwsButton><Search className="size-3.5" />Dashboard</AwsButton></Link>
        </div>
      </div>
    </div>
  );
}