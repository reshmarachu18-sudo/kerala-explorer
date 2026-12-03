"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ShieldAlert,
} from "lucide-react";

import { formatIstDateTime } from "@/lib/api/adminUsers";

export function AdminStatCard({
  label,
  value,
  subtitle,
  icon,
}: {
  label: string;
  value: string | number;
  subtitle: string;
  icon: ReactNode;
}) {
  return (
    <div className="flex h-full flex-col justify-between rounded-2xl border border-[#e5e2d8] bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="text-[11px] font-semibold uppercase tracking-[2px] text-[#A27C45]">
          {label}
        </span>
        <span className="shrink-0 rounded-xl bg-[#F8F7F2] p-2.5 text-[#14291c]">
          {icon}
        </span>
      </div>
      <div className="mt-4">
        <p className="font-serif text-3xl text-[#14291c] sm:text-4xl">{value}</p>
        <p className="mt-2 text-xs leading-relaxed text-gray-500">{subtitle}</p>
      </div>
    </div>
  );
}

export function AdminErrorState({
  status,
  title,
  message,
  onRetry,
  backHref,
  backLabel = "Back to Users",
}: {
  status: number;
  title: string;
  message: string;
  onRetry?: () => void;
  backHref?: string;
  backLabel?: string;
}) {
  const isAuthDenied = status === 401 || status === 403;

  return (
    <div className="mx-auto max-w-xl rounded-2xl border border-[#e5e2d8] bg-white p-8 text-center sm:p-10">
      <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F8F7F2] text-[#A27C45]">
        {isAuthDenied ? (
          <ShieldAlert className="h-6 w-6" />
        ) : (
          <AlertTriangle className="h-6 w-6" />
        )}
      </div>
      {status > 0 && (
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-[2.5px] text-[#A27C45]">
          HTTP {status}
        </p>
      )}
      <h2 className="mt-2 font-serif text-2xl text-[#14291c]">{title}</h2>
      <p className="mt-3 text-sm leading-6 text-gray-600">{message}</p>

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {onRetry && status !== 403 && status !== 404 && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-2 rounded-full bg-[#14291c] px-6 py-2.5 text-xs font-semibold uppercase tracking-[1.5px] text-white transition-colors hover:bg-[#A27C45]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        )}
        {backHref && (
          <Link
            href={backHref}
            className="inline-flex items-center gap-2 rounded-full border border-[#14291c]/20 px-6 py-2.5 text-xs font-semibold uppercase tracking-[1.5px] text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            {backLabel}
          </Link>
        )}
        {status === 401 && (
          <Link
            href="/sign-in?redirect_url=%2Fadmin"
            className="inline-flex items-center gap-2 rounded-full border border-[#14291c]/20 px-6 py-2.5 text-xs font-semibold uppercase tracking-[1.5px] text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
          >
            Sign In
          </Link>
        )}
      </div>
    </div>
  );
}

export function AdminTableSkeleton({
  rows = 5,
  label = "Loading records...",
}: {
  rows?: number;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={label}
      className="rounded-2xl border border-[#e5e2d8] bg-white p-5 sm:p-6"
    >
      <div className="mb-4 flex items-center justify-between border-b border-[#e5e2d8] pb-3">
        <div className="h-4 w-40 rounded bg-[#e5e2d8]/70 motion-safe:animate-pulse" />
        <div className="h-4 w-24 rounded bg-[#e5e2d8]/70 motion-safe:animate-pulse" />
      </div>
      <div className="space-y-3">
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="grid grid-cols-1 gap-2 rounded-xl border border-[#e5e2d8]/60 bg-[#F8F7F2]/50 p-3.5 sm:grid-cols-4"
          >
            <div className="h-4 w-3/4 rounded bg-[#e5e2d8]/80 motion-safe:animate-pulse" />
            <div className="h-4 w-2/3 rounded bg-[#e5e2d8]/70 motion-safe:animate-pulse" />
            <div className="h-4 w-1/2 rounded bg-[#e5e2d8]/60 motion-safe:animate-pulse" />
            <div className="h-4 w-1/3 rounded bg-[#e5e2d8]/70 motion-safe:animate-pulse" />
          </div>
        ))}
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function AdminPagination({
  page,
  totalPages,
  total,
  itemLabel = "records",
  onPageChange,
}: {
  page: number;
  totalPages: number;
  total: number;
  itemLabel?: string;
  onPageChange: (nextPage: number) => void;
}) {
  const safeTotalPages = Math.max(1, totalPages);

  return (
    <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-[#e5e2d8] bg-white px-5 py-3.5 text-xs text-gray-600 sm:flex-row">
      <p>
        Page <span className="font-semibold text-[#14291c]">{page}</span> of{" "}
        <span className="font-semibold text-[#14291c]">{safeTotalPages}</span> ·{" "}
        <span className="font-semibold text-[#14291c]">{total}</span> {itemLabel}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page <= 1}
          className="inline-flex items-center gap-1 rounded-full border border-[#e5e2d8] px-4 py-1.5 font-medium text-[#14291c] transition-colors hover:border-[#A27C45] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          Previous
        </button>
        <button
          type="button"
          onClick={() => onPageChange(Math.min(safeTotalPages, page + 1))}
          disabled={page >= safeTotalPages}
          className="inline-flex items-center gap-1 rounded-full border border-[#e5e2d8] px-4 py-1.5 font-medium text-[#14291c] transition-colors hover:border-[#A27C45] disabled:cursor-not-allowed disabled:opacity-40"
        >
          Next
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function MetadataBadge({
  value,
  fallback = "Unknown",
}: {
  value: string | null | undefined;
  fallback?: string;
}) {
  const trimmed = value?.trim();
  const isMissing = !trimmed || trimmed.toLowerCase() === "unknown";
  return (
    <span
      className={`inline-flex max-w-full items-center truncate rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
        isMissing
          ? "border border-[#e5e2d8] bg-[#F8F7F2] text-gray-500"
          : "border border-[#14291c]/15 bg-[#F8F7F2] text-[#14291c]"
      }`}
    >
      {trimmed || fallback}
    </span>
  );
}

export function LogoutTimestamp({ logoutAt }: { logoutAt: string | null | undefined }) {
  if (!logoutAt) {
    return (
      <span className="text-xs font-medium text-gray-500">Not recorded</span>
    );
  }
  return (
    <span className="text-xs text-gray-700">
      {formatIstDateTime(logoutAt, "Not recorded")}
    </span>
  );
}
