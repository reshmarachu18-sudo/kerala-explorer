"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import {
  Search,
  PlusCircle,
  Pencil,
  Trash2,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";

import {
  deleteAdminDestination,
  formatAdminDate,
  getAdminDestinations,
  isAbortError,
  type AdminDestinationListResponse,
} from "@/lib/api/admin";
import {
  fetchWithClerkTokenRefresh,
  getDestinationCategories,
  resolveDestinationImageSrc,
  type Destination,
  type DestinationCategoryCount,
} from "@/lib/api/destinations";

const PAGE_SIZE = 10;

function AdminDestinationsContent() {
  const searchParams = useSearchParams();
  const { isLoaded, isSignedIn, getToken } = useAuth();

  const initialCat = (searchParams.get("category") || "").trim() || "All";
  const [prevInitialCat, setPrevInitialCat] = useState(initialCat);
  const [selectedCategory, setSelectedCategory] = useState(initialCat);
  if (prevInitialCat !== initialCat) {
    setPrevInitialCat(initialCat);
    setSelectedCategory(initialCat);
  }

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [refreshNonce, setRefreshNonce] = useState(0);

  const [listData, setListData] = useState<AdminDestinationListResponse | null>(
    null
  );
  const [categories, setCategories] = useState<DestinationCategoryCount[]>([]);
  const [resolvedKey, setResolvedKey] = useState("");
  const [error, setError] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Destination | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
      setPage(1);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const activeKey = `${isLoaded}|${Boolean(isSignedIn)}|${debouncedSearch}|${selectedCategory}|${page}|${refreshNonce}`;
  const isLoading =
    !isLoaded || (Boolean(isSignedIn) && resolvedKey !== activeKey);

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
        setCategories(res.categories);
      } catch (err) {
        if (isAbortError(err)) return;
      }
    }

    void loadCategories();
    return () => controller.abort();
  }, [isLoaded, isSignedIn, getToken, refreshNonce]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const controller = new AbortController();

    async function loadDestinations() {
      try {
        const data = await fetchWithClerkTokenRefresh(
          getToken,
          (token) =>
            getAdminDestinations({
              search: debouncedSearch,
              category: selectedCategory,
              page,
              pageSize: PAGE_SIZE,
              token,
              signal: controller.signal,
            }),
          controller.signal
        );
        if (controller.signal.aborted) return;

        setListData(data);
        setError(null);
        setResolvedKey(activeKey);
      } catch (err) {
        if (isAbortError(err)) return;
        setError(
          err instanceof Error
            ? err.message
            : "Unable to load destinations."
        );
        setResolvedKey(activeKey);
      }
    }

    void loadDestinations();
    return () => controller.abort();
  }, [
    isLoaded,
    isSignedIn,
    getToken,
    debouncedSearch,
    selectedCategory,
    page,
    activeKey,
  ]);

  const confirmDelete = async () => {
    if (!deleteTarget || isDeleting) return;
    setIsDeleting(true);
    setDeleteError(null);

    try {
      const token = await getToken();
      await deleteAdminDestination(deleteTarget.id, { token });
      const deletedName = deleteTarget.name;
      setDeleteTarget(null);
      setStatusBanner(`"${deletedName}" was deleted safely.`);
      setRefreshNonce((n) => n + 1);
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete destination."
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const items = listData?.items ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-3xl text-[#14291c]">Destinations</h2>
          <p className="mt-1 text-sm text-gray-500">
            {listData
              ? `${listData.total} destination${listData.total === 1 ? "" : "s"} in catalogue`
              : "Manage Kerala Explorer destinations"}
          </p>
        </div>

        <Link
          href="/admin/destinations/new"
          className="inline-flex items-center justify-center gap-2 rounded-full bg-[#14291c] px-6 py-3 text-xs font-semibold uppercase tracking-[1.5px] text-white transition-colors hover:bg-[#A27C45]"
        >
          <PlusCircle className="h-4 w-4" />
          Add Destination
        </Link>
      </div>

      {statusBanner && (
        <div className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm text-emerald-900">
          <span>{statusBanner}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-xs font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Category Filter */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#e5e2d8] bg-white p-4 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name, slug, district, or category..."
            aria-label="Search destinations"
            className="w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 py-2.5 pl-10 pr-4 text-sm text-[#14291c] outline-none transition-colors focus:border-[#A27C45] focus:bg-white"
          />
        </div>

        <select
          value={selectedCategory}
          onChange={(e) => {
            setSelectedCategory(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by category"
          className="rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-4 py-2.5 text-sm text-[#14291c] outline-none focus:border-[#A27C45]"
        >
          <option value="All">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.category} value={cat.category}>
              {cat.category} ({cat.count})
            </option>
          ))}
        </select>
      </div>

      {/* Main Content */}
      {isLoading ? (
        <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-[#e5e2d8] bg-white py-20">
          <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#14291c]/20 border-t-[#14291c]" />
          <p className="text-xs font-medium uppercase tracking-[2px] text-[#A27C45]">
            Loading Destinations...
          </p>
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-[#e5e2d8] bg-white p-12 text-center">
          <h3 className="font-serif text-2xl text-[#14291c]">
            Unable to Load Destinations
          </h3>
          <p className="mt-3 text-sm text-gray-600">{error}</p>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setRefreshNonce((n) => n + 1);
            }}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#14291c] px-6 py-2.5 text-xs font-semibold uppercase tracking-[1.5px] text-white hover:bg-[#A27C45]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#e5e2d8] bg-white p-14 text-center">
          <h3 className="font-serif text-2xl text-[#14291c]">
            No destinations found
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Adjust your search keyword or category filter, or add a new
            destination.
          </p>
          {(debouncedSearch || selectedCategory !== "All") && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setDebouncedSearch("");
                setSelectedCategory("All");
                setPage(1);
              }}
              className="mt-6 rounded-full border border-[#14291c]/25 px-6 py-2.5 text-xs font-semibold text-[#14291c] hover:border-[#A27C45] hover:text-[#A27C45]"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table (wrapped with overflow-x-auto to prevent clipped actions on medium laptops/tablets) */}
          <div className="hidden overflow-x-auto rounded-2xl border border-[#e5e2d8] bg-white lg:block">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-[#e5e2d8] bg-[#F8F7F2] text-[11px] font-semibold uppercase tracking-[1.5px] text-[#A27C45]">
                <tr>
                  <th className="px-5 py-4">Destination</th>
                  <th className="px-4 py-4">District</th>
                  <th className="px-4 py-4">Category</th>
                  <th className="px-4 py-4">Slug</th>
                  <th className="px-4 py-4">Updated</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efece4]">
                {items.map((dest) => {
                  const imgSrc = resolveDestinationImageSrc(dest.image);
                  return (
                    <tr
                      key={dest.id}
                      className="transition-colors hover:bg-[#F8F7F2]/60"
                    >
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3.5">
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
                          <span className="font-serif text-base text-[#14291c]">
                            {dest.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-gray-600">
                        {dest.district || "—"}
                      </td>
                      <td className="px-4 py-4">
                        <span className="inline-block rounded-full bg-[#F8F7F2] px-3 py-1 text-xs font-medium text-[#14291c]">
                          {dest.category || "Uncategorised"}
                        </span>
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-gray-500">
                        {dest.slug}
                      </td>
                      <td className="px-4 py-4 text-xs text-gray-500">
                        {formatAdminDate(dest.updatedAt)}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            href={`/destination/${dest.slug}`}
                            title="View destination page"
                            aria-label={`View ${dest.name}`}
                            className="rounded-lg border border-[#e5e2d8] p-2 text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Link>
                          <Link
                            href={`/admin/destinations/${dest.id}/edit`}
                            title="Edit destination"
                            aria-label={`Edit ${dest.name}`}
                            className="rounded-lg border border-[#e5e2d8] p-2 text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
                          >
                            <Pencil className="h-4 w-4" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => {
                              setDeleteError(null);
                              setDeleteTarget(dest);
                            }}
                            title="Delete destination"
                            aria-label={`Delete ${dest.name}`}
                            className="rounded-lg border border-red-200 p-2 text-red-700 transition-colors hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile & Tablet Card Layout */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:hidden">
            {items.map((dest) => {
              const imgSrc = resolveDestinationImageSrc(dest.image);
              return (
                <div
                  key={dest.id}
                  className="rounded-2xl border border-[#e5e2d8] bg-white p-4"
                >
                  <div className="flex gap-3.5">
                    <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-[#F8F7F2]">
                      <Image
                        src={imgSrc}
                        alt={dest.name}
                        fill
                        unoptimized={imgSrc.startsWith("http")}
                        sizes="96px"
                        className="object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-[#F8F7F2] px-2.5 py-0.5 text-[11px] font-medium text-[#A27C45]">
                        {dest.category || "Uncategorised"}
                      </span>
                      <h3 className="mt-1 truncate font-serif text-lg text-[#14291c]">
                        {dest.name}
                      </h3>
                      <p className="truncate font-mono text-xs text-gray-500">
                        /{dest.slug}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        District: {dest.district || "—"} · Updated{" "}
                        {formatAdminDate(dest.updatedAt)}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-end gap-2 border-t border-[#efece4] pt-3">
                    <Link
                      href={`/destination/${dest.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e2d8] px-3 py-1.5 text-xs font-medium text-[#14291c]"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      View
                    </Link>
                    <Link
                      href={`/admin/destinations/${dest.id}/edit`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#e5e2d8] px-3 py-1.5 text-xs font-medium text-[#14291c]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Edit
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError(null);
                        setDeleteTarget(dest);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {listData && listData.totalPages > 1 && (
            <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#e5e2d8] bg-white px-4 py-3.5 sm:flex-row sm:px-5">
              <p className="text-xs text-gray-500">
                Page {listData.page} of {listData.totalPages} ({listData.total}{" "}
                total)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={listData.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#e5e2d8] px-3 py-1.5 text-xs font-medium text-[#14291c] disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={listData.page >= listData.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(listData.totalPages, p + 1))
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#e5e2d8] px-3 py-1.5 text-xs font-medium text-[#14291c] disabled:opacity-40"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#e5e2d8] bg-white p-7 shadow-2xl">
            <div className="flex items-center gap-3 text-red-700">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h3 id="delete-modal-title" className="font-serif text-xl">
                Confirm Destination Deletion
              </h3>
            </div>

            <p className="mt-4 text-sm leading-6 text-gray-600">
              Are you sure you want to permanently delete{" "}
              <strong className="text-[#14291c]">{deleteTarget.name}</strong> (
              <span className="font-mono text-xs">{deleteTarget.slug}</span>)?
              Associated image files will not be deleted from storage.
            </p>

            {deleteError && (
              <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-5 text-red-800">
                {deleteError}
              </div>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteError(null);
                }}
                className="rounded-full border border-[#e5e2d8] px-5 py-2.5 text-xs font-semibold text-[#14291c] hover:border-[#A27C45] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => void confirmDelete()}
                className="rounded-full bg-red-700 px-6 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-red-800 disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Delete Destination"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminDestinationsPage() {
  return (
    <Suspense
      fallback={
        <div className="py-20 text-center text-sm text-gray-500">
          Loading destination manager...
        </div>
      }
    >
      <AdminDestinationsContent />
    </Suspense>
  );
}
