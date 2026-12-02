"use client";

import { Calendar, Compass, Map, Wallet } from "lucide-react";

import AnimatedElephant from "@/component/ai/AnimatedElephant";

export const WELCOME_GREETING =
  "I'm Kera Buddy, your personal travel companion. Where shall we explore today?";

const SUGGESTED_QUESTIONS = [
  {
    prompt: "Plan my Kerala trip",
    icon: Map,
  },
  {
    prompt: "Explore destinations",
    icon: Compass,
  },
  {
    prompt: "Plan a budget trip",
    icon: Wallet,
  },
  {
    prompt: "Best time to visit Kerala",
    icon: Calendar,
  },
] as const;

interface SuggestedPromptsProps {
  onSelectPrompt: (prompt: string) => void;
  disabled?: boolean;
  mode?: "page" | "floating";
}

export default function SuggestedPrompts({
  onSelectPrompt,
  disabled = false,
  mode = "page",
}: SuggestedPromptsProps) {
  const isFloating = mode === "floating";

  return (
    <div
      className={`mx-auto flex w-full flex-col items-center text-center ${
        isFloating ? "max-w-full py-5" : "max-w-xl py-10 sm:py-14"
      }`}
    >
      {/* Existing animated elephant mascot (/mascot/idle.webp, ~112px) */}
      <div className="mb-4 flex w-[112px] items-center justify-center bg-transparent">
        <AnimatedElephant className="w-full" />
      </div>

      <h1 className="text-[24px] font-semibold tracking-tight text-[#111111]">
        Namaskaram!
      </h1>

      <p className="mt-2 max-w-sm text-[14px] leading-relaxed text-[#737373]">
        {WELCOME_GREETING}
      </p>

      {/* Modern two-column suggested prompts grid */}
      <div className="mt-6 grid w-full grid-cols-1 gap-2.5 text-left min-[340px]:grid-cols-2">
        {SUGGESTED_QUESTIONS.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.prompt}
              type="button"
              disabled={disabled}
              onClick={() => onSelectPrompt(item.prompt)}
              className="group flex items-center gap-2.5 rounded-xl border border-[#E5E5E5] bg-white px-3.5 py-3 text-left text-[13px] font-medium text-[#111111] transition-colors hover:bg-[#F5F5F5] focus:outline-none focus-visible:ring-2 focus-visible:ring-black disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Icon
                aria-hidden="true"
                className="h-4 w-4 shrink-0 text-[#111111]"
                strokeWidth={1.75}
              />
              <span className="leading-snug">{item.prompt}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
