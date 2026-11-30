import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Clock,
  FileText,
  Filter,
  Info,
  Lock,
  LogOut,
  MapPin,
  Percent,
  RefreshCw,
  Search,
  ShieldAlert,
  Table2,
  X,
} from "lucide-react";
import { api, getStoredAdminToken, setStoredAdminToken } from "../services/api";
import {
  CATEGORIES,
  DEPARTMENTS,
  LANGUAGES,
  PRIORITIES,
  STATUSES,
} from "../i18n/translations";
import {
  ClassificationBadge,
  DepartmentBadge,
  LanguageBadge,
  PriorityBadge,
  StatusBadge,
} from "../components/StatusBadge";
import { StatusTimeline } from "../components/StatusTimeline";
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

export function AdminDashboardPage() {
  const [token, setToken] = useState(() => getStoredAdminToken());
  const [adminUser, setAdminUser] = useState(null);
  const [activeTab, setActiveTab] = useState("complaints"); // "complaints" | "analytics"

  // Login form state (never hardcodes passwords)
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard data state
  const [stats, setStats] = useState(null);
  const [analytics, setAnalytics] = useState(null);
  const [complaints, setComplaints] = useState([]);
  const [demoStatus, setDemoStatus] = useState(null);
  const [demoBusy, setDemoBusy] = useState(false);
  const [demoNotice, setDemoNotice] = useState("");
  const [loading, setLoading] = useState(false);
  const [dataError, setDataError] = useState("");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterPriority, setFilterPriority] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [filterLanguage, setFilterLanguage] = useState("");
  const [filterDateFrom, setFilterDateFrom] = useState("");
  const [filterDateTo, setFilterDateTo] = useState("");

  // Selected complaint detail modal
  const [selected, setSelected] = useState(null);
  const [newStatus, setNewStatus] = useState("Complaint Submitted");
  const [newPriority, setNewPriority] = useState("Medium");
  const [newDepartment, setNewDepartment] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [savingStatus, setSavingStatus] = useState(false);
  const [saveMessage, setSaveMessage] = useState("");

  const handleLogout = useCallback(() => {
    setStoredAdminToken("");
    setToken("");
    setAdminUser(null);
    setStats(null);
    setAnalytics(null);
    setComplaints([]);
    setSelected(null);
  }, []);

  const loadDashboard = useCallback(
    async (activeToken) => {
      if (!activeToken) return;
      setLoading(true);
      setDataError("");
      try {
        const dateFromIso = filterDateFrom ? `${filterDateFrom}T00:00:00Z` : "";
        const dateToIso = filterDateTo ? `${filterDateTo}T23:59:59Z` : "";

        const [meRes, statsRes, listRes, analyticsRes, demoRes] = await Promise.all([
          api.adminMe(activeToken),
          api.adminStats(activeToken),
          api.adminListComplaints(activeToken, {
            q: searchQuery,
            category: filterCategory,
            priority: filterPriority,
            status: filterStatus,
            language: filterLanguage,
            date_from: dateFromIso,
            date_to: dateToIso,
            limit: 100,
          }),
          api.adminAnalytics(activeToken, {
            category: filterCategory,
            status: filterStatus,
            date_from: dateFromIso,
            date_to: dateToIso,
          }),
          api.adminDemoStatus(activeToken),
        ]);
        setAdminUser(meRes);
        setStats(statsRes);
        setComplaints(listRes.items || []);
        setAnalytics(analyticsRes);
        setDemoStatus(demoRes);
      } catch (err) {
        if (err.status === 401 || err.status === 403) {
          handleLogout();
          setLoginError("Your admin session expired. Please sign in again.");
        } else {
          setDataError(err.message || "Failed to load admin dashboard data.");
        }
      } finally {
        setLoading(false);
      }
    },
    [
      filterCategory,
      filterDateFrom,
      filterDateTo,
      filterLanguage,
      filterPriority,
      filterStatus,
      handleLogout,
      searchQuery,
    ]
  );

  useEffect(() => {
    if (token) {
      loadDashboard(token);
    }
  }, [token, loadDashboard]);

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setLoginError("");
    setLoggingIn(true);
    try {
      const data = await api.adminLogin(email.trim(), password);
      setStoredAdminToken(data.access_token);
      setToken(data.access_token);
      setAdminUser(data.admin);
      setPassword("");
    } catch (err) {
      setLoginError(err.message || "Invalid credentials.");
    } finally {
      setLoggingIn(false);
    }
  };

  const openComplaintDetail = (item) => {
    setSelected(item);
    setNewStatus(item.status);
    setNewPriority(item.priority);
    setNewDepartment(item.assigned_department || "");
    setAdminNote("");
    setSaveMessage("");
  };

  const handleStatusSave = async (e) => {
    e.preventDefault();
    if (!selected || !token) return;
    setSavingStatus(true);
    setSaveMessage("");
    try {
      const updated = await api.adminUpdateStatus(token, selected.id, {
        status: newStatus,
        priority: newPriority,
        assigned_department: newDepartment,
        note: adminNote.trim() || undefined,
      });
      setSelected(updated);
      setAdminNote("");
      setSaveMessage("Complaint status, priority, department, and history updated.");
      await loadDashboard(token);
    } catch (err) {
      setSaveMessage(err.message || "Failed to update complaint.");
    } finally {
      setSavingStatus(false);
    }
  };

  if (!token) {
    return (
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="bg-civic-cloud border border-civic-border rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-civic-forest text-white flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-civic-forest">Admin Console Sign In</h1>
              <p className="text-xs text-civic-muted">
                JanMitra 2.0 Smart Civic Management — authorized personnel only
              </p>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-200 rounded-xl p-3.5 text-xs text-amber-900">
            <strong>Prototype Notice:</strong> This is a demonstration municipal admin interface
            configured via backend environment variables (not connected to a live city authority).
          </div>

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="block text-sm font-semibold text-civic-forest mb-1"
              >
                Admin Email
              </label>
              <input
                id="admin-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter configured admin email"
                className="w-full rounded-xl border border-civic-border bg-white px-3.5 py-2.5 text-sm focus:border-civic-forest focus:ring-2 focus:ring-civic-sage"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-sm font-semibold text-civic-forest mb-1"
              >
                Password
              </label>
              <input
                id="admin-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                className="w-full rounded-xl border border-civic-border bg-white px-3.5 py-2.5 text-sm focus:border-civic-forest focus:ring-2 focus:ring-civic-sage"
              />
            </div>

            {loginError && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 rounded-xl p-3 text-xs text-red-800"
              >
                {loginError}
              </div>
            )}

            <button
              type="submit"
              disabled={loggingIn}
              className="w-full py-3 rounded-xl bg-civic-forest hover:bg-civic-green disabled:bg-civic-muted text-white font-semibold text-sm transition-colors"
            >
              {loggingIn ? "Signing in..." : "Sign In to Admin Console"}
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      {/* Prototype Banner + Header */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
          <span>
            <strong>Prototype Admin Workflow:</strong> Demonstration grievance triage console (not a
            live government integration).
          </span>
        </div>
        {adminUser && <span className="font-semibold">Signed in as: {adminUser.email}</span>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-civic-forest">
            Smart Civic Admin Console
          </h1>
          <p className="text-sm text-civic-muted">
            Triage critical complaints, assign departments, update 6-stage journeys, and monitor
            civic hotspots.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => loadDashboard(token)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-civic-cloud border border-civic-border text-sm font-semibold text-civic-forest hover:bg-civic-sage"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-civic-forest text-white text-sm font-semibold hover:bg-civic-green"
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </div>

      {/* Overview KPI Cards */}
      {stats && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
          <div className="bg-civic-cloud border border-civic-border rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between text-civic-muted text-xs font-semibold uppercase">
              <span>Total</span>
              <FileText className="w-4 h-4 text-civic-forest" />
            </div>
            <div className="text-2xl font-extrabold text-civic-forest mt-1">{stats.total}</div>
          </div>

          <div className="bg-civic-cloud border border-civic-border rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between text-civic-muted text-xs font-semibold uppercase">
              <span>Pending</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <div className="text-2xl font-extrabold text-amber-600 mt-1">{stats.pending}</div>
          </div>

          <div className="bg-civic-cloud border border-civic-border rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between text-civic-muted text-xs font-semibold uppercase">
              <span>Resolved</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <div className="text-2xl font-extrabold text-emerald-600 mt-1">{stats.resolved}</div>
          </div>

          <div className="bg-civic-cloud border border-red-200 rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between text-red-700 text-xs font-semibold uppercase">
              <span>Critical</span>
              <AlertTriangle className="w-4 h-4 text-red-600" />
            </div>
            <div className="text-2xl font-extrabold text-red-600 mt-1">
              {stats.critical_priority}
            </div>
          </div>

          <div className="col-span-2 lg:col-span-1 bg-civic-cloud border border-civic-border rounded-xl p-4 shadow-sm">
            <div className="flex items-center justify-between text-civic-muted text-xs font-semibold uppercase">
              <span>Resolution Rate</span>
              <Percent className="w-4 h-4 text-civic-green" />
            </div>
            <div className="text-2xl font-extrabold text-civic-forest mt-1">
              {stats.resolution_rate}%
            </div>
          </div>
        </div>
      )}

      {/* Admin-only Hackathon Demo Mode Panel */}
      {demoStatus && (
        <div className="bg-amber-50/70 border border-amber-300 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5 text-xs text-amber-950">
            <div className="font-bold">
              Hackathon Demo Mode —{" "}
              <span className="font-mono">
                {demoStatus.demo_complaint_count} demo · {demoStatus.real_complaint_count} real
              </span>
            </div>
            <p className="text-amber-900">
              Demo records are tagged separately and can be loaded or cleared without affecting real
              citizen complaints.
            </p>
            {demoNotice && <p className="font-semibold text-civic-forest">{demoNotice}</p>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={demoBusy}
              onClick={async () => {
                setDemoBusy(true);
                setDemoNotice("");
                try {
                  const res = await api.adminDemoLoad(token);
                  setDemoStatus(res);
                  setDemoNotice(`Loaded ${res.inserted} demo complaint(s).`);
                  await loadDashboard(token);
                } catch (err) {
                  setDataError(err.message || "Failed to load demo data.");
                } finally {
                  setDemoBusy(false);
                }
              }}
              className="px-3.5 py-2 rounded-lg bg-civic-forest hover:bg-civic-green disabled:bg-civic-muted text-white text-xs font-semibold"
            >
              Load Demo Data
            </button>
            <button
              type="button"
              disabled={demoBusy || demoStatus.demo_complaint_count === 0}
              onClick={async () => {
                if (
                  !window.confirm(
                    "Clear only Hackathon Demo complaints? Real citizen submissions will be preserved."
                  )
                ) {
                  return;
                }
                setDemoBusy(true);
                setDemoNotice("");
                try {
                  const res = await api.adminDemoClear(token);
                  setDemoStatus(res);
                  setDemoNotice(`Cleared ${res.deleted} demo complaint(s).`);
                  await loadDashboard(token);
                } catch (err) {
                  setDataError(err.message || "Failed to clear demo data.");
                } finally {
                  setDemoBusy(false);
                }
              }}
              className="px-3.5 py-2 rounded-lg bg-white border border-amber-400 hover:bg-amber-100 disabled:opacity-50 text-amber-950 text-xs font-semibold"
            >
              Clear Demo Data
            </button>
          </div>
        </div>
      )}

      {/* View Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-civic-border pb-3">
        <button
          type="button"
          onClick={() => setActiveTab("complaints")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
            activeTab === "complaints"
              ? "bg-civic-forest text-white shadow-sm"
              : "bg-civic-cloud border border-civic-border text-civic-text hover:bg-civic-sage"
          }`}
        >
          <Table2 className="w-4 h-4" />
          Complaint Management
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("analytics")}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
            activeTab === "analytics"
              ? "bg-civic-forest text-white shadow-sm"
              : "bg-civic-cloud border border-civic-border text-civic-text hover:bg-civic-sage"
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          Intelligence &amp; Analytics
        </button>
      </div>

      {/* Search & Filters */}
      <div className="bg-civic-cloud border border-civic-border rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-civic-muted">
            <Filter className="w-4 h-4" />
            Search &amp; Filter Complaints
          </div>
          {(searchQuery ||
            filterCategory ||
            filterPriority ||
            filterStatus ||
            filterLanguage ||
            filterDateFrom ||
            filterDateTo) && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setFilterCategory("");
                setFilterPriority("");
                setFilterStatus("");
                setFilterLanguage("");
                setFilterDateFrom("");
                setFilterDateTo("");
              }}
              className="text-xs font-semibold text-civic-green hover:text-civic-forest"
            >
              Reset All
            </button>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-civic-muted absolute left-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search ID, area, or keyword"
              className="w-full rounded-lg border border-civic-border pl-9 pr-3 py-2 text-sm bg-white"
            />
          </div>

          <select
            value={filterCategory}
            onChange={(e) => setFilterCategory(e.target.value)}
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
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            aria-label="Filter by priority"
            className="rounded-lg border border-civic-border px-3 py-2 text-sm bg-white"
          >
            <option value="">All Priorities</option>
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>

          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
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

          <select
            value={filterLanguage}
            onChange={(e) => setFilterLanguage(e.target.value)}
            aria-label="Filter by language"
            className="rounded-lg border border-civic-border px-3 py-2 text-sm bg-white"
          >
            <option value="">All Languages</option>
            {LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.name} ({l.nativeName})
              </option>
            ))}
          </select>

          <input
            type="date"
            value={filterDateFrom}
            onChange={(e) => setFilterDateFrom(e.target.value)}
            aria-label="Filter from date"
            className="rounded-lg border border-civic-border px-3 py-2 text-sm bg-white"
          />

          <input
            type="date"
            value={filterDateTo}
            onChange={(e) => setFilterDateTo(e.target.value)}
            aria-label="Filter to date"
            className="rounded-lg border border-civic-border px-3 py-2 text-sm bg-white"
          />
        </div>
      </div>

      {dataError && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-800">
          {dataError}
        </div>
      )}

      {activeTab === "analytics" ? (
        analytics ? (
          <div className="space-y-6">
            <div className="grid lg:grid-cols-2 gap-5">
              <HorizontalBarChart
                title="Complaint Category Distribution"
                data={analytics.by_category}
                defaultColor="bg-civic-forest"
              />
              <HorizontalBarChart
                title="Priority Distribution"
                data={analytics.by_priority}
                colorMap={PRIORITY_COLORS}
              />
              <PendingVsResolvedCard
                total={analytics.total_complaints}
                pending={analytics.pending_complaints}
                resolved={analytics.resolved_complaints}
                resolutionRate={analytics.resolution_rate}
              />
              <TrendsChart trends={analytics.trends_over_time} />
            </div>

            <div className="bg-civic-cloud border border-civic-border rounded-xl p-5 shadow-sm space-y-3">
              <h3 className="text-sm font-bold text-civic-forest uppercase tracking-wide">
                Area-Wise Complaint Statistics
              </h3>
              {analytics.top_areas.length === 0 ? (
                <p className="text-sm text-civic-muted">No area data available.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-sm">
                    <thead className="bg-civic-sage/40 border-b border-civic-border text-xs font-bold uppercase text-civic-muted">
                      <tr>
                        <th className="px-3 py-2.5">Area</th>
                        <th className="px-3 py-2.5">Total</th>
                        <th className="px-3 py-2.5">Pending</th>
                        <th className="px-3 py-2.5">Resolved</th>
                        <th className="px-3 py-2.5">Critical</th>
                        <th className="px-3 py-2.5">Top Category</th>
                        <th className="px-3 py-2.5">Volume</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-civic-border">
                      {analytics.top_areas.map((area) => (
                        <tr key={area.area}>
                          <td className="px-3 py-2.5 font-semibold text-civic-forest flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-civic-green" />
                            {area.area}
                          </td>
                          <td className="px-3 py-2.5 font-mono font-bold">
                            {area.total_complaints}
                          </td>
                          <td className="px-3 py-2.5 text-amber-700 font-semibold">
                            {area.pending_complaints}
                          </td>
                          <td className="px-3 py-2.5 text-emerald-700 font-semibold">
                            {area.resolved_complaints}
                          </td>
                          <td className="px-3 py-2.5 text-red-700 font-semibold">
                            {area.critical_complaints}
                          </td>
                          <td className="px-3 py-2.5">{area.top_category}</td>
                          <td className="px-3 py-2.5">
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-civic-sage text-civic-forest">
                              {area.hotspot_level}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-civic-cloud border border-civic-border rounded-xl p-8 text-center text-sm text-civic-muted">
            Loading analytics...
          </div>
        )
      ) : (
        /* Complaints Table */
        <div className="bg-civic-cloud border border-civic-border rounded-xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-civic-sage/40 border-b border-civic-border text-xs font-bold uppercase text-civic-muted">
                <tr>
                  <th className="px-4 py-3">Complaint ID</th>
                  <th className="px-4 py-3">Issue &amp; Location</th>
                  <th className="px-4 py-3">Category &amp; Dept</th>
                  <th className="px-4 py-3">Language</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-civic-border text-sm">
                {loading && complaints.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-civic-muted">
                      Loading complaints...
                    </td>
                  </tr>
                ) : complaints.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center text-civic-muted">
                      No complaints match your current filters.
                    </td>
                  </tr>
                ) : (
                  complaints.map((item) => (
                    <tr
                      key={item.id}
                      className={`hover:bg-civic-sage/20 ${
                        item.priority === "Critical" ? "bg-red-50/30" : ""
                      }`}
                    >
                      <td className="px-4 py-3 font-mono font-bold text-civic-forest whitespace-nowrap">
                        {item.complaint_number}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <div className="font-semibold text-civic-forest truncate">{item.title}</div>
                        <div className="text-xs text-civic-muted truncate">{item.location}</div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <div className="text-civic-text font-medium">{item.category}</div>
                        {item.assigned_department && (
                          <div className="text-[11px] text-civic-muted">
                            {item.assigned_department}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <LanguageBadge language={item.language} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <PriorityBadge priority={item.priority} score={item.priority_score} />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openComplaintDetail(item)}
                          className="px-3 py-1.5 rounded-lg bg-civic-forest hover:bg-civic-green text-white text-xs font-semibold"
                        >
                          Manage
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Complaint Detail & Status Update Modal */}
      {selected && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-title"
        >
          <div className="bg-civic-cloud rounded-2xl shadow-xl border border-civic-border w-full max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-civic-border pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1.5">
                  <span className="font-mono text-sm font-bold px-2.5 py-0.5 rounded bg-civic-sage text-civic-forest">
                    {selected.complaint_number}
                  </span>
                  <StatusBadge status={selected.status} />
                  <PriorityBadge priority={selected.priority} score={selected.priority_score} />
                  <DepartmentBadge department={selected.assigned_department} />
                  <ClassificationBadge source={selected.classification_source} />
                </div>
                <h2 id="modal-title" className="text-xl font-bold text-civic-forest">
                  {selected.title}
                </h2>
                <p className="text-xs text-civic-muted mt-1">
                  Category: {selected.category} · Location: {selected.location} · Submitted:{" "}
                  {new Date(selected.created_at).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Close modal"
                className="p-2 rounded-lg text-civic-muted hover:bg-civic-sage"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {selected.priority_reason && (
              <div className="bg-white border border-civic-border rounded-xl p-3 flex items-start gap-2 text-xs text-civic-text">
                <Info className="w-4 h-4 text-civic-green shrink-0 mt-0.5" />
                <div>
                  <strong className="text-civic-forest">Priority Rationale: </strong>
                  {selected.priority_reason}
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="bg-civic-sage/30 border border-civic-border rounded-xl p-4">
                <div className="text-xs font-bold uppercase text-civic-muted mb-1">
                  Original Transcript ({selected.language})
                </div>
                <p className="text-sm text-civic-text whitespace-pre-wrap">
                  {selected.original_text}
                </p>
              </div>
              <div className="bg-civic-sage/30 border border-civic-border rounded-xl p-4">
                <div className="text-xs font-bold uppercase text-civic-muted mb-1">
                  Generated Summary
                </div>
                <p className="text-sm text-civic-text">{selected.summary}</p>
              </div>
            </div>

            {selected.application_text && (
              <div className="bg-[#FFFDF7] border border-amber-200 rounded-xl p-4 space-y-2">
                <div className="text-xs font-bold uppercase text-civic-forest flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5 text-civic-green" />
                  Formal Citizen Application
                </div>
                <pre className="whitespace-pre-wrap font-sans text-sm text-civic-text leading-relaxed bg-white border border-civic-border/70 rounded-lg p-3 max-h-64 overflow-y-auto">
                  {selected.application_text}
                </pre>
              </div>
            )}

            <form
              onSubmit={handleStatusSave}
              className="bg-civic-sage/30 border border-civic-border rounded-xl p-4 space-y-4"
            >
              <h3 className="text-sm font-bold text-civic-forest">
                Update Status, Priority, Department &amp; Remarks
              </h3>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="admin-status-select"
                    className="block text-xs font-semibold text-civic-muted mb-1"
                  >
                    Journey Status
                  </label>
                  <select
                    id="admin-status-select"
                    value={newStatus}
                    onChange={(e) => setNewStatus(e.target.value)}
                    className="w-full rounded-lg border border-civic-border px-3 py-2 text-sm bg-white"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="admin-priority-select"
                    className="block text-xs font-semibold text-civic-muted mb-1"
                  >
                    Priority Override
                  </label>
                  <select
                    id="admin-priority-select"
                    value={newPriority}
                    onChange={(e) => setNewPriority(e.target.value)}
                    className="w-full rounded-lg border border-civic-border px-3 py-2 text-sm bg-white"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="admin-dept-select"
                    className="block text-xs font-semibold text-civic-muted mb-1"
                  >
                    Assigned Department
                  </label>
                  <select
                    id="admin-dept-select"
                    value={newDepartment}
                    onChange={(e) => setNewDepartment(e.target.value)}
                    className="w-full rounded-lg border border-civic-border px-3 py-2 text-sm bg-white"
                  >
                    <option value="">Unassigned</option>
                    {DEPARTMENTS.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="admin-note-input"
                  className="block text-xs font-semibold text-civic-muted mb-1"
                >
                  Administrator Remarks / Resolution Note
                </label>
                <input
                  id="admin-note-input"
                  type="text"
                  value={adminNote}
                  onChange={(e) => setAdminNote(e.target.value)}
                  placeholder="e.g. Assigned to Ward 12 sanitation crew; clearance scheduled"
                  className="w-full rounded-lg border border-civic-border px-3 py-2 text-sm bg-white"
                />
              </div>

              {saveMessage && (
                <div className="text-xs font-semibold text-civic-forest bg-civic-sage border border-civic-green/40 rounded-lg px-3 py-2">
                  {saveMessage}
                </div>
              )}

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  className="px-4 py-2 rounded-lg bg-white border border-civic-border text-sm font-semibold text-civic-text hover:bg-civic-sage"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={savingStatus}
                  className="px-5 py-2 rounded-lg bg-civic-forest hover:bg-civic-green disabled:bg-civic-muted text-white text-sm font-semibold"
                >
                  {savingStatus ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>

            <StatusTimeline
              currentStatus={selected.status}
              history={selected.status_history || []}
            />
          </div>
        </div>
      )}
    </div>
  );
}
