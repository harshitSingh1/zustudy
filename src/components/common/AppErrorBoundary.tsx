import { Component, type ErrorInfo, type ReactNode } from 'react';

interface AppErrorBoundaryProps {
  children: ReactNode;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

export class AppErrorBoundary extends Component<
  AppErrorBoundaryProps,
  AppErrorBoundaryState
> {
  override state: AppErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Unexpected application error',
    };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ZUSTUDY runtime error caught by AppErrorBoundary:', error, info);
  }

  private handleReload = (): void => {
    window.location.reload();
  };

  private handleResetAndReload = (): void => {
    try {
      window.localStorage.removeItem('zustudy.auth.session.v1');
    } catch {
      // Ignore storage errors
    }
    window.location.assign('/');
  };

  override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-dvh items-center justify-center bg-background p-6 text-foreground">
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-sm">
            <h1 className="text-lg font-bold text-foreground">
              Something went wrong while loading ZUSTUDY
            </h1>
            <p className="mt-2 text-sm text-foreground-soft">
              A temporary rendering or cached session issue prevented this screen from displaying cleanly.
            </p>
            {this.state.errorMessage ? (
              <p className="mt-3 rounded-lg border border-border bg-surface-elevated px-3 py-2 font-mono text-xs text-foreground-soft">
                {this.state.errorMessage}
              </p>
            ) : null}
            <div className="mt-5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center justify-center rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground transition-opacity hover:opacity-95"
              >
                Reload page
              </button>
              <button
                type="button"
                onClick={this.handleResetAndReload}
                className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-surface-hover"
              >
                Reset session &amp; open home
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
