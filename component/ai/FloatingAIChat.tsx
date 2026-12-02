"use client";

import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Loader2, X } from "lucide-react";

import AnimatedElephant, {
  type ElephantState,
  type MascotPhase,
} from "@/component/ai/AnimatedElephant";

export const OPEN_FLOATING_AI_EVENT = "kerala:open-floating-ai";

const LazyAIChatInterface = dynamic(
  () => import("@/component/ai/AIChatInterface"),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full flex-col items-center justify-center gap-3 bg-white p-6 text-[13px] text-[#737373]">
        <Loader2 className="h-5 w-5 animate-spin text-[#111111]" />
        <span>Loading Kera Buddy...</span>
      </div>
    ),
  }
);

export default function FloatingAIChat() {
  const [isOpen, setIsOpen] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const [tooltipDismissed, setTooltipDismissed] = useState(false);
  const [entranceCompleted, setEntranceCompleted] = useState(false);
  const [mascotPhase, setMascotPhase] = useState<MascotPhase>("entrance");
  const [entranceReady, setEntranceReady] = useState(false);
  const [mascotState, setMascotState] = useState<ElephantState>("idle");

  const openChat = () => {
    setHasOpened(true);
    setIsOpen(true);
    setTooltipDismissed(true);
  };

  const handleEntranceComplete = useCallback(() => {
    setEntranceCompleted(true);
  }, []);

  const handlePhaseChange = useCallback(
    (phase: MascotPhase, ready: boolean) => {
      setMascotPhase(phase);
      setEntranceReady(ready);
    },
    []
  );

  useEffect(() => {
    const handleOpenEvent = () => {
      setHasOpened(true);
      setIsOpen(true);
      setTooltipDismissed(true);
    };

    window.addEventListener(OPEN_FLOATING_AI_EVENT, handleOpenEvent);

    // Auto-open when returning from Clerk sign-in (?chat=open) without triggering Suspense searchParams deopt.
    const params = new URLSearchParams(window.location.search);
    if (params.get("chat") === "open") {
      handleOpenEvent();
      params.delete("chat");
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}${window.location.hash}`;
      window.history.replaceState(null, "", nextUrl);
    }

    return () => {
      window.removeEventListener(OPEN_FLOATING_AI_EVENT, handleOpenEvent);
    };
  }, []);

  // Close cleanly on Escape key while preserving active conversation state.
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  const showTooltip = entranceCompleted && !tooltipDismissed && !isOpen;

  const launcherMotionClass =
    mascotPhase === "entrance"
      ? entranceReady
        ? "kera-entrance-slide"
        : "kera-entrance-initial"
      : "kera-mascot-hover";

  return (
    <>
      {/* Preload looping idle animation cleanly; entrance animation uses per-load cache-buster in AnimatedElephant */}
      <link rel="preload" as="image" href="/mascot/idle.webp" />

      {/* Floating Chat Panel (~420x650 desktop with 18px radius, fullscreen dynamic viewport on mobile) */}
      {hasOpened && (
        <div
          role="dialog"
          aria-modal="false"
          aria-label="Kera Buddy — Your Kerala travel companion"
          aria-hidden={!isOpen}
          className={`kera-chatbot-theme fixed inset-0 z-[60] flex h-[100dvh] w-full flex-col overflow-hidden bg-white pt-[env(safe-area-inset-top)] transition-all duration-200 ease-out motion-reduce:transition-none sm:inset-auto sm:bottom-[max(1.25rem,env(safe-area-inset-bottom))] sm:right-[max(1.25rem,env(safe-area-inset-right))] sm:z-50 sm:h-[min(650px,calc(100dvh-2.5rem))] sm:w-[min(420px,calc(100vw-2rem))] sm:rounded-[18px] sm:border sm:border-[#E5E5E5] sm:pt-0 sm:shadow-[0_12px_40px_rgba(0,0,0,0.12)] ${
            isOpen
              ? "pointer-events-auto translate-y-0 scale-100 opacity-100"
              : "pointer-events-none invisible translate-y-2 scale-95 opacity-0"
          }`}
        >
          <LazyAIChatInterface
            mode="floating"
            isVisible={isOpen}
            onMinimise={() => setIsOpen(false)}
            onClose={() => setIsOpen(false)}
            onMascotStateChange={setMascotState}
          />
        </div>
      )}

      {/* Fixed viewport-clipped launcher track prevents horizontal page overflow during off-screen roll */}
      <div
        aria-hidden={isOpen}
        className={`pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-end overflow-x-clip px-4 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))] transition-opacity duration-200 motion-reduce:transition-none sm:px-5 sm:pb-[max(1.25rem,env(safe-area-inset-bottom))] ${
          isOpen ? "invisible opacity-0" : "visible opacity-100"
        }`}
      >
        <div className="flex max-w-[calc(100vw-2rem)] flex-col items-end gap-2">
          {showTooltip && (
            <div className="pointer-events-auto flex items-center gap-2 rounded-full border border-[#E5E5E5] bg-white py-2 pl-4 pr-2.5 text-xs font-medium text-[#111111] shadow-md transition-opacity duration-200 motion-reduce:transition-none">
              <button
                type="button"
                onClick={openChat}
                className="text-left transition-colors hover:text-[#737373]"
              >
                Ask Kera Buddy about Kerala!
              </button>
              <button
                type="button"
                onClick={() => setTooltipDismissed(true)}
                aria-label="Dismiss Kera Buddy welcome prompt"
                className="rounded-full p-0.5 text-[#737373] transition-colors hover:bg-[#F5F5F5] hover:text-[#111111]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={openChat}
            aria-label="Open Kera Buddy — Your Kerala travel companion"
            className={`${launcherMotionClass} ${
              isOpen || !entranceReady
                ? "pointer-events-none"
                : "pointer-events-auto"
            } relative flex w-[110px] cursor-pointer items-center justify-center border-0 bg-transparent p-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 sm:w-[150px]`}
          >
            <AnimatedElephant
              playEntrance
              state={isOpen ? mascotState : "idle"}
              onEntranceComplete={handleEntranceComplete}
              onPhaseChange={handlePhaseChange}
              className="w-full"
            />
          </button>
        </div>
      </div>
    </>
  );
}
