"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  KeyRound,
  MessageSquare,
  MessagesSquare,
  Smartphone,
} from "lucide-react";

import {
  AdminPagination,
  LogoutTimestamp,
  MetadataBadge,
} from "@/component/admin/AdminUsersShared";
import { useDemoAdmin } from "@/component/demo-admin/DemoAdminContext";
import { DemoStatCard } from "@/component/demo-admin/DemoStatCard";
import { formatIstDateTime } from "@/lib/api/adminUsers";

const HISTORY_PAGE_SIZE = 5;

export default function DemoAdminUserDetailPage() {
  const params = useParams<{ id: string }>();
  const rawId = Array.isArray(params?.id) ? params.id[0] : params?.id ?? "";
  const numericId = Number(rawId);

  const { users, loginSessions } = useDemoAdmin();
  const [page, setPage] = useState(1);

  const user = users.find((u) => u.id === numericId);

  const userSessions = useMemo(
    () =>
      loginSessions
        .filter((s) => s.userId === numericId)
        .sort((a, b) => Date.parse(b.loginAt) - Date.parse(a.loginAt)),
    [loginSessions, numericId]
  );

  const totalPages = Math.max(
    1,
    Math.ceil(userSessions.length / HISTORY_PAGE_SIZE)
  );
  const safePage = Math.min(page, totalPages);
  const paginatedSessions = useMemo(() => {
    const start = (safePage - 1) * HISTORY_PAGE_SIZE;
    return userSessions.slice(start, start + HISTORY_PAGE_SIZE);
  }, [userSessions, safePage]);

  if (!user) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[#e5e2d8] bg-white p-10 text-center">
        <h2 className="font-serif text-[28px] text-[#14291c]">
          Sample Profile Unavailable
        </h2>
        <p className="mt-3 text-sm leading-6 text-gray-600">
          The requested demo user ID does not match a fictional sample profile.
        </p>
        <Link
          href="/demo-admin/users"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#14291c] px-6 py-2.5 text-sm font-semibold text-white hover:bg-[#A27C45]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Sample Users
        </Link>
      </div>
    );
  }

  return (
    <div className="w-full space-y-6">
      {/* Header Profile Summary */}
      <div className="rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:p-7">
        <Link
          href="/demo-admin/users"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#A27C45] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Sample Users
        </Link>

        <div className="mt-3 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#F8F7F2] px-3 py-1 text-xs font-semibold text-[#A27C45]">
                Sample Profile #{user.id}
              </span>
              <span className="rounded-full border border-[#e5e2d8] px-3 py-1 text-xs font-medium text-[#14291c]">
                {user.personaTag}
              </span>
            </div>
            <h2 className="mt-2 font-serif text-[28px] leading-tight text-[#14291c] sm:text-[32px]">
              {user.name}
            </h2>
            <p className="mt-1 font-mono text-sm text-gray-500">{user.email}</p>
          </div>

          <Link
            href={`/demo-admin/login-history?userId=${user.id}`}
            className="inline-flex shrink-0 items-center justify-center rounded-full border border-[#14291c]/20 px-5 py-2.5 text-sm font-medium text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
          >
            View in Global Login History
          </Link>
        </div>

        <div className="mt-5 grid gap-3 border-t border-[#e5e2d8] pt-4 text-sm sm:grid-cols-3">
          <div>
            <span className="text-gray-500">Registered:</span>{" "}
            <span className="font-medium text-[#14291c]">
              {formatIstDateTime(user.createdAt)}
            </span>
          </div>
          <div>
            <span className="text-gray-500">First Login:</span>{" "}
            <span className="font-medium text-[#14291c]">
              {formatIstDateTime(user.firstLoginAt)}
            </span>
          </div>
          <div>
            <span className="text-gray-500">Last Activity:</span>{" "}
            <span className="font-medium text-[#14291c]">
              {formatIstDateTime(user.lastActiveAt)}
            </span>
          </div>
        </div>
      </div>

      {/* Equal-Width Stat Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <DemoStatCard
          label="Sessions"
          value={user.totalSessions}
          subtitle="Total simulated logins recorded"
          icon={<KeyRound className="h-5 w-5" />}
        />
        <DemoStatCard
          label="AI Conversations"
          value={user.totalConversations}
          subtitle="Sample Kera Buddy threads"
          icon={<MessagesSquare className="h-5 w-5" />}
        />
        <DemoStatCard
          label="Chat Messages"
          value={user.totalChatMessages}
          subtitle="Sample conversation turns"
          icon={<MessageSquare className="h-5 w-5" />}
        />
        <DemoStatCard
          label="Saved Places & Trips"
          value={user.savedDestinationCount}
          subtitle={`${user.savedItineraryCount} itineraries · ${user.latestDeviceType}`}
          icon={<Bookmark className="h-5 w-5" />}
        />
      </div>

      {/* User Login History Table */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="h-5 w-5 text-[#A27C45]" />
            <h3 className="font-serif text-[20px] text-[#14291c] sm:text-[22px]">
              Sample Login Sessions ({userSessions.length})
            </h3>
          </div>
          <span className="inline-flex items-center gap-1.5 text-sm text-gray-500">
            <Smartphone className="h-4 w-4 text-[#A27C45]" />
            Primary device: {user.latestDeviceType}
          </span>
        </div>

        <div className="overflow-hidden rounded-2xl border border-[#e5e2d8] bg-white">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#e5e2d8] bg-[#F8F7F2] text-xs font-semibold text-gray-600">
                <tr>
                  <th className="px-6 py-4">Login Time</th>
                  <th className="px-6 py-4">Logout Time</th>
                  <th className="px-6 py-4">Method</th>
                  <th className="px-6 py-4">Device</th>
                  <th className="px-6 py-4">Browser / OS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#efece4]">
                {paginatedSessions.map((session) => (
                  <tr key={session.id} className="hover:bg-[#F8F7F2]/50">
                    <td className="px-6 py-4 text-sm font-medium text-[#14291c]">
                      {formatIstDateTime(session.loginAt)}
                    </td>
                    <td className="px-6 py-4">
                      <LogoutTimestamp logoutAt={session.logoutAt} />
                    </td>
                    <td className="px-6 py-4">
                      <MetadataBadge value={session.loginMethod} />
                    </td>
                    <td className="px-6 py-4">
                      <MetadataBadge value={session.deviceType} />
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {session.browser} · {session.operatingSystem}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <AdminPagination
          page={safePage}
          totalPages={totalPages}
          total={userSessions.length}
          itemLabel="sample sessions"
          onPageChange={setPage}
        />
      </section>
    </div>
  );
}
