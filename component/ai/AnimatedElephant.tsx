"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";

export type ElephantState =
  | "idle"
  | "listening"
  | "thinking"
  | "speaking"
  | "error";

export type MascotPhase = "entrance" | "idle" | "reduced";

const ENTRANCE_BASE_SRC = "/mascot/entrance-roll.webp";
const IDLE_SRC = "/mascot/idle.webp";
const STILL_SRC = "/mascot/kera-buddy-still.webp";

export const ENTRANCE_DURATION_MS = 3520;
const ASSET_WIDTH = 382;
const ASSET_HEIGHT = 254;

interface AnimatedElephantProps {
  className?: string;
  state?: ElephantState;
  playEntrance?: boolean;
  onEntranceComplete?: () => void;
  onPhaseChange?: (phase: MascotPhase, entranceReady: boolean) => void;
}

function preloadWebP(src: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new window.Image();
    let settled = false;

    const finish = () => {
      if (settled) return;
      settled = true;
      img.onload = null;
      img.onerror = null;
      resolve();
    };

    img.onload = () => {
      if (typeof img.decode === "function") {
        img.decode().then(finish, finish);
      } else {
        finish();
      }
    };
    img.onerror = finish;
    img.src = src;

    if (img.complete) {
      if (typeof img.decode === "function") {
        img.decode().then(finish, finish);
      } else {
        finish();
      }
    }
  });
}

export default function AnimatedElephant({
  className = "",
  state = "idle",
  playEntrance = false,
  onEntranceComplete,
  onPhaseChange,
}: AnimatedElephantProps) {
  // Always start in "entrance" on a fresh homepage load when playEntrance is enabled.
  const [phase, setPhase] = useState<MascotPhase>(() =>
    playEntrance ? "entrance" : "idle"
  );
  const [entranceReady, setEntranceReady] = useState(!playEntrance);
  const [entranceSrc, setEntranceSrc] = useState<string | null>(null);

  // Per-page-load unique query param forces Chromium to replay loop=1 animated WebP from frame 0 on every F5/load.
  // Keeping this ref stable across React Strict Mode remounts and chat open/close avoids duplicate fetches or replays.
  const entranceSrcRef = useRef<string | null>(null);
  const entranceStartedRef = useRef(false);
  const entranceCompletedRef = useRef(!playEntrance);
  const entranceTimerRef = useRef<number | null>(null);

  const onEntranceCompleteRef = useRef(onEntranceComplete);
  const onPhaseChangeRef = useRef(onPhaseChange);

  useEffect(() => {
    onEntranceCompleteRef.current = onEntranceComplete;
  }, [onEntranceComplete]);

  useEffect(() => {
    onPhaseChangeRef.current = onPhaseChange;
  }, [onPhaseChange]);

  useEffect(() => {
    onPhaseChangeRef.current?.(phase, entranceReady);
  }, [phase, entranceReady]);

  useEffect(() => {
    let cancelled = false;

    const clearEntranceTimer = () => {
      if (entranceTimerRef.current !== null) {
        window.clearTimeout(entranceTimerRef.current);
        entranceTimerRef.current = null;
      }
    };

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    const applyReducedMotion = () => {
      clearEntranceTimer();
      entranceStartedRef.current = true;
      entranceCompletedRef.current = true;
      setEntranceReady(true);
      setPhase("reduced");
      onEntranceCompleteRef.current?.();
    };

    const handleMotionChange = () => {
      if (mediaQuery.matches) {
        applyReducedMotion();
      } else {
        setPhase((prev) => (prev === "reduced" ? "idle" : prev));
      }
    };

    mediaQuery.addEventListener("change", handleMotionChange);

    if (mediaQuery.matches) {
      const rafId = window.requestAnimationFrame(() => {
        if (!cancelled) {
          applyReducedMotion();
        }
      });
      return () => {
        cancelled = true;
        window.cancelAnimationFrame(rafId);
        clearEntranceTimer();
        mediaQuery.removeEventListener("change", handleMotionChange);
      };
    }

    if (!playEntrance || entranceCompletedRef.current) {
      preloadWebP(IDLE_SRC).then(() => {
        if (cancelled) return;
        entranceCompletedRef.current = true;
        setEntranceReady(true);
        setPhase("idle");
        onEntranceCompleteRef.current?.();
      });

      return () => {
        cancelled = true;
        clearEntranceTimer();
        mediaQuery.removeEventListener("change", handleMotionChange);
      };
    }

    if (!entranceSrcRef.current) {
      const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      entranceSrcRef.current = `${ENTRANCE_BASE_SRC}?v=${nonce}`;
    }

    const versionedEntranceSrc = entranceSrcRef.current;

    const startEntrancePlayback = () => {
      if (cancelled || entranceStartedRef.current) return;
      entranceStartedRef.current = true;

      setEntranceSrc(versionedEntranceSrc);
      setPhase("entrance");
      setEntranceReady(true);

      // Start the 3520ms transition timer only after the entrance asset is ready.
      entranceTimerRef.current = window.setTimeout(() => {
        if (cancelled) return;
        entranceCompletedRef.current = true;
        setPhase("idle");
        onEntranceCompleteRef.current?.();
      }, ENTRANCE_DURATION_MS);
    };

    const preloadFallbackTimer = window.setTimeout(() => {
      startEntrancePlayback();
    }, 1500);

    Promise.all([
      preloadWebP(versionedEntranceSrc),
      preloadWebP(IDLE_SRC),
    ]).then(() => {
      window.clearTimeout(preloadFallbackTimer);
      startEntrancePlayback();
    });

    return () => {
      cancelled = true;
      window.clearTimeout(preloadFallbackTimer);
      clearEntranceTimer();
      mediaQuery.removeEventListener("change", handleMotionChange);
    };
  }, [playEntrance]);

  const showEntrance = phase === "entrance" && entranceReady && !!entranceSrc;
  const showIdle = phase === "idle";
  const showStill = phase === "reduced";
  const isWaitingForAssets = playEntrance && phase === "entrance" && !entranceReady;

  return (
    <div
      data-state={state}
      data-phase={phase}
      className={`relative block aspect-[382/254] w-full select-none bg-transparent ${
        isWaitingForAssets
          ? "opacity-0"
          : "opacity-100 transition-opacity duration-150"
      } ${className}`}
    >
      {/* Pre-mounted idle WebP underneath ensures zero flicker when entrance transitions to idle at 3520ms */}
      {!showStill && (
        <Image
          unoptimized
          src={IDLE_SRC}
          alt=""
          aria-hidden="true"
          width={ASSET_WIDTH}
          height={ASSET_HEIGHT}
          loading="eager"
          decoding="sync"
          draggable={false}
          className={`pointer-events-none absolute inset-0 h-full w-full bg-transparent object-contain ${
            showIdle ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* Fresh per-page-load entrance WebP starting cleanly from frame 0 */}
      {showEntrance && entranceSrc && (
        <Image
          key={entranceSrc}
          unoptimized
          src={entranceSrc}
          alt=""
          aria-hidden="true"
          width={ASSET_WIDTH}
          height={ASSET_HEIGHT}
          loading="eager"
          decoding="sync"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full bg-transparent object-contain opacity-100"
        />
      )}

      {/* Reduced-motion static fallback */}
      {showStill && (
        <Image
          unoptimized
          src={STILL_SRC}
          alt=""
          aria-hidden="true"
          width={ASSET_WIDTH}
          height={ASSET_HEIGHT}
          loading="eager"
          decoding="sync"
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full bg-transparent object-contain opacity-100"
        />
      )}
    </div>
  );
}
