import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  Calendar,
  Info,
  MapPin,
  Mic,
  MicOff,
  Search,
  Volume2,
  VolumeX,
} from "lucide-react";
import { api, getSavedComplaintIds } from "../services/api";
import { getLanguageMeta, getTranslation } from "../i18n/translations";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import {
  formatComplaintIdForSpeech,
  useSpeechSynthesis,
} from "../hooks/useSpeechSynthesis";
import {
  ClassificationBadge,
  DepartmentBadge,
  LanguageBadge,
  PriorityBadge,
  StatusBadge,
} from "../components/StatusBadge";
import { StatusTimeline } from "../components/StatusTimeline";

/**
 * Normalize spoken complaint IDs such as:
 * - "JM 2026 48219"
 * - "J M 2026 4 8 2 1 9"
 * - "jm-2026-48219"
 * - "2026 0001" -> "JM-2026-0001"
 * Returns normalized "JM-YYYY-XXXXX" or null if no plausible ID is found.
 */
export function normalizeSpokenComplaintId(rawText) {
  if (!rawText) return null;
  let cleaned = String(rawText)
    .toUpperCase()
    .replace(/जे\s*एम/g, "JM")
    .replace(/જે\s*એમ/g, "JM")
    .replace(/[\u2010-\u2015_.,/]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  // Remove spaces between J and M or digits
  const compact = cleaned.replace(/\s+/g, "");

  // Match JM followed by 4-digit year and 3-8 alphanumeric/digit suffix
  const fullMatch = compact.match(/JM(20\d{2})([A-Z0-9]{3,10})/);
  if (fullMatch) {
    return `JM-${fullMatch[1]}-${fullMatch[2]}`;
  }

  // Match bare year + suffix digits (e.g. "2026 0001" or "2026 48219")
  const digitsOnlyMatch = compact.match(/^(20\d{2})(\d{4,8})$/);
  if (digitsOnlyMatch) {
    return `JM-${digitsOnlyMatch[1]}-${digitsOnlyMatch[2]}`;
  }

  return null;
}

export function TrackPage({ language }) {
  const { complaintNumber: routeId } = useParams();
  const navigate = useNavigate();
  const t = getTranslation(language);
  const langMeta = getLanguageMeta(language);

  const [queryId, setQueryId] = useState(routeId || "");
  const [complaint, setComplaint] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [voiceParseWarning, setVoiceParseWarning] = useState("");
  const savedIds = getSavedComplaintIds();

  const {
    isSupported: isTtsSupported,
    isSpeaking,
    isMuted,
    speak,
    replay,
    stop: stopSpeech,
    toggleMute,
  } = useSpeechSynthesis(language);

  const speakComplaintStatus = useCallback(
    (data) => {
      if (!data) return;
      const spokenId = formatComplaintIdForSpeech(data.complaint_number);
      const history = data.status_history || [];
      const latestNote =
        history.length > 0 ? history[history.length - 1]?.note : "";
      const notePart = latestNote
        ? ` ${t.trackStatusSpeechNote} ${latestNote}`
        : "";
      speak(
        `${t.trackStatusSpeechPrefix} ${spokenId}. ${t.trackStatusSpeechCurrent} ${data.status}.${notePart}`,
        { lang: language }
      );
    },
    [language, speak, t]
  );

  const fetchComplaint = useCallback(
    async (idToFetch, { announceVoice = false } = {}) => {
      const trimmed = (idToFetch || "").trim();
      if (!trimmed) return;
      setLoading(true);
      setError("");
      setVoiceParseWarning("");
      try {
        const data = await api.trackComplaint(trimmed);
        setComplaint(data);
        if (announceVoice) {
          speakComplaintStatus(data);
        }
      } catch (err) {
        setComplaint(null);
        setError(err.message || "Could not find a complaint with that ID.");
        if (announceVoice) {
          speak(t.trackNotFoundSpeech, { lang: language });
        }
      } finally {
        setLoading(false);
      }
    },
    [language, speak, speakComplaintStatus, t.trackNotFoundSpeech]
  );

  const handleSpokenId = useCallback(
    (spokenText) => {
      const normalized = normalizeSpokenComplaintId(spokenText);
      if (!normalized) {
        setVoiceParseWarning(t.trackIdParseFailed);
        return;
      }
      setVoiceParseWarning("");
      setQueryId(normalized);
      navigate(`/track/${encodeURIComponent(normalized)}`);
      fetchComplaint(normalized, { announceVoice: true });
    },
    [fetchComplaint, navigate, t.trackIdParseFailed]
  );

  const {
    isSupported: isMicSupported,
    isListening,
    interimTranscript,
    error: speechError,
    clearError: clearSpeechError,
    stopListening,
    toggleListening,
  } = useSpeechRecognition({
    speechLocale: langMeta.speechLocale,
    continuous: false,
    onFinalTranscript: handleSpokenId,
    errorMessages: t.speechErrors,
  });

  useEffect(() => {
    if (routeId) {
      setQueryId(routeId);
      fetchComplaint(routeId);
    }
  }, [routeId, fetchComplaint]);

  const handleMicClick = () => {
    stopSpeech();
    setVoiceParseWarning("");
    clearSpeechError();
    toggleListening();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    stopListening();
    setVoiceParseWarning("");
    const trimmed = queryId.trim();
    if (!trimmed) {
      setError("Please enter a valid Complaint ID.");
      return;
    }
    navigate(`/track/${encodeURIComponent(trimmed)}`);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-civic-forest">
          {t.trackPageTitle}
        </h1>
        <p className="text-sm sm:text-base text-civic-muted mt-1.5">{t.trackPageSubtitle}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-civic-cloud border border-civic-border rounded-2xl shadow-sm p-4 sm:p-6 space-y-3"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-civic-muted absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={queryId}
              onChange={(e) => {
                setQueryId(e.target.value);
                setVoiceParseWarning("");
              }}
              placeholder={t.trackPlaceholder}
              aria-label="Complaint ID"
              className="w-full rounded-xl border border-civic-border bg-white pl-11 pr-14 py-3 text-base font-mono text-civic-text placeholder:font-sans placeholder:text-civic-muted focus:border-civic-forest focus:ring-2 focus:ring-civic-sage"
            />
            <button
              type="button"
              onClick={handleMicClick}
              disabled={!isMicSupported}
              aria-label={isListening ? "Stop voice ID capture" : t.trackSpeakIdTitle}
              title={t.trackSpeakIdTitle}
              className={`absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-10 h-10 rounded-lg text-white transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed ${
                isListening
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-civic-forest hover:bg-civic-green"
              }`}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 rounded-xl bg-civic-forest hover:bg-civic-green disabled:bg-civic-muted text-white font-semibold text-base transition-colors"
          >
            {loading ? "Searching..." : t.searchBtn}
          </button>
        </div>

        {isListening && (
          <div className="text-xs font-semibold text-red-700">
            {t.trackListeningId}
            {interimTranscript ? ` (“${interimTranscript}”)` : ""}
          </div>
        )}

        {(speechError || voiceParseWarning) && (
          <div
            role="alert"
            className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-900 flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
            <span>{speechError || voiceParseWarning}</span>
          </div>
        )}

        <p className="text-xs text-civic-muted">{t.voiceBrowserHint}</p>

        {savedIds.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-civic-muted">
            <span className="font-semibold">Your recent IDs:</span>
            {savedIds.slice(0, 5).map((id) => (
              <button
                key={id}
                type="button"
                onClick={() => navigate(`/track/${encodeURIComponent(id)}`)}
                className="font-mono px-2.5 py-1 rounded-md bg-civic-sage hover:bg-civic-sage/70 text-civic-forest font-semibold"
              >
                {id}
              </button>
            ))}
          </div>
        )}
      </form>

      {error && (
        <div
          role="alert"
          className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-2.5 text-sm text-red-800"
        >
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {loading && (
        <div className="bg-civic-cloud border border-civic-border rounded-2xl p-10 text-center text-sm text-civic-muted">
          Fetching complaint status and 6-stage journey...
        </div>
      )}

      {!loading && complaint && (
        <div className="bg-civic-cloud border border-civic-border rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-civic-border pb-5">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <span className="font-mono text-sm font-bold px-2.5 py-1 rounded-lg bg-civic-sage text-civic-forest">
                  {complaint.complaint_number}
                </span>
                <StatusBadge status={complaint.status} />
                <PriorityBadge
                  priority={complaint.priority}
                  score={complaint.priority_score}
                />
                <LanguageBadge language={complaint.language} />
                <DepartmentBadge department={complaint.assigned_department} />
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-civic-forest">
                {complaint.title}
              </h2>
              <div className="flex flex-wrap items-center gap-4 text-xs text-civic-muted mt-2">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  {complaint.location}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  Submitted: {new Date(complaint.created_at).toLocaleString()}
                </span>
                <span className="font-semibold text-civic-green">
                  Category: {complaint.category}
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ClassificationBadge source={complaint.classification_source} />
              {isTtsSupported && (
                <>
                  <button
                    type="button"
                    onClick={() => speakComplaintStatus(complaint)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-civic-border text-xs font-semibold text-civic-forest hover:bg-civic-sage"
                  >
                    <Volume2 className={`w-3.5 h-3.5 ${isSpeaking ? "text-civic-green" : ""}`} />
                    {t.replayVoiceBtn}
                  </button>
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? t.unmuteVoiceBtn : t.muteVoiceBtn}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-civic-border text-xs font-semibold text-civic-forest hover:bg-civic-sage"
                  >
                    {isMuted ? (
                      <VolumeX className="w-3.5 h-3.5 text-civic-muted" />
                    ) : (
                      <Volume2 className="w-3.5 h-3.5 text-civic-forest" />
                    )}
                  </button>
                </>
              )}
            </div>
          </div>

          {complaint.priority_reason && (
            <div className="bg-white border border-civic-border rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-civic-text">
              <Info className="w-4 h-4 text-civic-green shrink-0 mt-0.5" />
              <div>
                <span className="font-bold text-civic-forest">Priority Assessment: </span>
                {complaint.priority_reason}
              </div>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-civic-sage/30 border border-civic-border rounded-xl p-4">
              <div className="text-xs font-bold uppercase tracking-wide text-civic-muted mb-1.5">
                Processed Summary
              </div>
              <p className="text-sm text-civic-text leading-relaxed">{complaint.summary}</p>
            </div>
            <div className="bg-civic-sage/30 border border-civic-border rounded-xl p-4">
              <div className="text-xs font-bold uppercase tracking-wide text-civic-muted mb-1.5">
                Original Citizen Submission
              </div>
              <p className="text-sm text-civic-text leading-relaxed whitespace-pre-wrap">
                {complaint.original_text}
              </p>
            </div>
          </div>

          <StatusTimeline
            currentStatus={complaint.status}
            history={complaint.status_history || []}
          />
        </div>
      )}
    </div>
  );
}
