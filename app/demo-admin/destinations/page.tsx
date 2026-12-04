"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Eye,
  Pencil,
  PlusCircle,
  Search,
  Trash2,
} from "lucide-react";

import { AdminPagination } from "@/component/admin/AdminUsersShared";
import { useDemoAdmin } from "@/component/demo-admin/DemoAdminContext";
import DemoDestinationPreviewModal from "@/component/demo-admin/DemoDestinationPreviewModal";
import { formatIstDateTime } from "@/lib/api/adminUsers";
import {
  resolveDestinationImageSrc,
  type Destination,
} from "@/lib/api/destinations";

const PAGE_SIZE = 6;

function DemoDestinationsContent() {
  const searchParams = useSearchParams();
  const initialCat = (searchParams.get("category") || "").trim() || "All";

  const { destinations, categories, deleteDestination } = useDemoAdmin();

  const [prevInitialCat, setPrevInitialCat] = useState(initialCat);
  const [selectedCategory, setSelectedCategory] = useState(initialCat);
  if (prevInitialCat !== initialCat) {
    setPrevInitialCat(initialCat);
    setSelectedCategory(initialCat);
  }

  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [previewTarget, setPreviewTarget] = useState<Destination | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Destination | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const query = searchInput.trim().toLowerCase();
    return destinations.filter((dest) => {
      const catMatch =
        selectedCategory === "All" ||
        (dest.category || "").toLowerCase() === selectedCategory.toLowerCase();
      if (!catMatch) return false;
      if (!query) return true;
      return (
        dest.name.toLowerCase().includes(query) ||
        (dest.district || "").toLowerCase().includes(query) ||
        dest.slug.toLowerCase().includes(query) ||
        (dest.category || "").toLowerCase().includes(query)
      );
    });
  }, [destinations, selectedCategory, searchInput]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, safePage]);

  const confirmDelete = () => {
    if (!deleteTarget) return;
    const removedName = deleteTarget.name;
    deleteDestination(deleteTarget.id);
    setDeleteTarget(null);
    setStatusBanner(
      `Removed "${removedName}" from temporary demo catalogue. Refresh or click Reset Demo to restore.`
    );
  };

  return (
    <div className="w-full space-y-6">
      {/* Open Heading Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-serif text-[28px] leading-tight text-[#14291c] sm:text-[32px]">
            Sample Destinations
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600 sm:text-base">
            Search, filter, preview, add, edit, or temporarily delete sample
            Kerala destinations.
          </p>
        </div>

        <Link
          href="/demo-admin/destinations/new"
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#14291c] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A27C45]"
        >
          <PlusCircle className="h-4 w-4" />
          Add Destination
        </Link>
      </div>

      {statusBanner && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-sm font-medium text-amber-950"
        >
          <span>{statusBanner}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="shrink-0 font-semibold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Category Filters */}
      <div className="space-y-4 rounded-2xl border border-[#e5e2d8] bg-white p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search sample destinations by name, district, or slug..."
              aria-label="Search sample destinations"
              className="w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 py-2.5 pl-10 pr-4 text-sm text-[#14291c] outline-none transition-colors focus:border-[#A27C45] focus:bg-white"
            />
          </div>

          <span className="text-sm font-medium text-gray-500">
            Showing {filtered.length} of {destinations.length} destinations
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("All");
              setPage(1);
            }}
            className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
              selectedCategory === "All"
                ? "bg-[#14291c] text-white"
                : "border border-[#e5e2d8] bg-[#F8F7F2] text-[#14291c] hover:border-[#A27C45]"
            }`}
          >
            All ({destinations.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.category}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.category);
                setPage(1);
              }}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                selectedCategory.toLowerCase() === cat.category.toLowerCase()
                  ? "bg-[#14291c] text-white"
                  : "border border-[#e5e2d8] bg-[#F8F7F2] text-[#14291c] hover:border-[#A27C45]"
              }`}
            >
              {cat.category} ({cat.count})
            </button>
          ))}
        </div>
      </div>

      {/* Table / Empty State */}
      {paginated.length === 0 ? (
        <div className="rounded-2xl border border-[#e5e2d8] bg-white p-10 text-center">
          <p className="font-serif text-[22px] text-[#14291c]">
            No Matching Sample Destinations
          </p>
          <p className="mt-2 text-sm text-gray-500">
            Adjust your search filter, add a new destination, or reset demo data.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-[#e5e2d8] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#e5e2d8] bg-[#F8F7F2] text-xs font-semibold text-gray-600">
                <tr>
                  <th className="px-6 py-4">Destination</th>
                  <th className="px-6 py-4">District</th>
                  <th className="px-6 py-4">Category</th>
                  <th className="px-6 py-4">Last Updated</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efece4]">
                {paginated.map((dest) => {
                  const imgSrc = resolveDestinationImageSrc(dest.image);
                  return (
                    <tr
                      key={dest.id}
                      className="transition-colors hover:bg-[#F8F7F2]/50"
                    >
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-4">
                          <div className="relative h-14 w-20 shrink-0 overflow-hidden rounded-xl bg-[#F8F7F2]">
                            <Image
                              src={imgSrc}
                              alt={dest.name}
                              fill
                              unoptimized={imgSrc.startsWith("http")}
                              sizes="80px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-serif text-base text-[#14291c]">
                              {dest.name}
                            </p>
                            <p className="truncate font-mono text-xs text-gray-500">
                              /{dest.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700">
                        {dest.district || "—"}
                      </td>
                      <td className="px-6 py-4">
                        <span className="inline-flex rounded-full border border-[#e5e2d8] bg-[#F8F7F2] px-3 py-1 text-xs font-medium text-[#14291c]">
                          {dest.category || "Uncategorised"}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-600">
                        {formatIstDateTime(dest.updatedAt, "Session Edit")}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewTarget(dest)}
                            aria-label={`Preview ${dest.name}`}
                            title="Preview destination"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5e2d8] px-3 py-2 text-xs font-medium text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Preview</span>
                          </button>

                          <Link
                            href={`/demo-admin/destinations/${dest.id}/edit`}
                            aria-label={`Edit ${dest.name}`}
                            title="Edit destination"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5e2d8] px-3 py-2 text-xs font-medium text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Edit</span>
                          </Link>

                          <button
                            type="button"
                            onClick={() => setDeleteTarget(dest)}
                            aria-label={`Delete ${dest.name}`}
                            title="Delete sample destination"
                            className="inline-flex items-center gap-1 rounded-xl border border-[#e5e2d8] px-3 py-2 text-xs font-medium text-red-700 transition-colors hover:border-red-300 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <AdminPagination
        page={safePage}
        totalPages={totalPages}
        total={filtered.length}
        itemLabel="sample destinations"
        onPageChange={setPage}
      />

      {previewTarget && (
        <DemoDestinationPreviewModal
          destination={previewTarget}
          onClose={() => setPreviewTarget(null)}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="demo-delete-title"
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#e5e2d8] bg-white p-6 shadow-2xl sm:p-7">
            <div className="flex items-start gap-3">
              <span className="rounded-full bg-red-50 p-2.5 text-red-700">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h3
                  id="demo-delete-title"
                  className="font-serif text-[20px] text-[#14291c]"
                >
                  Delete Sample Destination?
                </h3>
                <p className="mt-2 text-sm leading-6 text-gray-600">
                  Remove <strong>{deleteTarget.name}</strong> from your
                  temporary demo workspace? Production records are untouched,
                  and refreshing or clicking <strong>Reset Demo</strong>{" "}
                  restores all sample entries.
                </p>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-full border border-[#e5e2d8] px-5 py-2 text-sm font-medium text-[#14291c] hover:border-[#A27C45]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-full bg-red-700 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-red-800"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function DemoAdminDestinationsPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full rounded-2xl border border-[#e5e2d8] bg-white p-8 text-center text-sm text-gray-500">
          Loading sample catalogue...
        </div>
      }
    >
      <DemoDestinationsContent />
    </Suspense>
  );
}
