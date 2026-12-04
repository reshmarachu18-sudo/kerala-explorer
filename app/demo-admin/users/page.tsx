"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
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
  AdminPagination,
  MetadataBadge,
} from "@/component/admin/AdminUsersShared";
import { useDemoAdmin } from "@/component/demo-admin/DemoAdminContext";
import { DemoStatCard } from "@/component/demo-admin/DemoStatCard";
import {
  formatIstDate,
  formatIstDateTime,
  type AdminUsersSortBy,
  type SortOrder,
} from "@/lib/api/adminUsers";
import { DEMO_ANCHOR_MS } from "@/lib/demoAdminData";

const PAGE_SIZE = 6;

const SORT_OPTIONS: Array<{ value: AdminUsersSortBy; label: string }> = [
  { value: "created_at", label: "Registration Date" },
  { value: "last_login_at", label: "Last Recorded Login" },
  { value: "last_active_at", label: "Last Recorded Activity" },
  { value: "total_sessions", label: "Total Sessions" },
  { value: "total_conversations", label: "AI Conversations" },
  { value: "name", label: "User Name" },
  { value: "email", label: "Email Address" },
];

export default function DemoAdminUsersPage() {
  const { users } = useDemoAdmin();

  const [searchInput, setSearchInput] = useState("");
  const [deviceFilter, setDeviceFilter] = useState<string>("All");
  const [sortBy, setSortBy] = useState<AdminUsersSortBy>("created_at");
  const [sortOrder, setSortOrder] = useState<SortOrder>("desc");
  const [page, setPage] = useState(1);

  const summaryStats = useMemo(() => {
    const newLast7Days = users.filter(
      (u) => DEMO_ANCHOR_MS - Date.parse(u.createdAt) <= 7 * 86_400_000
    ).length;
    const totalSessions = users.reduce((sum, u) => sum + u.totalSessions, 0);
    const recentlyActive = users.filter(
      (u) => DEMO_ANCHOR_MS - Date.parse(u.lastActiveAt) <= 15 * 60_000
    ).length;
    return {
      totalUsers: users.length,
      newLast7Days,
      totalSessions,
      recentlyActive,
    };
  }, [users]);

  const filteredAndSorted = useMemo(() => {
    const q = searchInput.trim().toLowerCase();
    const matching = users.filter((u) => {
      if (deviceFilter !== "All" && u.latestDeviceType !== deviceFilter) {
        return false;
      }
      if (!q) return true;
      return (
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.personaTag.toLowerCase().includes(q)
      );
    });

    const factor = sortOrder === "asc" ? 1 : -1;
    return [...matching].sort((a, b) => {
      switch (sortBy) {
        case "name":
          return factor * a.name.localeCompare(b.name);
        case "email":
          return factor * a.email.localeCompare(b.email);
        case "total_sessions":
          return factor * (a.totalSessions - b.totalSessions);
        case "total_conversations":
          return factor * (a.totalConversations - b.totalConversations);
        case "total_chat_messages":
          return factor * (a.totalChatMessages - b.totalChatMessages);
        case "last_login_at":
          return (
            factor * (Date.parse(a.lastLoginAt) - Date.parse(b.lastLoginAt))
          );
        case "last_active_at":
          return (
            factor * (Date.parse(a.lastActiveAt) - Date.parse(b.lastActiveAt))
          );
        case "created_at":
        default:
          return factor * (Date.parse(a.createdAt) - Date.parse(b.createdAt));
      }
    });
  }, [users, searchInput, deviceFilter, sortBy, sortOrder]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredAndSorted.length / PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const paginated = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredAndSorted.slice(start, start + PAGE_SIZE);
  }, [filteredAndSorted, safePage]);

  const toggleSortOrder = () => {
    setSortOrder((prev) => (prev === "asc" ? "desc" : "asc"));
    setPage(1);
  };

  return (
    <div className="w-full space-y-6">
      {/* Open Page Heading */}
      <div>
        <h2 className="font-serif text-[28px] leading-tight text-[#14291c] sm:text-[32px]">
          Sample Application Users
        </h2>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-600 sm:text-base">
          Inspect synthetic user profiles, simulated registration dates, and
          engagement metrics. All accounts use fictional{" "}
          <code>.example</code> addresses.
        </p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <DemoStatCard
          label="Sample Users"
          value={summaryStats.totalUsers}
          subtitle="Fictional explorer accounts in dataset"
          icon={<Users className="h-5 w-5" />}
        />
        <DemoStatCard
          label="New (Last 7 Days)"
          value={summaryStats.newLast7Days}
          subtitle="Simulated recent registrations (IST)"
          icon={<UserPlus className="h-5 w-5" />}
        />
        <DemoStatCard
          label="Total Sessions"
          value={summaryStats.totalSessions}
          subtitle="Cumulative fictional sessions recorded"
          icon={<KeyRound className="h-5 w-5" />}
        />
        <DemoStatCard
          label="Recently Active"
          value={summaryStats.recentlyActive}
          subtitle="Simulated activity within last 15 minutes"
          icon={<Activity className="h-5 w-5" />}
        />
      </div>

      {/* Filters & Sorting */}
      <div className="space-y-4 rounded-2xl border border-[#e5e2d8] bg-white p-6">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(1);
              }}
              placeholder="Search fictional users by name, .example email, or profile tag..."
              aria-label="Search sample users"
              className="w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 py-2.5 pl-10 pr-4 text-sm text-[#14291c] outline-none focus:border-[#A27C45] focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <ArrowUpDown className="h-4 w-4 text-[#A27C45]" />
              <select
                aria-label="Sort sample users by"
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as AdminUsersSortBy);
                  setPage(1);
                }}
                className="rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3.5 py-2 text-sm font-medium text-[#14291c] outline-none focus:border-[#A27C45]"
              >
                {SORT_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    Sort: {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={toggleSortOrder}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5e2d8] px-3.5 py-2 text-sm font-medium text-[#14291c] hover:border-[#A27C45]"
            >
              {sortOrder === "asc" ? (
                <>
                  <ArrowUp className="h-4 w-4 text-[#A27C45]" />
                  Ascending
                </>
              ) : (
                <>
                  <ArrowDown className="h-4 w-4 text-[#A27C45]" />
                  Descending
                </>
              )}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-medium text-gray-500">
            Latest Device:
          </span>
          {["All", "Desktop", "Mobile", "Tablet"].map((device) => (
            <button
              key={device}
              type="button"
              onClick={() => {
                setDeviceFilter(device);
                setPage(1);
              }}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors sm:text-sm ${
                deviceFilter === device
                  ? "bg-[#14291c] text-white"
                  : "border border-[#e5e2d8] bg-[#F8F7F2] text-[#14291c] hover:border-[#A27C45]"
              }`}
            >
              {device}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-[#e5e2d8] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#e5e2d8] bg-[#F8F7F2] text-xs font-semibold text-gray-600">
              <tr>
                <th className="px-6 py-4">Sample User</th>
                <th className="px-6 py-4">Registered</th>
                <th className="px-6 py-4">Last Login</th>
                <th className="px-6 py-4">Engagement</th>
                <th className="px-6 py-4">Device</th>
                <th className="px-6 py-4 text-right">Profile</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#efece4]">
              {paginated.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-6 py-10 text-center text-sm text-gray-500"
                  >
                    No sample users matched your search filter.
                  </td>
                </tr>
              ) : (
                paginated.map((user) => (
                  <tr
                    key={user.id}
                    className="transition-colors hover:bg-[#F8F7F2]/50"
                  >
                    <td className="px-6 py-4">
                      <p className="font-serif text-base text-[#14291c]">
                        {user.name}
                      </p>
                      <p className="font-mono text-xs text-gray-500">
                        {user.email}
                      </p>
                      <p className="mt-1 text-xs font-medium text-[#A27C45]">
                        {user.personaTag}
                      </p>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {formatIstDate(user.createdAt)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {formatIstDateTime(user.lastLoginAt)}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-700">
                      <p className="font-semibold text-[#14291c]">
                        {user.totalSessions} sessions · {user.totalConversations}{" "}
                        AI chats
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {user.totalChatMessages} messages ·{" "}
                        {user.savedDestinationCount} saved places
                      </p>
                    </td>
                    <td className="px-6 py-4">
                      <MetadataBadge value={user.latestDeviceType} />
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Link
                        href={`/demo-admin/users/${user.id}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e2d8] px-4 py-2 text-xs font-semibold text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Details
                      </Link>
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
        itemLabel="sample users"
        onPageChange={setPage}
      />
    </div>
  );
}
