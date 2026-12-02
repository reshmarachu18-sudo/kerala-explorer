
"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import AnimatedCounter from "./AnimatedCounter";
/* =====================================
   KERALA STATISTICS
===================================== */

const statistics = [
  {
    value: 14,
    suffix: "",
    label: "Districts",
  },
  {
    value: 580,
    suffix: " km",
    label: "Coastline",
  },
  {
    value: 44,
    suffix: "",
    label: "Rivers",
  },
  {
    value: 6,
    suffix: "",
    label: "National Parks",
  },
];

function CounterItem({
  value,
  suffix,
  label,
}: {
  value: number;
  suffix: string;
  label: string;
}) {
  return (
    <div className="text-left">
      <div className="whitespace-nowrap font-serif text-[clamp(1.85rem,5.5vw,2.75rem)] font-normal leading-none tracking-tight text-[#A27C45] tabular-nums">

        <AnimatedCounter
          end={value}
          duration={2500}
        />

        {suffix && (
          <span className="text-[20px] lg:text-[24px]">
            {suffix}
          </span>
        )}

      </div>

      <p className="mt-3 text-[12px] font-medium leading-relaxed text-[#555E54]">
        {label}
      </p>
    </div>
  );
}

/* =====================================
   HERO TWO SECTION
===================================== */

export default function HeroTwo() {
  const sectionRef = useRef<HTMLElement>(null);
  const imageRef = useRef<HTMLDivElement>(null);
  const imageInnerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (reducedMotion) return;

    const isDesktopViewport = window.matchMedia("(min-width: 768px)").matches;

    const context = gsap.context(() => {
      /* IMAGE REVEAL ANIMATION (skip heavy clip-path paint on mobile) */

      if (imageRef.current && isDesktopViewport) {
        gsap.fromTo(
          imageRef.current,
          {
            clipPath: "inset(0 0 0 100%)",
            opacity: 0,
          },
          {
            clipPath: "inset(0 0 0 0%)",
            opacity: 1,
            duration: 1.5,
            ease: "power3.inOut",

            scrollTrigger: {
              trigger: imageRef.current,
              start: "top 85%",
              once: true,
            },
          }
        );
      }

      /* CINEMATIC IMAGE ZOOM (desktop only for smoother mobile scrolling) */

      if (imageInnerRef.current && isDesktopViewport) {
        gsap.fromTo(
          imageInnerRef.current,
          {
            scale: 1.15,
          },
          {
            scale: 1,
            duration: 2.2,
            ease: "power2.out",

            scrollTrigger: {
              trigger: imageRef.current,
              start: "top 85%",
              once: true,
            },
          }
        );
      }

      /* HEADING AND DESCRIPTION ANIMATION */

      const contentElements =
        contentRef.current?.querySelectorAll(
          "[data-reveal]"
        );

      if (
        contentElements &&
        contentElements.length > 0
      ) {
        contentElements.forEach((element) => {
          gsap.fromTo(
            element,
            {
              y: 35,
              opacity: 0,
            },
            {
              y: 0,
              opacity: 1,
              duration: 1,
              ease: "power3.out",

              scrollTrigger: {
                trigger: element,
                start: "top 90%",
                once: true,
              },
            }
          );
        });
      }
    }, sectionRef);

    /* Refresh after the layout is rendered */

    const refreshTimer = window.setTimeout(() => {
      ScrollTrigger.refresh();
    }, 500);

    return () => {
      window.clearTimeout(refreshTimer);
      context.revert();
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="discover-kerala"
      className="relative overflow-hidden bg-[#F8F7F2] py-16 sm:py-20 lg:py-28"
    >
      <div className="mx-auto max-w-[1400px] px-4 sm:px-8 lg:px-16">

        <div className="grid items-center gap-10 sm:gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:gap-20">

          {/* =============================
              LEFT SIDE — CONTENT
          ============================= */}

          <div
            ref={contentRef}
            className="order-2 min-w-0 lg:order-1"
          >

            {/* Section subtitle */}

            <div
              data-reveal
              className="flex items-center gap-4"
            >


              <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#A27C45] sm:text-[12px]">
                The Essence of Kerala
              </p>
            </div>

            {/* Headline */}

            <h2
              data-reveal
              className="mt-5 font-serif text-[clamp(2rem,6vw,3.5rem)] font-normal leading-[1.15] tracking-tight text-[#1B261D] sm:mt-6"
            >
              Kerala, Where <br />

              <span className="italic text-[#A27C45]">
                Nature Meets
              </span>

              <br />

              Heritage.
            </h2>

            {/* Body Prose */}

            <div
              data-reveal
              className="mt-7 space-y-4 text-[15px] leading-[1.85] text-[#555E54] md:text-base"
            >
              <p>
                From the spice-crested Western Ghats to
                580 kilometres of serene Arabian Sea
                coastline, Kerala unfolds as a tapestry
                of living heritage, unhurried waterways,
                and ancient ceremonies.
              </p>

              <p>
                Drift along the mirror-still backwaters
                of Alleppey, breathe the cool cardamom
                breezes in Munnar’s tea terraces, or
                immerse yourself in vibrant Kathakali
                performances at dusk. Every journey
                here is an intimate invitation to slow
                travel.
              </p>
            </div>

            {/* =============================
                ANIMATED STATISTICS
            ============================= */}

            <div className="mt-9 grid grid-cols-2 gap-x-8 gap-y-8 border-y border-[#D9DED4] py-8 xl:grid-cols-4 xl:gap-x-4">

              {statistics.map((stat) => (
                <CounterItem
                  key={stat.label}
                  value={stat.value}
                  suffix={stat.suffix}
                  label={stat.label}
                />
              ))}

            </div>

            {/* Explore button */}

            <div data-reveal className="mt-8">
              <Link
                href="/destination"
                className="group inline-flex min-h-[54px] items-center justify-center gap-6 rounded-[4px] bg-[#1B261D] px-8 text-[13px] font-medium uppercase tracking-wider text-white transition-all duration-300 hover:bg-[#A27C45]"
              >
                <span>Discover Destinations</span>

                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                  className="transition-transform duration-300 group-hover:-translate-y-1 group-hover:translate-x-1"
                >
                  <path
                    d="M6 18L18 6M6 6H18V18"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Link>
            </div>

          </div>

          {/* =============================
              RIGHT SIDE — IMAGE
          ============================= */}

          <div className="relative order-1 lg:order-2">

            <div
              ref={imageRef}
              className="relative aspect-[4/5] overflow-hidden rounded-[6px] bg-[#14291C] shadow-2xl"
            >
              <div
                ref={imageInnerRef}
                className="absolute inset-0"
              >
                <Image
                  src="/images/kernat.jpg"
                  alt="Traditional Kerala landscape surrounded by lush tropical greenery"
                  fill
                  sizes="(max-width: 1023px) 100vw, 50vw"
                  className="object-cover"
                  onLoad={() => ScrollTrigger.refresh()}
                />
              </div>

              {/* Image overlay */}

              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />

              {/* Image caption */}

              <div className="pointer-events-none absolute bottom-7 left-7 right-7 text-white sm:bottom-10 sm:left-10">

                <p className="mb-2 text-[11px] font-medium uppercase tracking-[0.25em] text-[#E8C37E]">
                  God&apos;s Own Country
                </p>

                <p className="font-serif text-[28px] leading-tight sm:text-[34px]">
                  A Journey Beyond
                  <br />
                  the Ordinary.
                </p>

              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
