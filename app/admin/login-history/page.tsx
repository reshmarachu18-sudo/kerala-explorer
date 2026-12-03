"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Calendar,
  FilterX,
  Search,
} from "lucide-react";

import {
  AdminErrorState,
  AdminPagination,
  AdminTableSkeleton,
  LogoutTimestamp,
  MetadataBadge,
} from "@/component/admin/AdminUsersShared";
import {
  describeAdminApiError,
  formatIstDateTime,
  formatUserDisplayName,
  formatUserEmail,
  getAdminLoginHistory,
  isAbortError,
  type AdminLoginHistoryResponse,
  type AdminLoginHistorySortBy,
  type SortOrder,
} from "@/lib/api/adminUsers";
import { fetchWithClerkTokenRefresh } from "@/lib/api/destinations";

const PAGE_SIZE = 20;

const DEVICE_OPTIONS = ["All", "Desktop", "Mobile", "Tablet", "Bot", "Unknown"];

const SORT_OPTIONS: Array<{ value: AdminLoginHistorySortBy; label: string }> = [
  { value: "login_at", label: "Login Time" },
  { value: "last_active_at", label: "Last Activity" },
  { value: "logout_at", label: "Confirmed Logout" },
  { value: "user_name", label: "User Name" },
];

function GlobalLoginHistoryContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isLoaded, isSignedIn, getToken } = useAuth();

  const rawUserIdParam = searchParams.get("userId")?.trim() || "";
  const parsedUserId =
    rawUserIdParam && /^\d+$/.test(rawUserIdParam) && Number(rawUserIdParam) > 0
      ? Number(rawUserIdParam)
      : undefined;

  const [searchInput, setSearchInput] = useState("");
  const [browserInput, setBrowserInput] = useState("");
  const [osInput, setOsInput] = useState("");

  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [debouncedBrowser, setDebouncedBrowser] = useState("");
  const [debouncedOs, setDebouncedOs] = useState("");

  const [deviceType, setDeviceType] = useState("All");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<AdminLoginHistorySortBy>("login_at");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [refreshNonce, setRefreshNonce] = useState(0);

  const [historyData, setHistoryData] =
    useState<AdminLoginHistoryResponse | null>(null);
  const [error, setError] = useState<{
    status: number;
    title: string;
    message: string;
  } | null>(null);
  const [resolvedKey, setResolvedKey] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const nextSearch = searchInput.trim();
      const nextBrowser = browserInput.trim();
      const nextOs = osInput.trim();
      setDebouncedSearch((prev) => {
        if (prev !== nextSearch) setPage(1);
        return nextSearch;
      });
      setDebouncedBrowser((prev) => {
        if (prev !== nextBrowser) setPage(1);
        return nextBrowser;
      });
      setDebouncedOs((prev) => {
        if (prev !== nextOs) setPage(1);
        return nextOs;
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput, browserInput, osInput]);

  const activeKey = `${isLoaded}|${Boolean(isSignedIn)}|${parsedUserId ?? ""}|${debouncedSearch}|${deviceType}|${debouncedBrowser}|${debouncedOs}|${startDate}|${endDate}|${page}|${sortBy}|${sortOrder}|${refreshNonce}`;
  const isLoading =
    !isLoaded || (Boolean(isSignedIn) && resolvedKey !== activeKey);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const controller = new AbortController();

    async function loadGlobalHistory() {
      try {
        const result = await fetchWithClerkTokenRefresh(
          getToken,
          (token) =>
            getAdminLoginHistory({
              userId: parsedUserId,
              search: debouncedSearch || undefined,
              deviceType: deviceType !== "All" ? deviceType : undefined,
              browser: debouncedBrowser || undefined,
              operatingSystem: debouncedOs || undefined,
              startDate: startDate || undefined,
              endDate: endDate || undefined,
              page,
              pageSize: PAGE_SIZE,
              sortBy,
              sortOrder,
              token,
              signal: controller.signal,
            }),
          controller.signal
        );
        if (controller.signal.aborted) return;
        setHistoryData(result);
        setError(null);
        setResolvedKey(activeKey);
      } catch (err) {
        if (isAbortError(err)) return;
        setError(
          describeAdminApiError(
            err,
            "Unable to load global login history records."
          )
        );
        setResolvedKey(activeKey);
      }
    }

    void loadGlobalHistory();
    return () => controller.abort();
  }, [
    isLoaded,
    isSignedIn,
    getToken,
    parsedUserId,
    debouncedSearch,
    deviceType,
    debouncedBrowser,
    debouncedOs,
    startDate,
    endDate,
    page,
    sortBy,
    sortOrder,
    activeKey,
  ]);

  const hasActiveFilters = Boolean(
    parsedUserId ||
      searchInput.trim() ||
      deviceType !== "All" ||
      browserInput.trim() ||
      osInput.trim() ||
      startDate ||
      endDate
  );

  const clearAllFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setBrowserInput("");
    setDebouncedBrowser("");
    setOsInput("");
    setDebouncedOs("");
    setDeviceType("All");
    setStartDate("");
    setEndDate("");
    setPage(1);
    if (parsedUserId) {
      router.replace("/admin/login-history");
    }
  };

  const handleSortToggle = (column: AdminLoginHistorySortBy) => {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(column);
      setSortOrder(column === "user_name" ? "asc" : "desc");
    }
    setPage(1);
  };

  const renderSortIcon = (column: AdminLoginHistorySortBy) => {
    if (sortBy !== column) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-gray-400" />;
    }
    return sortOrder === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-[#A27C45]" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-[#A27C45]" />
    );
  };

  const items = historyData?.items ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[3px] text-[#A27C45]">
            Session Audit · Reporting Timezone: IST
          </p>
          <h2 className="mt-1.5 font-serif text-3xl text-[#14291c]">
            Global Login History
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-gray-600">
            Inspect verified authentication sessions across Kerala Explorer users
            with IST timestamps, device breakdowns, and confirmed termination
            records.
          </p>
        </div>

        <Link
          href="/admin/users"
          className="inline-flex shrink-0 items-center justify-center rounded-full border border-[#14291c]/20 px-5 py-2.5 text-xs font-semibold text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
        >
          Back to Users
        </Link>
      </div>

      {/* Filters Panel */}
      <div className="space-y-4 rounded-2xl border border-[#e5e2d8] bg-white p-5">
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <label
              htmlFor="login-history-search"
              className="block text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500"
            >
              User Search
            </label>
            <div className="relative mt-1.5">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                id="login-history-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by user name or email..."
                className="w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 py-2 pl-10 pr-3 text-xs text-[#14291c] outline-none focus:border-[#A27C45] focus:bg-white"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="login-history-start"
              className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500"
            >
              <Calendar className="h-3.5 w-3.5 text-[#A27C45]" />
              Start Date (IST)
            </label>
            <input
              id="login-history-start"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setPage(1);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3 py-2 text-xs text-[#14291c] outline-none focus:border-[#A27C45] focus:bg-white"
            />
          </div>

          <div>
            <label
              htmlFor="login-history-end"
              className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500"
            >
              <Calendar className="h-3.5 w-3.5 text-[#A27C45]" />
              End Date (IST)
            </label>
            <input
              id="login-history-end"
              type="date"
              value={endDate}
              onChange={(e) => {
                setEndDate(e.target.value);
                setPage(1);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3 py-2 text-xs text-[#14291c] outline-none focus:border-[#A27C45] focus:bg-white"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label
              htmlFor="login-history-device"
              className="block text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500"
            >
              Device Type
            </label>
            <select
              id="login-history-device"
              value={deviceType}
              onChange={(e) => {
                setDeviceType(e.target.value);
                setPage(1);
              }}
              className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3 py-2 text-xs text-[#14291c] outline-none focus:border-[#A27C45] focus:bg-white"
            >
              {DEVICE_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option === "All" ? "All Devices" : option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="login-history-browser"
              className="block text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500"
            >
              Browser
            </label>
            <input
              id="login-history-browser"
              type="text"
              list="browser-filter-options"
              value={browserInput}
              onChange={(e) => setBrowserInput(e.target.value)}
              placeholder="e.g. Chrome, Safari, Unknown"
              className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3 py-2 text-xs text-[#14291c] outline-none focus:border-[#A27C45] focus:bg-white"
            />
            <datalist id="browser-filter-options">
              <option value="Chrome" />
              <option value="Edge" />
              <option value="Safari" />
              <option value="Firefox" />
              <option value="Unknown" />
            </datalist>
          </div>

          <div>
            <label
              htmlFor="login-history-os"
              className="block text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500"
            >
              Operating System
            </label>
            <input
              id="login-history-os"
              type="text"
              list="os-filter-options"
              value={osInput}
              onChange={(e) => setOsInput(e.target.value)}
              placeholder="e.g. Windows, Android, Unknown"
              className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3 py-2 text-xs text-[#14291c] outline-none focus:border-[#A27C45] focus:bg-white"
            />
            <datalist id="os-filter-options">
              <option value="Windows" />
              <option value="macOS" />
              <option value="Linux" />
              <option value="Android" />
              <option value="iOS" />
              <option value="Unknown" />
            </datalist>
          </div>

          <div className="flex flex-col justify-end gap-2">
            <div className="flex items-center gap-2">
              <select
                aria-label="Sort login history by"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as AdminLoginHistorySortBy);
                  setPage(1);
                }}
                className="w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3 py-2 text-xs text-[#14291c] outline-none focus:border-[#A27C45]"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Sort: {opt.label}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => {
                  setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
                  setPage(1);
                }}
                aria-label={`Sort order: ${sortOrder === "asc" ? "Ascending" : "Descending"}`}
                className="shrink-0 rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 p-2 text-[#14291c] hover:border-[#A27C45]"
              >
                {sortOrder === "asc" ? (
                  <ArrowUp className="h-4 w-4 text-[#A27C45]" />
                ) : (
                  <ArrowDown className="h-4 w-4 text-[#A27C45]" />
                )}
              </button>
            </div>
          </div>
        </div>

        {(hasActiveFilters || parsedUserId) && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e2d8] pt-3 text-xs">
            <p className="text-gray-600">
              {parsedUserId
                ? `Filtered to User #${parsedUserId}`
                : "Active filters applied"}
            </p>
            <button
              type="button"
              onClick={clearAllFilters}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#14291c]/20 px-4 py-1.5 font-semibold text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
            >
              <FilterX className="h-3.5 w-3.5" />
              Clear Filters
            </button>
          </div>
        )}
      </div>

      {/* Results */}
      {isLoading ? (
        <AdminTableSkeleton rows={6} label="Loading global login history..." />
      ) : error ? (
        <AdminErrorState
          status={error.status}
          title={error.title}
          message={error.message}
          onRetry={() => setRefreshNonce((n) => n + 1)}
        />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#e5e2d8] bg-white p-10 text-center">
          <h3 className="font-serif text-2xl text-[#14291c]">
            No Login Records Found
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
            {hasActiveFilters
              ? "No recorded login sessions matched the selected search or metadata filters."
              : "No authentication sessions have been recorded in the database yet."}
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearAllFilters}
              className="mt-5 rounded-full bg-[#14291c] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A27C45]"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile / Tablet Cards */}
          <div className="space-y-3 lg:hidden">
            {items.map((entry) => (
              <article
                key={entry.id}
                className="rounded-2xl border border-[#e5e2d8] bg-white p-5 text-xs"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/admin/users/${entry.userId}`}
                      className="block truncate font-serif text-lg text-[#14291c] hover:text-[#A27C45]"
                    >
                      {formatUserDisplayName(entry.userName)}
                    </Link>
                    <p className="mt-0.5 truncate text-gray-500">
                      {formatUserEmail(entry.userEmail)}
                    </p>
                  </div>
                  <MetadataBadge value={entry.loginMethod} />
                </div>

                <dl className="mt-3 grid grid-cols-1 gap-2.5 border-t border-[#e5e2d8] pt-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-[10px] font-semibold uppercase tracking-[1.5px] text-gray-400">
                      Login Date &amp; Time
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#14291c]">
                      {formatIstDateTime(entry.loginAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-semibold uppercase tracking-[1.5px] text-gray-400">
                      Last Activity
                    </dt>
                    <dd className="mt-0.5 text-gray-700">
                      {formatIstDateTime(entry.lastActiveAt)}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[10px] font-semibold uppercase tracking-[1.5px] text-gray-400">
                      Confirmed Logout / Termination
                    </dt>
                    <dd className="mt-0.5">
                      <LogoutTimestamp logoutAt={entry.logoutAt} />
                    </dd>
                  </div>
                </dl>

                <div className="mt-3 flex flex-wrap gap-1.5">
                  <MetadataBadge value={entry.deviceType} />
                  <MetadataBadge value={entry.browser} />
                  <MetadataBadge value={entry.operatingSystem} />
                </div>
              </article>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-[#e5e2d8] bg-white lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-xs">
                <thead className="border-b border-[#e5e2d8] bg-[#F8F7F2] text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500">
                  <tr>
                    <th className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSortToggle("user_name")}
                        className="inline-flex items-center gap-1.5 hover:text-[#14291c]"
                      >
                        User
                        {renderSortIcon("user_name")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSortToggle("login_at")}
                        className="inline-flex items-center gap-1.5 hover:text-[#14291c]"
                      >
                        Login (IST)
                        {renderSortIcon("login_at")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSortToggle("last_active_at")}
                        className="inline-flex items-center gap-1.5 hover:text-[#14291c]"
                      >
                        Last Activity (IST)
                        {renderSortIcon("last_active_at")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSortToggle("logout_at")}
                        className="inline-flex items-center gap-1.5 hover:text-[#14291c]"
                      >
                        Confirmed Logout
                        {renderSortIcon("logout_at")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5">Method</th>
                    <th className="px-4 py-3.5">Device</th>
                    <th className="px-4 py-3.5">Browser</th>
                    <th className="px-5 py-3.5">OS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5e2d8]">
                  {items.map((entry) => (
                    <tr
                      key={entry.id}
                      className="transition-colors hover:bg-[#F8F7F2]/60"
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/admin/users/${entry.userId}`}
                          className="font-medium text-[#14291c] hover:text-[#A27C45]"
                        >
                          {formatUserDisplayName(entry.userName)}
                        </Link>
                        <p className="mt-0.5 text-[11px] text-gray-500">
                          {formatUserEmail(entry.userEmail)}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-gray-800">
                        {formatIstDateTime(entry.loginAt)}
                      </td>
                      <td className="px-4 py-3.5 text-gray-700">
                        {formatIstDateTime(entry.lastActiveAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <LogoutTimestamp logoutAt={entry.logoutAt} />
                      </td>
                      <td className="px-4 py-3.5">
                        <MetadataBadge value={entry.loginMethod} />
                      </td>
                      <td className="px-4 py-3.5">
                        <MetadataBadge value={entry.deviceType} />
                      </td>
                      <td className="px-4 py-3.5">
                        <MetadataBadge value={entry.browser} />
                      </td>
                      <td className="px-5 py-3.5">
                        <MetadataBadge value={entry.operatingSystem} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {historyData && (
            <AdminPagination
              page={historyData.page}
              totalPages={historyData.totalPages}
              total={historyData.total}
              itemLabel="sessions"
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </div>
  );
}

export default function AdminGlobalLoginHistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl">
          <AdminTableSkeleton rows={6} label="Loading login history..." />
        </div>
      }
    >
      <GlobalLoginHistoryContent />
    </Suspense>
  );
}
