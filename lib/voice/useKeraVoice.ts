"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

import {
  cleanTextForSpeech,
  detectResponseLanguage,
  findMatchingVoice,
  type VoiceLanguage,
} from "@/lib/voice/speechUtils";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructorLike = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionConstructorLike | null {
  if (typeof window === "undefined") return null;
  const win = window as Window & {
    SpeechRecognition?: SpeechRecognitionConstructorLike;
    webkitSpeechRecognition?: SpeechRecognitionConstructorLike;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

function emptySubscribe(): () => void {
  return () => {};
}

function mapRecognitionError(code: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone permission was denied. Please enable microphone access in your browser settings or type your message.";
    case "audio-capture":
      return "No microphone was found on this device.";
    case "no-speech":
      return "No speech was detected. Please try speaking again or type your message.";
    case "network":
      return "Voice recognition encountered a network error. Please verify your internet connection or type your message.";
    case "language-not-supported":
      return "The selected speech language is not supported by this browser. Try English (India) or type your message.";
    default:
      return "Unable to recognise speech right now. Please try again or type your message.";
  }
}

interface UseKeraVoiceOptions {
  language: VoiceLanguage;
  onTranscriptChange: (nextText: string) => void;
}

export function useKeraVoice({
  language,
  onTranscriptChange,
}: UseKeraVoiceOptions) {
  const isSttSupported = useSyncExternalStore(
    emptySubscribe,
    () => Boolean(getSpeechRecognitionCtor()),
    () => false
  );

  const isTtsSupported = useSyncExternalStore(
    emptySubscribe,
    () =>
      typeof window !== "undefined" &&
      "speechSynthesis" in window &&
      typeof SpeechSynthesisUtterance !== "undefined",
    () => false
  );

  const [isListening, setIsListening] = useState(false);
  const [sttError, setSttError] = useState<string | null>(null);

  const [speakingMessageKey, setSpeakingMessageKey] = useState<
    string | number | null
  >(null);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const [autoReadEnabled, setAutoReadEnabled] = useState(false);

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const baseTextRef = useRef("");
  const cancelledRef = useRef(false);
  const hadTranscriptRef = useRef(false);
  const languageRef = useRef(language);
  const onTranscriptChangeRef = useRef(onTranscriptChange);

  useEffect(() => {
    languageRef.current = language;
  }, [language]);

  useEffect(() => {
    onTranscriptChangeRef.current = onTranscriptChange;
  }, [onTranscriptChange]);

  // Warm voice list listener in browsers that load SpeechSynthesis voices asynchronously.
  useEffect(() => {
    if (!isTtsSupported) return;
    const synth = window.speechSynthesis;
    synth.getVoices();
    const handleVoicesChanged = () => {
      synth.getVoices();
    };
    synth.addEventListener?.("voiceschanged", handleVoicesChanged);
    return () => {
      synth.removeEventListener?.("voiceschanged", handleVoicesChanged);
    };
  }, [isTtsSupported]);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageKey(null);
  }, []);

  const stopListening = useCallback(() => {
    const rec = recognitionRef.current;
    if (!rec) return;
    cancelledRef.current = false;
    try {
      rec.stop();
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
    }
  }, []);

  const cancelListening = useCallback(() => {
    cancelledRef.current = true;
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.abort();
      } catch {
        // Ignore abort errors on already-ended instances.
      }
      recognitionRef.current = null;
    }
    onTranscriptChangeRef.current(baseTextRef.current);
    setIsListening(false);
    setSttError(null);
  }, []);

  const stopAllVoice = useCallback(() => {
    cancelledRef.current = true;
    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.abort();
      } catch {
        // Ignore abort errors cleanly.
      }
      recognitionRef.current = null;
    }
    setIsListening(false);
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingMessageKey(null);
  }, []);

  const startListening = useCallback(
    (currentInputValue: string) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setSttError(
          "Voice input is not supported in this browser. Please type your message or use Chrome/Edge."
        );
        return;
      }

      if (recognitionRef.current) {
        return;
      }

      // Stop any active speech playback before opening the microphone.
      stopSpeaking();
      setSttError(null);
      setTtsError(null);

      baseTextRef.current = currentInputValue;
      cancelledRef.current = false;
      hadTranscriptRef.current = false;

      let recognition: SpeechRecognitionInstanceLike;
      try {
        recognition = new Ctor();
      } catch {
        setSttError("Unable to initialise browser speech recognition.");
        return;
      }

      recognition.lang = languageRef.current;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event) => {
        if (cancelledRef.current) return;

        let combinedTranscript = "";
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i];
          const alt = result?.[0]?.transcript ?? "";
          if (alt) {
            combinedTranscript += alt;
          }
        }

        const cleanedTranscript = combinedTranscript.replace(/\s+/g, " ").trim();
        if (cleanedTranscript) {
          hadTranscriptRef.current = true;
          const prefix = baseTextRef.current.trimEnd();
          const joined = prefix
            ? `${prefix} ${cleanedTranscript}`
            : cleanedTranscript;
          onTranscriptChangeRef.current(joined.slice(0, 2000));
        }
      };

      recognition.onerror = (event) => {
        if (cancelledRef.current && event.error === "aborted") {
          return;
        }
        setSttError(mapRecognitionError(event.error));
      };

      recognition.onend = () => {
        const wasCancelled = cancelledRef.current;
        recognitionRef.current = null;
        setIsListening(false);
        if (!wasCancelled && !hadTranscriptRef.current) {
          setSttError((prev) =>
            prev ??
            "No speech was captured. Please tap the microphone and try again, or type your message."
          );
        }
      };

      recognitionRef.current = recognition;
      try {
        recognition.start();
      } catch {
        recognitionRef.current = null;
        setIsListening(false);
        setSttError(
          "Unable to access the microphone. Check browser permissions and try again."
        );
      }
    },
    [stopSpeaking]
  );

  const speakMessage = useCallback(
    (messageKey: string | number, rawMarkdown: string) => {
      if (!isTtsSupported) {
        setTtsError(
          "Text-to-speech playback is not supported in this browser."
        );
        return;
      }

      const spokenText = cleanTextForSpeech(rawMarkdown);
      if (!spokenText) {
        setTtsError("There is no readable text in this response.");
        return;
      }

      const synth = window.speechSynthesis;
      synth.cancel();
      setTtsError(null);

      const targetLang = detectResponseLanguage(spokenText, languageRef.current);
      const voices = synth.getVoices();
      const match = findMatchingVoice(voices, targetLang);

      if (!match.supportedForLanguage) {
        setSpeakingMessageKey(null);
        setTtsError(
          targetLang === "ml-IN"
            ? "No Malayalam voice is installed in this browser or device to read Malayalam text aloud."
            : "No compatible English voice was found on this device."
        );
        return;
      }

      const utterance = new SpeechSynthesisUtterance(spokenText);
      utterance.lang = targetLang;
      if (match.voice) {
        utterance.voice = match.voice;
      }
      utterance.rate = 1;
      utterance.pitch = 1;

      utterance.onend = () => {
        setSpeakingMessageKey((current) =>
          current === messageKey ? null : current
        );
      };

      utterance.onerror = (event) => {
        setSpeakingMessageKey((current) =>
          current === messageKey ? null : current
        );
        const errCode = (event as SpeechSynthesisErrorEvent | undefined)?.error;
        if (errCode !== "canceled" && errCode !== "interrupted") {
          setTtsError(
            "Unable to play voice audio for this response right now."
          );
        }
      };

      setSpeakingMessageKey(messageKey);
      try {
        synth.speak(utterance);
      } catch {
        setSpeakingMessageKey(null);
        setTtsError("Unable to start text-to-speech playback.");
      }
    },
    [isTtsSupported]
  );

  // Stop speech recognition and TTS on unmount.
  useEffect(() => {
    return () => {
      const rec = recognitionRef.current;
      if (rec) {
        try {
          rec.abort();
        } catch {
          // Ignore cleanup errors.
        }
        recognitionRef.current = null;
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return {
    isSttSupported,
    isTtsSupported,
    isListening,
    sttError,
    clearSttError: () => setSttError(null),
    startListening,
    stopListening,
    cancelListening,
    speakingMessageKey,
    isSpeaking: speakingMessageKey !== null,
    ttsError,
    clearTtsError: () => setTtsError(null),
    autoReadEnabled,
    setAutoReadEnabled,
    speakMessage,
    stopSpeaking,
    stopAllVoice,
  };
}
