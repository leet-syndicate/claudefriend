import { Component, type ErrorInfo, type ReactNode } from "react";

interface State {
  readonly error: Error | null;
}

/** A crash while rendering settings must show a message, not an empty transparent window. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Settings failed to render", error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 rounded-[22px] border border-white/10 bg-black p-8 text-center text-white">
        <p className="text-sm">Settings couldn&apos;t load</p>
        <p className="text-xs break-words text-white/45">{this.state.error.message}</p>
      </div>
    );
  }
}
