"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";

import { isAbortError } from "@/lib/api/admin";
import {
  fetchWithClerkTokenRefresh,
  getDestinationCategories,
} from "@/lib/api/destinations";
import DestinationForm from "@/component/admin/DestinationForm";

export default function NewDestinationPage() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [categories, setCategories] = useState<string[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const controller = new AbortController();

    async function loadCategories() {
      try {
        const res = await fetchWithClerkTokenRefresh(
          getToken,
          (token) =>
            getDestinationCategories({
              token,
              signal: controller.signal,
            }),
          controller.signal
        );
        if (controller.signal.aborted) return;
        setCategories(res.categories.map((c) => c.category));
      } catch (err) {
        if (isAbortError(err)) return;
      } finally {
        if (!controller.signal.aborted) {
          setReady(true);
        }
      }
    }

    void loadCategories();
    return () => controller.abort();
  }, [isLoaded, isSignedIn, getToken]);

  if (!ready) {
    return (
      <div className="flex min-h-[45vh] flex-col items-center justify-center gap-4">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#14291c]/20 border-t-[#14291c]" />
        <p className="text-xs font-medium uppercase tracking-[2px] text-[#A27C45]">
          Preparing Destination Form...
        </p>
      </div>
    );
  }

  return (
    <DestinationForm
      mode="create"
      existingCategories={categories}
    />
  );
}
