import React from "react";

export function HorizontalBarChart({ title, data = {}, colorMap = {}, defaultColor = "bg-civic-forest" }) {
  const entries = Object.entries(data).sort((a, b) => b[1] - a[1]);
  const maxVal = entries.length > 0 ? Math.max(...entries.map(([, v]) => v), 1) : 1;

  return (
    <div className="bg-civic-cloud border border-civic-border rounded-xl p-5 shadow-sm space-y-3">
      <h3 className="text-sm font-bold text-civic-forest uppercase tracking-wide">{title}</h3>
      {entries.length === 0 ? (
        <p className="text-sm text-civic-muted">No data available for current filters.</p>
      ) : (
        <div className="space-y-3">
          {entries.map(([label, count]) => {
            const pct = Math.round((count / maxVal) * 100);
            const barColor = colorMap[label] || defaultColor;
            return (
              <div key={label} className="space-y-1">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-civic-text truncate pr-2">{label}</span>
                  <span className="font-mono font-bold text-civic-forest">{count}</span>
                </div>
                <div className="w-full h-2.5 bg-civic-sage/50 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${Math.max(pct, 6)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function PendingVsResolvedCard({ total = 0, pending = 0, resolved = 0, resolutionRate = 0 }) {
  const resolvedPct = total > 0 ? Math.round((resolved / total) * 100) : 0;
  const pendingPct = total > 0 ? Math.round((pending / total) * 100) : 0;

  return (
    <div className="bg-civic-cloud border border-civic-border rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-civic-forest uppercase tracking-wide">
          Pending vs Resolved Comparison
        </h3>
        <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-civic-sage text-civic-forest">
          {resolutionRate}% Resolution Rate
        </span>
      </div>

      <div className="w-full h-4 bg-civic-sage/50 rounded-full overflow-hidden flex">
        {resolvedPct > 0 && (
          <div
            className="bg-civic-success h-full transition-all duration-300"
            style={{ width: `${resolvedPct}%` }}
            title={`Resolved: ${resolved}`}
          />
        )}
        {pendingPct > 0 && (
          <div
            className="bg-civic-warning h-full transition-all duration-300"
            style={{ width: `${pendingPct}%` }}
            title={`Pending: ${pending}`}
          />
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 text-xs">
        <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3">
          <div className="text-emerald-800 font-semibold">Resolved / Closed</div>
          <div className="text-xl font-extrabold text-emerald-700 mt-0.5">{resolved}</div>
        </div>
        <div className="bg-amber-50/70 border border-amber-200 rounded-lg p-3">
          <div className="text-amber-800 font-semibold">Active / Pending</div>
          <div className="text-xl font-extrabold text-amber-700 mt-0.5">{pending}</div>
        </div>
      </div>
    </div>
  );
}

export function TrendsChart({ trends = [] }) {
  const maxTotal = trends.length > 0 ? Math.max(...trends.map((t) => t.total), 1) : 1;

  return (
    <div className="bg-civic-cloud border border-civic-border rounded-xl p-5 shadow-sm space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-civic-forest uppercase tracking-wide">
          Complaint Trends Over Time
        </h3>
        <div className="flex items-center gap-3 text-[11px] text-civic-muted">
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-civic-forest inline-block" /> Total
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-sm bg-civic-gold inline-block" /> Resolved
          </span>
        </div>
      </div>

      {trends.length === 0 ? (
        <p className="text-sm text-civic-muted">No trend data available yet.</p>
      ) : (
        <div className="flex items-end gap-2 sm:gap-3 h-36 pt-4 overflow-x-auto">
          {trends.map((point) => {
            const totalHeight = Math.max(Math.round((point.total / maxTotal) * 100), 10);
            const resolvedHeight =
              point.total > 0 ? Math.round((point.resolved / maxTotal) * 100) : 0;
            return (
              <div
                key={point.date}
                className="flex-1 min-w-[44px] flex flex-col items-center gap-1.5"
              >
                <div className="text-[11px] font-mono font-bold text-civic-forest">
                  {point.total}
                </div>
                <div className="w-full max-w-[36px] h-20 flex items-end justify-center gap-1 bg-civic-sage/30 rounded-md p-1">
                  <div
                    className="w-3 bg-civic-forest rounded-t transition-all"
                    style={{ height: `${totalHeight}%` }}
                    title={`${point.date}: ${point.total} total`}
                  />
                  {resolvedHeight > 0 && (
                    <div
                      className="w-3 bg-civic-gold rounded-t transition-all"
                      style={{ height: `${resolvedHeight}%` }}
                      title={`${point.date}: ${point.resolved} resolved`}
                    />
                  )}
                </div>
                <span className="text-[10px] text-civic-muted font-mono">
                  {point.date.slice(5)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
