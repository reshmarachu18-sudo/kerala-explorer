export type VoiceLanguage = "en-IN" | "ml-IN";

export const VOICE_LANGUAGE_OPTIONS: ReadonlyArray<{
  code: VoiceLanguage;
  shortLabel: string;
  label: string;
}> = [
  { code: "en-IN", shortLabel: "EN", label: "English (India)" },
  { code: "ml-IN", shortLabel: "ML", label: "Malayalam (India)" },
];

const MALAYALAM_CHAR_REGEX = /[\u0D00-\u0D7F]/g;

/**
 * Strip Markdown syntax, URLs, code blocks, and excess symbols so spoken responses sound natural.
 */
export function cleanTextForSpeech(markdown: string): string {
  if (!markdown) return "";

  let text = markdown.replace(/\r\n/g, "\n");

  // Remove fenced code blocks completely
  text = text.replace(/```[\s\S]*?```/g, " ");

  // Convert Markdown links [label](url) -> label
  text = text.replace(/\[([^\]]+)\]\(([^)]+)\)/g, "$1");

  // Remove bare URLs
  text = text.replace(/https?:\/\/\S+/gi, "");

  // Remove inline code backticks while preserving inner text
  text = text.replace(/`([^`]*)`/g, "$1");

  // Strip headings, blockquotes, horizontal rules, emphasis markers, and list bullets
  text = text
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/^>\s?/gm, "")
    .replace(/^[-*_]{3,}\s*$/gm, " ")
    .replace(/^\s*[-*+]\s+/gm, "")
    .replace(/^\s*\d+\.\s+/gm, "")
    .replace(/[*_~|#]/g, " ")
    .replace(/[₹]/g, "rupees ");

  // Collapse whitespace and trim
  return text.replace(/\s+/g, " ").trim();
}

/**
 * Detect whether a response is primarily Malayalam or English, falling back to the user's selected language.
 */
export function detectResponseLanguage(
  text: string,
  fallback: VoiceLanguage = "en-IN"
): VoiceLanguage {
  const cleaned = cleanTextForSpeech(text);
  if (!cleaned) return fallback;

  const malayalamMatches = cleaned.match(MALAYALAM_CHAR_REGEX);
  const mlCount = malayalamMatches ? malayalamMatches.length : 0;

  if (mlCount >= 3) {
    return "ml-IN";
  }

  const latinMatches = cleaned.match(/[A-Za-z]/g);
  const latinCount = latinMatches ? latinMatches.length : 0;

  if (latinCount > mlCount && latinCount >= 3) {
    return "en-IN";
  }

  return fallback;
}

export interface VoiceMatchResult {
  voice: SpeechSynthesisVoice | null;
  supportedForLanguage: boolean;
}

/**
 * Match an appropriate voice for en-IN or ml-IN without silently substituting an unrelated language.
 */
export function findMatchingVoice(
  voices: SpeechSynthesisVoice[],
  targetLang: VoiceLanguage
): VoiceMatchResult {
  if (voices.length === 0) {
    // Some browsers populate voices lazily on first speak(); allow native lang hint when voice list is empty.
    return { voice: null, supportedForLanguage: true };
  }

  const normalized = voices.map((v) => ({
    voice: v,
    lang: (v.lang || "").toLowerCase().replace("_", "-"),
    name: (v.name || "").toLowerCase(),
  }));

  if (targetLang === "ml-IN") {
    const exact =
      normalized.find((v) => v.lang === "ml-in") ??
      normalized.find((v) => v.lang === "ml" || v.lang.startsWith("ml-")) ??
      normalized.find((v) => v.name.includes("malayalam"));

    if (!exact) {
      return { voice: null, supportedForLanguage: false };
    }
    return { voice: exact.voice, supportedForLanguage: true };
  }

  // English (prefer en-IN, then any English voice)
  const enMatch =
    normalized.find((v) => v.lang === "en-in") ??
    normalized.find((v) => v.lang.startsWith("en-")) ??
    normalized.find((v) => v.lang === "en" || v.name.includes("english"));

  if (!enMatch) {
    return { voice: null, supportedForLanguage: false };
  }
  return { voice: enMatch.voice, supportedForLanguage: true };
}
