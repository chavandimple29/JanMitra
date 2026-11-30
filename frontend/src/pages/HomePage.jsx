import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  BarChart3,
  CheckCircle,
  Clock,
  Languages,
  MapPin,
  MessageSquareText,
  Mic,
  Search,
} from "lucide-react";
import { api } from "../services/api";
import { getTranslation } from "../i18n/translations";
import { LanguageSelector } from "../components/LanguageSelector";
import {
  DepartmentBadge,
  LanguageBadge,
  PriorityBadge,
  StatusBadge,
} from "../components/StatusBadge";

export function HomePage({ language, setLanguage }) {
  const navigate = useNavigate();
  const t = getTranslation(language);

  const [recentComplaints, setRecentComplaints] = useState([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, resolved: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .listPublicComplaints({ limit: 5 })
      .then((data) => {
        if (!active) return;
        setRecentComplaints(data.items || []);
        setStats(data.stats || { total: 0, pending: 0, resolved: 0 });
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || "Could not load recent civic reports.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12 space-y-12">
      {/* Hero Section */}
      <section className="bg-civic-cloud border border-civic-border rounded-2xl shadow-sm p-6 sm:p-10">
        <div className="grid lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-civic-sage text-civic-forest border border-civic-green/40 text-xs font-semibold">
              <Languages className="w-4 h-4" />
              JanMitra 2.0 · Hindi · Gujarati · English Voice Civic Portal
            </div>

            <div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-civic-forest tracking-tight leading-tight">
                {t.heroTitle}
              </h1>
              <p className="mt-3 text-base sm:text-lg text-civic-muted leading-relaxed">
                {t.heroSubtitle}
              </p>
            </div>

            <div className="pt-1">
              <LanguageSelector value={language} onChange={setLanguage} size="lg" />
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/report"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-civic-forest text-white font-semibold text-base hover:bg-civic-green transition-colors shadow-sm"
              >
                <Mic className="w-5 h-5" />
                {t.reportBtn}
              </Link>
              <Link
                to="/track"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white text-civic-forest border-2 border-civic-border font-semibold text-base hover:bg-civic-sage transition-colors"
              >
                <Search className="w-5 h-5" />
                {t.trackBtn}
              </Link>
              <Link
                to="/hotspots"
                className="inline-flex items-center gap-2 px-5 py-3.5 rounded-xl bg-white text-civic-forest border border-civic-border font-semibold text-base hover:bg-civic-sage transition-colors"
              >
                <BarChart3 className="w-5 h-5 text-civic-green" />
                {t.navHotspots}
              </Link>
            </div>

            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-civic-border">
              <div>
                <div className="text-2xl font-bold text-civic-forest">{stats.total}</div>
                <div className="text-xs text-civic-muted font-medium">Total Reports</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-amber-600">{stats.pending}</div>
                <div className="text-xs text-civic-muted font-medium">Active / Pending</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-emerald-600">{stats.resolved}</div>
                <div className="text-xs text-civic-muted font-medium">Resolved</div>
              </div>
            </div>
          </div>

          {/* Centerpiece Microphone Action Card */}
          <div className="lg:col-span-5 flex flex-col items-center justify-center bg-civic-sage/40 border border-civic-border rounded-2xl p-8 text-center">
            <button
              type="button"
              onClick={() => navigate("/report?autostart=1")}
              aria-label={t.tapToSpeak}
              className="group relative w-36 h-36 sm:w-40 sm:h-40 rounded-full bg-civic-forest hover:bg-civic-green text-white shadow-lg flex flex-col items-center justify-center transition-all focus:ring-4 focus:ring-civic-sage"
            >
              <Mic className="w-12 h-12 sm:w-14 sm:h-14 mb-1 transition-transform group-hover:scale-105" />
              <span className="text-xs font-bold uppercase tracking-wider">Speak Now</span>
            </button>
            <h2 className="mt-5 text-lg font-bold text-civic-forest">{t.tapToSpeak}</h2>
            <p className="mt-1.5 text-sm text-civic-muted max-w-xs">
              Garbage, overflowing bins, sanitation, drainage, or waterlogging — just tap and speak.
            </p>
          </div>
        </div>
      </section>

      {/* Simple 3-Step Guide */}
      <section aria-labelledby="how-it-works">
        <h2 id="how-it-works" className="text-xl sm:text-2xl font-bold text-civic-forest mb-5">
          {t.howItWorksTitle}
        </h2>
        <div className="grid md:grid-cols-3 gap-5">
          <div className="bg-civic-cloud border border-civic-border rounded-xl p-5 shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-civic-sage text-civic-forest flex items-center justify-center mb-3">
              <Mic className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-civic-forest">{t.step1Title}</h3>
            <p className="text-sm text-civic-muted mt-1.5 leading-relaxed">{t.step1Desc}</p>
          </div>
          <div className="bg-civic-cloud border border-civic-border rounded-xl p-5 shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-civic-sage text-civic-green flex items-center justify-center mb-3">
              <MessageSquareText className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-civic-forest">{t.step2Title}</h3>
            <p className="text-sm text-civic-muted mt-1.5 leading-relaxed">{t.step2Desc}</p>
          </div>
          <div className="bg-civic-cloud border border-civic-border rounded-xl p-5 shadow-sm">
            <div className="w-10 h-10 rounded-lg bg-civic-sage text-civic-success flex items-center justify-center mb-3">
              <CheckCircle className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-civic-forest">{t.step3Title}</h3>
            <p className="text-sm text-civic-muted mt-1.5 leading-relaxed">{t.step3Desc}</p>
          </div>
        </div>
      </section>

      {/* Recently Submitted Complaints */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-civic-forest">{t.recentTitle}</h2>
            <p className="text-sm text-civic-muted">{t.recentSubtitle}</p>
          </div>
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-civic-green hover:text-civic-forest"
          >
            {t.viewAllBtn}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="bg-civic-cloud border border-civic-border rounded-xl p-8 text-center text-sm text-civic-muted">
            Loading recent civic complaints...
          </div>
        ) : error ? (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
            {error}
          </div>
        ) : recentComplaints.length === 0 ? (
          <div className="bg-civic-cloud border border-civic-border rounded-xl p-8 text-center text-sm text-civic-muted">
            No complaints submitted yet. Be the first citizen to report an issue.
          </div>
        ) : (
          <div className="grid gap-3">
            {recentComplaints.map((item) => (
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
                <p className="text-sm text-civic-muted mt-2 line-clamp-2">{item.summary}</p>
                <div className="flex flex-wrap items-center gap-4 mt-3 text-xs text-civic-muted">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {item.location}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {new Date(item.created_at).toLocaleString()}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
