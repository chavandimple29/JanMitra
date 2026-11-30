import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  Flame,
  MapPin,
  RefreshCw,
} from "lucide-react";
import { api } from "../services/api";
import { CATEGORIES, STATUSES } from "../i18n/translations";
import {
  HorizontalBarChart,
  PendingVsResolvedCard,
  TrendsChart,
} from "../components/AnalyticsCharts";

const PRIORITY_COLORS = {
  Critical: "bg-civic-error",
  High: "bg-civic-warning",
  Medium: "bg-sky-600",
  Low: "bg-civic-green",
};

const HOTSPOT_BADGE_STYLES = {
  "High Volume": "bg-red-50 text-red-800 border-red-200",
  Elevated: "bg-amber-50 text-amber-800 border-amber-200",
  Normal: "bg-civic-sage text-civic-forest border-civic-border",
};

export function HotspotsPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.getHotspots({
        category,
        status,
        date_from: dateFrom ? `${dateFrom}T00:00:00Z` : "",
        date_to: dateTo ? `${dateTo}T23:59:59Z` : "",
      });
      setData(res);
    } catch (err) {
      setError(err.message || "Failed to load civic hotspot intelligence.");
    } finally {
      setLoading(false);
    }
  }, [category, status, dateFrom, dateTo]);

  useEffect(() => {
    loadAnalytics();
  }, [loadAnalytics]);

  const clearFilters = () => {
    setCategory("");
    setStatus("");
    setDateFrom("");
    setDateTo("");
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-civic-sage text-civic-forest text-xs font-semibold mb-2">
            <BarChart3 className="w-3.5 h-3.5" />
            Area-Based Civic Intelligence
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-civic-forest">
            Civic Hotspot Intelligence
          </h1>
          <p className="text-sm text-civic-muted mt-1">
            Live area-wise complaint clustering, recurring civic issues, and resolution trends from
            registered reports.
          </p>
        </div>
        <button
          type="button"
          onClick={loadAnalytics}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-civic-cloud border border-civic-border text-sm font-semibold text-civic-forest hover:bg-civic-sage"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          Refresh Data
        </button>
      </div>

      {/* Filters */}
      <div className="bg-civic-cloud border border-civic-border rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-civic-muted">
            <Filter className="w-4 h-4" />
            Filter Hotspot Analytics
          </div>
          {(category || status || dateFrom || dateTo) && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-civic-green hover:text-civic-forest"
            >
              Reset Filters
            </button>
          )}
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="rounded-lg border border-civic-border px-3 py-2 text-sm bg-white"
          >
            <option value="">All Categories</option>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            aria-label="Filter by status"
            className="rounded-lg border border-civic-border px-3 py-2 text-sm bg-white"
          >
            <option value="">All Statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>

          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            aria-label="Date from"
            className="rounded-lg border border-civic-border px-3 py-2 text-sm bg-white"
          />

          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            aria-label="Date to"
            className="rounded-lg border border-civic-border px-3 py-2 text-sm bg-white"
          />
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {loading && !data ? (
        <div className="bg-civic-cloud border border-civic-border rounded-xl p-10 text-center text-sm text-civic-muted">
          Calculating area-based civic hotspot analytics...
        </div>
      ) : (
        data && (
          <div className="space-y-6">
            {/* Summary KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-civic-cloud border border-civic-border rounded-xl p-4 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold uppercase text-civic-muted">
                  <span>Matching Reports</span>
                  <FileText className="w-4 h-4 text-civic-forest" />
                </div>
                <div className="text-2xl font-extrabold text-civic-forest mt-1">
                  {data.total_complaints}
                </div>
              </div>

              <div className="bg-civic-cloud border border-civic-border rounded-xl p-4 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold uppercase text-civic-muted">
                  <span>Active / Pending</span>
                  <Clock className="w-4 h-4 text-amber-600" />
                </div>
                <div className="text-2xl font-extrabold text-amber-600 mt-1">
                  {data.pending_complaints}
                </div>
              </div>

              <div className="bg-civic-cloud border border-civic-border rounded-xl p-4 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold uppercase text-civic-muted">
                  <span>Resolved</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="text-2xl font-extrabold text-emerald-600 mt-1">
                  {data.resolved_complaints}
                </div>
              </div>

              <div className="bg-civic-cloud border border-red-200 rounded-xl p-4 shadow-sm">
                <div className="flex items-center justify-between text-xs font-semibold uppercase text-red-700">
                  <span>Critical Urgency</span>
                  <AlertTriangle className="w-4 h-4 text-red-600" />
                </div>
                <div className="text-2xl font-extrabold text-red-600 mt-1">
                  {data.critical_complaints}
                </div>
              </div>
            </div>

            {/* Top Complaint-Prone Areas */}
            <div className="bg-civic-cloud border border-civic-border rounded-xl p-5 shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Flame className="w-5 h-5 text-civic-warning" />
                  <h2 className="text-base font-bold text-civic-forest">
                    Top Complaint-Prone Areas
                  </h2>
                </div>
                <span className="text-xs text-civic-muted">
                  Grouped by reported area / ward name
                </span>
              </div>

              {data.top_areas.length === 0 ? (
                <p className="text-sm text-civic-muted py-4">
                  No area data matches the selected filters.
                </p>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {data.top_areas.map((area, index) => (
                    <div
                      key={area.area}
                      className="bg-white border border-civic-border rounded-xl p-4 space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="w-6 h-6 rounded-full bg-civic-forest text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {index + 1}
                          </span>
                          <div className="font-bold text-civic-forest text-sm truncate flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-civic-green shrink-0" />
                            <span className="truncate">{area.area}</span>
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border shrink-0 ${
                            HOTSPOT_BADGE_STYLES[area.hotspot_level] || HOTSPOT_BADGE_STYLES.Normal
                          }`}
                        >
                          {area.hotspot_level}
                        </span>
                      </div>

                      <div className="text-xs text-civic-muted">
                        Top Problem:{" "}
                        <strong className="text-civic-text">{area.top_category}</strong>
                      </div>

                      <div className="grid grid-cols-3 gap-2 pt-2 border-t border-civic-border text-center text-xs">
                        <div>
                          <div className="font-bold text-civic-forest">{area.total_complaints}</div>
                          <div className="text-[11px] text-civic-muted">Total</div>
                        </div>
                        <div>
                          <div className="font-bold text-amber-600">{area.pending_complaints}</div>
                          <div className="text-[11px] text-civic-muted">Pending</div>
                        </div>
                        <div>
                          <div className="font-bold text-red-600">{area.critical_complaints}</div>
                          <div className="text-[11px] text-civic-muted">Critical</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Charts Grid */}
            <div className="grid lg:grid-cols-2 gap-5">
              <HorizontalBarChart
                title="Most Reported Civic Problems"
                data={data.by_category}
                defaultColor="bg-civic-forest"
              />
              <HorizontalBarChart
                title="Priority Distribution"
                data={data.by_priority}
                colorMap={PRIORITY_COLORS}
              />
              <PendingVsResolvedCard
                total={data.total_complaints}
                pending={data.pending_complaints}
                resolved={data.resolved_complaints}
                resolutionRate={data.resolution_rate}
              />
              <TrendsChart trends={data.trends_over_time} />
            </div>
          </div>
        )
      )}
    </div>
  );
}
