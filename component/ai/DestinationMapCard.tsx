"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  Maximize2,
  Navigation,
  X,
} from "lucide-react";

import type { AIDestinationMapRef } from "@/lib/api/ai";
import {
  buildGoogleMapsDirectionsUrl,
  isValidCoordinatePair,
  resolveDestinationImageSrc,
} from "@/lib/api/destinations";

const LazyTravelMap = dynamic(() => import("@/component/ai/TravelMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-[240px] items-center justify-center rounded-xl border border-[#E5E5E5] bg-[#F5F5F5] text-[12px] text-[#737373]">
      <Loader2 className="mr-2 h-4 w-4 animate-spin text-[#111111]" />
      Loading map...
    </div>
  ),
});

interface DestinationMapCardProps {
  destinations: AIDestinationMapRef[];
  mode?: "page" | "floating";
}

function formatDestinationSummary(dest: AIDestinationMapRef): string {
  const category = dest.category?.trim();
  const district = dest.district?.trim();
  const duration = dest.duration?.trim();

  const parts: string[] = [];
  if (category && district) {
    parts.push(`${category} destination in ${district}.`);
  } else if (category) {
    parts.push(`${category} destination in Kerala.`);
  } else if (district) {
    parts.push(`Located in ${district}.`);
  }
  if (duration) {
    parts.push(`Typical visit: ${duration}.`);
  }
  return parts.join(" ") || "Verified Kerala Explorer destination.";
}

