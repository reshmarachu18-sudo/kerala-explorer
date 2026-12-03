"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@clerk/nextjs";
import {
  Activity,
  Calendar,
  Info,
  KeyRound,
  MessageSquare,
  MessagesSquare,
  Users,
} from "lucide-react";

import {
  HorizontalDistributionCard,
  TrendBarChart,
} from "@/component/admin/AdminAnalyticsCharts";
import {
  AdminErrorState,
  AdminStatCard,
  AdminTableSkeleton,
} from "@/component/admin/AdminUsersShared";
import {
  countInclusiveDays,
  describeAdminApiError,
  formatIstDayLabel,
  formatIstMonthLabel,
  getAdminUserAnalytics,
  getTodayIstDateString,
  isAbortError,
  MAX_ANALYTICS_RANGE_DAYS,
  shiftIsoDateString,
  type AdminUserAnalyticsResponse,
} from "@/lib/api/adminUsers";
import { fetchWithClerkTokenRefresh } from "@/lib/api/destinations";

type PresetDays = 7 | 30 | 90 | "custom";

export default function AdminUserAnalyticsPage() {
  const { isLoaded, isSignedIn, getToken } = useAuth();

  const [todayIst] = useState(() => getTodayIstDateString());
  const [activePreset, setActivePreset] = useState<PresetDays>(30);
  const [startDate, setStartDate] = useState(() =>
    shiftIsoDateString(todayIst, -29)
  );
  const [endDate, setEndDate] = useState(() => todayIst);
  const [appliedRange, setAppliedRange] = useState(() => ({
    startDate: shiftIsoDateString(todayIst, -29),
    endDate: todayIst,
  }));
  const [rangeWarning, setRangeWarning] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const [analytics, setAnalytics] = useState<AdminUserAnalyticsResponse | null>(
    null
  );
  const [error, setError] = useState<{
    status: number;
    title: string;
    message: string;
  } | null>(null);
  const [resolvedKey, setResolvedKey] = useState("");

  const activeKey = `${isLoaded}|${Boolean(isSignedIn)}|${appliedRange.startDate}|${appliedRange.endDate}|${retryNonce}`;
  const isLoading =
    !isLoaded || (Boolean(isSignedIn) && resolvedKey !== activeKey);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;
    const controller = new AbortController();

    async function loadAnalytics() {
      try {
        const result = await fetchWithClerkTokenRefresh(
          getToken,
          (token) =>
            getAdminUserAnalytics({
              startDate: appliedRange.startDate,
              endDate: appliedRange.endDate,
              token,
              signal: controller.signal,
            }),
          controller.signal
        );
        if (controller.signal.aborted) return;
        setAnalytics(result);
        setError(null);
        setResolvedKey(activeKey);
      } catch (err) {
        if (isAbortError(err)) return;
        setError(
          describeAdminApiError(
            err,
            "Unable to load user engagement analytics."
          )
        );
        setResolvedKey(activeKey);
      }
    }

    void loadAnalytics();
    return () => controller.abort();
  }, [
    isLoaded,
    isSignedIn,
    getToken,
    appliedRange.startDate,
    appliedRange.endDate,
    activeKey,
  ]);

  const applyPreset = (days: 7 | 30 | 90) => {
    const latestIst = getTodayIstDateString();
    const start = shiftIsoDateString(latestIst, -(days - 1));
    setActivePreset(days);
    setStartDate(start);
    setEndDate(latestIst);
    setRangeWarning(null);
    setAppliedRange({ startDate: start, endDate: latestIst });
  };

  const applyCustomRange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate || !endDate) {
      setRangeWarning("Please select both a start date and an end date.");
      return;
    }
    const daySpan = countInclusiveDays(startDate, endDate);
    if (daySpan === null || daySpan <= 0) {
      setRangeWarning("End date must be on or after the start date.");
      return;
    }
    if (daySpan > MAX_ANALYTICS_RANGE_DAYS) {
      setRangeWarning(
        `Date range cannot exceed ${MAX_ANALYTICS_RANGE_DAYS} days (selected ${daySpan} days).`
      );
      return;
    }
    setRangeWarning(null);
    setActivePreset("custom");
    setAppliedRange({ startDate, endDate });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      {/* Header & Date Controls */}
      <div className="space-y-5 rounded-2xl border border-[#e5e2d8] bg-white p-6">
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[3px] text-[#A27C45]">
              Engagement &amp; Telemetry · Reporting Timezone: IST
            </p>
            <h2 className="mt-1.5 font-serif text-3xl text-[#14291c]">
              User Analytics
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-6 text-gray-600">
              Monitor recorded sign-ins, observed session activity, device and
              browser mix, and lifetime Kera Buddy engagement across registered
              users.
            </p>
          </div>

          {/* Preset Pills */}
          <div
            role="group"
            aria-label="Analytics date range presets"
            className="flex flex-wrap gap-2"
          >
            {([7, 30, 90] as const).map((days) => {
              const selected = activePreset === days;
              return (
                <button
                  key={days}
                  type="button"
                  onClick={() => applyPreset(days)}
                  aria-pressed={selected}
                  className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                    selected
                      ? "bg-[#14291c] text-white"
                      : "border border-[#e5e2d8] bg-[#F8F7F2]/60 text-[#14291c] hover:border-[#A27C45]"
                  }`}
                >
                  Last {days} Days
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom IST Date Range Form */}
        <form
          onSubmit={applyCustomRange}
          className="grid gap-3 border-t border-[#e5e2d8] pt-4 sm:flex sm:flex-wrap sm:items-end"
        >
          <div className="w-full sm:w-auto">
            <label
              htmlFor="analytics-start-date"
              className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500"
            >
              <Calendar className="h-3.5 w-3.5 text-[#A27C45]" />
              Start Date (IST)
            </label>
            <input
              id="analytics-start-date"
              type="date"
              value={startDate}
              max={endDate || undefined}
              onChange={(e) => {
                setStartDate(e.target.value);
                setActivePreset("custom");
              }}
              className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3 py-2 text-xs text-[#14291c] outline-none focus:border-[#A27C45] sm:w-auto"
            />
          </div>

          <div className="w-full sm:w-auto">
            <label
              htmlFor="analytics-end-date"
              className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-[1.5px] text-gray-500"
            >
              <Calendar className="h-3.5 w-3.5 text-[#A27C45]" />
              End Date (IST)
            </label>
            <input
              id="analytics-end-date"
              type="date"
              value={endDate}
              min={startDate || undefined}
              onChange={(e) => {
                setEndDate(e.target.value);
                setActivePreset("custom");
              }}
              className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3 py-2 text-xs text-[#14291c] outline-none focus:border-[#A27C45] sm:w-auto"
            />
          </div>

          <button
            type="submit"
            className="w-full rounded-full bg-[#A27C45] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#14291c] sm:w-auto sm:py-2"
          >
            Apply Range (Max {MAX_ANALYTICS_RANGE_DAYS} Days)
          </button>

          {rangeWarning && (
            <p className="w-full text-xs font-medium text-amber-800">
              {rangeWarning}
            </p>
          )}
        </form>
      </div>

      {isLoading ? (
        <div className="space-y-6">
          <AdminTableSkeleton rows={4} label="Loading analytics data..." />
        </div>
      ) : error || !analytics ? (
        <AdminErrorState
          status={error?.status ?? 0}
          title={error?.title ?? "Unable to Load Analytics"}
          message={
            error?.message ?? "Unexpected error while loading user analytics."
          }
          onRetry={() => setRetryNonce((n) => n + 1)}
        />
      ) : (
        <>
          {/* Section 1: Lifetime Database Totals */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-serif text-2xl text-[#14291c]">
                Lifetime Application &amp; AI Engagement Summary
              </h3>
              <span className="text-[11px] font-semibold uppercase tracking-[1.5px] text-[#A27C45]">
                All-Time Database Totals (Not Date-Filtered)
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
              <AdminStatCard
                label="Registered Users"
                value={analytics.engagementSummary.totalUsers}
                subtitle={`${analytics.engagementSummary.usersWithSessions} with recorded sessions`}
                icon={<Users className="h-4 w-4" />}
              />
              <AdminStatCard
                label="Total Sessions"
                value={analytics.engagementSummary.totalSessions}
                subtitle={`Avg ${analytics.engagementSummary.avgSessionsPerActiveUser} sessions per tracked user`}
                icon={<KeyRound className="h-4 w-4" />}
              />
              <AdminStatCard
                label="Recently Active Users"
                value={analytics.engagementSummary.recentlyActiveUsers}
                subtitle={`Observed activity within last ${analytics.recentlyActiveWindowMinutes} minutes (IST)`}
                icon={<Activity className="h-4 w-4" />}
              />
              <AdminStatCard
                label="AI Conversations"
                value={analytics.totalConversations}
                subtitle={`${analytics.engagementSummary.usersWithConversations} users chatted with Kera Buddy`}
                icon={<MessagesSquare className="h-4 w-4" />}
              />
              <AdminStatCard
                label="Chat History Records"
                value={analytics.totalChatMessages}
                subtitle={`Avg ${analytics.engagementSummary.avgMessagesPerConversation} messages per thread`}
                icon={<MessageSquare className="h-4 w-4" />}
              />
            </div>
          </section>

          {/* Section 2: Date-Filtered Time Series */}
          <section className="space-y-4 pt-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-serif text-2xl text-[#14291c]">
                Date-Filtered Session &amp; Registration Trends
              </h3>
              <span className="text-[11px] font-semibold uppercase tracking-[1.5px] text-[#A27C45]">
                IST Range: {analytics.startDate} to {analytics.endDate}
              </span>
            </div>

            <div className="grid gap-5 lg:grid-cols-2">
              <TrendBarChart
                title="Daily Recorded Logins"
                subtitle="Authenticated Clerk sessions created per IST calendar day."
                points={analytics.dailyLoginTrends}
                formatLabel={formatIstDayLabel}
                unitLabel="logins"
                accentColor="#14291c"
                emptyMessage="No recorded logins occurred inside this IST date range."
              />

              <TrendBarChart
                title="Observed Daily Activity (Login / Last Active)"
                subtitle="Distinct users with recorded loginAt or lastActiveAt timestamps on each IST day. Does not reconstruct intermediate multi-day sessions without event logs."
                points={analytics.dailyActiveUsersObserved}
                formatLabel={formatIstDayLabel}
                unitLabel="observed users"
                accentColor="#A27C45"
                emptyMessage="No observed user login or activity timestamps occurred inside this IST date range."
              />
            </div>

            <TrendBarChart
              title="Monthly User Registrations"
              subtitle="Application users created per IST calendar month overlapping the selected range."
              points={analytics.monthlyRegistrationTrends}
              formatLabel={formatIstMonthLabel}
              unitLabel="registrations"
              accentColor="#2f5c41"
              emptyMessage="No user registrations were recorded in months overlapping this range."
            />
          </section>

          {/* Section 3: Date-Filtered Session Distributions */}
          <section className="space-y-4 pt-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-serif text-2xl text-[#14291c]">
                Session Environment &amp; Authentication Breakdown
              </h3>
              <span className="text-[11px] font-semibold uppercase tracking-[1.5px] text-[#A27C45]">
                Sessions in Selected Range ({analytics.startDate} to{" "}
                {analytics.endDate} IST)
              </span>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              <HorizontalDistributionCard
                title="Device Distribution"
                subtitle="Share of sessions by recorded device category (missing metadata shown as Unknown)."
                items={analytics.deviceDistribution}
              />
              <HorizontalDistributionCard
                title="Browser Distribution"
                subtitle="Share of sessions by parsed browser family."
                items={analytics.browserDistribution}
              />
              <HorizontalDistributionCard
                title="Operating System Distribution"
                subtitle="Share of sessions by client operating system."
                items={analytics.operatingSystemDistribution}
              />
              <HorizontalDistributionCard
                title="Authentication Method Distribution"
                subtitle="Share of sessions by verified Clerk authentication method."
                items={analytics.loginMethodDistribution}
              />
            </div>
          </section>

          {/* Section 4: Methodology Notes */}
          {analytics.notes.length > 0 && (
            <section className="rounded-2xl border border-[#e5e2d8] bg-white p-6">
              <div className="flex items-center gap-2 text-[#14291c]">
                <Info className="h-4 w-4 text-[#A27C45]" />
                <h3 className="font-serif text-xl">
                  Backend Measurement &amp; Methodology Notes
                </h3>
              </div>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-xs leading-6 text-gray-600">
                {analytics.notes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
