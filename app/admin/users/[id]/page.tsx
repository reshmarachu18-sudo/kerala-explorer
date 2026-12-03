"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  KeyRound,
  Map as MapIcon,
  MessageSquare,
  MessagesSquare,
  Smartphone,
} from "lucide-react";

import {
  AdminErrorState,
  AdminPagination,
  AdminStatCard,
  AdminTableSkeleton,
  LogoutTimestamp,
  MetadataBadge,
} from "@/component/admin/AdminUsersShared";
import {
  describeAdminApiError,
  formatIstDateTime,
  formatUserDisplayName,
  formatUserEmail,
  getAdminUserDetail,
  getAdminUserLoginHistory,
  isAbortError,
  type AdminUserDetailResponse,
  type AdminUserLoginHistoryListResponse,
} from "@/lib/api/adminUsers";
import { fetchWithClerkTokenRefresh } from "@/lib/api/destinations";

const HISTORY_PAGE_SIZE = 10;

export default function AdminUserDetailPage() {
  const params = useParams<{ id: string }>();
  const rawUserId = Array.isArray(params?.id) ? params.id[0] : params?.id ?? "";
  const numericUserId = Number(rawUserId);
  const isValidUserId = Number.isInteger(numericUserId) && numericUserId > 0;

  const { isLoaded, isSignedIn, getToken } = useAuth();

  const [detail, setDetail] = useState<AdminUserDetailResponse | null>(null);
  const [detailError, setDetailError] = useState<{
    status: number;
    title: string;
    message: string;
  } | null>(null);
  const [detailResolvedKey, setDetailResolvedKey] = useState("");
  const [detailRetryNonce, setDetailRetryNonce] = useState(0);

  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [historyPage, setHistoryPage] = useState(1);
  const [historyRetryNonce, setHistoryRetryNonce] = useState(0);

  const [historyData, setHistoryData] =
    useState<AdminUserLoginHistoryListResponse | null>(null);
  const [historyError, setHistoryError] = useState<{
    status: number;
    title: string;
    message: string;
  } | null>(null);
  const [historyResolvedKey, setHistoryResolvedKey] = useState("");

  const detailKey = `${isLoaded}|${Boolean(isSignedIn)}|${rawUserId}|${detailRetryNonce}`;
  const isDetailLoading =
    isValidUserId &&
    (!isLoaded || (Boolean(isSignedIn) && detailResolvedKey !== detailKey));

  const historyKey = `${isLoaded}|${Boolean(isSignedIn)}|${rawUserId}|${startDate}|${endDate}|${historyPage}|${historyRetryNonce}`;
  const isHistoryLoading =
    isValidUserId &&
    (!isLoaded || (Boolean(isSignedIn) && historyResolvedKey !== historyKey));

  useEffect(() => {
    if (!isValidUserId || !isLoaded || !isSignedIn) return;
    const controller = new AbortController();

    async function loadDetail() {
      try {
        const result = await fetchWithClerkTokenRefresh(
          getToken,
          (token) =>
            getAdminUserDetail(numericUserId, {
              token,
              signal: controller.signal,
            }),
          controller.signal
        );
        if (controller.signal.aborted) return;
        setDetail(result);
        setDetailError(null);
        setDetailResolvedKey(detailKey);
      } catch (err) {
        if (isAbortError(err)) return;
        setDetailError(
          describeAdminApiError(err, "Unable to load user profile details.")
        );
        setDetailResolvedKey(detailKey);
      }
    }

    void loadDetail();
    return () => controller.abort();
  }, [isValidUserId, numericUserId, isLoaded, isSignedIn, getToken, detailKey]);

  useEffect(() => {
    if (!isValidUserId || !isLoaded || !isSignedIn) return;
    const controller = new AbortController();

    async function loadHistory() {
      try {
        const result = await fetchWithClerkTokenRefresh(
          getToken,
          (token) =>
            getAdminUserLoginHistory(numericUserId, {
              startDate: startDate || undefined,
              endDate: endDate || undefined,
              page: historyPage,
              pageSize: HISTORY_PAGE_SIZE,
              token,
              signal: controller.signal,
            }),
          controller.signal
        );
        if (controller.signal.aborted) return;
        setHistoryData(result);
        setHistoryError(null);
        setHistoryResolvedKey(historyKey);
      } catch (err) {
        if (isAbortError(err)) return;
        setHistoryError(
          describeAdminApiError(
            err,
            "Unable to load login history for this user."
          )
        );
        setHistoryResolvedKey(historyKey);
      }
    }

    void loadHistory();
    return () => controller.abort();
  }, [
    isValidUserId,
    numericUserId,
    isLoaded,
    isSignedIn,
    getToken,
    startDate,
    endDate,
    historyPage,
    historyKey,
  ]);

  if (!isValidUserId) {
    return (
      <AdminErrorState
        status={404}
        title="Invalid User Reference"
        message="The requested user identifier is invalid."
        backHref="/admin/users"
      />
    );
  }

  if (isDetailLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6">
        <AdminTableSkeleton rows={4} label="Loading user profile..." />
      </div>
    );
  }

  if (detailError || !detail) {
    return (
      <AdminErrorState
        status={detailError?.status ?? 404}
        title={detailError?.title ?? "User Not Found"}
        message={
          detailError?.message ??
          "The requested user record could not be loaded."
        }
        onRetry={() => setDetailRetryNonce((n) => n + 1)}
        backHref="/admin/users"
      />
    );
  }

  const historyItems = historyData?.items ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Top Breadcrumb & Back Link */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-2 rounded-full border border-[#e5e2d8] bg-white px-4 py-2 text-xs font-semibold text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to User Directory
        </Link>

        <Link
          href={`/admin/login-history?userId=${detail.id}`}
          className="rounded-full border border-[#14291c]/20 px-4 py-2 text-xs font-semibold text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
        >
          Filter in Global Login History
        </Link>
      </div>

      {/* User Profile Overview */}
      <section className="rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:p-7">
        <div className="flex flex-col justify-between gap-4 border-b border-[#e5e2d8] pb-5 sm:flex-row sm:items-start">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[2.5px] text-[#A27C45]">
              Application User #{detail.id} · Reporting Timezone: IST
            </p>
            <h2 className="mt-1.5 font-serif text-3xl text-[#14291c]">
              {formatUserDisplayName(detail.name)}
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              {formatUserEmail(detail.email)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[#A27C45]" />
            <span className="text-xs text-gray-500">Latest Device:</span>
            <MetadataBadge value={detail.latestDeviceType} />
          </div>
        </div>

        <dl className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-[#F8F7F2]/70 p-4">
            <dt className="text-[10px] font-semibold uppercase tracking-[1.5px] text-gray-500">
              Registration Date
            </dt>
            <dd className="mt-1.5 text-sm font-medium text-[#14291c]">
              {formatIstDateTime(detail.createdAt)}
            </dd>
          </div>
          <div className="rounded-xl bg-[#F8F7F2]/70 p-4">
            <dt className="text-[10px] font-semibold uppercase tracking-[1.5px] text-gray-500">
              First Recorded Login
            </dt>
            <dd className="mt-1.5 text-sm font-medium text-[#14291c]">
              {formatIstDateTime(detail.firstLoginAt)}
            </dd>
          </div>
          <div className="rounded-xl bg-[#F8F7F2]/70 p-4">
            <dt className="text-[10px] font-semibold uppercase tracking-[1.5px] text-gray-500">
              Last Recorded Login
            </dt>
            <dd className="mt-1.5 text-sm font-medium text-[#14291c]">
              {formatIstDateTime(detail.lastLoginAt)}
            </dd>
          </div>
          <div className="rounded-xl bg-[#F8F7F2]/70 p-4">
            <dt className="text-[10px] font-semibold uppercase tracking-[1.5px] text-gray-500">
              Last Recorded Activity
            </dt>
            <dd className="mt-1.5 text-sm font-medium text-[#14291c]">
              {formatIstDateTime(detail.lastActiveAt)}
            </dd>
          </div>
        </dl>
      </section>

      {/* Engagement Metrics Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <AdminStatCard
          label="Sessions"
          value={detail.loginSessionCount}
          subtitle="Recorded authentication sessions"
          icon={<KeyRound className="h-4 w-4" />}
        />
        <AdminStatCard
          label="AI Conversations"
          value={detail.conversationCount}
          subtitle="Total Kera Buddy threads (private text hidden)"
          icon={<MessagesSquare className="h-4 w-4" />}
        />
        <AdminStatCard
          label="Chat Messages"
          value={detail.chatMessageCount}
          subtitle="Total chat history messages"
          icon={<MessageSquare className="h-4 w-4" />}
        />
        <AdminStatCard
          label="Saved Places"
          value={detail.savedDestinationCount}
          subtitle="Bookmarked Kerala destinations"
          icon={<Bookmark className="h-4 w-4" />}
        />
        <AdminStatCard
          label="Saved Itineraries"
          value={detail.savedItineraryCount}
          subtitle="Saved trip itinerary plans"
          icon={<MapIcon className="h-4 w-4" />}
        />
      </div>

      {/* User Login History Section */}
      <section className="space-y-4">
        <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#e5e2d8] bg-white p-5 sm:flex-row sm:items-end">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[2.5px] text-[#A27C45]">
              Session Audit · IST
            </p>
            <h3 className="mt-1 font-serif text-2xl text-[#14291c]">
              Login History
            </h3>
            <p className="mt-1 text-xs text-gray-500">
              Confirmed session sign-in, activity, and logout records without
              session tokens.
            </p>
          </div>

          <div className="grid w-full gap-3 sm:flex sm:w-auto sm:flex-wrap sm:items-end">
            <div className="w-full sm:w-auto">
              <label
                htmlFor="user-history-start"
                className="flex items-center gap-1 text-[11px] font-medium text-gray-600"
              >
                <Calendar className="h-3.5 w-3.5 text-[#A27C45]" />
                Start Date (IST)
              </label>
              <input
                id="user-history-start"
                type="date"
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setHistoryPage(1);
                }}
                className="mt-1 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3 py-2 text-xs text-[#14291c] outline-none focus:border-[#A27C45] sm:w-auto"
              />
            </div>
            <div className="w-full sm:w-auto">
              <label
                htmlFor="user-history-end"
                className="flex items-center gap-1 text-[11px] font-medium text-gray-600"
              >
                <Calendar className="h-3.5 w-3.5 text-[#A27C45]" />
                End Date (IST)
              </label>
              <input
                id="user-history-end"
                type="date"
                value={endDate}
                onChange={(e) => {
                  setEndDate(e.target.value);
                  setHistoryPage(1);
                }}
                className="mt-1 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3 py-2 text-xs text-[#14291c] outline-none focus:border-[#A27C45] sm:w-auto"
              />
            </div>
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={() => {
                  setStartDate("");
                  setEndDate("");
                  setHistoryPage(1);
                }}
                className="rounded-full border border-[#e5e2d8] px-4 py-2 text-xs font-medium text-[#14291c] transition-colors hover:border-[#A27C45]"
              >
                Clear Dates
              </button>
            )}
          </div>
        </div>

        {isHistoryLoading ? (
          <AdminTableSkeleton rows={4} label="Loading user login history..." />
        ) : historyError ? (
          <AdminErrorState
            status={historyError.status}
            title={historyError.title}
            message={historyError.message}
            onRetry={() => setHistoryRetryNonce((n) => n + 1)}
          />
        ) : historyItems.length === 0 ? (
          <div className="rounded-2xl border border-[#e5e2d8] bg-white p-8 text-center">
            <p className="font-serif text-xl text-[#14291c]">
              No Login Sessions Recorded
            </p>
            <p className="mt-2 text-xs text-gray-500">
              {startDate || endDate
                ? "No sessions were recorded inside the selected IST date filter."
                : "This user has no recorded sessions after Phase 12 login tracking was enabled."}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards */}
            <div className="space-y-3 lg:hidden">
              {historyItems.map((session) => (
                <article
                  key={session.id}
                  className="rounded-2xl border border-[#e5e2d8] bg-white p-5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#14291c]">
                      Login: {formatIstDateTime(session.loginAt)}
                    </span>
                    <MetadataBadge value={session.loginMethod} />
                  </div>
                  <dl className="mt-3 grid grid-cols-1 gap-2 border-t border-[#e5e2d8] pt-3 sm:grid-cols-2">
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-[1.5px] text-gray-400">
                        Last Activity
                      </dt>
                      <dd className="mt-0.5 text-gray-700">
                        {formatIstDateTime(session.lastActiveAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[10px] font-semibold uppercase tracking-[1.5px] text-gray-400">
                        Confirmed Logout / Termination
                      </dt>
                      <dd className="mt-0.5">
                        <LogoutTimestamp logoutAt={session.logoutAt} />
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    <MetadataBadge value={session.deviceType} />
                    <MetadataBadge value={session.browser} />
                    <MetadataBadge value={session.operatingSystem} />
                  </div>
                </article>
              ))}
            </div>

            {/* Desktop Table */}
            <div className="hidden overflow-hidden rounded-2xl border border-[#e5e2d8] bg-white lg:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] text-left text-xs">
                  <thead className="border-b border-[#e5e2d8] bg-[#F8F7F2] text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500">
                    <tr>
                      <th className="px-5 py-3.5">Login Time (IST)</th>
                      <th className="px-4 py-3.5">Last Activity (IST)</th>
                      <th className="px-4 py-3.5">Confirmed Logout</th>
                      <th className="px-4 py-3.5">Auth Method</th>
                      <th className="px-4 py-3.5">Device</th>
                      <th className="px-4 py-3.5">Browser</th>
                      <th className="px-5 py-3.5">Operating System</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#e5e2d8]">
                    {historyItems.map((session) => (
                      <tr
                        key={session.id}
                        className="transition-colors hover:bg-[#F8F7F2]/60"
                      >
                        <td className="px-5 py-3.5 font-medium text-[#14291c]">
                          {formatIstDateTime(session.loginAt)}
                        </td>
                        <td className="px-4 py-3.5 text-gray-700">
                          {formatIstDateTime(session.lastActiveAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <LogoutTimestamp logoutAt={session.logoutAt} />
                        </td>
                        <td className="px-4 py-3.5">
                          <MetadataBadge value={session.loginMethod} />
                        </td>
                        <td className="px-4 py-3.5">
                          <MetadataBadge value={session.deviceType} />
                        </td>
                        <td className="px-4 py-3.5">
                          <MetadataBadge value={session.browser} />
                        </td>
                        <td className="px-5 py-3.5">
                          <MetadataBadge value={session.operatingSystem} />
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
                onPageChange={setHistoryPage}
              />
            )}
          </>
        )}
      </section>
    </div>
  );
}
