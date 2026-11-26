
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { TouchEvent } from "react";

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
  const [current, setCurrent] = useState(0);
  const [animate, setAnimate] = useState(true);
  const touchStart = useRef(0);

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
    const timer = setInterval(() => {
      setAnimate(true);
      setCurrent((prev) => prev + 1);
    }, 4500);

    return () => clearInterval(timer);
  }, []);

  const handleTransitionEnd = () => {
    if (current === photos.length) {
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
    <section className="relative min-h-[700px] overflow-hidden bg-[#101E17] md:min-h-[800px]">

      {/* BACKGROUND VIDEO */}
      <video
        autoPlay
        muted
        loop
        playsInline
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
      <div className="relative z-10 mx-auto grid min-h-[700px] max-w-[1500px] items-center gap-14 px-6 py-24 md:min-h-[800px] md:grid-cols-2 md:gap-12 md:px-10 lg:gap-20 lg:px-16">

        {/* LEFT CONTENT */}
        <div className="max-w-[620px]">

          {/* EYEBROW */}
          <p className="mb-7 text-[11px] font-semibold uppercase tracking-[3.5px] text-[#D5B783]">
            Discover God&apos;s Own Country
          </p>

          {/* HEADING */}
          <h2 className="font-serif text-[44px] font-normal leading-[1.12] tracking-[-1.5px] text-[#F7F5F0] sm:text-[55px] lg:text-[72px]">
            Memories
            <br />
            <span className="italic text-[#D5B783]">
              for a Lifetime.
            </span>
          </h2>

          {/* DESCRIPTION */}
          <p className="mt-8 max-w-[550px] text-[15px] leading-[1.95] text-[#E5E8E1] md:text-base">
            Discover unforgettable experiences across Kerala,
            from charming village life and breathtaking sunrise
            treks to peaceful backwaters, traditional cuisine,
            vibrant art forms and the refreshing beauty of the
            monsoon. Every journey offers a new story, and every
            moment becomes a memory worth keeping.
          </p>

          {/* CTA */}
          <div className="mt-10">
            <Link
              href="/destination"
              className="group inline-flex items-center gap-4 text-[11px] font-semibold uppercase tracking-[2px] text-[#F7F5F0] transition-colors duration-300 hover:text-[#D5B783]"
            >
              Explore Destinations



            </Link>
          </div>
        </div>

        {/* RIGHT IMAGE SLIDER */}
        <div
          className="mx-auto w-full max-w-[750px] overflow-hidden"
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
        >
          <div
            className="flex gap-3"
            style={{
              width: `${(sliderPhotos.length / 2) * 100}%`,
              transform: `translateX(-${current * (100 / sliderPhotos.length)
                }%)`,
              transition: animate
                ? "transform 1.2s ease-in-out"
                : "none",
            }}
            onTransitionEnd={handleTransitionEnd}
          >
            {sliderPhotos.map((photo, index) => (
              <div
                key={`${photo.src}-${index}`}
                className="relative h-[320px] shrink-0 overflow-hidden rounded-[5px] bg-[#1B3827] md:h-[480px]"
                style={{
                  width: `calc(${100 / sliderPhotos.length
                    }% - 6px)`,
                }}
              >
                <Image
                  src={photo.src}
                  alt={photo.title}
                  fill
                  sizes="(max-width: 768px) 33vw, 250px"
                  className="object-cover transition-transform duration-700 hover:scale-105"
                />

                {/* IMAGE OVERLAY */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />

                {/* IMAGE TITLE */}
                <div className="absolute bottom-5 left-4 right-4 md:bottom-7 md:left-6">
                  <p className="font-serif text-lg leading-tight text-white md:text-[24px]">
                    {photo.title}
                  </p>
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
