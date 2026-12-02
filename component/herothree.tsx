
"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const photos = [
  {
    src: "/alappuzha4.jpg",
    alt: "Alleppey backwaters",
    title: "Alleppey Backwaters",
  },
  {
    src: "/munnar2.jpg",
    alt: "Munnar tea gardens",
    title: "Munnar Tea Gardens",
  },
  {
    src: "/athi.jpg",
    alt: "Athirappilly waterfalls",
    title: "Athirappilly Waterfalls",
  },
  {
    src: "/var.jpg",
    alt: "Varkala beach",
    title: "Varkala Beach",
  },
  {
    src: "/fortKochi-kerala.jpg",
    alt: "Fort Kochi",
    title: "Fort Kochi",
  },
  {
    src: "/thekkadyim.jpg",
    alt: "Thekkady forest",
    title: "Thekkady",
  },
];

export default function HeroThree() {
  const [selectedPhoto, setSelectedPhoto] = useState<number | null>(null);

  useEffect(() => {
    if (selectedPhoto === null) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedPhoto(null);
      }

      if (event.key === "ArrowRight") {
        setSelectedPhoto((current) =>
          current === null ? null : (current + 1) % photos.length
        );
      }

      if (event.key === "ArrowLeft") {
        setSelectedPhoto((current) =>
          current === null
            ? null
            : (current - 1 + photos.length) % photos.length
        );
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [selectedPhoto]);

  const openPhoto = (index: number) => setSelectedPhoto(index);

  const galleryImage = (
    index: number,
    className: string
  ) => (
    <button
      type="button"
      key={photos[index].title}
      onClick={() => openPhoto(index)}
      aria-label={`View ${photos[index].title}`}
      className={`group relative block w-full overflow-hidden ${className}`}
    >
      <Image
        src={photos[index].src}
        alt={photos[index].alt}
        fill
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 55vw"
        className="object-cover transition-transform duration-700 ease-out group-hover:scale-105"
      />

      {/* Subtle overlay — keep captions legible on touch devices while preserving hover reveal on desktop */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent transition-colors duration-500 lg:from-black/0 lg:via-transparent lg:group-hover:bg-black/35" />

      {/* Destination name */}
      <div className="absolute inset-x-0 bottom-0 translate-y-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-5 pb-5 pt-10 text-left opacity-100 transition-all duration-500 sm:px-6 sm:pb-6 lg:translate-y-4 lg:opacity-0 lg:group-hover:translate-y-0 lg:group-hover:opacity-100 lg:group-focus-visible:translate-y-0 lg:group-focus-visible:opacity-100">
        <h3 className="text-base font-semibold text-white sm:text-lg md:text-xl">
          {photos[index].title}
        </h3>
        <p className="mt-1 text-xs text-white/80 sm:text-sm">
          Discover Kerala
        </p>
      </div>
    </button>
  );

  return (
    <section className="w-full bg-white pb-16 pt-16 sm:pb-20 sm:pt-20 md:pt-28">

      {/* Heading */}
      <div className="mx-auto mb-12 max-w-[1000px] px-5 text-center sm:px-6 md:mb-16">

        {/* Decorative logo */}
        <div className="mb-5 flex justify-center">
          <div className="flex h-11 w-11 items-center justify-center">
            <span className="text-4xl font-black text-[#A27C45]">
              ✦
            </span>
          </div>
        </div>

        <p className="mb-4 text-xs font-semibold uppercase tracking-[3px] text-[#A27C45] sm:tracking-[4px]">
          Discover God&apos;s Own Country
        </p>

        <h2 className="text-[clamp(1.65rem,4.5vw,2.625rem)] font-semibold uppercase leading-tight tracking-tight text-[#222222]">
          Where Nature Becomes Adventure
        </h2>

        <p className="mx-auto mt-6 max-w-[850px] text-sm leading-7 text-gray-500 md:text-base md:leading-8">
          Experience the breathtaking beauty of Kerala, from peaceful
          backwaters and mist-covered mountains to magnificent waterfalls,
          tropical forests, and beautiful coastal destinations.
          Discover unforgettable places and experiences across God&apos;s Own Country.
        </p>
      </div>

      {/* Full-width masonry gallery */}
      <div className="grid w-full grid-cols-1 gap-[7px] sm:grid-cols-2 lg:grid-cols-4">

        {/* LEFT COLUMN */}
        <div className="flex flex-col gap-[7px]">
          {galleryImage(
            0,
            "h-[260px] sm:h-[280px] lg:h-[260px]"
          )}

          {galleryImage(
            1,
            "h-[300px] sm:h-[320px] lg:h-[370px]"
          )}

          {galleryImage(
            2,
            "h-[220px] sm:h-[250px] lg:h-[220px]"
          )}
        </div>

        {/* CENTRE - LARGE IMAGES */}
        <div className="flex flex-col gap-[7px] lg:col-span-2">

          {galleryImage(
            3,
            "h-[340px] sm:h-[400px] lg:h-[475px]"
          )}

          {galleryImage(
            4,
            "h-[300px] sm:h-[350px] lg:h-[382px]"
          )}
        </div>

        {/* RIGHT COLUMN */}
        <div className="flex flex-col gap-[7px]">

          {galleryImage(
            5,
            "h-[300px] sm:h-[340px] lg:h-[370px]"
          )}

          {/* Facebook tile */}
          <a
            href="https://www.facebook.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit our Facebook page"
            className="group flex h-[230px] flex-col items-center justify-center bg-[#36558b] text-white transition-colors duration-300 hover:bg-[#28436f]"
          >
            <span className="mb-5 text-xl font-semibold uppercase tracking-wide">
              Follow Us On
            </span>

            <svg
              viewBox="0 0 24 24"
              fill="currentColor"
              className="h-16 w-16 transition-transform duration-300 group-hover:scale-110"
              aria-hidden="true"
            >
              <path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.51 1.49-3.9 3.77-3.9 1.09 0 2.23.19 2.23.19v2.46h-1.26c-1.24 0-1.62.77-1.62 1.56V12h2.77l-.44 2.89h-2.33v6.99A10 10 0 0 0 22 12Z" />
            </svg>
          </a>

          {/* Instagram tile */}
          <a
            href="https://www.instagram.com/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit our Instagram page"
            className="group flex h-[250px] flex-col items-center justify-center bg-[#292929] text-white transition-colors duration-300 hover:bg-[#A27C45]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-16 w-16 transition-transform duration-300 group-hover:scale-110"
              aria-hidden="true"
            >
              <rect x="2" y="2" width="20" height="20" rx="5" />
              <circle cx="12" cy="12" r="4.5" />
              <circle cx="18" cy="6" r="1" fill="currentColor" stroke="none" />
            </svg>
          </a>

        </div>
      </div>

      {/* Fullscreen Gallery Popup */}
      {selectedPhoto !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Destination photo gallery"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 p-5"
          onClick={() => setSelectedPhoto(null)}
        >

          {/* Close */}
          <button
            type="button"
            onClick={() => setSelectedPhoto(null)}
            className="absolute right-5 top-5 z-30 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-3xl text-white transition hover:bg-white/25"
            aria-label="Close gallery"
          >
            ×
          </button>

          {/* Previous */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedPhoto(
                (selectedPhoto - 1 + photos.length) % photos.length
              );
            }}
            className="absolute left-3 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-4xl text-white hover:bg-white/25 md:left-10"
            aria-label="Previous image"
          >
            ‹
          </button>

          {/* Fullscreen image */}
          <div
            className="relative h-[65dvh] w-full max-w-6xl sm:h-[75dvh]"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={photos[selectedPhoto].src}
              alt={photos[selectedPhoto].alt}
              fill
              sizes="100vw"
              className="object-contain"
            />

            <p className="absolute -bottom-12 left-0 w-full text-center text-lg font-medium text-white">
              {photos[selectedPhoto].title}
            </p>
          </div>

          {/* Next */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedPhoto(
                (selectedPhoto + 1) % photos.length
              );
            }}
            className="absolute right-3 z-20 flex h-12 w-12 items-center justify-center rounded-full bg-white/10 text-4xl text-white hover:bg-white/25 md:right-10"
            aria-label="Next image"
          >
            ›
          </button>
        </div>
      )}
    </section>
  );
}
