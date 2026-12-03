"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@clerk/nextjs";
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Eye,
  KeyRound,
  Search,
  UserPlus,
  Users,
} from "lucide-react";

import {
  AdminErrorState,
  AdminPagination,
  AdminStatCard,
  AdminTableSkeleton,
  MetadataBadge,
} from "@/component/admin/AdminUsersShared";
import {
  describeAdminApiError,
  formatIstDate,
  formatIstDateTime,
  formatUserDisplayName,
  formatUserEmail,
  getAdminUsers,
  getAdminUserStats,
  isAbortError,
  type AdminUserListResponse,
  type AdminUsersSortBy,
  type AdminUserStatsResponse,
  type SortOrder,
} from "@/lib/api/adminUsers";
import { fetchWithClerkTokenRefresh } from "@/lib/api/destinations";

const PAGE_SIZE = 20;

const SORT_OPTIONS: Array<{ value: AdminUsersSortBy; label: string }> = [
  { value: "created_at", label: "Registration Date" },
  { value: "last_login_at", label: "Last Recorded Login" },
  { value: "last_active_at", label: "Last Recorded Activity" },
  { value: "total_sessions", label: "Total Sessions" },
  { value: "total_conversations", label: "AI Conversations" },
  { value: "name", label: "User Name" },
  { value: "email", label: "Email Address" },
];

