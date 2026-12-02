
"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  resolveDestinationImageSrc,
  type Destination,
  type DestinationCategoryCount,
} from "@/lib/api/destinations";

interface Props {
  place: Destination;
  related: Destination[];
  categories: DestinationCategoryCount[];
}

const paragraphClass =
  "whitespace-pre-line text-[16px] leading-[1.95] text-[#555555]";

const headingClass =
  "mb-5 font-serif text-[28px] font-normal leading-tight text-[#14291c] md:text-[34px]";

export default function DestinationBlogClient({
  place,
  related,
  categories,
}: Props) {
  const [copied, setCopied] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

  const shareTimer = useRef<number | null>(null);

  // Calculate article reading time
  const articleText = [
    place.description ?? "",
    place.introduction ?? "",
    place.experiences ?? "",
    place.bestTime ?? "",
    place.gettingThere ?? "",
    place.stay ?? "",
    place.tips ?? "",
    ...(place.highlights ?? []),
    ...(place.itinerary ?? []),
  ].join(" ");

  const readingTime = Math.max(
    1,
    Math.ceil(articleText.trim().split(/\s+/).length / 200)
  );

  // Reading progress
  useEffect(() => {
    const handleScroll = () => {
      const height =
        document.documentElement.scrollHeight -
        window.innerHeight;

      setScrollProgress(
        height > 0
          ? Math.min(100, (window.scrollY / height) * 100)
          : 0
      );
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () =>
      window.removeEventListener("scroll", handleScroll);
  }, []);

  // Check saved destinations
  useEffect(() => {
    let animId: number | null = null;
    let isMounted = true;

    try {
      const saved = JSON.parse(
        localStorage.getItem("kerala_saved_destinations") || "[]"
      );
      const isDestinationSaved = saved.includes(place.slug);

      animId = requestAnimationFrame(() => {
        if (isMounted) {
          setIsSaved(isDestinationSaved);
        }
      });
    } catch {
      animId = requestAnimationFrame(() => {
        if (isMounted) {
          setIsSaved(false);
        }
      });
    }

    return () => {
      isMounted = false;
      if (animId !== null) {
        cancelAnimationFrame(animId);
      }
    };
  }, [place.slug]);

  // Save destination
  const toggleSave = () => {
    try {
      const saved: string[] = JSON.parse(
        localStorage.getItem("kerala_saved_destinations") || "[]"
      );

      const updated = saved.includes(place.slug)
        ? saved.filter((slug) => slug !== place.slug)
        : [...saved, place.slug];

      localStorage.setItem(
        "kerala_saved_destinations",
        JSON.stringify(updated)
      );

      setIsSaved(updated.includes(place.slug));
    } catch {
      setIsSaved(false);
    }
  };

  // Copy article link
  const handleShare = async () => {
    try {
      await navigator.clipboard.writeText(
        window.location.href
      );

      setCopied(true);

      if (shareTimer.current !== null) {
        window.clearTimeout(shareTimer.current);
      }

      shareTimer.current = window.setTimeout(() => {
        setCopied(false);
      }, 2500);
    } catch {
      window.prompt(
        "Copy this destination link:",
        window.location.href
      );
    }
  };

  // Social sharing
  const shareSocial = (
    platform: "facebook" | "whatsapp" | "linkedin"
  ) => {
    const url = encodeURIComponent(window.location.href);
    const title = encodeURIComponent(
      `${place.name} Travel Guide | Kerala Explorer`
    );

    const links = {
      facebook:
        `https://www.facebook.com/sharer/sharer.php?u=${url}`,

      whatsapp:
        `https://wa.me/?text=${title}%20${url}`,

      linkedin:
        `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
    };

    window.open(
      links[platform],
      "_blank",
      "noopener,noreferrer"
    );
  };

  useEffect(() => {
    return () => {
      if (shareTimer.current !== null) {
        window.clearTimeout(shareTimer.current);
      }
    };
  }, []);

  return (
    <main className="min-h-screen overflow-x-clip bg-white font-sans text-[#292929] selection:bg-[#A27C45] selection:text-white">

      {/* Reading Progress */}
      <div
        className="fixed left-0 top-0 z-[60] h-[3px] bg-[#A27C45] transition-all duration-150"
        style={{ width: `${scrollProgress}%` }}
        role="progressbar"
        aria-label="Page reading progress"
        aria-valuenow={Math.round(scrollProgress)}
        aria-valuemin={0}
        aria-valuemax={100}
      />

      {/* Full Width Featured Image */}
      <section className="relative mt-[68px] h-[clamp(240px,56vw,420px)] w-full overflow-hidden bg-[#14291c] sm:mt-[76px] sm:h-[420px] md:mt-0 md:h-[480px] lg:h-[560px]">
        {(() => {
          const heroSrc = resolveDestinationImageSrc(place.image);
          return (
            <Image
              src={heroSrc}
              alt={`${place.name}, Kerala`}
              fill
              priority
              unoptimized={heroSrc.startsWith("http")}
              sizes="100vw"
              className="object-cover object-center"
            />
          );
        })()}

        {/* Minimal Image Overlay */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-transparent to-black/20" />
      </section>

      {/* Breadcrumb */}
      <section className="border-b border-[#e9e9e4]">
        <div className="mx-auto max-w-[1280px] px-6 py-5 lg:px-10">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-3 text-[12px] text-[#777777]"
          >
            <Link
              href="/"
              className="transition-colors hover:text-[#A27C45]"
            >
              Home
            </Link>

            <span>/</span>

            <Link
              href="/destination"
              className="transition-colors hover:text-[#A27C45]"
            >
              Destinations
            </Link>

            <span>/</span>

            <span
              aria-current="page"
              className="text-[#14291c]"
            >
              {place.name}
            </span>
          </nav>
        </div>
      </section>

      {/* Main Editorial Layout */}
      <section className="px-4 py-10 sm:px-6 md:py-16 lg:px-10 lg:py-20">

        <div className="mx-auto grid max-w-[1280px] items-start gap-12 lg:grid-cols-[minmax(0,1fr)_280px] lg:gap-20">

          {/* Main Blog Article */}
          <article className="min-w-0">

            {/* Article Category */}
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[2.5px] text-[#A27C45]">
              {place.category || "Destination"} · Kerala Travel Journal
            </p>

            {/* Blog Title */}
            <h1 className="font-serif text-[clamp(1.9rem,6vw,3.5rem)] font-normal leading-[1.18] tracking-tight text-[#14291c] sm:tracking-[-0.7px]">
              Discover {place.name}
            </h1>

            {/* Article Information */}
            <div className="mt-6 flex flex-wrap items-center gap-4 border-b border-[#e5e5df] pb-6 text-[12px] text-[#777777]">

              <span>Kerala Explorer</span>

              <span className="h-1 w-1 rounded-full bg-[#A27C45]" />

              <span>{readingTime} min read</span>

              <button
                type="button"
                onClick={toggleSave}
                aria-pressed={isSaved}
                className="ml-auto border-b border-[#A27C45] pb-0.5 font-medium text-[#14291c] transition-colors hover:text-[#A27C45]"
              >
                {isSaved ? "Destination Saved" : "Save Guide"}
              </button>

            </div>

            {/* Introduction */}
            <section id="introduction" className="mt-8">

              <p className="mb-6 text-[18px] font-medium leading-[1.85] text-[#14291c]">
                {place.description}
              </p>

              <p className={paragraphClass}>
                {place.introduction}
              </p>

            </section>

            {/* Things To Do */}
            <section id="things-to-do" className="mt-12">

              <h2 className={headingClass}>
                Things to Do in {place.name}
              </h2>

              <p className={paragraphClass}>
                {place.experiences}
              </p>

            </section>

            {/* Destination Highlights */}
            <section id="highlights" className="mt-12">

              <h2 className={headingClass}>
                Places Worth Exploring
              </h2>

              <ul className="space-y-4">

                {place.highlights.map((highlight, index) => (
                  <li
                    key={`${highlight}-${index}`}
                    className="flex items-start gap-4 border-b border-[#eaeae5] pb-4"
                  >
                    <span className="mt-0.5 shrink-0 font-serif text-[18px] text-[#A27C45]">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <p className="text-[16px] leading-[1.7] text-[#333333]">
                      {highlight}
                    </p>
                  </li>
                ))}

              </ul>

            </section>

            {/* Best Time to Visit */}
            <section id="best-time" className="mt-12">

              <h2 className={headingClass}>
                Best Time to Visit {place.name}
              </h2>

              <p className={paragraphClass}>
                {place.bestTime}
              </p>

            </section>

            {/* How to Reach */}
            <section id="how-to-reach" className="mt-12">

              <h2 className={headingClass}>
                How to Reach {place.name}
              </h2>

              <p className={paragraphClass}>
                {place.gettingThere}
              </p>

            </section>

            {/* Accommodation */}
            <section id="where-to-stay" className="mt-12">

              <h2 className={headingClass}>
                Where to Stay
              </h2>

              <p className={paragraphClass}>
                {place.stay}
              </p>

            </section>

            {/* Suggested Itinerary */}
            <section id="itinerary" className="mt-12">

              <h2 className={headingClass}>
                Suggested Travel Itinerary
              </h2>

              <p className="mb-6 text-[15px] text-[#777777]">
                Recommended duration: {place.duration}
              </p>

              <div className="border-l border-[#A27C45]/40 pl-6">

                {place.itinerary.map((item, index) => (
                  <div
                    key={index}
                    className="relative pb-7 last:pb-0"
                  >
                    <span className="absolute -left-[29px] top-2 h-[9px] w-[9px] rounded-full bg-[#A27C45]" />

                    <span className="mb-2 block text-[11px] font-semibold uppercase tracking-[2px] text-[#A27C45]">
                      Step {String(index + 1).padStart(2, "0")}
                    </span>

                    <p className={paragraphClass}>
                      {item}
                    </p>
                  </div>
                ))}

              </div>

            </section>

            {/* Essential Travel Tips */}
            <section id="travel-tips" className="mt-12">

              <h2 className={headingClass}>
                Essential Travel Tips
              </h2>

              <div className="border-l-[3px] border-[#A27C45] bg-[#F8F7F2] px-6 py-6">

                <p className={paragraphClass}>
                  {place.tips}
                </p>

              </div>

            </section>

            {/* Article Bottom Share */}
            <div className="mt-14 flex flex-wrap items-center justify-between gap-5 border-y border-[#e5e5df] py-6">

              <span className="text-[13px] font-medium uppercase tracking-[1.5px] text-[#14291c]">
                Share this travel guide
              </span>

              <button
                type="button"
                onClick={handleShare}
                className="border border-[#14291c] px-5 py-2.5 text-[12px] font-medium text-[#14291c] transition-colors hover:bg-[#14291c] hover:text-white"
              >
                {copied ? "Link Copied" : "Copy Link"}
              </button>

            </div>

            {/* Back to Destinations */}
            <div className="mt-8">

              <Link
                href="/destination"
                className="inline-flex items-center gap-3 text-[13px] font-medium text-[#14291c] transition-colors hover:text-[#A27C45]"
              >
                <span>←</span>
                Back to All Destinations
              </Link>

            </div>

          </article>

          {/* Right Sidebar */}
          <aside className="space-y-10 border-t border-[#e5e5df] pt-10 lg:sticky lg:top-28 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">

            {/* Destination Categories */}
            <section>

              <h3 className="mb-5 font-serif text-[25px] text-[#14291c]">
                Category
              </h3>

              <div className="mb-5 h-[2px] w-10 bg-[#A27C45]" />

              <div className="space-y-0">

                {categories.map(({ category, count }) => (
                  <Link
                    key={category}
                    href={`/destination?category=${encodeURIComponent(category)}`}
                    className={`flex items-center justify-between gap-3 border-b border-[#e9e9e4] py-3.5 text-[14px] transition-colors hover:text-[#A27C45] ${category === place.category
                        ? "font-semibold text-[#A27C45]"
                        : "text-[#555555]"
                      }`}
                  >
                    <span>{category}</span>

                    <span className="text-[12px] text-[#888888]">
                      ({count})
                    </span>
                  </Link>
                ))}

              </div>

            </section>

            {/* Social Share */}
            <section>

              <h3 className="mb-5 font-serif text-[25px] text-[#14291c]">
                Share
              </h3>

              <div className="mb-5 h-[2px] w-10 bg-[#A27C45]" />

              <div className="flex flex-wrap gap-2">

                <button
                  type="button"
                  aria-label="Share on Facebook"
                  onClick={() => shareSocial("facebook")}
                  className="flex h-10 w-10 items-center justify-center border border-[#deded8] text-[#14291c] transition-colors hover:border-[#14291c] hover:bg-[#14291c] hover:text-white"
                >
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    aria-hidden="true"
                  >
                    <path d="M14 21v-8h3l.5-4H14V7c0-1 .4-2 2-2h2V2.5A19 19 0 0 0 15 2c-3 0-5 2-5 5v2H7v4h3v8h4z" />
                  </svg>
                </button>

                <button
                  type="button"
                  aria-label="Share on WhatsApp"
                  onClick={() => shareSocial("whatsapp")}
                  className="flex h-10 w-10 items-center justify-center border border-[#deded8] text-[#14291c] transition-colors hover:border-[#14291c] hover:bg-[#14291c] hover:text-white"
                >
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M21 11.5a9.5 9.5 0 0 1-14 8.4L3 21l1.1-4A9.5 9.5 0 1 1 21 11.5Z" />
                    <path d="M8 7c-2 1 0 5 2 7s6 4 7 2l-3-2-1 1c-3-1-4-3-4-4l1-1z" />
                  </svg>
                </button>

                <button
                  type="button"
                  aria-label="Share on LinkedIn"
                  onClick={() => shareSocial("linkedin")}
                  className="flex h-10 w-10 items-center justify-center border border-[#deded8] font-bold text-[#14291c] transition-colors hover:border-[#14291c] hover:bg-[#14291c] hover:text-white"
                >
                  in
                </button>

                <button
                  type="button"
                  aria-label="Copy article link"
                  onClick={handleShare}
                  className="flex h-10 w-10 items-center justify-center border border-[#deded8] text-[#14291c] transition-colors hover:border-[#14291c] hover:bg-[#14291c] hover:text-white"
                >
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    aria-hidden="true"
                  >
                    <path d="M10 13a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-2 2" />
                    <path d="M14 11a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l2-2" />
                  </svg>
                </button>

              </div>

              <p
                aria-live="polite"
                className="mt-2 text-xs text-[#A27C45]"
              >
                {copied ? "Link copied successfully." : ""}
              </p>

            </section>

            {/* Travel Essentials */}
            <section className="bg-[#F8F7F2] p-6">

              <p className="mb-3 text-[10px] font-semibold uppercase tracking-[2px] text-[#A27C45]">
                Travel Essentials
              </p>

              <h3 className="mb-6 font-serif text-[27px] leading-tight text-[#14291c]">
                Plan Your Visit
              </h3>

              <div className="space-y-5">

                {[
                  {
                    label: "Destination",
                    value: `${place.name}, Kerala`,
                  },
                  {
                    label: "Best Time",
                    value: place.bestTime || "Year-round",
                  },
                  {
                    label: "Duration",
                    value: place.duration || "Flexible",
                  },
                  {
                    label: "Category",
                    value: place.category || "Destination",
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="border-b border-[#deded5] pb-4 last:border-none last:pb-0"
                  >
                    <p className="mb-1.5 text-[10px] uppercase tracking-[1.5px] text-[#888888]">
                      {item.label}
                    </p>

                    <p className="text-[14px] leading-relaxed text-[#14291c]">
                      {item.value}
                    </p>
                  </div>
                ))}

              </div>

              <Link
                href="/contact"
                className="mt-7 flex w-full items-center justify-center bg-[#14291c] px-4 py-3.5 text-[11px] font-semibold uppercase tracking-[1.5px] text-white transition-colors hover:bg-[#A27C45]"
              >
                Plan Your Trip
              </Link>

            </section>

          </aside>

        </div>

      </section>

      {/* Related Destinations */}
      {related.length > 0 && (
        <section className="border-t border-[#e5e5df] bg-[#F8F7F2] px-6 py-16 md:py-20 lg:px-10">

          <div className="mx-auto max-w-[1280px]">

            {/* Section Heading */}
            <div className="mb-10 text-center">

              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[3px] text-[#A27C45]">
                Continue Your Journey
              </p>

              <h2 className="font-serif text-[34px] font-normal text-[#14291c] md:text-[44px]">
                Related Destinations
              </h2>

              <div className="mx-auto mt-5 h-px w-14 bg-[#A27C45]" />

            </div>

            {/* Related Destination Cards */}
            <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">

              {related.map((item) => (
                <Link
                  key={item.slug}
                  href={`/destination/${item.slug}`}
                  className="group block"
                >

                  <div className="relative aspect-[16/10] overflow-hidden bg-[#e4e6de]">
                    {(() => {
                      const relatedSrc = resolveDestinationImageSrc(item.image);
                      return (
                        <Image
                          src={relatedSrc}
                          alt={item.name}
                          fill
                          unoptimized={relatedSrc.startsWith("http")}
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                      );
                    })()}
                  </div>

                  <div className="pb-4 pt-5">

                    <p className="mb-2 text-[10px] font-semibold uppercase tracking-[2px] text-[#A27C45]">
                      {item.category || "Destination"}
                    </p>

                    <h3 className="font-serif text-[25px] leading-snug text-[#14291c] transition-colors group-hover:text-[#A27C45]">
                      {item.name}
                    </h3>

                    <p className="mt-3 line-clamp-2 text-[14px] leading-[1.8] text-[#666666]">
                      {item.description ?? item.cardDescription ?? ""}
                    </p>

                    <span className="mt-5 inline-flex items-center gap-3 border-b border-[#A27C45] pb-1 text-[12px] font-medium uppercase tracking-[1px] text-[#14291c] transition-colors group-hover:text-[#A27C45]">
                      Read More
                      <span>→</span>
                    </span>

                  </div>

                </Link>
              ))}

            </div>

            {/* View All Destinations */}
            <div className="mt-10 text-center">

              <Link
                href="/destination"
                className="inline-flex items-center justify-center border border-[#14291c] px-8 py-3.5 text-[12px] font-semibold uppercase tracking-[1.5px] text-[#14291c] transition-colors hover:bg-[#14291c] hover:text-white"
              >
                View All Destinations
              </Link>

            </div>

          </div>

        </section>
      )}

    </main>
  );
}
