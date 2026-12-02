"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useAuth } from "@clerk/nextjs";
import {
  MapPin,
  Layers,
  PlusCircle,
  ArrowUpRight,
  Pencil,
  RefreshCw,
} from "lucide-react";

import {
  DestinationApiError,
  formatAdminDate,
  getAdminStats,
  isAbortError,
  type AdminStatsResponse,
} from "@/lib/api/admin";
import {
  fetchWithClerkTokenRefresh,
  resolveDestinationImageSrc,
} from "@/lib/api/destinations";

export default function AdminDashboardPage() {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [resolvedKey, setResolvedKey] = useState("");
  const [error, setError] = useState<{ message: string; status: number } | null>(
    null
  );
  const [retryNonce, setRetryNonce] = useState(0);

  const activeKey = `${isLoaded}|${Boolean(isSignedIn)}|${retryNonce}`;
  const isLoading =
    !isLoaded || (Boolean(isSignedIn) && resolvedKey !== activeKey);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const controller = new AbortController();

    async function loadStats() {
      try {
        const data = await fetchWithClerkTokenRefresh(
          getToken,
          (token) => getAdminStats({ token, signal: controller.signal }),
          controller.signal
        );
        if (controller.signal.aborted) return;

        setStats(data);
        setError(null);
        setResolvedKey(activeKey);
      } catch (err) {
        if (isAbortError(err)) return;
        const status = err instanceof DestinationApiError ? err.status : 0;
        setError({
          message:
            err instanceof Error
              ? err.message
              : "Unable to load administrator statistics.",
          status,
        });
        setResolvedKey(activeKey);
      }
    }

    void loadStats();
    return () => controller.abort();
  }, [isLoaded, isSignedIn, getToken, activeKey]);

  if (isLoading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-4">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#14291c]/20 border-t-[#14291c]" />
        <p className="text-xs font-medium uppercase tracking-[2px] text-[#A27C45]">
          Loading Dashboard Statistics...
        </p>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[#e5e2d8] bg-white p-10 text-center">
        <h2 className="font-serif text-2xl text-[#14291c]">
          Unable to Load Statistics
        </h2>
        <p className="mt-3 text-sm text-gray-600">
          {error?.message || "Unexpected error while loading database stats."}
        </p>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setRetryNonce((n) => n + 1);
          }}
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#14291c] px-6 py-2.5 text-xs font-semibold uppercase tracking-[1.5px] text-white transition-colors hover:bg-[#A27C45]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Retry
        </button>
      </div>
    );
  }

  const maxCatCount = Math.max(
    1,
    ...stats.categoryCounts.map((item) => item.count)
  );

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col justify-between gap-5 rounded-2xl bg-[#14291c] p-7 text-white sm:flex-row sm:items-center lg:p-8">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[3px] text-[#e8c37e]">
            Overview
          </p>
          <h2 className="mt-2 font-serif text-3xl font-normal text-white">
            Kerala Destinations Console
          </h2>
          <p className="mt-2 max-w-xl text-sm text-white/75">
            Live database metrics from SQLite. All changes published here
            immediately reflect on the Kerala Explorer destination portal.
          </p>
        </div>

        <Link
          href="/admin/destinations/new"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#e8c37e] px-6 py-3 text-xs font-semibold uppercase tracking-[1.5px] text-[#14291c] transition-colors hover:bg-[#A27C45] hover:text-white"
        >
          <PlusCircle className="h-4 w-4" />
          Quick Add Destination
        </Link>
      </div>

      {/* Stat Cards */}
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-[#e5e2d8] bg-white p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[2px] text-[#A27C45]">
              Total Destinations
            </span>
            <span className="rounded-xl bg-[#F8F7F2] p-2.5 text-[#14291c]">
              <MapPin className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 font-serif text-4xl text-[#14291c]">
            {stats.totalDestinations}
          </p>
          <p className="mt-2 text-xs text-gray-500">
            Active destination records in SQLite
          </p>
        </div>

        <div className="rounded-2xl border border-[#e5e2d8] bg-white p-6">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-[2px] text-[#A27C45]">
              Total Categories
            </span>
            <span className="rounded-xl bg-[#F8F7F2] p-2.5 text-[#14291c]">
              <Layers className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 font-serif text-4xl text-[#14291c]">
            {stats.totalCategories}
          </p>
          <p className="mt-2 text-xs text-gray-500">
            Distinct categories active in public filters
          </p>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:col-span-2 lg:col-span-1">
          <div>
            <span className="text-xs font-semibold uppercase tracking-[2px] text-[#A27C45]">
              Quick Actions
            </span>
            <p className="mt-3 text-sm leading-6 text-gray-600">
              Search, edit, or safely remove destination records from the
              catalogue.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2.5">
            <Link
              href="/admin/destinations"
              className="rounded-full bg-[#14291c] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#A27C45]"
            >
              Manage All
            </Link>
            <Link
              href="/admin/destinations/new"
              className="rounded-full border border-[#14291c]/20 px-5 py-2.5 text-xs font-semibold text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
            >
              + New
            </Link>
          </div>
        </div>
      </div>

      {/* Category Breakdown & Recent Updates */}
      <div className="grid gap-6 lg:grid-cols-5">
        <section className="rounded-2xl border border-[#e5e2d8] bg-white p-6 lg:col-span-2">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="font-serif text-xl text-[#14291c]">
              Categories Breakdown
            </h3>
            <span className="text-xs font-medium text-gray-400">
              {stats.totalDestinations} total
            </span>
          </div>

          {stats.categoryCounts.length === 0 ? (
            <p className="text-sm text-gray-500">No categories found.</p>
          ) : (
            <div className="space-y-4">
              {stats.categoryCounts.map((item) => {
                const widthPct = Math.max(
                  10,
                  Math.round((item.count / maxCatCount) * 100)
                );
                return (
                  <Link
                    key={item.category}
                    href={`/admin/destinations?category=${encodeURIComponent(item.category)}`}
                    className="group block"
                  >
                    <div className="mb-1.5 flex items-center justify-between text-sm">
                      <span className="font-medium text-[#14291c] group-hover:text-[#A27C45]">
                        {item.category}
                      </span>
                      <span className="text-xs font-semibold text-gray-500">
                        {item.count}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-[#F8F7F2]">
                      <div
                        className="h-full rounded-full bg-[#A27C45] transition-all group-hover:bg-[#14291c]"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-[#e5e2d8] bg-white p-6 lg:col-span-3">
          <div className="mb-5 flex items-center justify-between">
            <h3 className="font-serif text-xl text-[#14291c]">
              Recently Updated Destinations
            </h3>
            <Link
              href="/admin/destinations"
              className="text-xs font-semibold text-[#A27C45] hover:underline"
            >
              View All
            </Link>
          </div>

          {stats.recentDestinations.length === 0 ? (
            <p className="text-sm text-gray-500">
              No destinations in the database yet.
            </p>
          ) : (
            <div className="divide-y divide-[#efece4]">
              {stats.recentDestinations.map((dest) => {
                const imgSrc = resolveDestinationImageSrc(dest.image);
                return (
                  <div
                    key={dest.id}
                    className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="relative h-12 w-16 shrink-0 overflow-hidden rounded-lg bg-[#F8F7F2]">
                        <Image
                          src={imgSrc}
                          alt={dest.name}
                          fill
                          unoptimized={imgSrc.startsWith("http")}
                          sizes="64px"
                          className="object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-serif text-base text-[#14291c]">
                          {dest.name}
                        </p>
                        <p className="truncate text-xs text-gray-500">
                          {dest.category || "Uncategorised"} · Updated{" "}
                          {formatAdminDate(dest.updatedAt)}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <Link
                        href={`/admin/destinations/${dest.id}/edit`}
                        aria-label={`Edit ${dest.name}`}
                        className="rounded-lg border border-[#e5e2d8] p-2 text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                      <Link
                        href={`/destination/${dest.slug}`}
                        aria-label={`View ${dest.name}`}
                        className="rounded-lg border border-[#e5e2d8] p-2 text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
                      >
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
