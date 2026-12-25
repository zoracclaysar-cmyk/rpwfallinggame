import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = 'Something unexpected happened. Please refresh the page.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed?.error) {
        readable = parsed.error;
      }
    } catch {
      if (error.message) readable = error.message;
    }
    return { hasError: true, message: readable };
  }

  render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-dvh flex items-center justify-center bg-canvas text-ink px-6 py-12">
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-8 text-center">
            <h1 className="font-display text-3xl font-semibold tracking-tight">
              Falling Game RPW
            </h1>
            <p className="mt-3 text-sm text-ink-secondary leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-accent px-6 py-2.5 text-sm font-medium text-accent-ink transition-colors hover:bg-accent-hover whitespace-nowrap"
            >
              Reload app
            </button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}
