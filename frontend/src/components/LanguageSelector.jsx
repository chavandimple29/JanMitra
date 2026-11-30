import React from "react";
import { Globe } from "lucide-react";
import { LANGUAGES } from "../i18n/translations";

export function LanguageSelector({ value, onChange, size = "md" }) {
  const buttonPadding = size === "lg" ? "px-4 py-2.5 text-sm sm:text-base" : "px-3 py-1.5 text-sm";

  return (
    <div className="inline-flex flex-wrap items-center gap-2" role="group" aria-label="Select Language">
      <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-civic-muted mr-1">
        <Globe className="w-4 h-4 text-civic-forest" />
        Language
      </span>
      {LANGUAGES.map((lang) => {
        const active = value === lang.code;
        return (
          <button
            key={lang.code}
            type="button"
            onClick={() => onChange(lang.code)}
            aria-pressed={active}
            className={`${buttonPadding} rounded-lg font-semibold border transition-colors ${
              active
                ? "bg-civic-forest text-white border-civic-forest shadow-sm"
                : "bg-white text-civic-text border-civic-border hover:bg-civic-sage"
            }`}
          >
            <span>{lang.nativeName}</span>
            {lang.code !== "en" && (
              <span className={`ml-1.5 text-xs ${active ? "text-white/70" : "text-civic-muted"}`}>
                ({lang.name})
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
