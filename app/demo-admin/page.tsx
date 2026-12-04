"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  Eye,
  KeyRound,
  MapPin,
  MessagesSquare,
  Pencil,
  PlusCircle,
  Sparkles,
  Users,
} from "lucide-react";

import { TrendBarChart } from "@/component/admin/AdminAnalyticsCharts";
import { useDemoAdmin } from "@/component/demo-admin/DemoAdminContext";
import DemoDestinationPreviewModal from "@/component/demo-admin/DemoDestinationPreviewModal";
import { DemoStatCard } from "@/component/demo-admin/DemoStatCard";
import {
  formatIstDateTime,
  formatIstDayLabel,
  shiftIsoDateString,
} from "@/lib/api/adminUsers";
import {
  resolveDestinationImageSrc,
  type Destination,
} from "@/lib/api/destinations";
import {
  buildDemoAnalytics,
  DEMO_ANCHOR_MS,
  DEMO_TODAY_IST,
} from "@/lib/demoAdminData";

export default function DemoAdminDashboardPage() {
  const { destinations, categories, users, loginSessions, recentActivities } =
    useDemoAdmin();
  const [previewTarget, setPreviewTarget] = useState<Destination | null>(null);

  const totalSessions = users.reduce((sum, u) => sum + u.totalSessions, 0);
  const totalConversations = users.reduce(
    (sum, u) => sum + u.totalConversations,
    0
  );
  const totalChatMessages = users.reduce(
    (sum, u) => sum + u.totalChatMessages,
    0
  );
  const recentlyActiveUsers = users.filter(
    (u) => DEMO_ANCHOR_MS - Date.parse(u.lastActiveAt) <= 15 * 60_000
  ).length;
  const sessionsLast24h = loginSessions.filter(
    (s) => DEMO_ANCHOR_MS - Date.parse(s.loginAt) <= 86_400_000
  ).length;

  const maxCatCount = Math.max(1, ...categories.map((c) => c.count));
  const totalDestCount = Math.max(1, destinations.length);

  const recentDestinations = useMemo(
    () =>
      [...destinations]
        .sort((a, b) => {
          const timeA = a.updatedAt ? Date.parse(a.updatedAt) : 0;
          const timeB = b.updatedAt ? Date.parse(b.updatedAt) : 0;
          return timeB - timeA || b.id - a.id;
        })
        .slice(0, 5),
    [destinations]
  );

  const loginChartSnapshot = useMemo(
    () =>
      buildDemoAnalytics(
        users,
        loginSessions,
        shiftIsoDateString(DEMO_TODAY_IST, -13),
        DEMO_TODAY_IST
      ),
    [users, loginSessions]
  );

  return (
    <div className="w-full space-y-8">
      {/* Clean Open Page Heading & Right-Aligned Actions */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="font-serif text-[30px] leading-tight text-[#14291c] sm:text-[34px]">
            Dashboard Overview
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-gray-600 sm:text-base">
            Monitor curated Kerala destinations, sample explorer engagement,
            and simulated AI editorial updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/demo-admin/ai-content"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full border border-[#A27C45] bg-white px-5 py-2.5 text-sm font-semibold text-[#14291c] transition-colors hover:bg-[#A27C45] hover:text-white"
          >
            <Sparkles className="h-4 w-4 text-[#A27C45] transition-colors group-hover:text-white" />
            AI Content Studio
          </Link>
          <Link
            href="/demo-admin/destinations/new"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#14291c] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A27C45]"
          >
            <PlusCircle className="h-4 w-4" />
            Add Destination
          </Link>
        </div>
      </header>

      {/* Four Equal-Width Statistic Cards */}
      <section
        aria-label="Key sample metrics"
        className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4"
      >
        <DemoStatCard
          label="Sample Destinations"
          value={destinations.length}
          subtitle={`Across ${categories.length} Kerala categories`}
          icon={<MapPin className="h-5 w-5" />}
        />
        <DemoStatCard
          label="Sample Explorer Users"
          value={users.length}
          subtitle={`${recentlyActiveUsers} active in the last 15 min`}
          icon={<Users className="h-5 w-5" />}
        />
        <DemoStatCard
          label="Login Activity"
          value={totalSessions}
          subtitle={`${sessionsLast24h} sample sessions in past 24h`}
          icon={<KeyRound className="h-5 w-5" />}
        />
        <DemoStatCard
          label="Kera Buddy Chats"
          value={totalConversations}
          subtitle={`${totalChatMessages} sample messages logged`}
          icon={<MessagesSquare className="h-5 w-5" />}
        />
      </section>

      {/* Balanced Two-Column Layout: Categories Breakdown & Recently Updated */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="flex h-full flex-col justify-between rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:p-7 lg:col-span-5">
          <div>
            <div className="mb-6 flex items-baseline justify-between gap-2">
              <h3 className="font-serif text-[22px] text-[#14291c]">
                Categories Breakdown
              </h3>
              <span className="text-sm font-medium text-gray-500">
                {destinations.length} total
              </span>
            </div>

            {categories.length === 0 ? (
              <p className="text-sm leading-6 text-gray-600">
                No sample destinations remain in memory. Reset demo or add a new
                entry.
              </p>
            ) : (
              <div className="space-y-5">
                {categories.map((item) => {
                  const widthPct = Math.max(
                    12,
                    Math.round((item.count / maxCatCount) * 100)
                  );
                  const sharePct = Math.round(
                    (item.count / totalDestCount) * 100
                  );
                  return (
                    <Link
                      key={item.category}
                      href={`/demo-admin/destinations?category=${encodeURIComponent(item.category)}`}
                      className="group block"
                    >
                      <div className="mb-2 flex items-center justify-between text-sm">
                        <span className="font-medium text-[#14291c] transition-colors group-hover:text-[#A27C45]">
                          {item.category}
                        </span>
                        <span className="text-sm text-gray-600">
                          <strong className="font-semibold text-[#14291c]">
                            {item.count}
                          </strong>{" "}
                          ({sharePct}%)
                        </span>
                      </div>
                      <div className="h-2.5 overflow-hidden rounded-full bg-[#F8F7F2]">
                        <div
                          className="h-full rounded-full bg-[#A27C45] transition-all group-hover:bg-[#14291c]"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          <div className="mt-6 border-t border-[#efece4] pt-4">
            <Link
              href="/demo-admin/destinations"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#A27C45] hover:underline"
            >
              Filter catalogue by category
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>

        <div className="flex h-full flex-col justify-between rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:p-7 lg:col-span-7">
          <div>
            <div className="mb-5 flex items-baseline justify-between gap-2">
              <h3 className="font-serif text-[22px] text-[#14291c]">
                Recently Updated Destinations
              </h3>
              <Link
                href="/demo-admin/destinations"
                className="text-sm font-semibold text-[#A27C45] hover:underline"
              >
                Manage All
              </Link>
            </div>

            {recentDestinations.length === 0 ? (
              <p className="text-sm leading-6 text-gray-600">
                No destinations remain in demo state. Use Reset Demo or add a
                destination.
              </p>
            ) : (
              <div className="divide-y divide-[#efece4]">
                {recentDestinations.map((dest) => {
                  const imgSrc = resolveDestinationImageSrc(dest.image);
                  return (
                    <div
                      key={dest.id}
                      className="flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                    >
                      <div className="flex min-w-0 items-center gap-4">
                        <div className="relative h-14 w-22 shrink-0 overflow-hidden rounded-xl bg-[#F8F7F2]">
                          <Image
                            src={imgSrc}
                            alt={dest.name}
                            fill
                            unoptimized={imgSrc.startsWith("http")}
                            sizes="88px"
                            className="object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-serif text-base text-[#14291c]">
                            {dest.name}
                          </p>
                          <p className="mt-0.5 truncate text-sm text-gray-500">
                            {dest.district ? `${dest.district} · ` : ""}
                            {dest.category || "Uncategorised"} ·{" "}
                            {formatIstDateTime(dest.updatedAt, "Just now")}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewTarget(dest)}
                          aria-label={`Preview ${dest.name}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5e2d8] px-3 py-2 text-xs font-medium text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Preview</span>
                        </button>
                        <Link
                          href={`/demo-admin/destinations/${dest.id}/edit`}
                          aria-label={`Edit ${dest.name}`}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-[#e5e2d8] px-3 py-2 text-xs font-medium text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Edit</span>
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Chart Presentation & Recent Activity Timeline */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <TrendBarChart
            title="14-Day Sample Login Activity"
            subtitle="Hover bars or toggle Data Table to inspect simulated daily sessions."
            points={loginChartSnapshot.dailyLoginTrends}
            formatLabel={formatIstDayLabel}
            unitLabel="logins"
            accentColor="#14291c"
          />
        </div>

        <div className="flex h-full flex-col justify-between rounded-2xl border border-[#e5e2d8] bg-white p-6 sm:p-7 lg:col-span-5">
          <div>
            <div className="mb-6 flex items-baseline justify-between gap-2">
              <h3 className="font-serif text-[22px] text-[#14291c]">
                Recent Activity
              </h3>
              <span className="text-xs font-medium text-gray-500">
                Temporary Session Log
              </span>
            </div>

            <ol className="relative space-y-5 border-l border-[#e5e2d8] pl-5">
              {recentActivities.slice(0, 5).map((item) => (
                <li key={item.id} className="relative">
                  <span
                    aria-hidden="true"
                    className={`absolute -left-[25px] top-1.5 h-2.5 w-2.5 rounded-full ring-4 ring-white ${
                      item.category === "ai"
                        ? "bg-[#A27C45]"
                        : "bg-[#14291c]"
                    }`}
                  />
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                    <p className="text-sm font-semibold text-[#14291c]">
                      {item.title}
                    </p>
                    <span className="text-xs text-gray-500">
                      {item.timestampLabel}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-5 text-gray-600">
                    {item.detail}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#efece4] pt-4 text-sm font-semibold">
            <Link
              href="/demo-admin/analytics"
              className="inline-flex items-center gap-1.5 text-[#14291c] hover:text-[#A27C45]"
            >
              Full Analytics
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/demo-admin/login-history"
              className="inline-flex items-center gap-1.5 text-[#A27C45] hover:underline"
            >
              Login History
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      {previewTarget && (
        <DemoDestinationPreviewModal
          destination={previewTarget}
          onClose={() => setPreviewTarget(null)}
        />
      )}
    </div>
  );
}