export default function DestinationMapCard({
  destinations,
  mode = "page",
}: DestinationMapCardProps) {
  const validDestinations = destinations.filter((d) =>
    isValidCoordinatePair(d.latitude, d.longitude)
  );

  const [selectedId, setSelectedId] = useState<number | null>(
    validDestinations[0]?.id ?? null
  );
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFullscreen]);

  if (validDestinations.length === 0) {
    return null;
  }

  const activeDest =
    validDestinations.find((d) => d.id === selectedId) ?? validDestinations[0];

  const multiStopDirectionsUrl =
    validDestinations.length >= 2
      ? buildGoogleMapsDirectionsUrl(validDestinations)
      : null;

  const singleDirectionsUrl = buildGoogleMapsDirectionsUrl([activeDest]);
  const activeImgSrc = resolveDestinationImageSrc(activeDest.image);

  const mapHeightClass =
    mode === "floating" ? "h-[240px]" : "h-[260px] sm:h-[300px]";

  return (
    <div className="mt-3.5 max-w-full overflow-hidden rounded-2xl border border-[#E5E5E5] bg-white">
      {/* Minimal Map Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E5E5] bg-[#F5F5F5] px-3.5 py-2.5 text-[#111111]">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 shrink-0 text-[#111111]" strokeWidth={1.75} />
          <span className="text-[12px] font-semibold">
            Travel Map ({validDestinations.length}{" "}
            {validDestinations.length === 1 ? "stop" : "stops"})
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {multiStopDirectionsUrl && (
            <a
              href={multiStopDirectionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-[#E5E5E5] bg-white px-2.5 py-1 text-[11px] font-medium text-[#111111] transition-colors hover:bg-[#F5F5F5]"
            >
              <Navigation className="h-3 w-3" strokeWidth={1.75} />
              Route Stops
            </a>
          )}

          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            aria-label="Expand interactive map to full screen"
            className="inline-flex items-center gap-1 rounded-full border border-[#E5E5E5] bg-white px-2.5 py-1 text-[11px] font-medium text-[#111111] transition-colors hover:bg-[#F5F5F5]"
          >
            <Maximize2 className="h-3 w-3" strokeWidth={1.75} />
            Expand
          </button>
        </div>
      </div>

      {/* Interactive Leaflet Map */}
      <div className="p-2.5">
        <LazyTravelMap
          destinations={validDestinations}
          activeDestinationId={activeDest.id}
          onSelectDestination={(dest) => setSelectedId(dest.id)}
          heightClassName={mapHeightClass}
          enableScrollWheelZoom={false}
        />

        {/* Numbered Stop Selector Pills */}
        {validDestinations.length > 1 && (
          <div className="mt-2.5 flex max-w-full gap-1.5 overflow-x-auto pb-1">
            {validDestinations.map((dest, idx) => {
              const orderNum = dest.order || idx + 1;
              const isSelected = dest.id === activeDest.id;
              return (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => setSelectedId(dest.id)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[12px] font-medium transition-colors ${
                    isSelected
                      ? "border-black bg-black text-white"
                      : "border-[#E5E5E5] bg-white text-[#111111] hover:bg-[#F5F5F5]"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-semibold ${
                      isSelected
                        ? "bg-white text-black"
                        : "bg-[#F5F5F5] text-[#111111]"
                    }`}
                  >
                    {orderNum}
                  </span>
                  <span>{dest.name}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Active Verified Destination Card */}
        <div className="mt-2.5 flex flex-col gap-3 rounded-xl border border-[#E5E5E5] bg-white p-3 sm:flex-row sm:items-start">
          <div className="relative h-28 w-full shrink-0 overflow-hidden rounded-lg bg-[#F5F5F5] sm:h-24 sm:w-28">
            <Image
              src={activeImgSrc}
              alt={activeDest.name}
              fill
              unoptimized={activeImgSrc.startsWith("http")}
              sizes="120px"
              className="object-cover"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 text-[12px] text-[#737373]">
              <span className="font-medium text-[#111111]">
                Stop {activeDest.order || 1}
              </span>
              {activeDest.district && (
                <>
                  <span>·</span>
                  <span>{activeDest.district}</span>
                </>
              )}
              {activeDest.duration && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" strokeWidth={1.75} />
                    {activeDest.duration}
                  </span>
                </>
              )}
            </div>

            <h4 className="mt-1 truncate text-[15px] font-semibold text-[#111111]">
              {activeDest.name}
            </h4>

            <p className="mt-1 text-[13px] leading-snug text-[#737373]">
              {formatDestinationSummary(activeDest)}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Link
                href={`/destination/${activeDest.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-black px-3 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#262626]"
              >
                View Destination
                <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
              </Link>

              {singleDirectionsUrl && (
                <a
                  href={singleDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5E5] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111111] transition-colors hover:bg-[#F5F5F5]"
                >
                  <Navigation className="h-3 w-3" strokeWidth={1.75} />
                  Get Directions
                </a>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Fullscreen Map Expansion Dialog */}
      {isFullscreen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Expanded Kerala Explorer travel map"
          className="kera-chatbot-theme fixed inset-0 z-[80] flex flex-col bg-black/60 p-3 sm:p-6"
        >
          <div className="mx-auto flex h-full w-full max-w-5xl flex-col overflow-hidden rounded-[18px] border border-[#E5E5E5] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] bg-white px-4 py-3 text-[#111111] sm:px-6">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-[#111111]" strokeWidth={1.75} />
                <h3 className="text-[16px] font-semibold">
                  Interactive Travel Map
                </h3>
              </div>

              <div className="flex items-center gap-2">
                {multiStopDirectionsUrl && (
                  <a
                    href={multiStopDirectionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E5E5] bg-white px-3 py-1.5 text-[12px] font-medium text-[#111111] transition-colors hover:bg-[#F5F5F5]"
                  >
                    <Navigation className="h-3.5 w-3.5" strokeWidth={1.75} />
                    Directions (All Stops)
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => setIsFullscreen(false)}
                  aria-label="Close expanded map"
                  className="rounded-lg p-1.5 text-[#111111] transition-colors hover:bg-[#F5F5F5]"
                >
                  <X className="h-5 w-5" strokeWidth={1.75} />
                </button>
              </div>
            </div>

            <div className="min-h-0 flex-1 p-3 sm:p-4">
              <LazyTravelMap
                destinations={validDestinations}
                activeDestinationId={activeDest.id}
                onSelectDestination={(dest) => setSelectedId(dest.id)}
                heightClassName="h-full min-h-[340px]"
                enableScrollWheelZoom
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5E5E5] bg-[#F5F5F5] px-4 py-3 text-[12px]">
              <div className="flex flex-wrap items-center gap-2">
                {validDestinations.map((dest, idx) => (
                  <button
                    key={dest.id}
                    type="button"
                    onClick={() => setSelectedId(dest.id)}
                    className={`rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
                      dest.id === activeDest.id
                        ? "border-black bg-black text-white"
                        : "border-[#E5E5E5] bg-white text-[#111111] hover:bg-[#F5F5F5]"
                    }`}
                  >
                    {dest.order || idx + 1}. {dest.name}
                  </button>
                ))}
              </div>

              <Link
                href={`/destination/${activeDest.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-black px-4 py-1.5 text-[12px] font-medium text-white transition-colors hover:bg-[#262626]"
              >
                View {activeDest.name}
                <ExternalLink className="h-3 w-3" strokeWidth={1.75} />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
