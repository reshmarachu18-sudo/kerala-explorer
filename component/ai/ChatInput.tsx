"use client";

import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { AlertCircle, ArrowUp, ChevronDown, Mic, Square, X } from "lucide-react";

import {
  VOICE_LANGUAGE_OPTIONS,
  type VoiceLanguage,
} from "@/lib/voice/speechUtils";

const MAX_MESSAGE_LENGTH = 2000;

interface ChatInputProps {
  value: string;
  onChange: (nextValue: string) => void;
  onSubmit: () => void;
  isSending: boolean;
  voiceLanguage: VoiceLanguage;
  onVoiceLanguageChange: (nextLang: VoiceLanguage) => void;
  isSttSupported: boolean;
  isListening: boolean;
  sttError: string | null;
  onClearSttError: () => void;
  onStartListening: () => void;
  onStopListening: () => void;
  onCancelListening: () => void;
}

export default function ChatInput({
  value,
  onChange,
  onSubmit,
  isSending,
  voiceLanguage,
  onVoiceLanguageChange,
  isSttSupported,
  isListening,
  sttError,
  onClearSttError,
  onStartListening,
  onStopListening,
  onCancelListening,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [showPrivacyInfo, setShowPrivacyInfo] = useState(false);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 144)}px`;
  }, [value]);

  const trimmed = value.trim();
  const canSend =
    trimmed.length > 0 && value.length <= MAX_MESSAGE_LENGTH && !isSending;

  const handleFormSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canSend) return;
    onSubmit();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (canSend) {
        onSubmit();
      }
    }
  };

  const activeLangLabel =
    VOICE_LANGUAGE_OPTIONS.find((item) => item.code === voiceLanguage)?.label ??
    "English (India)";

  return (
    <div className="shrink-0 border-t border-[#E5E5E5] bg-white px-3.5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-4">
      {/* Neutral Listening Status Bar */}
      {isListening && (
        <div
          role="status"
          aria-live="polite"
          className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] px-3 py-1.5"
        >
          <span className="inline-flex items-center gap-2 text-[12px] font-medium text-[#111111]">
            <span className="h-2 w-2 animate-pulse rounded-full bg-black" />
            Listening ({activeLangLabel})
          </span>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onStopListening}
              aria-label="Stop recording and review text"
              className="inline-flex items-center gap-1 rounded-full bg-black px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-[#262626]"
            >
              <Square className="h-2.5 w-2.5 fill-current" />
              Stop
            </button>
            <button
              type="button"
              onClick={onCancelListening}
              aria-label="Cancel voice recording"
              className="inline-flex items-center gap-1 rounded-full border border-[#E5E5E5] bg-white px-2.5 py-1 text-[11px] font-medium text-[#737373] transition-colors hover:text-[#111111]"
            >
              <X className="h-3 w-3" />
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Speech Recognition Notice */}
      {sttError && (
        <div
          role="alert"
          className="mb-2 flex items-start justify-between gap-2 rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] px-3 py-2 text-[12px] text-[#111111]"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#111111]" />
            <span>{sttError}</span>
          </div>
          <button
            type="button"
            onClick={onClearSttError}
            aria-label="Dismiss voice notice"
            className="rounded p-0.5 text-[#737373] hover:bg-[#E5E5E5] hover:text-[#111111]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Unified Message Input Container */}
      <form
        onSubmit={handleFormSubmit}
        className={`rounded-2xl border bg-white px-3 pt-2.5 pb-2 transition-colors ${
          isSending
            ? "border-[#E5E5E5] bg-[#F5F5F5]/60"
            : "border-[#E5E5E5] focus-within:border-[#111111]"
        }`}
      >
        <textarea
          ref={textareaRef}
          rows={1}
          maxLength={MAX_MESSAGE_LENGTH}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isSending}
          placeholder={
            isListening
              ? "Listening... speak now"
              : "Ask anything about Kerala..."
          }
          aria-label="Ask anything about Kerala"
          className="max-h-[144px] min-h-[38px] w-full resize-none bg-transparent px-1 py-1 text-[14px] leading-6 text-[#111111] placeholder:text-[#737373] focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 sm:text-[15px]"
        />

        {/* Integrated Controls Row */}
        <div className="mt-1.5 flex items-center justify-between gap-2 pt-1">
          <div className="flex min-w-0 items-center gap-2">
            {/* English / Malayalam Language Selector inside input container */}
            <div
              role="group"
              aria-label="Voice input and speech language"
              className="inline-flex shrink-0 items-center rounded-full bg-[#F5F5F5] p-0.5"
            >
              {VOICE_LANGUAGE_OPTIONS.map((option) => {
                const selected = option.code === voiceLanguage;
                return (
                  <button
                    key={option.code}
                    type="button"
                    disabled={isListening || isSending}
                    onClick={() => onVoiceLanguageChange(option.code)}
                    title={option.label}
                    aria-pressed={selected}
                    aria-label={`Select ${option.label}`}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
                      selected
                        ? "bg-black text-white"
                        : "text-[#737373] hover:text-[#111111]"
                    }`}
                  >
                    {option.shortLabel}
                  </button>
                );
              })}
            </div>

            {!isSttSupported && (
              <span className="truncate text-[11px] text-[#737373]">
                Voice unavailable
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {/* Microphone Button */}
            <button
              type="button"
              disabled={isSending || !isSttSupported}
              onClick={isListening ? onStopListening : onStartListening}
              title={
                !isSttSupported
                  ? "Voice input is not supported in this browser"
                  : isListening
                    ? "Stop listening"
                    : `Speak in ${activeLangLabel}`
              }
              aria-label={
                !isSttSupported
                  ? "Voice input unsupported in this browser"
                  : isListening
                    ? "Stop voice recording"
                    : `Start voice input (${activeLangLabel})`
              }
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-black disabled:cursor-not-allowed disabled:opacity-35 ${
                isListening
                  ? "border-black bg-black text-white"
                  : "border-[#E5E5E5] bg-white text-[#111111] hover:bg-[#F5F5F5]"
              }`}
            >
              {isListening ? (
                <Square className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Mic className="h-4 w-4" strokeWidth={1.75} />
              )}
            </button>

            {/* Circular Black Send Button with White Upward Arrow */}
            <button
              type="submit"
              disabled={!canSend}
              title="Send message"
              aria-label="Send message to Kera Buddy"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black text-white transition-colors hover:bg-[#262626] focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-[#E5E5E5] disabled:text-[#A3A3A3]"
            >
              <ArrowUp className="h-4 w-4" strokeWidth={2} />
            </button>
          </div>
        </div>
      </form>

      {/* Compact Notice & Expandable Privacy / Accuracy Disclosure */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] text-[#737373]">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span>AI responses may require verification.</span>
          <button
            type="button"
            aria-expanded={showPrivacyInfo}
            onClick={() => setShowPrivacyInfo((prev) => !prev)}
            className="inline-flex items-center gap-0.5 font-medium text-[#111111] underline decoration-[#E5E5E5] underline-offset-2 hover:decoration-[#111111]"
          >
            Privacy &amp; information
            <ChevronDown
              className={`h-3 w-3 transition-transform duration-200 ${
                showPrivacyInfo ? "rotate-180" : ""
              }`}
            />
          </button>
        </div>

        {value.length > 1400 && (
          <span
            className={`font-mono ${
              value.length >= MAX_MESSAGE_LENGTH
                ? "font-semibold text-[#111111]"
                : "text-[#737373]"
            }`}
          >
            {value.length}/{MAX_MESSAGE_LENGTH}
          </span>
        )}
      </div>

      {showPrivacyInfo && (
        <div className="mt-2 rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] px-3 py-2 text-[11px] leading-relaxed text-[#737373]">
          AI replies use Google Gemini grounded on Kerala Explorer destinations.
          Browser voice input may use external speech-processing services.
          Budgets and timings are estimates—verify official local schedules
          before travel.
        </div>
      )}
    </div>
  );
}
