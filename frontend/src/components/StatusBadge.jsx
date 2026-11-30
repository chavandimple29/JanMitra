import React from "react";
import { Building2, Cpu, Sparkles } from "lucide-react";

const STATUS_STYLES = {
  "Complaint Submitted": "bg-sky-50 text-sky-800 border-sky-200",
  "Under Review": "bg-amber-50 text-amber-800 border-amber-200",
  "Assigned to Department": "bg-violet-50 text-violet-800 border-violet-200",
  "Work in Progress": "bg-indigo-50 text-indigo-800 border-indigo-200",
  Resolved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  Closed: "bg-civic-sage text-civic-forest border-civic-green/30",
  Rejected: "bg-rose-50 text-rose-800 border-rose-200",
  // Legacy compatibility
  Submitted: "bg-sky-50 text-sky-800 border-sky-200",
  Pending: "bg-amber-50 text-amber-800 border-amber-200",
  "In Progress": "bg-indigo-50 text-indigo-800 border-indigo-200",
};

const PRIORITY_STYLES = {
  Low: "bg-civic-sage/50 text-civic-text border-civic-border",
  Medium: "bg-sky-50 text-sky-800 border-sky-200",
  High: "bg-amber-50 text-amber-800 border-amber-300",
  Critical: "bg-red-50 text-red-800 border-red-300 font-semibold",
};

const LANGUAGE_LABELS = {
  en: "English",
  hi: "हिन्दी (Hindi)",
  gu: "ગુજરાતી (Gujarati)",
};

export function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || "bg-slate-100 text-slate-700 border-slate-200";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${style}`}
    >
      {status}
    </span>
  );
}

export function PriorityBadge({ priority, score }) {
  const style = PRIORITY_STYLES[priority] || "bg-civic-sage/50 text-civic-text border-civic-border";
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}
    >
      <span>{priority} Priority</span>
      {typeof score === "number" && score > 0 && (
        <span className="opacity-75 font-mono text-[11px]">({score})</span>
      )}
    </span>
  );
}

export function LanguageBadge({ language }) {
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-civic-sage text-civic-forest border border-civic-border">
      {LANGUAGE_LABELS[language] || language}
    </span>
  );
}

export function DepartmentBadge({ department }) {
  if (!department) return null;
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-civic-cloud text-civic-forest border border-civic-border">
      <Building2 className="w-3 h-3 text-civic-green" />
      {department}
    </span>
  );
}

export function ClassificationBadge({ source }) {
  const isGemini = source === "gemini";
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${
        isGemini
          ? "bg-civic-sage text-civic-forest border-civic-green/40"
          : "bg-amber-50 text-amber-900 border-amber-200"
      }`}
    >
      {isGemini ? <Sparkles className="w-3.5 h-3.5" /> : <Cpu className="w-3.5 h-3.5" />}
      {isGemini ? "Gemini AI Classified" : "Deterministic Rule Classifier"}
    </span>
  );
}
