import React from "react";
import { CheckCircle2, Clock, CircleDot, XCircle } from "lucide-react";

const JOURNEY_STEPS = [
  "Complaint Submitted",
  "Under Review",
  "Assigned to Department",
  "Work in Progress",
  "Resolved",
  "Closed",
];

// Map legacy statuses to the 6-stage journey index
const LEGACY_INDEX_MAP = {
  Submitted: 0,
  Pending: 1,
  "In Progress": 3,
};

export function StatusTimeline({ currentStatus, history = [] }) {
  const isRejected = currentStatus === "Rejected";
  const mappedIndex = JOURNEY_STEPS.indexOf(currentStatus);
  const currentIndex =
    mappedIndex !== -1 ? mappedIndex : (LEGACY_INDEX_MAP[currentStatus] ?? 0);

  return (
    <div className="space-y-6">
      <div className="bg-civic-sage/30 border border-civic-border rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="text-sm font-semibold text-civic-text uppercase tracking-wide">
            Live 6-Stage Complaint Journey
          </h3>
          {!isRejected && (
            <span className="text-xs font-semibold text-civic-forest bg-civic-sage px-2.5 py-0.5 rounded-full">
              Stage {currentIndex + 1} of {JOURNEY_STEPS.length}
            </span>
          )}
        </div>

        {isRejected ? (
          <div className="flex items-center gap-3 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-900">
            <XCircle className="w-6 h-6 text-rose-600 shrink-0" />
            <div>
              <p className="font-semibold text-sm">Complaint Status: Rejected</p>
              <p className="text-xs text-rose-700 mt-0.5">
                See the status history below for the official review note.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {JOURNEY_STEPS.map((step, idx) => {
              const completed =
                currentIndex > idx ||
                (currentStatus === "Closed" && idx === 5) ||
                (currentStatus === "Resolved" && idx === 4);
              const active =
                currentIndex === idx &&
                currentStatus !== "Closed" &&
                currentStatus !== "Resolved";
              return (
                <div
                  key={step}
                  className={`flex flex-col items-start p-3 rounded-lg border transition-colors ${
                    completed
                      ? "bg-emerald-50 border-emerald-200 text-emerald-900"
                      : active
                      ? "bg-civic-sage border-civic-forest text-civic-forest ring-1 ring-civic-forest/30"
                      : "bg-civic-cloud border-civic-border text-civic-muted"
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-1">
                    {completed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : active ? (
                      <CircleDot className="w-4 h-4 text-civic-forest shrink-0" />
                    ) : (
                      <Clock className="w-4 h-4 text-civic-muted shrink-0" />
                    )}
                    <span className="text-[11px] font-bold uppercase tracking-wide">
                      Step {idx + 1}
                    </span>
                  </div>
                  <span className="text-xs font-semibold leading-snug">{step}</span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div>
        <h3 className="text-sm font-semibold text-civic-text uppercase tracking-wide mb-3">
          Status History &amp; Official Remarks
        </h3>
        {history.length === 0 ? (
          <p className="text-sm text-civic-muted">No status history entries recorded yet.</p>
        ) : (
          <ol className="relative border-l-2 border-civic-border ml-3 space-y-4">
            {history.map((entry) => (
              <li key={entry.id} className="ml-5">
                <span className="absolute -left-[9px] mt-1.5 w-4 h-4 rounded-full bg-civic-forest border-2 border-white" />
                <div className="bg-civic-cloud border border-civic-border rounded-lg p-3.5 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-civic-forest">
                      {entry.old_status
                        ? `${entry.old_status} → ${entry.new_status}`
                        : `Initial Status: ${entry.new_status}`}
                    </span>
                    <time className="text-xs text-civic-muted">
                      {new Date(entry.changed_at).toLocaleString()}
                    </time>
                  </div>
                  {entry.note && (
                    <p className="text-sm text-civic-muted mt-1.5 leading-relaxed">{entry.note}</p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
