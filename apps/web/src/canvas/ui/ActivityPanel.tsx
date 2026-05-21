"use client";

export function ActivityPanel() {
  return (
    <div className="flex h-44 flex-col border-t border-line bg-panel">
      <div className="flex items-center justify-between border-b border-line px-3 py-2">
        <div className="text-xs uppercase tracking-wider text-muted">
          Activity
        </div>
        <div className="text-xs text-muted">
          waiting for chain events…
        </div>
      </div>
      <div className="flex-1 overflow-auto p-3 font-mono text-xs text-muted">
        No activity yet. Deploy an agent to see events stream in here.
      </div>
    </div>
  );
}
