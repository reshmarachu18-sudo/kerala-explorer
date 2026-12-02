"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

interface Season {
  id: string;
  name: string;
  localName: string;
  period: string;
  tagline: string;
  description: string;
  temp: string;
  rainfall: string;
  bestFor: string;
  image: string;
  highlights: string[];
  quote: string;
  accentColor: string;
}

const SEASONS: Season[] = [
  {
    id: "monsoon",
    name: "Southwest Monsoon",
    localName: "Edavappathi",
    period: "June – August",
    tagline: "The Rejuvenating Deluge",
    description:
      "When the Arabian Sea clouds breach the Western Ghats, Kerala awakens in explosive emerald. The air cools, rivers roar over jungle precipices, and ancient Ayurvedic physicians recommend traditional panchakarma treatments as the body's pores open to the healing monsoon.",
    temp: "22°C – 28°C",
    rainfall: "High / Torrential",
    bestFor: "Ayurvedic Detox & Surging Waterfalls",
    image: "/mansoon.jpg",
    highlights: [
      "Surging Athirappilly Waterfalls",
      "Traditional Monsoon Ayurveda Treatments",
      "Misty Tea Estates in Munnar",
      "Rain-soaked Village Canoe Rides",
    ],
    quote:
      "When the sky breaks open, the land drinks deep and every valley awakens in vivid green.",
    accentColor: "#3B82F6",
  },
  {
    id: "harvest",
    name: "The Harvest & Regattas",
    localName: "Chingam & Onam",
    period: "September – November",
    tagline: "Mirror Canals & Golden Fields",
    description:
      "As the rains subside, calm returns to the backwaters. The legendary Snake Boat Races (Vallam Kali) ignite Vembanad Lake with synchronized 100-man crews, and homes across the state welcome King Mahabali with floral carpets and multi-course Sadhya banquets.",
    temp: "24°C – 31°C",
    rainfall: "Moderate & Refreshing",
    bestFor: "Houseboat Cruises & Snake Boat Races",
    image: "/vallamkali.jpg",
    highlights: [
      "Nehru Trophy Snake Boat Regattas",
      "Grand Onam Sadhya Feasts",
      "Overnight Houseboat Cruises in Alleppey",
      "Post-rain Birdwatching in Kumarakom",
    ],
    quote:
      "Mirror-still canals reflect golden skies while 100-oared chundan vallams race across the lake.",
    accentColor: "#F59E0B",
  },
  {
    id: "winter",
    name: "Cool Highlands & Rituals",
    localName: "Makaram Glow",
    period: "December – February",
    tagline: "Misty Dawns & Sacred Fires",
    description:
      "Kerala's most temperate and inviting season. Frost dusts the highest peaks of Munnar at sunrise, the Arabian Sea laps gently against red laterite cliffs at Varkala, and temple courtyards in North Malabar burn with sacred fires during divine Theyyam ceremonies.",
    temp: "16°C – 28°C",
    rainfall: "Minimal / Crisp Skies",
    bestFor: "High-Altitude Treks, Beaches & Theyyam",
    image: "/theyyam.jpg",
    highlights: [
      "Sacred Firelit Theyyam Rituals in Kannur",
      "Sunrise Treks in Munnar & Meesapulimala",
      "Golden Hour Sunsets at Varkala Cliff",
      "Spice Plantation Harvest in Wayanad",
    ],
    quote:
      "Crisp morning mists in the cardamom hills give way to blazing temple fires and masked deities.",
    accentColor: "#10B981",
  },
  {
    id: "summer",
    name: "Culture & Poorams",
    localName: "Medam Festivals",
    period: "March – May",
    tagline: "Temple Drums & Golden Sunsets",
    description:
      "The warm pre-monsoon months are defined by Kerala's most grand cultural spectacles. The world-famous Thrissur Pooram gathers thousands of percussionists under towering temple umbrellas, while tropical evenings reward travelers with quiet ocean breezes.",
    temp: "28°C – 35°C",
    rainfall: "Warm & Tropical",
    bestFor: "Temple Festivals, Art Forms & Coastal Escapes",
    image: "/elephant.jpg",
    highlights: [
      "The Legendary Thrissur Pooram Spectacle",
      "Classical Kathakali & Koodiyattam Evenings",
      "Calm Sea Kayaking in Marari & Bekal",
      "Fresh Coastal Mango & Coconut Delicacies",
    ],
    quote:
      "Rhythmic temple drums resound through ancient towns as majestic processions move under silk parasols.",
    accentColor: "#EF4444",
  },
];

