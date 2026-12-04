"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  FilterX,
  Search,
} from "lucide-react";

import {
  AdminPagination,
  LogoutTimestamp,
  MetadataBadge,
} from "@/component/admin/AdminUsersShared";
import { useDemoAdmin } from "@/component/demo-admin/DemoAdminContext";
import {
  formatIstDateTime,
  type AdminLoginHistorySortBy,
  type SortOrder,
} from "@/lib/api/adminUsers";

const PAGE_SIZE = 10;
const DEVICE_OPTIONS = ["All", "Desktop", "Mobile", "Tablet"];
const BROWSER_OPTIONS = ["All", "Chrome", "Safari", "Firefox", "Edge"];
const OS_OPTIONS = [
  "All",
  "Windows 11",
  "macOS",
  "Android",
  "iOS",
  "Ubuntu Linux",
];

function DemoLoginHistoryContent() {
  const searchParams = useSearchParams();
  const rawUserId = searchParams.get("userId")?.trim() || "";
  const scopedUserId =
    rawUserId && /^\d+$/.test(rawUserId) ? Number(rawUserId) : null;

  const { loginSessions } = useDemoAdmin();

  const [searchInput, setSearchInput] = useState("");
  const [deviceType, setDeviceType] = useState("All");
  const [browser, setBrowser] = useState("All");
  const [os, setOs] = useState("All");
  const [sortBy, setSortBy] =
    useState<AdminLoginHistorySortBy>("login_at");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [page, setPage] = useState(1);

  const filteredAndSorted = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    const matching = loginSessions.filter((item) => {
      if (scopedUserId !== null && item.userId !== scopedUserId) return false;
      if (deviceType !== "All" && item.deviceType !== deviceType) return false;
      if (browser !== "All" && item.browser !== browser) return false;
      if (os !== "All" && item.operatingSystem !== os) return false;
      if (!q) return true;
      return (
        item.userName.toLowerCase().includes(q) ||
        item.userEmail.toLowerCase().includes(q) ||
        item.loginMethod.toLowerCase().includes(q) ||
        item.browser.toLowerCase().includes(q) ||
        item.operatingSystem.toLowerCase().includes(q)
      );
    });

    const factor = sortOrder === "asc" ? 1 : -1;
    return [...matching].sort((a, b) => {
      switch (sortBy) {
        case "user_name":
          return factor * a.userName.localeCompare(b.userName);
        case "last_active_at":
          return (
            factor *
            (Date.parse(a.lastActiveAt) - Date.parse(b.lastActiveAt))
          );
        case "logout_at":
          return (
            factor *
            ((a.logoutAt ? Date.parse(a.logoutAt) : 0) -
              (b.logoutAt ? Date.parse(b.logoutAt) : 0))
          );
        case "login_at":
        default:
          return factor * (Date.parse(a.loginAt) - Date.parse(b.loginAt));
      }
    });
  }, [
    loginSessions,
    scopedUserId,
    searchInput,
    deviceType,
    browser,
    os,
    sortBy,
    sortOrder,
  ]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSorted.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredAndSorted.slice(start, start + PAGE_SIZE);
  }, [filteredAndSorted, safePage]);

  const clearFilters = () => {
    setSearchInput("");
    setDeviceType("All");
    setBrowser("All");
    setOs("All");
    setPage(1);
  };

  return (
    <div className="w-full space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-serif text-[28px] leading-tight text-[#14291c] sm:text-[32px]">
            Sample Login History
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-600 sm:text-base">
            Browse fictional authentication events by device type, browser,
            operating system, and session timestamp.
          </p>
        </div>

        {scopedUserId !== null && (
          <Link
            href="/demo-admin/login-history"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#A27C45] px-4 py-2 text-sm font-medium text-[#14291c] hover:bg-[#A27C45] hover:text-white"
          >
            <FilterX className="h-4 w-4" />
            Show All Users
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="space-y-4 rounded-2xl border border-[#e5e2d8] bg-white p-6">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search user, .example email, or method..."
              aria-label="Search sample login history"
              className="w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 py-2.5 pl-10 pr-3.5 text-sm text-[#14291c] outline-none focus:border-[#A27C45] focus:bg-white"
            />
          </div>

          <select
            aria-label="Filter by device"
            value={deviceType}
            onChange={(e) => {
              setDeviceType(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3.5 py-2.5 text-sm font-medium text-[#14291c] outline-none focus:border-[#A27C45] md:col-span-2"
          >
            {DEVICE_OPTIONS.map((d) => (
              <option key={d} value={d}>
                Device: {d}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by browser"
            value={browser}
            onChange={(e) => {
              setBrowser(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3.5 py-2.5 text-sm font-medium text-[#14291c] outline-none focus:border-[#A27C45] md:col-span-2"
          >
            {BROWSER_OPTIONS.map((b) => (
              <option key={b} value={b}>
                Browser: {b}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by operating system"
            value={os}
            onChange={(e) => {
              setOs(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3.5 py-2.5 text-sm font-medium text-[#14291c] outline-none focus:border-[#A27C45] md:col-span-3"
          >
            {OS_OPTIONS.map((item) => (
              <option key={item} value={item}>
                OS: {item}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e2d8] pt-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <ArrowUpDown className="h-4 w-4 text-[#A27C45]" />
            <select
              aria-label="Sort login history"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as AdminLoginHistorySortBy);
                setPage(1);
              }}
              className="rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3.5 py-2 text-sm font-medium text-[#14291c] outline-none focus:border-[#A27C45]"
            >
              <option value="login_at">Sort: Login Time</option>
              <option value="last_active_at">Sort: Last Activity</option>
              <option value="logout_at">Sort: Confirmed Logout</option>
              <option value="user_name">Sort: User Name</option>
            </select>

            <button
              type="button"
              onClick={() =>
                setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"))
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5e2d8] px-3.5 py-2 text-sm font-medium text-[#14291c] hover:border-[#A27C45]"
            >
              {sortOrder === "asc" ? (
                <>
                  <ArrowUp className="h-4 w-4 text-[#A27C45]" />
                  Asc
                </>
              ) : (
                <>
                  <ArrowDown className="h-4 w-4 text-[#A27C45]" />
                  Desc
                </>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={clearFilters}
            className="text-sm font-semibold text-[#A27C45] hover:underline"
          >
            Reset Filters
          </button>
        </div>
      </div>

      {/* Session Table */}
      <div className="overflow-hidden rounded-2xl border border-[#e5e2d8] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#e5e2d8] bg-[#F8F7F2] text-xs font-semibold text-gray-600">
              <tr>
                <th className="px-6 py-4">Sample User</th>
                <th className="px-6 py-4">Login Time</th>
                <th className="px-6 py-4">Logout Time</th>
                <th className="px-6 py-4">Method</th>
                <th className="px-6 py-4">Device</th>
                <th className="px-6 py-4">Browser / OS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efece4]">
              {paginated.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-sm text-gray-500"
                  >
                    No fictional sessions match the current filter criteria.
                  </td>
                </tr>
              ) : (
                paginated.map((entry) => (
                  <tr
                    key={entry.id}
                    className="transition-colors hover:bg-[#F8F7F2]/50"
                  >
                    <td className="px-6 py-4">
                      <Link
                        href={`/demo-admin/users/${entry.userId}`}
                        className="font-serif text-base text-[#14291c] hover:text-[#A27C45]"
                      >
                        {entry.userName}
                      </Link>
                      <p className="font-mono text-xs text-gray-500">
                        {entry.userEmail}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-[#14291c]">
                      {formatIstDateTime(entry.loginAt)}
                    </td>
                    <td className="px-6 py-4">
                      <LogoutTimestamp logoutAt={entry.logoutAt} />
                    </td>
                    <td className="px-6 py-4">
                      <MetadataBadge value={entry.loginMethod} />
                    </td>
                    <td className="px-6 py-4">
                      <MetadataBadge value={entry.deviceType} />
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {entry.browser} · {entry.operatingSystem}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AdminPagination
        page={safePage}
        totalPages={totalPages}
        total={filteredAndSorted.length}
        itemLabel="sample login sessions"
        onPageChange={setPage}
      />
    </div>
  );
}

export default function DemoAdminLoginHistoryPage() {
  return (
    <Suspense
      fallback={
        <div className="w-full rounded-2xl border border-[#e5e2d8] bg-white p-8 text-center text-sm text-gray-500">
          Loading sample login history...
        </div>
      }
    >
      <DemoLoginHistoryContent />
    </Suspense>
  );
}
