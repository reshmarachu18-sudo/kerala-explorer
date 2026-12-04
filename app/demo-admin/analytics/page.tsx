"use client";

import { useMemo, useState, type FormEvent } from "react";
import {
  Calendar,
  KeyRound,
  MessageSquare,
  MessagesSquare,
  Users,
} from "lucide-react";

import {
  HorizontalDistributionCard,
  TrendBarChart,
} from "@/component/admin/AdminAnalyticsCharts";
import { useDemoAdmin } from "@/component/demo-admin/DemoAdminContext";
import { DemoStatCard } from "@/component/demo-admin/DemoStatCard";
import {
  countInclusiveDays,
  formatIstDayLabel,
  formatIstMonthLabel,
  MAX_ANALYTICS_RANGE_DAYS,
  shiftIsoDateString,
} from "@/lib/api/adminUsers";
import { buildDemoAnalytics, getDemoTodayIst } from "@/lib/demoAdminData";

type PresetDays = 7 | 30 | 90 | "custom";

export default function DemoAdminAnalyticsPage() {
  const { users, loginSessions } = useDemoAdmin();

  const [todayIst] = useState(() => getDemoTodayIst());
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

  const analytics = useMemo(
    () =>
      buildDemoAnalytics(
        users,
        loginSessions,
        appliedRange.startDate,
        appliedRange.endDate
      ),
    [users, loginSessions, appliedRange.startDate, appliedRange.endDate]
  );

  const applyPreset = (days: 7 | 30 | 90) => {
    const start = shiftIsoDateString(todayIst, -(days - 1));
    setActivePreset(days);
    setStartDate(start);
    setEndDate(todayIst);
    setRangeWarning(null);
    setAppliedRange({ startDate: start, endDate: todayIst });
  };

  const applyCustomRange = (e: FormEvent) => {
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
    <div className="w-full space-y-6">
      {/* Open Heading & Date Controls */}
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <h2 className="font-serif text-[28px] leading-tight text-[#14291c] sm:text-[32px]">
            Sample User Analytics
          </h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-gray-600 sm:text-base">
            Interactive telemetry charts computed client-side from synthetic
            user registrations and fictional session logs.
          </p>
        </div>

        <div
          role="group"
          aria-label="Analytics date range presets"
          className="flex shrink-0 flex-wrap gap-2"
        >
          {([7, 30, 90] as const).map((days) => {
            const selected = activePreset === days;
            return (
              <button
                key={days}
                type="button"
                onClick={() => applyPreset(days)}
                aria-pressed={selected}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  selected
                    ? "bg-[#14291c] text-white"
                    : "border border-[#e5e2d8] bg-white text-[#14291c] hover:border-[#A27C45]"
                }`}
              >
                Last {days} Days
              </button>
            );
          })}
        </div>
      </div>

      {/* Custom Date Range Card */}
      <form
        onSubmit={applyCustomRange}
        className="flex flex-col gap-4 rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:flex-row sm:flex-wrap sm:items-end"
      >
        <div className="w-full sm:w-auto">
          <label
            htmlFor="demo-analytics-start"
            className="flex items-center gap-1.5 text-sm font-medium text-[#14291c]"
          >
            <Calendar className="h-4 w-4 text-[#A27C45]" />
            Start Date (IST)
          </label>
          <input
            id="demo-analytics-start"
            type="date"
            value={startDate}
            max={endDate || undefined}
            onChange={(e) => {
              setStartDate(e.target.value);
              setActivePreset("custom");
            }}
            className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3.5 py-2 text-sm text-[#14291c] outline-none focus:border-[#A27C45] sm:w-auto"
          />
        </div>

        <div className="w-full sm:w-auto">
          <label
            htmlFor="demo-analytics-end"
            className="flex items-center gap-1.5 text-sm font-medium text-[#14291c]"
          >
            <Calendar className="h-4 w-4 text-[#A27C45]" />
            End Date (IST)
          </label>
          <input
            id="demo-analytics-end"
            type="date"
            value={endDate}
            min={startDate || undefined}
            onChange={(e) => {
              setEndDate(e.target.value);
              setActivePreset("custom");
            }}
            className="mt-1.5 w-full rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 px-3.5 py-2 text-sm text-[#14291c] outline-none focus:border-[#A27C45] sm:w-auto"
          />
        </div>

        <button
          type="submit"
          className="w-full rounded-full bg-[#A27C45] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#14291c] sm:w-auto"
        >
          Apply Range
        </button>

        {rangeWarning && (
          <p className="w-full text-sm font-medium text-amber-800">
            {rangeWarning}
          </p>
        )}
      </form>

      {/* Equal-Width 4-Card KPI Row */}
      <section className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        <DemoStatCard
          label="Sample Users"
          value={analytics.summary.totalUsers}
          subtitle={`${analytics.summary.usersInRangeRegistrations} joined in window · ${analytics.summary.recentlyActiveUsers} active`}
          icon={<Users className="h-5 w-5" />}
        />
        <DemoStatCard
          label="Total Sessions"
          value={analytics.summary.totalSessions}
          subtitle={`${analytics.summary.sessionsInRange} in range · Avg ${analytics.summary.avgSessionsPerUser}/user`}
          icon={<KeyRound className="h-5 w-5" />}
        />
        <DemoStatCard
          label="AI Conversations"
          value={analytics.summary.totalConversations}
          subtitle="Simulated Kera Buddy travel chats"
          icon={<MessagesSquare className="h-5 w-5" />}
        />
        <DemoStatCard
          label="Chat Messages"
          value={analytics.summary.totalChatMessages}
          subtitle={`Avg ${analytics.summary.avgMessagesPerConversation} messages per conversation`}
          icon={<MessageSquare className="h-5 w-5" />}
        />
      </section>

      {/* Time Series Charts */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-serif text-[20px] text-[#14291c] sm:text-[22px]">
            Registrations, Login Activity &amp; Engagement
          </h3>
          <span className="text-sm font-medium text-[#A27C45]">
            {analytics.startDate} to {analytics.endDate} IST
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <TrendBarChart
            title="Login Activity"
            subtitle="Simulated authenticated sign-ins across the selected IST range."
            points={analytics.dailyLoginTrends}
            formatLabel={formatIstDayLabel}
            unitLabel="logins"
            accentColor="#14291c"
          />

          <TrendBarChart
            title="User Engagement"
            subtitle="Distinct fictional users observed with session activity per IST day."
            points={analytics.dailyEngagementTrends}
            formatLabel={formatIstDayLabel}
            unitLabel="active users"
            accentColor="#A27C45"
          />
        </div>

        <TrendBarChart
          title="User Registrations"
          subtitle="Sample account sign-ups across calendar months overlapping the selected range."
          points={analytics.monthlyRegistrationTrends}
          formatLabel={formatIstMonthLabel}
          unitLabel="registrations"
          accentColor="#2f5c41"
        />
      </section>

      {/* Distributions */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-serif text-[20px] text-[#14291c] sm:text-[22px]">
            Device, Browser &amp; Session Distributions
          </h3>
          <span className="text-sm font-medium text-[#A27C45]">
            {analytics.summary.sessionsInRange} sessions in selected range
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <HorizontalDistributionCard
            title="Device Distribution"
            subtitle="Share of simulated sessions by client device category."
            items={analytics.deviceDistribution}
          />
          <HorizontalDistributionCard
            title="Browser Distribution"
            subtitle="Share of simulated sessions by browser family."
            items={analytics.browserDistribution}
          />
          <HorizontalDistributionCard
            title="Operating System Distribution"
            subtitle="Share of simulated sessions by client operating system."
            items={analytics.operatingSystemDistribution}
          />
          <HorizontalDistributionCard
            title="Authentication Method Distribution"
            subtitle="Simulated OAuth, OTP, and Passkey mix."
            items={analytics.loginMethodDistribution}
          />
        </div>
      </section>
    </div>
  );
}
