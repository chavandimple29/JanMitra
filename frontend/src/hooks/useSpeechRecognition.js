import { useCallback, useEffect, useRef, useState } from "react";

const DEFAULT_ERROR_MESSAGES = {
  unsupported:
    "Speech recognition is not supported by this browser (try Chrome or Edge), or enter your text manually.",
  "not-allowed":
    "Microphone access was denied. Please allow microphone permissions in your browser settings or type manually.",
  "service-not-allowed":
    "Browser speech recognition service is disabled or blocked. Please type manually.",
  "audio-capture":
    "No working microphone was detected on this device. Please connect a microphone or type manually.",
  "no-speech":
    "No speech was detected. Please tap the microphone and speak clearly close to your mic.",
  network:
    "Speech recognition requires an active internet connection in this browser. You can still type manually.",
  timeout:
    "Voice listening timed out. Tap the microphone to try again or type manually.",
  aborted: "",
  unknown:
    "Voice capture stopped due to a speech service error. You can retry or type manually.",
};

/**
 * React hook wrapping the browser's Web Speech API (SpeechRecognition / webkitSpeechRecognition).
 * Explicitly reports capability and error states; never fabricates recognition results.
 */
export function useSpeechRecognition({
  speechLocale,
  onFinalTranscript,
  continuous = true,
  errorMessages = {},
}) {
  const SpeechRecognitionImpl =
    typeof window !== "undefined"
      ? window.SpeechRecognition || window.webkitSpeechRecognition
      : null;

  const isSupported = Boolean(SpeechRecognitionImpl);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState("");

  const recognitionRef = useRef(null);
  const onFinalRef = useRef(onFinalTranscript);
  const messagesRef = useRef(errorMessages);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  useEffect(() => {
    messagesRef.current = errorMessages || {};
  }, [errorMessages]);

  const getMessage = useCallback((code) => {
    return (
      messagesRef.current[code] ??
      DEFAULT_ERROR_MESSAGES[code] ??
      DEFAULT_ERROR_MESSAGES.unknown
    );
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore already-stopped recognition errors
      }
    }
    setIsListening(false);
    setInterimTranscript("");
  }, []);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, []);

  const startListening = useCallback(() => {
    setError("");
    setInterimTranscript("");

    if (!SpeechRecognitionImpl) {
      setIsListening(false);
      setError(getMessage("unsupported"));
      return;
    }

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore prior instance cleanup
      }
    }

    let recognition;
    try {
      recognition = new SpeechRecognitionImpl();
    } catch {
      setIsListening(false);
      setError(getMessage("unsupported"));
      return;
    }

    recognition.lang = speechLocale || "en-IN";
    recognition.continuous = continuous;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      setIsListening(true);
      setError("");
    };

    recognition.onresult = (event) => {
      let interim = "";
      let finalChunk = "";

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const piece = result[0]?.transcript || "";
        if (result.isFinal) {
          finalChunk += `${piece} `;
        } else {
          interim += piece;
        }
      }

      setInterimTranscript(interim.trim());
      if (finalChunk.trim() && onFinalRef.current) {
        onFinalRef.current(finalChunk.trim());
      }
    };

    recognition.onerror = (event) => {
      const code = event?.error || "unknown";
      const mapped = getMessage(code);
      if (mapped) {
        setError(mapped);
      }
      setIsListening(false);
      setInterimTranscript("");
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript("");
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
    } catch {
      setIsListening(false);
      setInterimTranscript("");
      setError(getMessage("unknown"));
    }
  }, [SpeechRecognitionImpl, continuous, getMessage, speechLocale]);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
    } else {
      startListening();
    }
  }, [isListening, startListening, stopListening]);

  return {
    isSupported,
    isListening,
    interimTranscript,
    error,
    clearError: () => setError(""),
    startListening,
    stopListening,
    toggleListening,
  };
}
