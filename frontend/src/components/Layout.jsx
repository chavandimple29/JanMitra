import React, { useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { BarChart3, Home, Menu, Mic, Search, ShieldCheck, UserCheck, X } from "lucide-react";
import { getTranslation, LANGUAGES } from "../i18n/translations";

function NavItem({ to, icon: Icon, children, onClick }) {
  return (
    <NavLink
      to={to}
      onClick={onClick}
      className={({ isActive }) =>
        `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          isActive
            ? "bg-civic-green/50 text-white shadow-sm"
            : "text-white/85 hover:bg-white/15 hover:text-white"
        }`
      }
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span>{children}</span>
    </NavLink>
  );
}

export function Layout({ language, setLanguage, children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = getTranslation(language);

  return (
    <div className="min-h-screen flex flex-col bg-civic-bg text-civic-text">
      <header className="sticky top-0 z-40 bg-civic-forest text-white shadow-sm border-b border-civic-forest/50">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between h-16">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-civic-green flex items-center justify-center shadow-sm group-hover:bg-civic-green/80 transition-colors">
                <Mic className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-lg font-bold tracking-tight leading-none">JanMitra</span>
                  <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-civic-gold/20 text-civic-gold border border-civic-gold/40">
                    2.0
                  </span>
                </div>
                <div className="text-[11px] text-white/75 leading-tight mt-0.5 hidden sm:block">
                  {t.tagline}
                </div>
              </div>
            </Link>

            <nav className="hidden lg:flex items-center gap-1">
              <NavItem to="/" icon={Home}>{t.navHome}</NavItem>
              <NavItem to="/report" icon={Mic}>{t.navReport}</NavItem>
              <NavItem to="/track" icon={Search}>{t.navTrack}</NavItem>
              <NavItem to="/hotspots" icon={BarChart3}>{t.navHotspots}</NavItem>
              <NavItem to="/dashboard" icon={UserCheck}>{t.navDashboard}</NavItem>
              <NavItem to="/admin" icon={ShieldCheck}>{t.navAdmin}</NavItem>
            </nav>

            <div className="flex items-center gap-2">
              <label htmlFor="header-lang" className="sr-only">
                Language
              </label>
              <select
                id="header-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="bg-civic-green text-white text-xs sm:text-sm font-semibold border border-white/20 rounded-lg px-2.5 py-1.5 focus:outline-none"
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setMobileOpen((prev) => !prev)}
                className="lg:hidden p-2 rounded-lg text-white/85 hover:bg-white/15"
                aria-label="Toggle navigation menu"
              >
                {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <div className="lg:hidden pb-4 pt-2 border-t border-white/20 flex flex-col gap-1">
              <NavItem to="/" icon={Home} onClick={() => setMobileOpen(false)}>
                {t.navHome}
              </NavItem>
              <NavItem to="/report" icon={Mic} onClick={() => setMobileOpen(false)}>
                {t.navReport}
              </NavItem>
              <NavItem to="/track" icon={Search} onClick={() => setMobileOpen(false)}>
                {t.navTrack}
              </NavItem>
              <NavItem to="/hotspots" icon={BarChart3} onClick={() => setMobileOpen(false)}>
                {t.navHotspots}
              </NavItem>
              <NavItem to="/dashboard" icon={UserCheck} onClick={() => setMobileOpen(false)}>
                {t.navDashboard}
              </NavItem>
              <NavItem to="/admin" icon={ShieldCheck} onClick={() => setMobileOpen(false)}>
                {t.navAdmin}
              </NavItem>
            </div>
          )}
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-civic-cloud border-t border-civic-border mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-civic-muted">
          <div className="font-semibold text-civic-text">
            JanMitra 2.0 — {t.tagline}
          </div>
          <div className="text-center sm:text-right">{t.footerNote}</div>
        </div>
      </footer>
    </div>
  );
}
