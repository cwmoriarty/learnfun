import { Component, type ErrorInfo, type ReactNode } from 'react';
import { reportClientError } from '../engine/observability';

interface ErrorBoundaryProps {
  children: ReactNode;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Calm, child-safe error boundary that reports scrubbed diagnostics via observability.ts
 * and lets the child or parent return to the app cleanly without losing local data.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    const componentHint = info.componentStack?.split('\n')[1]?.trim() ?? '';
    reportClientError(
      'react_boundary',
      `${error.name}: ${error.message} ${componentHint}`,
      'react_boundary'
    );
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        style={{
          minHeight: '100dvh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
          background: 'var(--bg, #f7f3eb)',
          color: 'var(--ink, #2a231c)',
        }}
      >
        <div
          className="card-raised"
          style={{
            maxWidth: 420,
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 16,
            padding: 28,
          }}
        >
          <h1 style={{ fontSize: '1.4rem' }}>Something paused</h1>
          <p style={{ color: 'var(--ink-secondary, #5a5045)' }}>
            All your marbles, toys, and progress are safe. Tap below to continue playing.
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              this.setState({ hasError: false });
              if (this.props.onReset) {
                this.props.onReset();
              } else {
                window.location.reload();
              }
            }}
          >
            Back to learnfun
          </button>
        </div>
      </div>
    );
  }
}
