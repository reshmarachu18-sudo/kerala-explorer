"use client";

import { useEffect, useRef } from "react";
import { useAuth } from "@clerk/nextjs";

import { syncAuthenticatedSession } from "@/lib/api/authSession";
import {
  fetchWithClerkTokenRefresh,
  isAbortError,
} from "@/lib/api/destinations";

const SYNC_THROTTLE_MS = 5 * 60 * 1000; // 5 minutes
const SYNC_KEY_PREFIX = "kera_session_sync:";

function readLastSyncedAt(sessionId: string): number {
  try {
    const raw = window.sessionStorage.getItem(`${SYNC_KEY_PREFIX}${sessionId}`);
    if (!raw) return 0;
    const parsed = Number(raw);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function writeLastSyncedAt(sessionId: string, timestampMs: number): void {
  try {
    window.sessionStorage.setItem(
      `${SYNC_KEY_PREFIX}${sessionId}`,
      String(timestampMs)
    );
  } catch {
    // Ignore storage quota or private-mode restrictions.
  }
}

function clearStoredSessionSyncMarkers(): void {
  try {
    const toRemove: string[] = [];
    for (let i = 0; i < window.sessionStorage.length; i += 1) {
      const key = window.sessionStorage.key(i);
      if (key && key.startsWith(SYNC_KEY_PREFIX)) {
        toRemove.push(key);
      }
    }
    for (const key of toRemove) {
      window.sessionStorage.removeItem(key);
    }
  } catch {
    // Ignore storage access errors.
  }
}

/**
 * Lightweight background tracker that ensures signed-in users on any route
 * (including the homepage) register their active Clerk session with throttling.
 */
export default function ClerkSessionTracker() {
  const { isLoaded, isSignedIn, sessionId, getToken } = useAuth();
  const inFlightSessionRef = useRef<string | null>(null);
  const lastMemorySyncRef = useRef<{ sessionId: string; ts: number } | null>(
    null
  );

  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn || !sessionId) {
      inFlightSessionRef.current = null;
      lastMemorySyncRef.current = null;
      clearStoredSessionSyncMarkers();
      return;
    }

    const controller = new AbortController();

    const maybeSyncSession = async () => {
      const now = Date.now();
      const memSync =
        lastMemorySyncRef.current?.sessionId === sessionId
          ? lastMemorySyncRef.current.ts
          : 0;
      const lastSyncedAt = Math.max(memSync, readLastSyncedAt(sessionId));

      if (now - lastSyncedAt < SYNC_THROTTLE_MS) {
        return;
      }
      if (inFlightSessionRef.current === sessionId) {
        return;
      }

      inFlightSessionRef.current = sessionId;
      try {
        await fetchWithClerkTokenRefresh(
          getToken,
          (token) =>
            syncAuthenticatedSession({ token, signal: controller.signal }),
          controller.signal
        );
        if (!controller.signal.aborted) {
          const completedAt = Date.now();
          lastMemorySyncRef.current = { sessionId, ts: completedAt };
          writeLastSyncedAt(sessionId, completedAt);
        }
      } catch (err) {
        if (isAbortError(err)) return;
        // Session tracking must fail silently without disrupting navigation or auth UI.
      } finally {
        if (inFlightSessionRef.current === sessionId) {
          inFlightSessionRef.current = null;
        }
      }
    };

    void maybeSyncSession();

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        void maybeSyncSession();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      controller.abort();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (inFlightSessionRef.current === sessionId) {
        inFlightSessionRef.current = null;
      }
    };
  }, [isLoaded, isSignedIn, sessionId, getToken]);

  return null;
}
