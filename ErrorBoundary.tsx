import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
  detail: string | null;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  public state: State = {
    hasError: false,
    message: '',
    detail: null,
  };

  public static getDerivedStateFromError(error: Error): State {
    try {
      const parsed = JSON.parse(error.message) as {
        error?: string;
        operationType?: string;
        path?: string;
      };
      if (parsed && typeof parsed.error === 'string') {
        const isPerm = parsed.error.toLowerCase().includes('permission');
        return {
          hasError: true,
          message: isPerm
            ? 'Access denied for the requested workspace operation.'
            : 'A workspace data operation could not be completed.',
          detail: `${parsed.operationType ?? 'operation'} on ${parsed.path ?? 'workspace'}`,
        };
      }
    } catch {
      // Standard error
    }

    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
      detail: null,
    };
  }

  public componentDidCatch(error: Error) {
    console.error('Application ErrorBoundary caught:', error);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-transparent text-[var(--text)]">
          <div className="w-full max-w-lg neu-card p-8 space-y-5">
            <div className="flex items-center gap-3 text-[var(--accent)]">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h1 className="font-display text-2xl font-semibold tracking-tight text-[var(--text)]">
                Workspace Request Interrupted
              </h1>
            </div>
            <p className="text-sm leading-relaxed text-[var(--text-2)]">{this.state.message}</p>
            {this.state.detail && (
              <p className="font-mono text-xs text-[var(--text-3)] border-t border-[var(--line)] pt-3">
                Context: {this.state.detail}
              </p>
            )}
            <div className="pt-2">
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="neu-btn-primary min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Reload Workspace
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
