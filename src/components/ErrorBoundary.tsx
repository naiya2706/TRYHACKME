import { Component, type ErrorInfo, type ReactNode } from 'react';

type ErrorBoundaryProps = {
  children: ReactNode;
};

type ErrorBoundaryState = {
  hasError: boolean;
};

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  override componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('BriefReady render failed', error, errorInfo);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <main className="app-shell min-h-dvh flex items-center justify-center px-4 py-8">
          <section className="glass-panel w-full max-w-lg space-y-4 p-6 text-center">
            <h1 className="text-xl font-bold text-[var(--text-primary)]">
              Something went wrong, your brief is saved
            </h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Reload BriefReady to restore the most recently saved brief.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="btn-accent rounded-full px-5 py-2.5 text-sm font-semibold"
            >
              Reload
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}
