import React from "react";

// Catches any render-time error anywhere below it in the tree and shows a
// readable message instead of a blank white page. This is the single biggest
// fix for "the whole site just went blank" — without this, React unmounts
// everything silently when a component throws during render.
export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Still logs to console so you can see the full stack trace in dev tools
    console.error("Uncaught error rendering the app:", error, info);
  }

  render() {
    if (this.state.error) {
      return (
        <div className="min-h-screen flex items-center justify-center px-6 bg-surface-soft">
          <div className="max-w-lg w-full bg-white rounded-lg shadow-elevated p-8 flex flex-col gap-3">
            <span className="text-3xl">⚠️</span>
            <h1 className="font-heading font-bold text-xl text-text-heading">
              Something went wrong
            </h1>
            <p className="text-sm text-text-body leading-relaxed">
              {this.state.error?.message || "An unexpected error occurred."}
            </p>
            {this.state.error?.stack && (
              <pre className="text-[11px] text-red-700 bg-red-50 p-3 rounded font-mono overflow-auto max-h-72 whitespace-pre-wrap border border-red-200">
                {this.state.error.stack}
              </pre>
            )}
            <p className="text-xs text-text-muted">
              Open your browser console (F12) for the full error details.
            </p>
            <div className="flex items-center gap-4 mt-2">
              <button
                onClick={() => window.location.reload()}
                className="text-sm font-semibold text-primary-red hover:underline"
              >
                Reload the page
              </button>
              <button
                onClick={() => {
                  try {
                    localStorage.clear();
                    sessionStorage.clear();
                  } catch (e) {}
                  window.location.reload();
                }}
                className="text-xs font-semibold px-3 py-1.5 rounded bg-surface-border text-text-body hover:bg-slate-200 transition-colors"
                title="Clears any invalid or corrupted cached state and reloads"
              >
                Clear Cache &amp; Reload
              </button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