export default function SeasonsSection() {
  const [activeSeason, setActiveSeason] = useState<Season>(SEASONS[0]);

  return (
    <section
      id="seasons"
      className="relative overflow-hidden bg-[#122318] py-20 text-[#FAF8F5] sm:py-28 lg:py-32"
    >
      {/* Background ambient texture */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.04]"
        style={{
          backgroundImage: "radial-gradient(#E8C37E 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <div className="relative mx-auto max-w-[1400px] px-4 sm:px-8 lg:px-16">
        {/* ── HEADER ── */}
        <div className="max-w-3xl">
          <div className="flex items-center gap-3">
            <span className="h-px w-10 bg-[#C8A96E]" />
            <p className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#C8A96E] sm:tracking-[0.3em]">
              The Rhythms of God&apos;s Own Country
            </p>
          </div>

          <h2 className="mt-5 font-serif text-[clamp(2rem,5.8vw,3.625rem)] font-normal leading-[1.15] tracking-tight text-[#FAF8F5]">
            Four Seasons. <br />
            <span className="italic text-[#E8C37E]">Four Different Worlds.</span>
          </h2>

          <p className="mt-5 text-[15px] leading-[1.85] text-[#BAC4B8] sm:text-base">
            Kerala never wears the same face twice. From thunderous monsoon skies
            to cool hill-station mornings and festival drumbeats, choose the rhythm
            that matches your journey.
          </p>
        </div>

        {/* ── SEASON SELECTOR TABS ── */}
        <div className="mt-12 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          {SEASONS.map((season) => {
            const isSelected = activeSeason.id === season.id;
            return (
              <button
                key={season.id}
                onClick={() => setActiveSeason(season)}
                className={`group relative rounded-xl border p-3 text-left transition-all duration-300 sm:p-5 ${
                  isSelected
                    ? "border-[#E8C37E] bg-[#1A3324] shadow-xl shadow-black/40"
                    : "border-white/10 bg-white/[0.03] hover:border-white/25 hover:bg-white/[0.06]"
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span
                    className={`text-[10px] font-bold uppercase tracking-wider ${
                      isSelected ? "text-[#E8C37E]" : "text-[#8E9A8B]"
                    }`}
                  >
                    {season.period}
                  </span>
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full transition-transform duration-300 ${
                      isSelected ? "scale-100 bg-[#E8C37E]" : "scale-0 bg-transparent"
                    }`}
                  />
                </div>

                <h3 className="mt-2 font-serif text-base font-normal leading-snug text-white sm:text-lg lg:text-xl">
                  {season.name}
                </h3>

                <p className="mt-1 text-xs italic text-[#A6B4A3]">
                  {season.localName}
                </p>
              </button>
            );
          })}
        </div>

        {/* ── ACTIVE SEASON SHOWCASE ── */}
        <div className="mt-12 grid items-center gap-10 rounded-2xl border border-white/10 bg-[#162B1E] p-6 sm:p-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-14 lg:p-12">
          {/* LEFT: Seasonal Story & Climate Badges */}
          <div className="flex flex-col justify-between">
            <div>
              {/* Tag & Local Name */}
              <div className="inline-flex items-center gap-2 rounded-full border border-[#C8A96E]/30 bg-[#C8A96E]/10 px-3.5 py-1 text-[10px] font-bold uppercase tracking-widest text-[#E8C37E]">
                <span>{activeSeason.localName}</span>
                <span>·</span>
                <span>{activeSeason.period}</span>
              </div>

              <h3 className="mt-4 font-serif text-[32px] font-normal leading-tight text-white sm:text-[40px]">
                {activeSeason.tagline}
              </h3>

              <p className="mt-5 text-[15px] leading-[1.85] text-[#C4CFC2] sm:text-base">
                {activeSeason.description}
              </p>

              {/* Climate & Vibe Stats Pill Bar */}
              <div className="mt-8 grid grid-cols-2 gap-4 rounded-xl border border-white/10 bg-black/25 p-4 sm:grid-cols-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A6B4A3]">
                    Temperature
                  </p>
                  <p className="mt-1 text-base font-bold text-white sm:text-lg">
                    {activeSeason.temp}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A6B4A3]">
                    Rainfall Pattern
                  </p>
                  <p className="mt-1 text-base font-bold text-white sm:text-lg">
                    {activeSeason.rainfall}
                  </p>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#A6B4A3]">
                    Signature Vibe
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#E8C37E] sm:text-sm">
                    {activeSeason.bestFor}
                  </p>
                </div>
              </div>

              {/* Highlights Checklist */}
              <div className="mt-8">
                <p className="text-xs font-bold uppercase tracking-widest text-[#C8A96E]">
                  Curated Seasonal Highlights
                </p>
                <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
                  {activeSeason.highlights.map((item, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2.5 text-xs text-[#BAC4B8] sm:text-[13px]"
                    >
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#E8C37E]/20 text-[10px] text-[#E8C37E]">
                        ✓
                      </span>
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Action CTA */}
            <div className="mt-10 flex flex-wrap items-center gap-5 pt-4">
              <Link
                href="/destination"
                className="group inline-flex items-center gap-3 rounded-full bg-[#E8C37E] px-7 py-3 text-xs font-bold uppercase tracking-wider text-[#122318] shadow-lg shadow-black/30 transition-all duration-300 hover:scale-105 hover:bg-white"
              >
                <span>Plan a {activeSeason.name.split(" ")[0]} Journey</span>
                <span className="transition-transform duration-300 group-hover:translate-x-1">
                  ↗
                </span>
              </Link>

              <span className="text-xs text-[#8E9A8B]">
                Peak seasonal bookings open
              </span>
            </div>
          </div>

          {/* RIGHT: Visual Luxury Photo Card */}
          <div className="relative">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-xl border border-white/15 bg-[#0D1911] shadow-2xl sm:min-h-[420px]">
              <Image
                key={activeSeason.image}
                src={activeSeason.image}
                alt={activeSeason.name}
                fill
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="object-cover transition-transform duration-1000 ease-out hover:scale-105"
                priority
              />

              {/* Ambient lighting gradients */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />

              {/* Quote overlay on bottom */}
              <div className="absolute bottom-6 left-6 right-6">
                <p className="font-serif text-sm italic leading-relaxed text-[#F3EDE2] sm:text-base">
                  &ldquo;{activeSeason.quote}&rdquo;
                </p>
                <div className="mt-4 flex items-center justify-between border-t border-white/20 pt-3">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-[#E8C37E]">
                    {activeSeason.name}
                  </span>
                  <span className="text-[10px] text-white/60">
                    Kerala, India
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
