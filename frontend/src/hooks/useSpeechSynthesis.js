import { useCallback, useEffect, useRef, useState } from "react";

const SPEECH_LOCALES = {
  en: "en-IN",
  hi: "hi-IN",
  gu: "gu-IN",
};

/**
 * Format a complaint ID like "JM-2026-48219" into spoken groups ("J M, 2026, 4 8 2 1 9")
 * so browser speech synthesis does not read hyphens or lump digits together.
 */
export function formatComplaintIdForSpeech(complaintNumber) {
  if (!complaintNumber) return "";
  const cleaned = String(complaintNumber).trim().toUpperCase();
  const parts = cleaned.split("-").filter(Boolean);
  if (parts.length === 0) return cleaned;

  return parts
    .map((part, idx) => {
      // Spell out prefix letters ("JM" -> "J M") and final digit sequence ("48219" -> "4 8 2 1 9")
      if (idx === 0 || idx === parts.length - 1) {
        return part.split("").join(" ");
      }
      // Keep the 4-digit year together ("2026")
      return part;
    })
    .join(", ");
}

function pickVoiceForLanguage(voices, language) {
  if (!Array.isArray(voices) || voices.length === 0) return null;
  const targetLocale = (SPEECH_LOCALES[language] || "en-IN").toLowerCase();
  const langPrefix = targetLocale.split("-")[0];

  const exact = voices.find((v) => (v.lang || "").toLowerCase() === targetLocale);
  if (exact) return exact;

  const prefixMatch = voices.find((v) =>
    (v.lang || "").toLowerCase().startsWith(langPrefix)
  );
  if (prefixMatch) return prefixMatch;

  // Fallback for Gujarati: try Hindi voice if available
  if (language === "gu") {
    const hindiExact = voices.find((v) => (v.lang || "").toLowerCase() === "hi-in");
    if (hindiExact) return hindiExact;
    const hindiPrefix = voices.find((v) =>
      (v.lang || "").toLowerCase().startsWith("hi")
    );
    if (hindiPrefix) return hindiPrefix;
  }

  // Fallback for English variants
  if (language === "en") {
    const anyEn = voices.find((v) => (v.lang || "").toLowerCase().startsWith("en"));
    if (anyEn) return anyEn;
  }

  return null;
}

/**
 * Browser-native Text-to-Speech hook using window.speechSynthesis.
 * Safe enhancement: never throws or blocks UI if voices are unavailable.
 */
export function useSpeechSynthesis(language = "en") {
  const synth =
    typeof window !== "undefined" && "speechSynthesis" in window
      ? window.speechSynthesis
      : null;

  const isSupported = Boolean(synth) && typeof SpeechSynthesisUtterance !== "undefined";
  const [voices, setVoices] = useState([]);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const lastSpokenRef = useRef({ text: "", lang: language });

  useEffect(() => {
    if (!synth) return undefined;
    const loadVoices = () => {
      try {
        setVoices(synth.getVoices() || []);
      } catch {
        setVoices([]);
      }
    };
    loadVoices();
    if (typeof synth.addEventListener === "function") {
      synth.addEventListener("voiceschanged", loadVoices);
      return () => synth.removeEventListener("voiceschanged", loadVoices);
    }
    return undefined;
  }, [synth]);

  const stop = useCallback(() => {
    if (!synth) return;
    try {
      synth.cancel();
    } catch {
      // Ignore speechSynthesis cancel errors
    }
    setIsSpeaking(false);
  }, [synth]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  const speak = useCallback(
    (text, { lang = language, rate = 0.92, force = false } = {}) => {
      if (!text || !isSupported) return false;
      lastSpokenRef.current = { text, lang };

      if (isMuted && !force) {
        return false;
      }

      try {
        const availableVoices = voices.length > 0 ? voices : synth.getVoices() || [];
        const matchedVoice = pickVoiceForLanguage(availableVoices, lang);

        // If voices have loaded and no suitable voice exists for non-English, remain silent
        if (availableVoices.length > 0 && !matchedVoice) {
          return false;
        }

        synth.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = matchedVoice?.lang || SPEECH_LOCALES[lang] || "en-IN";
        if (matchedVoice) {
          utterance.voice = matchedVoice;
        }
        utterance.rate = rate;
        utterance.pitch = 1.0;

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        synth.speak(utterance);
        return true;
      } catch {
        setIsSpeaking(false);
        return false;
      }
    },
    [isMuted, isSupported, language, synth, voices]
  );

  const replay = useCallback(() => {
    const { text, lang } = lastSpokenRef.current;
    if (!text) return false;
    if (isMuted) {
      setIsMuted(false);
    }
    return speak(text, { lang, force: true });
  }, [isMuted, speak]);

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      if (next) {
        stop();
      }
      return next;
    });
  }, [stop]);

  return {
    isSupported,
    isSpeaking,
    isMuted,
    speak,
    replay,
    stop,
    toggleMute,
  };
}
