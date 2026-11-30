import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  MapPin,
  Mic,
} from "lucide-react";
import { api, getSavedComplaintIds } from "../services/api";
import { getTranslation } from "../i18n/translations";
import {
  DepartmentBadge,
  LanguageBadge,
  PriorityBadge,
  StatusBadge,
} from "../components/StatusBadge";

const RESOLVED_STATUSES = new Set(["Resolved", "Closed"]);

export function CitizenDashboardPage({ language = "en" }) {
  const t = getTranslation(language);
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, resolved: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [savedIds] = useState(() => getSavedComplaintIds());

  useEffect(() => {
    let active = true;
    if (savedIds.length === 0) {
      setComplaints([]);
      setStats({ total: 0, pending: 0, resolved: 0 });
      setLoading(false);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    Promise.allSettled(savedIds.map((id) => api.trackComplaint(id)))
      .then((results) => {
        if (!active) return;
        const loaded = results
          .filter((r) => r.status === "fulfilled" && r.value)
          .map((r) => r.value);
        const resolvedCount = loaded.filter((c) => RESOLVED_STATUSES.has(c.status)).length;
        const pendingCount = loaded.filter(
          (c) => !RESOLVED_STATUSES.has(c.status) && c.status !== "Rejected"
        ).length;

        setComplaints(loaded);
        setStats({
          total: loaded.length,
          pending: pendingCount,
          resolved: resolvedCount,
        });
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Failed to load your complaints.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [savedIds]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-civic-forest">
            Citizen Civic Portal
          </h1>
          <p className="text-sm text-civic-muted mt-1">
            View and track civic complaints submitted from this browser.
          </p>
        </div>
        <Link
          to="/report"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-civic-forest hover:bg-civic-green text-white font-semibold text-sm shadow-sm"
        >
          <Mic className="w-4 h-4" />
          {t.reportBtn}
        </Link>
      </div>

      {/* Browser-local identity notice */}
      <div className="bg-civic-sage/30 border border-civic-border rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs text-civic-text">
        <Info className="w-4 h-4 text-civic-forest shrink-0 mt-0.5" />
        <span>{t.citizenBrowserLocalNotice}</span>
      </div>

      {/* Stats Cards (scoped to this citizen's submissions) */}
      <div className="grid sm:grid-cols-3 gap-4">
        <div className="bg-civic-cloud border border-civic-border rounded-xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold uppercase text-civic-muted">
              My Submitted Complaints
            </div>
            <div className="text-3xl font-extrabold text-civic-forest mt-1">{stats.total}</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-civic-sage text-civic-forest flex items-center justify-center">
            <FileText className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-civic-cloud border border-civic-border rounded-xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold uppercase text-civic-muted">
              Active &amp; In Progress
            </div>
            <div className="text-3xl font-extrabold text-amber-600 mt-1">{stats.pending}</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-civic-cloud border border-civic-border rounded-xl p-5 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold uppercase text-civic-muted">
              Resolved Issues
            </div>
            <div className="text-3xl font-extrabold text-emerald-600 mt-1">{stats.resolved}</div>
          </div>
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Citizen's Local Tracking References */}
      {savedIds.length > 0 && (
        <div className="bg-civic-cloud border border-civic-border rounded-xl p-5 shadow-sm space-y-3">
          <div className="flex items-center gap-2">
            <BookmarkCheck className="w-5 h-5 text-civic-green" />
            <h2 className="text-base font-bold text-civic-forest">
              Your Recent Tracking IDs (This Browser)
            </h2>
          </div>
          <div className="flex flex-wrap gap-2">
            {savedIds.map((id) => (
              <Link
                key={id}
                to={`/track/${encodeURIComponent(id)}`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-civic-sage hover:bg-civic-sage/70 border border-civic-border hover:border-civic-forest font-mono text-xs font-bold text-civic-forest"
              >
                <span>{id}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* My Submitted Complaints */}
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-civic-forest">My Submitted Complaints</h2>

        {loading ? (
          <div className="bg-civic-cloud border border-civic-border rounded-xl p-8 text-center text-sm text-civic-muted">
            Loading your submitted complaints...
          </div>
        ) : error ? (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-800">
            {error}
          </div>
        ) : complaints.length === 0 ? (
          <div className="bg-civic-cloud border border-civic-border rounded-2xl p-10 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-civic-sage text-civic-forest flex items-center justify-center mx-auto">
              <FileText className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-civic-forest">{t.citizenEmptyTitle}</h3>
              <p className="text-sm text-civic-muted max-w-md mx-auto">{t.citizenEmptyDesc}</p>
            </div>
            <Link
              to="/report"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-civic-forest hover:bg-civic-green text-white font-semibold text-sm shadow-sm"
            >
              <Mic className="w-4 h-4" />
              {t.navReport}
            </Link>
          </div>
        ) : (
          <div className="grid gap-3">
            {complaints.map((item) => (
              <Link
                key={item.complaint_number}
                to={`/track/${item.complaint_number}`}
                className="block bg-civic-cloud border border-civic-border rounded-xl p-4 sm:p-5 hover:border-civic-forest/40 hover:shadow-sm transition-all"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-civic-sage text-civic-forest">
                        {item.complaint_number}
                      </span>
                      <span className="text-xs font-semibold text-civic-green">{item.category}</span>
                      <LanguageBadge language={item.language} />
                      <DepartmentBadge department={item.assigned_department} />
                    </div>
                    <h3 className="text-base font-bold text-civic-forest">{item.title}</h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <PriorityBadge priority={item.priority} score={item.priority_score} />
                    <StatusBadge status={item.status} />
                  </div>
                </div>
                <p className="text-sm text-civic-muted mt-2">{item.summary}</p>
                <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-civic-muted">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {item.location}
                  </span>
                  <span>Submitted: {new Date(item.created_at).toLocaleString()}</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
