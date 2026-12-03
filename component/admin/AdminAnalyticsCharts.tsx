"use client";

import { useId, useState } from "react";
import { Table } from "lucide-react";

import type { DistributionItem, TrendPoint } from "@/lib/api/adminUsers";

const DISTRIBUTION_PALETTE = [
  "#14291c",
  "#A27C45",
  "#2f5c41",
  "#c69d5d",
  "#4c7a5e",
  "#8a7352",
];

export function TrendBarChart({
  title,
  subtitle,
  points,
  formatLabel,
  unitLabel,
  accentColor = "#14291c",
  emptyMessage = "No recorded entries in the selected date range.",
}: {
  title: string;
  subtitle: string;
  points: TrendPoint[];
  formatLabel: (period: string) => string;
  unitLabel: string;
  accentColor?: string;
  emptyMessage?: string;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [showTable, setShowTable] = useState(false);
  const titleId = useId();

  const totalCount = points.reduce((sum, item) => sum + item.count, 0);
  const maxValue = Math.max(1, ...points.map((item) => item.count));
  const peakPoint = points.reduce<TrendPoint | null>(
    (best, item) => (!best || item.count > best.count ? item : best),
    null
  );

  const svgWidth = 640;
  const svgHeight = 220;
  const padLeft = 36;
  const padRight = 12;
  const padTop = 18;
  const padBottom = 34;
  const plotWidth = svgWidth - padLeft - padRight;
  const plotHeight = svgHeight - padTop - padBottom;

  const slotWidth = points.length > 0 ? plotWidth / points.length : plotWidth;
  const barWidth = Math.max(4, Math.min(28, slotWidth * 0.65));

  const tickStep =
    points.length <= 7
      ? 1
      : points.length <= 16
        ? 2
        : Math.ceil(points.length / 6);

  const yTicks = Array.from(
    new Set([0, Math.ceil(maxValue / 2), maxValue])
  ).sort((a, b) => a - b);

  const activePoint =
    hoveredIndex !== null && points[hoveredIndex] ? points[hoveredIndex] : null;

  return (
    <section
      aria-labelledby={titleId}
      className="flex h-full flex-col rounded-2xl border border-[#e5e2d8] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 id={titleId} className="font-serif text-xl text-[#14291c]">
            {title}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-gray-500">
            {subtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowTable((prev) => !prev)}
          aria-expanded={showTable}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#e5e2d8] px-3 py-1.5 text-[11px] font-medium text-[#14291c] transition-colors hover:border-[#A27C45]"
        >
          <Table className="h-3.5 w-3.5" />
          {showTable ? "Chart View" : "Data Table"}
        </button>
      </div>

      {/* Live readout strip */}
      <div className="mt-4 flex min-h-[28px] flex-wrap items-center justify-between gap-2 rounded-xl bg-[#F8F7F2] px-3.5 py-2 text-xs">
        {activePoint ? (
          <p className="font-medium text-[#14291c]">
            {formatLabel(activePoint.period)}:{" "}
            <span className="font-semibold text-[#A27C45]">
              {activePoint.count}
            </span>{" "}
            {unitLabel}
          </p>
        ) : (
          <p className="text-gray-600">
            Period total:{" "}
            <span className="font-semibold text-[#14291c]">{totalCount}</span>{" "}
            {unitLabel}
          </p>
        )}
        {peakPoint && totalCount > 0 && (
          <p className="text-gray-500">
            Peak:{" "}
            <span className="font-medium text-[#14291c]">
              {formatLabel(peakPoint.period)} ({peakPoint.count})
            </span>
          </p>
        )}
      </div>

      {points.length === 0 || totalCount === 0 ? (
        <div className="mt-5 flex min-h-[180px] flex-1 items-center justify-center rounded-xl border border-dashed border-[#e5e2d8] bg-[#F8F7F2]/40 p-6 text-center">
          <p className="max-w-sm text-xs leading-relaxed text-gray-500">
            {emptyMessage}
          </p>
        </div>
      ) : showTable ? (
        <div className="mt-4 max-h-60 overflow-x-auto overflow-y-auto rounded-xl border border-[#e5e2d8]">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-[#F8F7F2] text-[10px] font-semibold uppercase tracking-[1.5px] text-gray-500">
              <tr>
                <th className="px-3.5 py-2.5">Period (IST)</th>
                <th className="px-3.5 py-2.5 text-right">{unitLabel}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#e5e2d8]">
              {points.map((point) => (
                <tr key={point.period}>
                  <td className="px-3.5 py-2 text-[#14291c]">
                    {formatLabel(point.period)} ({point.period})
                  </td>
                  <td className="px-3.5 py-2 text-right font-semibold text-[#14291c]">
                    {point.count}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mt-4 w-full">
          <svg
            viewBox={`0 0 ${svgWidth} ${svgHeight}`}
            role="img"
            aria-label={`${title}. Period total ${totalCount} ${unitLabel}.`}
            className="h-auto w-full select-none"
          >
            <title>{title}</title>
            {/* Horizontal Grid Lines */}
            {yTicks.map((tick) => {
              const y = padTop + plotHeight - (tick / maxValue) * plotHeight;
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    x2={svgWidth - padRight}
                    y1={y}
                    y2={y}
                    stroke="#e5e2d8"
                    strokeDasharray={tick === 0 ? undefined : "3 3"}
                    strokeWidth={1}
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize={10}
                    fill="#6b7280"
                  >
                    {tick}
                  </text>
                </g>
              );
            })}

            {/* Bars */}
            {points.map((point, index) => {
              const barHeight =
                point.count > 0
                  ? Math.max(3, (point.count / maxValue) * plotHeight)
                  : 0;
              const x =
                padLeft + index * slotWidth + (slotWidth - barWidth) / 2;
              const y = padTop + plotHeight - barHeight;
              const isSelected = hoveredIndex === index;
              const showLabel =
                index % tickStep === 0 || index === points.length - 1;

              return (
                <g key={point.period}>
                  {/* Invisible wider hit target for smooth hover and keyboard focus */}
                  <rect
                    x={padLeft + index * slotWidth}
                    y={padTop}
                    width={slotWidth}
                    height={plotHeight}
                    fill="transparent"
                    tabIndex={0}
                    role="listitem"
                    aria-label={`${formatLabel(point.period)}: ${point.count} ${unitLabel}`}
                    onMouseEnter={() => setHoveredIndex(index)}
                    onMouseLeave={() => setHoveredIndex(null)}
                    onFocus={() => setHoveredIndex(index)}
                    onBlur={() => setHoveredIndex(null)}
                    className="cursor-pointer outline-none"
                  />
                  {barHeight > 0 && (
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={barHeight}
                      rx={Math.min(4, barWidth / 2)}
                      fill={isSelected ? "#A27C45" : accentColor}
                      className="pointer-events-none transition-colors"
                    />
                  )}
                  {showLabel && (
                    <text
                      x={padLeft + index * slotWidth + slotWidth / 2}
                      y={svgHeight - 10}
                      textAnchor="middle"
                      fontSize={10}
                      fill="#6b7280"
                    >
                      {formatLabel(point.period)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      )}
    </section>
  );
}

export function HorizontalDistributionCard({
  title,
  subtitle,
  items,
  emptyMessage = "No recorded sessions in this date range.",
}: {
  title: string;
  subtitle: string;
  items: DistributionItem[];
  emptyMessage?: string;
}) {
  const titleId = useId();
  const total = items.reduce((sum, item) => sum + item.count, 0);

  return (
    <section
      aria-labelledby={titleId}
      className="flex h-full flex-col rounded-2xl border border-[#e5e2d8] bg-white p-5 sm:p-6"
    >
      <div>
        <h3 id={titleId} className="font-serif text-xl text-[#14291c]">
          {title}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-gray-500">{subtitle}</p>
      </div>

      {items.length === 0 || total === 0 ? (
        <div className="mt-5 flex min-h-[140px] flex-1 items-center justify-center rounded-xl border border-dashed border-[#e5e2d8] bg-[#F8F7F2]/40 p-5 text-center">
          <p className="text-xs leading-relaxed text-gray-500">
            {emptyMessage}
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-4">
          {items.map((item, idx) => {
            const isUnknown = item.label.trim().toLowerCase() === "unknown";
            const barColor = isUnknown
              ? "#9ca3af"
              : DISTRIBUTION_PALETTE[idx % DISTRIBUTION_PALETTE.length];
            return (
              <div key={item.label} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="truncate font-medium text-[#14291c]">
                    {item.label}
                  </span>
                  <span className="shrink-0 font-semibold text-gray-700">
                    {item.count}{" "}
                    <span className="font-normal text-gray-500">
                      ({item.percentage}%)
                    </span>
                  </span>
                </div>
                <div
                  className="h-2.5 w-full overflow-hidden rounded-full bg-[#F8F7F2]"
                  role="progressbar"
                  aria-label={`${item.label}: ${item.percentage}%`}
                  aria-valuenow={item.percentage}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${Math.max(item.percentage > 0 ? 4 : 0, Math.min(100, item.percentage))}%`,
                      backgroundColor: barColor,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
