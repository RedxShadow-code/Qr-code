import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home, ArrowLeft, Bug, ShieldAlert } from 'lucide-react';
import { captureException } from '../../lib/sentry';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  variant?: 'page' | 'section' | 'minimal';
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  sentryEventId: string | null;
  showDetails: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    error: null,
    errorInfo: null,
    sentryEventId: null,
    showDetails: false,
  };

  public static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('[Fault-Isolation ErrorBoundary Caught]:', error, errorInfo);
    
    // Proactively record error in Sentry telemetry
    let sentryEventId: string | null = null;
    try {
      sentryEventId = captureException(error, {
        extra: {
          componentStack: errorInfo.componentStack,
          variant: this.props.variant || 'section',
          fallbackTitle: this.props.fallbackTitle,
        },
        tags: {
          boundaryVariant: this.props.variant || 'section',
        }
      });
    } catch {
      // Sentry fallback
    }

    this.setState({ errorInfo, sentryEventId });
  }

  private handleReset = () => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    if (this.props.onReset) {
      this.props.onReset();
    }
  };

  public render() {
    if (this.state.hasError) {
      const {
        fallbackTitle = 'This section encountered an unexpected issue',
        fallbackMessage = 'The rest of the platform remains fully functional. You can retry this section or navigate to other areas.',
        variant = 'section',
      } = this.props;

      // Minimal variant (for small UI widgets, headers, badge counters)
      if (variant === 'minimal') {
        return (
          <div className="p-3 my-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{fallbackTitle}</span>
            </div>
            <button
              type="button"
              onClick={this.handleReset}
              className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] transition-all flex items-center gap-1 cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
              Retry
            </button>
          </div>
        );
      }

      // Page-level variant (if an entire route fails)
      if (variant === 'page') {
        return (
          <div className="min-h-[60vh] flex items-center justify-center p-6">
            <div className="max-w-lg w-full bg-white/95 backdrop-blur-md rounded-3xl p-6 sm:p-8 border border-gold/40 shadow-xl text-center space-y-5">
              <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-700 flex items-center justify-center mx-auto shadow-inner">
                <AlertTriangle className="w-8 h-8 text-amber-600" />
              </div>

              <div className="space-y-2">
                <h2 className="font-yatra text-2xl text-forest-dark">
                  {fallbackTitle}
                </h2>
                <p className="text-sm font-dm text-charcoal/70 leading-relaxed">
                  {fallbackMessage}
                </p>
              </div>

              {this.state.error && (
                <div className="text-left">
                  <button
                    type="button"
                    onClick={() => this.setState(prev => ({ showDetails: !prev.showDetails }))}
                    className="text-[11px] font-dm font-semibold text-slate-500 hover:text-slate-700 flex items-center gap-1 mx-auto cursor-pointer"
                  >
                    <Bug className="w-3.5 h-3.5" />
                    <span>{this.state.showDetails ? 'Hide technical diagnostics' : 'Show diagnostics'}</span>
                  </button>

                  {this.state.showDetails && (
                    <div className="mt-2 p-3 rounded-xl bg-slate-900 text-red-300 font-mono text-[11px] overflow-x-auto max-h-48 border border-slate-800 space-y-1.5">
                      {this.state.sentryEventId && (
                        <div className="flex items-center gap-2 pb-1.5 border-b border-slate-800 text-emerald-400">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          <span>Sentry Telemetry Captured: {this.state.sentryEventId}</span>
                        </div>
                      )}
                      <p className="font-bold text-red-400">{this.state.error.name}: {this.state.error.message}</p>
                      {this.state.errorInfo?.componentStack && (
                        <pre className="mt-1 text-[10px] text-slate-400 whitespace-pre-wrap">
                          {this.state.errorInfo.componentStack}
                        </pre>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="px-5 py-2.5 rounded-2xl bg-forest hover:bg-forest-dark text-white font-dm font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-md"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Reload This Section</span>
                </button>

                <a
                  href="/menu?table=1"
                  className="px-4 py-2.5 rounded-2xl bg-saffron/10 hover:bg-saffron/20 border border-saffron/30 text-saffron-dark font-dm font-bold text-xs transition-all flex items-center gap-1.5"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Go to Customer Menu</span>
                </a>

                <a
                  href="/"
                  className="px-4 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-700 font-dm font-bold text-xs transition-all flex items-center gap-1.5"
                >
                  <Home className="w-4 h-4" />
                  <span>Home</span>
                </a>
              </div>
            </div>
          </div>
        );
      }

      // Default: Section-level variant (tabs, tables, analytics, widgets)
      return (
        <div className="p-6 rounded-3xl bg-amber-50/90 border border-amber-200/80 shadow-xs text-center space-y-4 my-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-700 flex items-center justify-center mx-auto border border-amber-300">
            <AlertTriangle className="w-6 h-6 text-amber-600" />
          </div>

          <div className="space-y-1">
            <h3 className="font-dm font-bold text-base text-amber-950">
              {fallbackTitle}
            </h3>
            <p className="text-xs font-dm text-amber-800/80 max-w-md mx-auto">
              {fallbackMessage}
            </p>
          </div>

          {this.state.error && (
            <div className="text-left max-w-lg mx-auto">
              <button
                type="button"
                onClick={() => this.setState(prev => ({ showDetails: !prev.showDetails }))}
                className="text-[11px] font-dm font-medium text-amber-700 hover:text-amber-900 flex items-center gap-1 mx-auto cursor-pointer"
              >
                <Bug className="w-3 h-3" />
                <span>{this.state.showDetails ? 'Hide technical error' : 'Show technical error'}</span>
              </button>

              {this.state.showDetails && (
                <div className="mt-2 p-2.5 rounded-xl bg-amber-950/90 text-amber-200 font-mono text-[10px] overflow-x-auto max-h-32">
                  {this.state.error.message}
                </div>
              )}
            </div>
          )}

          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleReset}
              className="px-4 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white font-dm font-bold text-xs transition-all flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Retry Section</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Isolated Section Boundary:
 * Wraps individual tabs, widgets, and modals to guarantee that an error in
 * one part will NEVER crash the rest of the application.
 */
export function IsolatedErrorBoundary({
  children,
  title,
  message,
  variant = 'section',
  onReset,
}: {
  children: ReactNode;
  title?: string;
  message?: string;
  variant?: 'page' | 'section' | 'minimal';
  onReset?: () => void;
}) {
  return (
    <ErrorBoundary
      fallbackTitle={title}
      fallbackMessage={message}
      variant={variant}
      onReset={onReset}
    >
      {children}
    </ErrorBoundary>
  );
}

/**
 * Lazy-load with auto-retry for dynamic chunks:
 * If an asset chunk fails to load due to network glitch or deployment update,
 * it retries automatically before throwing.
 */
export function lazyWithRetry<T extends React.ComponentType<any>>(
  componentImport: () => Promise<{ default: T } | any>
): React.LazyExoticComponent<T> {
  return React.lazy(async () => {
    const pageHasAlreadyBeenForceRefreshed = JSON.parse(
      window.sessionStorage.getItem('chunk_retry_refreshed') || 'false'
    );

    try {
      const component = await componentImport();
      // Reset refresh state on successful load
      window.sessionStorage.setItem('chunk_retry_refreshed', 'false');
      return component.default ? component : { default: component };
    } catch (error) {
      console.warn('[Lazy Chunk] Failed to load module chunk:', error);

      if (!pageHasAlreadyBeenForceRefreshed) {
        window.sessionStorage.setItem('chunk_retry_refreshed', 'true');
        window.location.reload();
      }

      throw error;
    }
  });
}
