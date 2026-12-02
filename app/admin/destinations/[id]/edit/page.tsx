"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";

import {
  DestinationApiError,
  getAdminDestinationById,
  isAbortError,
} from "@/lib/api/admin";
import {
  fetchWithClerkTokenRefresh,
  getDestinationCategories,
  type Destination,
} from "@/lib/api/destinations";
import DestinationForm from "@/component/admin/DestinationForm";

function EditDestinationContent() {
  const params = useParams<{ id: string }>();
  const destinationId = params.id;
  const { isLoaded, isSignedIn, getToken } = useAuth();

  const [destination, setDestination] = useState<Destination | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [resolvedKey, setResolvedKey] = useState("");
  const [error, setError] = useState<{ message: string; status: number } | null>(
    null
  );

  const activeKey = `${isLoaded}|${Boolean(isSignedIn)}|${destinationId}`;
  const isLoading =
    !isLoaded || (Boolean(isSignedIn) && resolvedKey !== activeKey);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || !destinationId) return;
    const controller = new AbortController();

    async function loadRecord() {
      try {
        const [record, catsRes] = await fetchWithClerkTokenRefresh(
          getToken,
          (token) =>
            Promise.all([
              getAdminDestinationById(destinationId, {
                token,
                signal: controller.signal,
              }),
              getDestinationCategories({
                token,
                signal: controller.signal,
              }),
            ]),
          controller.signal
        );

        if (controller.signal.aborted) return;

        setDestination(record);
        setCategories(catsRes.categories.map((c) => c.category));
        setError(null);
        setResolvedKey(activeKey);
      } catch (err) {
        if (isAbortError(err)) return;
        const status = err instanceof DestinationApiError ? err.status : 0;
        setError({
          message:
            err instanceof Error
              ? err.message
              : "Unable to load destination record.",
          status,
        });
        setResolvedKey(activeKey);
      }
    }

    void loadRecord();
    return () => controller.abort();
  }, [isLoaded, isSignedIn, getToken, destinationId, activeKey]);

  if (isLoading) {
    return (
      <div className="flex min-h-[45vh] flex-col items-center justify-center gap-4">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#14291c]/20 border-t-[#14291c]" />
        <p className="text-xs font-medium uppercase tracking-[2px] text-[#A27C45]">
          Loading Destination Record...
        </p>
      </div>
    );
  }

  if (error || !destination) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-[#e5e2d8] bg-white p-10 text-center">
        <h2 className="font-serif text-2xl text-[#14291c]">
          {error?.status === 404
            ? "Destination Not Found"
            : "Unable to Load Destination"}
        </h2>
        <p className="mt-3 text-sm text-gray-600">
          {error?.message || "The requested destination record could not be loaded."}
        </p>
        <Link
          href="/admin/destinations"
          className="mt-6 inline-block rounded-full bg-[#14291c] px-6 py-2.5 text-xs font-semibold uppercase tracking-[1.5px] text-white hover:bg-[#A27C45]"
        >
          Back to Destinations
        </Link>
      </div>
    );
  }

  return (
    <DestinationForm
      mode="edit"
      initialData={destination}
      existingCategories={categories}
    />
  );
}

export default function EditDestinationPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-gray-500">
          Loading editor...
        </div>
      }
    >
      <EditDestinationContent />
    </Suspense>
  );
}
