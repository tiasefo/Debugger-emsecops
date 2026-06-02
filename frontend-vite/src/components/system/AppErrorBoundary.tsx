import React from "react";

type Props = { children: React.ReactNode };
type State = { hasError: boolean; error: Error | null };

export class AppErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, error: null };
  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error) {
    // eslint-disable-next-line no-console
    console.error("App error:", error);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-svh flex items-center justify-center p-6">
          <div className="max-w-md bg-white border border-[var(--aws-border)] rounded p-6 text-center">
            <h1 className="text-lg font-semibold text-[var(--aws-navy)]">Something went wrong</h1>
            <p className="text-sm text-[var(--aws-text-muted)] mt-2">
              {this.state.error?.message ?? "An unknown error occurred while rendering the console."}
            </p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 px-3 py-1.5 rounded bg-[var(--aws-orange)] text-[var(--aws-navy)] text-sm font-semibold"
            >
              Reload console
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}