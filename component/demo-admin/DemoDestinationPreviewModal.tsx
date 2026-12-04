"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { Calendar, Clock, Compass, MapPin, Pencil, X } from "lucide-react";

import {
  resolveDestinationImageSrc,
  type Destination,
} from "@/lib/api/destinations";

export default function DemoDestinationPreviewModal({
  destination,
  onClose,
}: {
  destination: Destination;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  const imgSrc = resolveDestinationImageSrc(destination.image);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-dest-preview-title"
      className="fixed inset-0 z-[80] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[#e5e2d8] bg-white shadow-2xl">
        {/* Hero Image */}
        <div className="relative h-56 w-full bg-[#14291c] sm:h-64">
          <Image
            src={imgSrc}
            alt={destination.name}
            fill
            unoptimized={imgSrc.startsWith("http")}
            sizes="(max-width: 768px) 100vw, 768px"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#14291c]/90 via-[#14291c]/30 to-transparent" />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close destination preview"
            className="absolute right-4 top-4 rounded-full bg-white/90 p-2 text-[#14291c] shadow-sm transition-colors hover:bg-white"
          >
            <X className="h-4 w-4" />
          </button>

          <div className="absolute bottom-5 left-6 right-6 text-white">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#e8c37e] px-3 py-0.5 text-[11px] font-semibold text-[#14291c]">
                {destination.category || "Uncategorised"}
              </span>
              {destination.district && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
                  <MapPin className="h-3 w-3" />
                  {destination.district}
                </span>
              )}
              <span className="rounded-full bg-black/40 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-[1.5px] text-[#e8c37e]">
                Sample Preview
              </span>
            </div>
            <h2
              id="demo-dest-preview-title"
              className="mt-2 font-serif text-2xl sm:text-3xl"
            >
              {destination.name}
            </h2>
          </div>
        </div>

        {/* Details Body */}
        <div className="space-y-6 p-6 sm:p-8">
          {(destination.cardDescription || destination.introduction) && (
            <p className="rounded-xl border border-[#e5e2d8] bg-[#F8F7F2] px-4 py-3 text-sm leading-6 text-[#14291c]">
              {destination.cardDescription || destination.introduction}
            </p>
          )}

          {destination.description && (
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[2px] text-[#A27C45]">
                Overview
              </h3>
              <p className="mt-2 text-sm leading-7 text-gray-700">
                {destination.description}
              </p>
            </div>
          )}

          {/* Quick Logistics Grid */}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 p-3.5">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[1.5px] text-[#A27C45]">
                <Calendar className="h-3.5 w-3.5" />
                Best Time
              </p>
              <p className="mt-1 text-xs font-medium text-[#14291c]">
                {destination.bestTime || "Not specified"}
              </p>
            </div>
            <div className="rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 p-3.5">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[1.5px] text-[#A27C45]">
                <Clock className="h-3.5 w-3.5" />
                Duration
              </p>
              <p className="mt-1 text-xs font-medium text-[#14291c]">
                {destination.duration || "Not specified"}
              </p>
            </div>
            <div className="rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/60 p-3.5">
              <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[1.5px] text-[#A27C45]">
                <Compass className="h-3.5 w-3.5" />
                Coordinates
              </p>
              <p className="mt-1 text-xs font-medium text-[#14291c]">
                {destination.latitude !== null && destination.longitude !== null
                  ? `${destination.latitude.toFixed(4)}, ${destination.longitude.toFixed(4)}`
                  : "Not recorded"}
              </p>
            </div>
          </div>

          {destination.highlights.length > 0 && (
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[2px] text-[#A27C45]">
                Key Highlights
              </h3>
              <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
                {destination.highlights.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 rounded-xl border border-[#e5e2d8] px-3.5 py-2.5 text-xs leading-5 text-gray-700"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#A27C45]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {destination.experiences && (
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[2px] text-[#A27C45]">
                Things to Do
              </h3>
              <p className="mt-2 text-sm leading-6 text-gray-700">
                {destination.experiences}
              </p>
            </div>
          )}

          {destination.itinerary.length > 0 && (
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[2px] text-[#A27C45]">
                Suggested Itinerary
              </h3>
              <ol className="mt-2 space-y-2">
                {destination.itinerary.map((step, idx) => (
                  <li
                    key={idx}
                    className="rounded-xl bg-[#F8F7F2] px-3.5 py-2.5 text-xs leading-5 text-[#14291c]"
                  >
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          )}

          {destination.tips && (
            <div className="rounded-xl border border-[#e5e2d8] bg-[#F8F7F2]/80 p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[2px] text-[#A27C45]">
                Travel Tips
              </p>
              <p className="mt-1.5 text-xs leading-6 text-gray-700">
                {destination.tips}
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e2d8] pt-4">
            <span className="font-mono text-[11px] text-gray-500">
              Slug: /{destination.slug}
            </span>
            <div className="flex items-center gap-2.5">
              <Link
                href={`/demo-admin/destinations/${destination.id}/edit`}
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#14291c]/20 px-4 py-2 text-xs font-semibold text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
              >
                <Pencil className="h-3.5 w-3.5" />
                Edit in Demo
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="rounded-full bg-[#14291c] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#A27C45]"
              >
                Close Preview
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
