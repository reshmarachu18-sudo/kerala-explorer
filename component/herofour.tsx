
"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { TouchEvent } from "react";

import { OPEN_FLOATING_AI_EVENT } from "@/component/ai/FloatingAIChat";

const photos = [
  { src: "/ayurveda.jpg", title: "Ayurvedic Treatments" },
  { src: "/sunrisehiking.jpg", title: "Trekking and Sunrise" },
  { src: "/agrica.jpg", title: "Agri-Tourism" },
  { src: "/sadhya.jpg", title: "Kerala Cuisine" },
  { src: "/kadhakali.jpg", title: "Traditional Art Forms" },
  { src: "/mansoon.jpg", title: "Monsoon Experiences" },
];

const sliderPhotos = [...photos, ...photos.slice(0, 2)];

export default function HeroFour() {
  const pathname = usePathname();
  const [current, setCurrent] = useState(0);
  const [animate, setAnimate] = useState(true);
  const [slidesPerView, setSlidesPerView] = useState<1 | 2>(2);
  const touchStart = useRef(0);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)");
    const syncSlides = () => setSlidesPerView(mq.matches ? 1 : 2);
    syncSlides();
    mq.addEventListener("change", syncSlides);
    return () => mq.removeEventListener("change", syncSlides);
  }, []);

  const nextPhoto = () => {
    setAnimate(true);
    setCurrent((prev) => prev + 1);
  };

  const prevPhoto = () => {
    if (current === 0) {
      setAnimate(false);
      setCurrent(photos.length);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setAnimate(true);
          setCurrent(photos.length - 1);
        });
      });
    } else {
      setAnimate(true);
      setCurrent((prev) => prev - 1);
    }
  };

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const timer = setInterval(() => {
      setAnimate(true);
      setCurrent((prev) => prev + 1);
    }, 4500);

    return () => clearInterval(timer);
  }, []);

  const handleTransitionEnd = () => {
    if (current >= photos.length) {
      setAnimate(false);
      setCurrent(0);
    }
  };

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStart.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    const difference =
      touchStart.current - e.changedTouches[0].clientX;

    if (difference > 50) nextPhoto();
    if (difference < -50) prevPhoto();
  };

  return (
    <section className="relative min-h-[560px] overflow-hidden bg-[#101E17] md:min-h-[760px] lg:min-h-[800px]">

      {/* BACKGROUND VIDEO */}
      <video
        autoPlay
        muted
        loop
        playsInline
        preload="metadata"
        poster="/munnar2.jpg"
        className="absolute inset-0 h-full w-full object-cover"
      >
        <source src="/kadal.mp4" type="video/mp4" />
      </video>

      {/* CINEMATIC GREEN OVERLAY */}
      <div className="pointer-events-none absolute inset-0 bg-[#0C2118]/75" />

      {/* SOFT GRADIENT */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#071A12]/65 via-[#0C2118]/20 to-transparent" />

      {/* SUBTLE TEXTURE */}
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.055]"
        style={{
          backgroundImage:
            "radial-gradient(#F7F5F0 0.7px, transparent 0.7px)",
          backgroundSize: "14px 14px",
        }}
      />

      {/* MAIN CONTENT */}
      <div className="relative z-10 mx-auto grid min-h-[560px] max-w-[1500px] items-center gap-12 px-5 py-16 sm:px-6 md:min-h-[760px] md:grid-cols-2 md:gap-12 md:px-10 md:py-24 lg:min-h-[800px] lg:gap-20 lg:px-16">

        {/* LEFT CONTENT */}
        <div className="min-w-0 max-w-[620px]">

          {/* EYEBROW */}
          <p className="mb-6 text-[11px] font-semibold uppercase tracking-[3px] text-[#D5B783] sm:mb-7 sm:tracking-[3.5px]">
            Discover God&apos;s Own Country
          </p>

          {/* HEADING */}
          <h2 className="font-serif text-[clamp(2.2rem,6.5vw,4.5rem)] font-normal leading-[1.12] tracking-tight text-[#F7F5F0] md:tracking-[-1.5px]">
            Memories
            <br />
            <span className="italic text-[#D5B783]">
              for a Lifetime.
            </span>
          </h2>

          {/* DESCRIPTION */}
          <p className="mt-6 max-w-[550px] text-[15px] leading-[1.85] text-[#E5E8E1] sm:mt-8 md:text-base md:leading-[1.95]">
            Discover unforgettable experiences across Kerala,
            from charming village life and breathtaking sunrise
            treks to peaceful backwaters, traditional cuisine,
            vibrant art forms and the refreshing beauty of the
            monsoon. Every journey offers a new story, and every
            moment becomes a memory worth keeping.
          </p>

          {/* CTA */}
          <div className="mt-8 flex flex-wrap items-center gap-4 sm:mt-10 sm:gap-6">
            <Link
              href="/destination"
              className="group inline-flex items-center gap-4 text-[11px] font-semibold uppercase tracking-[2px] text-[#F7F5F0] transition-colors duration-300 hover:text-[#D5B783]"
            >
              Explore Destinations
            </Link>

            <Link
              href="/ai-assistant"
              onClick={(e) => {
                if (pathname === "/") {
                  e.preventDefault();
                  window.dispatchEvent(new CustomEvent(OPEN_FLOATING_AI_EVENT));
                }
              }}
              className="inline-flex items-center gap-2 rounded-full border border-[#D5B783]/60 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[2px] text-[#D5B783] transition-colors duration-300 hover:bg-[#D5B783] hover:text-[#101E17]"
            >
              AI Travel Assistant
            </Link>
          </div>
        </div>

        {/* RIGHT IMAGE SLIDER */}
        <div
          className="mx-auto w-full min-w-0 max-w-[750px] overflow-hidden"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            className="flex"
            style={{
              width: `${(sliderPhotos.length / slidesPerView) * 100}%`,
              transform: `translate3d(-${current * (100 / sliderPhotos.length)}%, 0, 0)`,
              transition: animate
                ? "transform 1.1s cubic-bezier(0.22, 1, 0.36, 1)"
                : "none",
            }}
            onTransitionEnd={handleTransitionEnd}
          >
            {sliderPhotos.map((photo, index) => (
              <div
                key={`${photo.src}-${index}`}
                className="shrink-0 px-1.5"
                style={{
                  width: `${100 / sliderPhotos.length}%`,
                }}
              >
                <div className="relative h-[300px] w-full overflow-hidden rounded-[6px] bg-[#1B3827] sm:h-[360px] md:h-[440px] lg:h-[480px]">
                  <Image
                    src={photo.src}
                    alt={photo.title}
                    fill
                    sizes="(max-width: 639px) 92vw, (max-width: 1024px) 44vw, 340px"
                    className="object-cover transition-transform duration-700 hover:scale-105"
                  />

                  {/* IMAGE OVERLAY */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />

                  {/* IMAGE TITLE */}
                  <div className="absolute bottom-5 left-4 right-4 md:bottom-7 md:left-6">
                    <p className="font-serif text-xl leading-tight text-white md:text-[24px]">
                      {photo.title}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* SLIDER NAVIGATION */}
          <div className="mt-8 flex items-center justify-between pt-6">

            {/* SMALL LABEL */}
            <p className="text-[10px] font-medium uppercase tracking-[2px] text-[#D5B783]">
              Explore the Experiences
            </p>

            {/* BUTTONS */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={prevPhoto}
                aria-label="Previous photos"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/35 bg-transparent text-2xl text-white transition-all duration-300 hover:border-[#D5B783] hover:bg-[#D5B783] hover:text-[#1B261D]"
              >
                ‹
              </button>

              <button
                type="button"
                onClick={nextPhoto}
                aria-label="Next photos"
                className="flex h-11 w-11 items-center justify-center rounded-full border border-white/35 bg-transparent text-2xl text-white transition-all duration-300 hover:border-[#D5B783] hover:bg-[#D5B783] hover:text-[#1B261D]"
              >
                ›
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM EDITORIAL LABEL */}
      <div className="pointer-events-none absolute bottom-6 left-6 z-10 hidden md:block lg:left-16">
        <p className="text-[10px] font-medium uppercase tracking-[3px] text-white/45">
          Discover · Experience · Explore
        </p>
      </div>
    </section>
  );
}