export default function AdminUsersPage() {
  const { isLoaded, isSignedIn, getToken } = useAuth();

  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<AdminUsersSortBy>("created_at");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [refreshNonce, setRefreshNonce] = useState(0);

  const [stats, setStats] = useState<AdminUserStatsResponse | null>(null);
  const [statsError, setStatsError] = useState<{
    status: number;
    title: string;
    message: string;
  } | null>(null);
  const [statsResolvedKey, setStatsResolvedKey] = useState("");

  const [usersData, setUsersData] = useState<AdminUserListResponse | null>(null);
  const [listError, setListError] = useState<{
    status: number;
    title: string;
    message: string;
  } | null>(null);
  const [listResolvedKey, setListResolvedKey] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const normalized = searchInput.trim();
      setDebouncedSearch((prev) => {
        if (prev !== normalized) {
          setPage(1);
        }
        return normalized;
      });
    }, 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const statsKey = `${isLoaded}|${Boolean(isSignedIn)}|${refreshNonce}`;
  const isStatsLoading =
    !isLoaded || (Boolean(isSignedIn) && statsResolvedKey !== statsKey);

  const listKey = `${isLoaded}|${Boolean(isSignedIn)}|${debouncedSearch}|${page}|${sortBy}|${sortOrder}|${refreshNonce}`;
  const isListLoading =
    !isLoaded || (Boolean(isSignedIn) && listResolvedKey !== listKey);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const controller = new AbortController();

    async function loadStats() {
      try {
        const result = await fetchWithClerkTokenRefresh(
          getToken,
          (token) => getAdminUserStats({ token, signal: controller.signal }),
          controller.signal
        );
        if (controller.signal.aborted) return;
        setStats(result);
        setStatsError(null);
        setStatsResolvedKey(statsKey);
      } catch (err) {
        if (isAbortError(err)) return;
        setStatsError(
          describeAdminApiError(
            err,
            "Unable to load user overview statistics."
          )
        );
        setStatsResolvedKey(statsKey);
      }
    }

    void loadStats();
    return () => controller.abort();
  }, [isLoaded, isSignedIn, getToken, statsKey]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const controller = new AbortController();

    async function loadUsers() {
      try {
        const result = await fetchWithClerkTokenRefresh(
          getToken,
          (token) =>
            getAdminUsers({
              search: debouncedSearch,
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
        setUsersData(result);
        setListError(null);
        setListResolvedKey(listKey);
      } catch (err) {
        if (isAbortError(err)) return;
        setListError(
          describeAdminApiError(err, "Unable to load registered users.")
        );
        setListResolvedKey(listKey);
      }
    }

    void loadUsers();
    return () => controller.abort();
  }, [
    isLoaded,
    isSignedIn,
    getToken,
    debouncedSearch,
    page,
    sortBy,
    sortOrder,
    listKey,
  ]);

  const handleSortToggle = (column: AdminUsersSortBy) => {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(column);
      setSortOrder(
        column === "name" || column === "email" ? "asc" : "desc"
      );
    }
    setPage(1);
  };

  const renderSortIcon = (column: AdminUsersSortBy) => {
    if (sortBy !== column) {
      return <ArrowUpDown className="h-3.5 w-3.5 text-gray-400" />;
    }
    return sortOrder === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-[#A27C45]" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-[#A27C45]" />
    );
  };

  const items = usersData?.items ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[3px] text-[#A27C45]">
            User Directory · Reporting Timezone: IST
          </p>
          <h2 className="mt-1.5 font-serif text-3xl text-[#14291c]">
            User Management
          </h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-gray-600">
            Review registered application users, login activity timestamps in
            IST, latest recorded devices, and Kera Buddy conversation counts.
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap gap-2.5">
          <Link
            href="/admin/login-history"
            className="rounded-full border border-[#14291c]/20 px-4 py-2.5 text-xs font-semibold text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
          >
            Global Login History
          </Link>
          <Link
            href="/admin/analytics/users"
            className="rounded-full bg-[#14291c] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#A27C45]"
          >
            View Analytics
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      {isStatsLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-36 rounded-2xl border border-[#e5e2d8] bg-white p-6"
            >
              <div className="h-3 w-28 rounded bg-[#e5e2d8]/80 motion-safe:animate-pulse" />
              <div className="mt-6 h-8 w-16 rounded bg-[#e5e2d8] motion-safe:animate-pulse" />
              <div className="mt-3 h-3 w-36 rounded bg-[#e5e2d8]/70 motion-safe:animate-pulse" />
            </div>
          ))}
        </div>
      ) : statsError ? (
        <AdminErrorState
          status={statsError.status}
          title={statsError.title}
          message={statsError.message}
          onRetry={() => setRefreshNonce((n) => n + 1)}
        />
      ) : stats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <AdminStatCard
            label="Registered Users"
            value={stats.totalUsers}
            subtitle={`${stats.usersWithLoginHistory} with recorded login history · ${stats.usersWithoutLoginHistory} pre-tracking`}
            icon={<Users className="h-5 w-5" />}
          />
          <AdminStatCard
            label="New Users Today (IST)"
            value={stats.newUsersToday}
            subtitle={`${stats.newUsersLast7Days} in last 7 days · ${stats.newUsersLast30Days} in last 30 days`}
            icon={<UserPlus className="h-5 w-5" />}
          />
          <AdminStatCard
            label="Recently Active Users"
            value={stats.recentlyActiveUsers}
            subtitle={`Observed activity within the last ${stats.recentlyActiveWindowMinutes} minutes (not live presence)`}
            icon={<Activity className="h-5 w-5" />}
          />
          <AdminStatCard
            label="Recorded Login Sessions"
            value={stats.totalSessions}
            subtitle={`${stats.sessionsToday} session${stats.sessionsToday === 1 ? "" : "s"} started today (IST)`}
            icon={<KeyRound className="h-5 w-5" />}
          />
        </div>
      ) : null}

      {/* Search & Mobile Sort Controls */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[#e5e2d8] bg-white p-4 md:flex-row md:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by user name or email address..."
            aria-label="Search registered users"
            className="w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 py-2.5 pl-10 pr-4 text-sm text-[#14291c] outline-none transition-colors focus:border-[#A27C45] focus:bg-white"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="users-sort-by" className="text-xs font-medium text-gray-500">
            Sort by
          </label>
          <select
            id="users-sort-by"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as AdminUsersSortBy);
              setPage(1);
            }}
            className="rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3 py-2 text-xs font-medium text-[#14291c] outline-none focus:border-[#A27C45]"
          >
            {SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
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
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3 py-2 text-xs font-medium text-[#14291c] transition-colors hover:border-[#A27C45]"
          >
            {sortOrder === "asc" ? (
              <ArrowUp className="h-3.5 w-3.5 text-[#A27C45]" />
            ) : (
              <ArrowDown className="h-3.5 w-3.5 text-[#A27C45]" />
            )}
            <span>{sortOrder === "asc" ? "Ascending" : "Descending"}</span>
          </button>
        </div>
      </div>

      {/* Directory Table / Cards */}
      {isListLoading ? (
        <AdminTableSkeleton rows={6} label="Loading user directory..." />
      ) : listError ? (
        <AdminErrorState
          status={listError.status}
          title={listError.title}
          message={listError.message}
          onRetry={() => setRefreshNonce((n) => n + 1)}
        />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#e5e2d8] bg-white p-10 text-center">
          <h3 className="font-serif text-2xl text-[#14291c]">
            {debouncedSearch ? "No Matching Users" : "No Registered Users Found"}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
            {debouncedSearch
              ? `No application users matched "${debouncedSearch}". Try adjusting or clearing your search query.`
              : "No users are recorded in the local database yet."}
          </p>
          {debouncedSearch && (
            <button
              type="button"
              onClick={() => {
                setSearchInput("");
                setDebouncedSearch("");
                setPage(1);
              }}
              className="mt-5 rounded-full bg-[#14291c] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A27C45]"
            >
              Clear Search
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Mobile / Tablet Card Layout */}
          <div className="space-y-3 lg:hidden">
            {items.map((user) => (
              <article
                key={user.id}
                className="rounded-2xl border border-[#e5e2d8] bg-white p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-serif text-lg text-[#14291c]">
                      {formatUserDisplayName(user.name)}
                    </h3>
                    <p className="mt-0.5 truncate text-xs text-gray-500">
                      {formatUserEmail(user.email)}
                    </p>
                  </div>
                  <MetadataBadge value={user.latestDeviceType} />
                </div>

                <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-[#e5e2d8] pt-3 text-xs">
                  <div>
                    <dt className="text-[10px] font-semibold uppercase tracking-[1.5px] text-gray-400">
                      Registered
                    </dt>
                    <dd className="mt-0.5 text-[#14291c]">
                      {formatIstDate(user.createdAt)}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[10px] font-semibold uppercase tracking-[1.5px] text-gray-400">
                      Sessions / AI Chats
                    </dt>
                    <dd className="mt-0.5 font-medium text-[#14291c]">
                      {user.totalSessions} sessions · {user.totalConversations}{" "}
                      chats
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[10px] font-semibold uppercase tracking-[1.5px] text-gray-400">
                      Last Login
                    </dt>
                    <dd className="mt-0.5 text-gray-700">
                      {formatIstDateTime(user.lastLoginAt)}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[10px] font-semibold uppercase tracking-[1.5px] text-gray-400">
                      Last Activity
                    </dt>
                    <dd className="mt-0.5 text-gray-700">
                      {formatIstDateTime(user.lastActiveAt)}
                    </dd>
                  </div>
                </dl>

                <div className="mt-4 flex justify-end">
                  <Link
                    href={`/admin/users/${user.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#14291c] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A27C45]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    View Details
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop Table Layout */}
          <div className="hidden overflow-hidden rounded-2xl border border-[#e5e2d8] bg-white lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead className="border-b border-[#e5e2d8] bg-[#F8F7F2] text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500">
                  <tr>
                    <th className="px-5 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSortToggle("name")}
                        className="inline-flex items-center gap-1.5 hover:text-[#14291c]"
                      >
                        User
                        {renderSortIcon("name")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSortToggle("created_at")}
                        className="inline-flex items-center gap-1.5 hover:text-[#14291c]"
                      >
                        Registered (IST)
                        {renderSortIcon("created_at")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSortToggle("last_login_at")}
                        className="inline-flex items-center gap-1.5 hover:text-[#14291c]"
                      >
                        Last Login
                        {renderSortIcon("last_login_at")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleSortToggle("last_active_at")}
                        className="inline-flex items-center gap-1.5 hover:text-[#14291c]"
                      >
                        Last Activity
                        {renderSortIcon("last_active_at")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5">Latest Device</th>
                    <th className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSortToggle("total_sessions")}
                        className="inline-flex items-center gap-1.5 hover:text-[#14291c]"
                      >
                        Sessions
                        {renderSortIcon("total_sessions")}
                      </button>
                    </th>
                    <th className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleSortToggle("total_conversations")}
                        className="inline-flex items-center gap-1.5 hover:text-[#14291c]"
                      >
                        AI Chats
                        {renderSortIcon("total_conversations")}
                      </button>
                    </th>
                    <th className="px-5 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e5e2d8]">
                  {items.map((user) => (
                    <tr
                      key={user.id}
                      className="transition-colors hover:bg-[#F8F7F2]/60"
                    >
                      <td className="px-5 py-4">
                        <p className="font-medium text-[#14291c]">
                          {formatUserDisplayName(user.name)}
                        </p>
                        <p className="mt-0.5 text-xs text-gray-500">
                          {formatUserEmail(user.email)}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-xs text-gray-700">
                        {formatIstDate(user.createdAt)}
                      </td>
                      <td className="px-4 py-4 text-xs text-gray-700">
                        {formatIstDateTime(user.lastLoginAt)}
                      </td>
                      <td className="px-4 py-4 text-xs text-gray-700">
                        {formatIstDateTime(user.lastActiveAt)}
                      </td>
                      <td className="px-4 py-4">
                        <MetadataBadge value={user.latestDeviceType} />
                      </td>
                      <td className="px-4 py-4 text-right text-xs font-semibold text-[#14291c]">
                        {user.totalSessions}
                      </td>
                      <td className="px-4 py-4 text-right text-xs font-semibold text-[#14291c]">
                        {user.totalConversations}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/admin/users/${user.id}`}
                          className="inline-flex items-center gap-1.5 rounded-full border border-[#14291c]/20 px-3.5 py-1.5 text-xs font-semibold text-[#14291c] transition-colors hover:border-[#A27C45] hover:bg-[#14291c] hover:text-white"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View Details
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {usersData && (
            <AdminPagination
              page={usersData.page}
              totalPages={usersData.totalPages}
              total={usersData.total}
              itemLabel="users"
              onPageChange={setPage}
            />
          )}
        </>
      )}
    </div>
  );
}
