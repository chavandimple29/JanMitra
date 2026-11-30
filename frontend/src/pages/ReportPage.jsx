import React, { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  MapPin,
  Mic,
  MicOff,
  Printer,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import { api, saveSubmittedComplaintId } from "../services/api";
import { getLanguageMeta, getTranslation } from "../i18n/translations";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import {
  formatComplaintIdForSpeech,
  useSpeechSynthesis,
} from "../hooks/useSpeechSynthesis";
import { LanguageSelector } from "../components/LanguageSelector";
import {
  ClassificationBadge,
  DepartmentBadge,
  LanguageBadge,
  PriorityBadge,
  StatusBadge,
} from "../components/StatusBadge";

const QUICK_AREAS = [
  "Gandhi Nagar, Ward 12",
  "Navrangpura School Road",
  "Civil Hospital Main Gate",
  "Station Road Market",
];

export function ReportPage({ language, setLanguage }) {
  const [searchParams] = useSearchParams();
  const t = getTranslation(language);
  const langMeta = getLanguageMeta(language);

  const [transcript, setTranscript] = useState("");
  const [location, setLocation] = useState("");
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [duplicateAcknowledged, setDuplicateAcknowledged] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [submittedRecord, setSubmittedRecord] = useState(null);
  const [copied, setCopied] = useState(false);
  const lastAnnouncedIdRef = React.useRef("");

  const {
    isSupported: isTtsSupported,
    isSpeaking,
    isMuted,
    speak,
    replay,
    stop: stopSpeech,
    toggleMute,
  } = useSpeechSynthesis(language);

  const appendRecognizedText = useCallback((chunk) => {
    setTranscript((prev) => (prev ? `${prev.trim()} ${chunk}` : chunk));
    setAnalysis(null);
    setDuplicateAcknowledged(false);
  }, []);

  const appendRecognizedLocation = useCallback((chunk) => {
    setLocation((prev) => (prev ? `${prev.trim()} ${chunk}` : chunk));
    setAnalysis(null);
    setDuplicateAcknowledged(false);
  }, []);

  // Independent speech recognition instances: one for complaint, one for location.
  const {
    isSupported,
    isListening,
    interimTranscript,
    error: speechError,
    clearError: clearSpeechError,
    startListening,
    stopListening,
    toggleListening,
  } = useSpeechRecognition({
    speechLocale: langMeta.speechLocale,
    onFinalTranscript: appendRecognizedText,
    errorMessages: t.speechErrors,
  });

  const {
    isListening: isLocationListening,
    interimTranscript: locationInterimTranscript,
    error: locationSpeechError,
    clearError: clearLocationSpeechError,
    stopListening: stopLocationListening,
    toggleListening: toggleLocationListening,
  } = useSpeechRecognition({
    speechLocale: langMeta.speechLocale,
    onFinalTranscript: appendRecognizedLocation,
    errorMessages: t.speechErrors,
  });

  const handleComplaintMicToggle = () => {
    stopSpeech();
    if (!isListening) stopLocationListening();
    toggleListening();
  };

  const handleLocationMicToggle = () => {
    stopSpeech();
    if (!isLocationListening) stopListening();
    toggleLocationListening();
  };

  useEffect(() => {
    if (
      submittedRecord?.complaint_number &&
      lastAnnouncedIdRef.current !== submittedRecord.complaint_number
    ) {
      lastAnnouncedIdRef.current = submittedRecord.complaint_number;
      const spokenId = formatComplaintIdForSpeech(submittedRecord.complaint_number);
      speak(`${t.voiceConfirmPrefix} ${spokenId}.`, { lang: language });
    }
  }, [submittedRecord, language, speak, t.voiceConfirmPrefix]);

  useEffect(() => {
    if (searchParams.get("autostart") === "1" && isSupported && !submittedRecord) {
      startListening();
    }
    // Only trigger on mount if autostart query param is set
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRetry = () => {
    stopListening();
    clearSpeechError();
    setTranscript("");
    setAnalysis(null);
    setDuplicateAcknowledged(false);
    startListening();
  };

  const handleClear = () => {
    stopListening();
    clearSpeechError();
    setTranscript("");
    setAnalysis(null);
    setDuplicateAcknowledged(false);
  };

  const runSmartAnalysis = async () => {
    setSubmitError("");
    stopListening();
    stopLocationListening();
    const cleanedDesc = transcript.trim();
    if (cleanedDesc.length < 8) {
      setSubmitError("Please speak or type at least 8 characters before analyzing.");
      return null;
    }

    setAnalyzing(true);
    try {
      const preview = await api.analyzePreview({
        description: cleanedDesc,
        language,
        location: location.trim(),
      });
      setAnalysis(preview);
      setDuplicateAcknowledged(false);
      if (!location.trim() && preview.extracted_location) {
        setLocation(preview.extracted_location);
      }
      return preview;
    } catch (err) {
      setSubmitError(err.message || "Could not analyze complaint right now.");
      return null;
    } finally {
      setAnalyzing(false);
    }
  };

  const submitFinalComplaint = async (cleanedDesc, cleanedLoc) => {
    setSubmitting(true);
    try {
      const created = await api.submitComplaint({
        description: cleanedDesc,
        language,
        location: cleanedLoc,
      });
      saveSubmittedComplaintId(created.complaint_number);
      setSubmittedRecord(created);
    } catch (err) {
      setSubmitError(err.message || "Failed to submit complaint. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    stopListening();
    stopLocationListening();

    const cleanedDesc = transcript.trim();
    const cleanedLoc = location.trim();

    if (cleanedDesc.length < 8) {
      setSubmitError(
        "Please speak or type at least 8 characters describing the civic problem."
      );
      return;
    }

    // Run smart analysis & duplicate check first if not yet run
    let activeAnalysis = analysis;
    if (!activeAnalysis) {
      activeAnalysis = await runSmartAnalysis();
      if (!activeAnalysis) return;

      const resolvedLoc = cleanedLoc || activeAnalysis.extracted_location || "";
      if (resolvedLoc.length < 2) {
        setSubmitError("Please enter your area, ward, or nearest landmark.");
        return;
      }

      if (activeAnalysis.duplicate_check?.has_potential_duplicate) {
        // Pause to let the citizen review the duplicate warning
        return;
      }

      await submitFinalComplaint(cleanedDesc, resolvedLoc);
      return;
    }

    const finalLoc = cleanedLoc || activeAnalysis.extracted_location || "";
    if (finalLoc.length < 2) {
      setSubmitError("Please enter your area, ward, or nearest landmark.");
      return;
    }

    if (
      activeAnalysis.duplicate_check?.has_potential_duplicate &&
      !duplicateAcknowledged
    ) {
      setSubmitError(
        "A potential duplicate complaint was detected above. Click 'Continue & Submit Anyway' to confirm this is a separate issue."
      );
      return;
    }

    await submitFinalComplaint(cleanedDesc, finalLoc);
  };

  const handleCopyId = async () => {
    if (!submittedRecord?.complaint_number) return;
    try {
      await navigator.clipboard.writeText(submittedRecord.complaint_number);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownloadReceipt = () => {
    if (!submittedRecord) return;
    const lines = [
      "==========================================",
      "       JANMITRA 2.0 — ACKNOWLEDGEMENT     ",
      `       ${t.tagline}`,
      "==========================================",
      `${t.ackIdLabel}: ${submittedRecord.complaint_number}`,
      `${t.ackCategoryLabel}: ${submittedRecord.category}`,
      `${t.ackPriorityLabel}: ${submittedRecord.priority} (Score: ${submittedRecord.priority_score}/100)`,
      `${t.ackDepartmentLabel}: ${submittedRecord.assigned_department || "Municipal Review"}`,
      `Location: ${submittedRecord.location}`,
      `${t.ackSubmittedAtLabel}: ${new Date(submittedRecord.created_at).toLocaleString()}`,
      `Status: ${submittedRecord.status}`,
      "",
      `Summary: ${submittedRecord.summary}`,
      "",
      `Next Step: ${t.ackNextStepDesc}`,
      "==========================================",
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${submittedRecord.complaint_number}-acknowledgement.txt`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const resetForNewComplaint = () => {
    stopListening();
    stopLocationListening();
    clearLocationSpeechError();
    setSubmittedRecord(null);
    setTranscript("");
    setLocation("");
    setAnalysis(null);
    setDuplicateAcknowledged(false);
    setSubmitError("");
    clearSpeechError();
  };

  if (submittedRecord) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <div className="bg-civic-cloud border border-civic-green/40 rounded-2xl shadow-sm p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-civic-sage text-civic-forest flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-civic-green">
                {t.ackTitle}
              </div>
              <h1 className="text-2xl font-bold text-civic-forest mt-0.5">
                {t.successHeading}
              </h1>
              <p className="text-sm text-civic-muted mt-1">{t.successSubheading}</p>
            </div>
          </div>

          <div className="bg-civic-sage/30 border border-civic-border rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wider text-civic-muted">
                {t.ackIdLabel}
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold font-mono text-civic-forest mt-1">
                {submittedRecord.complaint_number}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 no-print">
              <button
                type="button"
                onClick={handleCopyId}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-civic-border text-sm font-semibold text-civic-forest hover:bg-civic-sage"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
                {copied ? "Copied" : "Copy ID"}
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-civic-border text-sm font-semibold text-civic-forest hover:bg-civic-sage"
              >
                <Printer className="w-4 h-4" />
                {t.ackPrintBtn}
              </button>
              <button
                type="button"
                onClick={handleDownloadReceipt}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-civic-border text-sm font-semibold text-civic-forest hover:bg-civic-sage"
              >
                <Download className="w-4 h-4" />
                {t.ackDownloadBtn}
              </button>
              {isTtsSupported && (
                <>
                  <button
                    type="button"
                    onClick={replay}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-civic-border text-sm font-semibold text-civic-forest hover:bg-civic-sage"
                  >
                    <Volume2 className={`w-4 h-4 ${isSpeaking ? "text-civic-green" : ""}`} />
                    {t.replayVoiceBtn}
                  </button>
                  <button
                    type="button"
                    onClick={toggleMute}
                    aria-label={isMuted ? t.unmuteVoiceBtn : t.muteVoiceBtn}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-civic-border text-sm font-semibold text-civic-forest hover:bg-civic-sage"
                  >
                    {isMuted ? (
                      <VolumeX className="w-4 h-4 text-civic-muted" />
                    ) : (
                      <Volume2 className="w-4 h-4 text-civic-forest" />
                    )}
                    {isMuted ? t.unmuteVoiceBtn : t.muteVoiceBtn}
                  </button>
                </>
              )}
            </div>
          </div>

          {submittedRecord.classification_source === "fallback" && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-900">
              <strong>Note:</strong>{" "}
              {submittedRecord.fallback_notice ||
                "Deterministic rule-based classification was used because the Gemini API key is not configured."}
            </div>
          )}

          {/* Structured Acknowledgement Grid */}
          <div className="border border-civic-border bg-white rounded-xl p-5 space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={submittedRecord.status} />
              <PriorityBadge
                priority={submittedRecord.priority}
                score={submittedRecord.priority_score}
              />
              <LanguageBadge language={submittedRecord.language} />
              <DepartmentBadge department={submittedRecord.assigned_department} />
              <ClassificationBadge source={submittedRecord.classification_source} />
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs border-y border-civic-border py-3">
              <div>
                <span className="text-civic-muted font-semibold uppercase">{t.ackCategoryLabel}: </span>
                <span className="font-bold text-civic-forest">{submittedRecord.category}</span>
              </div>
              <div>
                <span className="text-civic-muted font-semibold uppercase">{t.ackSubmittedAtLabel}: </span>
                <span className="font-bold text-civic-text">
                  {new Date(submittedRecord.created_at).toLocaleString()}
                </span>
              </div>
              <div>
                <span className="text-civic-muted font-semibold uppercase">{t.ackPriorityLabel}: </span>
                <span className="font-bold text-civic-text">
                  {submittedRecord.priority} ({submittedRecord.priority_score}/100)
                </span>
              </div>
              <div>
                <span className="text-civic-muted font-semibold uppercase">{t.ackDepartmentLabel}: </span>
                <span className="font-bold text-civic-text">
                  {submittedRecord.assigned_department || "Municipal Review"}
                </span>
              </div>
            </div>

            <div>
              <h2 className="text-lg font-bold text-civic-forest">{submittedRecord.title}</h2>
              {submittedRecord.priority_reason && (
                <p className="text-xs text-civic-muted mt-1">{submittedRecord.priority_reason}</p>
              )}
            </div>

            <div className="bg-civic-sage/30 rounded-lg p-3.5 text-sm text-civic-text">
              <div className="text-xs font-semibold uppercase text-civic-muted mb-1">
                Processed Summary
              </div>
              {submittedRecord.summary}
            </div>

            <div className="text-sm text-civic-text">
              <div className="text-xs font-semibold uppercase text-civic-muted mb-1">
                Original Complaint Text
              </div>
              <p className="whitespace-pre-wrap">{submittedRecord.original_text}</p>
            </div>

            <div className="text-xs text-civic-muted flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5" />
              Location: <strong className="text-civic-text">{submittedRecord.location}</strong>
            </div>

            <div className="bg-civic-sage/40 border border-civic-border rounded-lg p-3.5 text-xs text-civic-forest">
              <strong className="uppercase tracking-wide block mb-1">{t.ackNextStepLabel}:</strong>
              <span>{t.ackNextStepDesc}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 no-print">
            <Link
              to={`/track/${submittedRecord.complaint_number}`}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-civic-forest text-white font-semibold hover:bg-civic-green transition-colors"
            >
              <Search className="w-4 h-4" />
              {t.trackThisBtn}
            </Link>
            <button
              type="button"
              onClick={resetForNewComplaint}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-civic-border text-civic-forest font-semibold hover:bg-civic-sage transition-colors"
            >
              <Mic className="w-4 h-4" />
              {t.reportAnotherBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-civic-forest">
          {t.reportPageTitle}
        </h1>
        <p className="text-sm sm:text-base text-civic-muted mt-1.5">{t.reportPageSubtitle}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-civic-cloud border border-civic-border rounded-2xl shadow-sm p-6 sm:p-8 space-y-8"
      >
        {/* Step 1: Language */}
        <div className="space-y-3">
          <div className="text-sm font-bold text-civic-forest">{t.selectLanguageLabel}</div>
          <LanguageSelector
            value={language}
            onChange={(nextLang) => {
              stopListening();
              stopLocationListening();
              setLanguage(nextLang);
            }}
            size="lg"
          />
          <p className="text-xs text-civic-muted">
            Speech locale:{" "}
            <span className="font-mono font-semibold">{langMeta.speechLocale}</span> ·{" "}
            {langMeta.samplePrompt}
          </p>
        </div>

        {/* Centerpiece Voice Microphone */}
        <div className="bg-civic-sage/30 border border-civic-border rounded-2xl p-6 sm:p-8 flex flex-col items-center text-center space-y-4">
          {!isSupported && (
            <div className="w-full bg-amber-50 border border-amber-200 rounded-xl p-4 text-left flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="text-sm text-amber-900">
                <p className="font-semibold">{t.manualFallbackTitle}</p>
                <p className="text-xs mt-1">{t.manualFallbackDesc}</p>
              </div>
            </div>
          )}

          <div className="relative flex items-center justify-center">
            {isListening && (
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-red-500/35 mic-pulse-ring"
              />
            )}
            <button
              type="button"
              onClick={handleComplaintMicToggle}
              disabled={!isSupported}
              aria-label={isListening ? "Stop recording" : "Start voice recording"}
              className={`relative z-10 w-32 h-32 sm:w-36 sm:h-36 rounded-full flex flex-col items-center justify-center text-white font-bold shadow-lg transition-all ${
                !isSupported
                  ? "bg-slate-400 cursor-not-allowed"
                  : isListening
                  ? "bg-red-600 hover:bg-red-700 ring-4 ring-red-200"
                  : "bg-civic-forest hover:bg-civic-green"
              }`}
            >
              {isListening ? (
                <>
                  <MicOff className="w-10 h-10 mb-1" />
                  <span className="text-xs uppercase tracking-wider">Stop</span>
                </>
              ) : (
                <>
                  <Mic className="w-10 h-10 mb-1" />
                  <span className="text-xs uppercase tracking-wider">Tap Mic</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-1">
            <p
              className={`text-sm font-semibold ${
                isListening ? "text-red-700" : "text-civic-forest"
              }`}
            >
              {isListening ? t.micPromptListening : t.micPromptIdle}
            </p>
            {interimTranscript && (
              <p className="text-sm italic text-civic-muted bg-white border border-civic-border rounded-lg px-3 py-2 max-w-md mx-auto">
                "{interimTranscript}"
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2">
            {isSupported && (
              <button
                type="button"
                onClick={handleRetry}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white border border-civic-border text-civic-text hover:bg-civic-sage"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                {t.retryBtn}
              </button>
            )}
            {transcript && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-white border border-civic-border text-civic-text hover:bg-civic-sage"
              >
                <Trash2 className="w-3.5 h-3.5" />
                {t.clearBtn}
              </button>
            )}
            {transcript.trim().length >= 8 && (
              <button
                type="button"
                onClick={runSmartAnalysis}
                disabled={analyzing}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-civic-forest text-white hover:bg-civic-green disabled:bg-civic-muted"
              >
                <Sparkles className="w-3.5 h-3.5" />
                {analyzing ? t.analyzingBtn : t.analyzeBtn}
              </button>
            )}
          </div>

          {speechError && (
            <div
              role="alert"
              className="w-full bg-red-50 border border-red-200 rounded-xl p-3.5 text-left flex items-start gap-2.5 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{speechError}</span>
            </div>
          )}

          <p className="text-xs text-civic-muted">{t.voiceBrowserHint}</p>
        </div>

        {/* Step 2: Review & Edit Transcript / Manual Text Entry */}
        <div className="space-y-2">
          <label
            htmlFor="complaint-transcript"
            className="block text-sm font-bold text-civic-forest"
          >
            {t.transcriptLabel}
          </label>
          <textarea
            id="complaint-transcript"
            rows={4}
            value={transcript}
            onChange={(e) => {
              setTranscript(e.target.value);
              setAnalysis(null);
              setDuplicateAcknowledged(false);
            }}
            placeholder={t.transcriptPlaceholder}
            className="w-full rounded-xl border border-civic-border bg-white px-4 py-3 text-base text-civic-text placeholder:text-civic-muted focus:border-civic-forest focus:ring-2 focus:ring-civic-sage"
            required
          />
          <div className="flex justify-between text-xs text-civic-muted">
            <span>You can freely edit any word or type directly here.</span>
            <span>{transcript.length} / 2500</span>
          </div>
        </div>

        {/* Step 3: Location / Area */}
        <div className="space-y-2">
          <label htmlFor="complaint-location" className="block text-sm font-bold text-civic-forest">
            {t.locationLabel}
          </label>
          <div className="relative">
            <MapPin className="w-5 h-5 text-civic-muted absolute left-3.5 top-3.5" />
            <input
              id="complaint-location"
              type="text"
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                setAnalysis(null);
                setDuplicateAcknowledged(false);
              }}
              placeholder={t.locationPlaceholder}
              className="w-full rounded-xl border border-civic-border bg-white pl-11 pr-14 py-3 text-base text-civic-text placeholder:text-civic-muted focus:border-civic-forest focus:ring-2 focus:ring-civic-sage"
              required
            />
            <button
              type="button"
              onClick={handleLocationMicToggle}
              disabled={!isSupported}
              aria-label={isLocationListening ? "Stop address voice input" : "Start address voice input"}
              title={isLocationListening ? "Stop address recording" : "Speak your address"}
              className={`absolute right-2 top-1/2 -translate-y-1/2 inline-flex items-center justify-center w-10 h-10 rounded-lg text-white transition-colors disabled:bg-slate-400 disabled:cursor-not-allowed ${
                isLocationListening
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-civic-forest hover:bg-civic-green"
              }`}
            >
              {isLocationListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
          </div>
          <p className={`text-xs ${isLocationListening ? "text-red-700 font-semibold" : "text-civic-muted"}`}>
            {isLocationListening
              ? "Listening for your address… tap the mic to stop."
              : "Tap the mic and speak your area, ward, street, or nearest landmark."}
          </p>
          {locationInterimTranscript && (
            <p className="text-sm italic text-civic-muted bg-white border border-civic-border rounded-lg px-3 py-2">
              Hearing: “{locationInterimTranscript}”
            </p>
          )}
          {locationSpeechError && (
            <div role="alert" className="text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
              {locationSpeechError}
              <button
                type="button"
                onClick={clearLocationSpeechError}
                className="ml-2 font-semibold underline"
              >
                Dismiss
              </button>
            </div>
          )}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {QUICK_AREAS.map((area) => (
              <button
                key={area}
                type="button"
                onClick={() => {
                  setLocation(area);
                  setAnalysis(null);
                  setDuplicateAcknowledged(false);
                }}
                className="text-xs px-2.5 py-1 rounded-md bg-civic-sage hover:bg-civic-sage/70 text-civic-text font-medium"
              >
                + {area}
              </button>
            ))}
          </div>
        </div>

        {/* Smart Analysis Preview & Duplicate Detection */}
        {analysis && (
          <div className="space-y-4">
            <div className="bg-white border border-civic-border rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold uppercase tracking-wider text-civic-forest flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-civic-green" />
                  Smart Complaint Analysis Preview
                </div>
                <ClassificationBadge source={analysis.classification_source} />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-civic-sage text-civic-forest">
                  {analysis.category}
                </span>
                <PriorityBadge priority={analysis.priority} score={analysis.priority_score} />
                <DepartmentBadge department={analysis.suggested_department} />
              </div>

              <p className="text-sm text-civic-text">{analysis.summary}</p>
              <p className="text-xs text-civic-muted">
                <strong>Priority Reason:</strong> {analysis.priority_reason}
              </p>
            </div>

            {analysis.duplicate_check?.has_potential_duplicate && (
              <div className="bg-amber-50 border border-amber-300 rounded-xl p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-bold text-amber-900">
                      Possible Duplicate Complaint Detected
                    </h3>
                    <p className="text-xs text-amber-800 mt-0.5">
                      Similarity check found an existing active report with matching area/issue
                      details. You can track it below or continue submitting if this is a separate
                      problem.
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {analysis.duplicate_check.matches.map((match) => (
                    <div
                      key={match.complaint_number}
                      className="bg-white border border-amber-200 rounded-lg p-3 flex flex-wrap items-center justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-civic-forest">
                            {match.complaint_number}
                          </span>
                          <StatusBadge status={match.status} />
                          <span className="text-[11px] font-semibold text-amber-800">
                            {Math.round(match.similarity_score * 100)}% similarity
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-civic-text">{match.title}</div>
                        <div className="text-[11px] text-civic-muted">
                          {match.location} · {match.match_reason}
                        </div>
                      </div>
                      <Link
                        to={`/track/${match.complaint_number}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-civic-forest hover:text-civic-green px-2.5 py-1.5 rounded-lg bg-civic-sage"
                      >
                        Track Existing
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  ))}
                </div>

                <label className="flex items-center gap-2 text-xs font-semibold text-amber-900 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={duplicateAcknowledged}
                    onChange={(e) => setDuplicateAcknowledged(e.target.checked)}
                    className="rounded border-amber-400 text-civic-forest focus:ring-civic-forest"
                  />
                  <span>Continue &amp; Submit Anyway — this is a separate civic issue</span>
                </label>
              </div>
            )}
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-2.5 text-sm text-red-800"
          >
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <span>{submitError}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting || analyzing}
          className="w-full inline-flex items-center justify-center gap-2 px-6 py-4 rounded-xl bg-civic-forest hover:bg-civic-green disabled:bg-civic-muted text-white font-bold text-base shadow-sm transition-colors"
        >
          <Send className="w-5 h-5" />
          {analyzing
            ? t.analyzingBtn
            : submitting
            ? t.submittingBtn
            : analysis?.duplicate_check?.has_potential_duplicate && duplicateAcknowledged
            ? "Confirm & Submit Separate Complaint"
            : t.submitBtn}
        </button>
      </form>
    </div>
  );
}
