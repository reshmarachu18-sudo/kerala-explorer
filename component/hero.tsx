
"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { SyntheticEvent } from "react";

const LOCATIONS = [
  {
    start: 0,
    end: 2,
    name: "Western Ghats",
  },
  {
    start: 2,
    end: 3.3,
    name: "Munnar",
  },
  {
    start: 3.3,
    end: 4.7,
    name: "Athirappilly Waterfalls",
  },
  {
    start: 4.7,
    end: 5.8,
    name: "Alappuzha Backwaters",
  },
  {
    start: 5.8,
    end: 7.3,
    name: "Varkala",
  },
];

const FINAL_TITLE_START = 7.3;
const FINAL_HOLD_DURATION = 4000;

export default function Hero() {
  const videoRef = useRef<HTMLVideoElement>(null);

  const restartTimer = useRef<number | null>(null);

  const [currentLocation, setCurrentLocation] =
    useState("Western Ghats");

  const [showTitle, setShowTitle] = useState(false);

  // Synchronise location names with video playback
  const handleTimeUpdate = (
    event: SyntheticEvent<HTMLVideoElement>
  ) => {
    const currentTime = event.currentTarget.currentTime;

    // Reveal title during the final panoramic scene
    if (currentTime >= FINAL_TITLE_START) {
      setShowTitle(true);
      setCurrentLocation("");
      return;
    }

    setShowTitle(false);

    const location = LOCATIONS.find(
      (item) =>
        currentTime >= item.start &&
        currentTime < item.end
    );

    setCurrentLocation(location?.name || "");
  };

  // Safe playback helper handling AbortError and power-saving policies gracefully
  const safePlay = async (video: HTMLVideoElement) => {
    try {
      await video.play();
    } catch (error: unknown) {
      if (
        error instanceof Error &&
        (error.name === "AbortError" || error.name === "NotAllowedError")
      ) {
        // Tab backgrounding, unmount, or browser autoplay power-saving - ignore safely
        return;
      }
      console.warn("Unexpected video playback issue:", error);
    }
  };

  // Hold the final video frame before restarting
  const handleVideoEnd = () => {
    setShowTitle(true);
    setCurrentLocation("");

    if (restartTimer.current !== null) {
      window.clearTimeout(restartTimer.current);
    }

    restartTimer.current = window.setTimeout(() => {
      const video = videoRef.current;

      if (!video) return;

      setShowTitle(false);
      setCurrentLocation("Western Ghats");

      video.currentTime = 0;
      void safePlay(video);

      restartTimer.current = null;
    }, FINAL_HOLD_DURATION);
  };

  // Lifecycle, background tab visibility, power-saving and unmount cleanup
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (restartTimer.current !== null) {
          window.clearTimeout(restartTimer.current);
          restartTimer.current = null;
        }
        video.pause();
      } else {
        if (!video.ended) {
          void safePlay(video);
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    void safePlay(video);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (restartTimer.current !== null) {
        window.clearTimeout(restartTimer.current);
        restartTimer.current = null;
      }
      video.pause();
    };
  }, []);

  return (
    <section
      id="home"
      className="relative isolate mt-[68px] h-[clamp(300px,60vw,520px)] w-full overflow-hidden bg-black sm:mt-[72px] sm:h-[clamp(320px,64svh,560px)] md:mt-0 md:h-[clamp(520px,68svh,760px)] lg:h-[100svh] lg:min-h-[600px]"
    >
      {/* Preloaded first-frame hero backdrop to avoid poster flash on initial render/refresh */}
      <Image
        src="/hero-poster.webp"
        alt=""
        fill
        unoptimized
        loading="eager"
        fetchPriority="high"
        sizes="100vw"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[center_42%] md:object-center"
      />

      {/* Full HD Cinematic Background Video */}
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        preload="metadata"
        poster="/munnar2.jpg"
        disablePictureInPicture
        disableRemotePlayback
        onTimeUpdate={handleTimeUpdate}
        onSeeking={handleTimeUpdate}
        onEnded={handleVideoEnd}
        className="absolute inset-0 block h-full w-full object-cover object-[center_42%] md:object-center"
      >
        <source
          src="/first-hd.mp4"
          type="video/mp4"
        />
      </video>

      {/* Subtle Bottom Gradient */}
      <div
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/50 via-transparent to-transparent"
      />

      {/* Animated Location Names */}
      {!showTitle && currentLocation && (
        <div
          key={currentLocation}
          className="hero-location-reveal pointer-events-none absolute bottom-5 left-4 right-4 z-20 sm:bottom-10 sm:left-10 md:bottom-14 md:left-16 lg:left-20"
        >
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Location Icon */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#e8c37e"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="h-5 w-5 shrink-0 sm:h-[22px] sm:w-[22px]"
            >
              <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>

            {/* Location Name */}
            <span className="truncate text-[15px] font-medium tracking-[0.06em] text-white drop-shadow-lg sm:text-[18px] sm:tracking-[0.08em] md:text-[22px] lg:text-[26px]">
              {currentLocation}
            </span>
          </div>
        </div>
      )}

      {/* Left-side gradient for title readability */}
      <div
        className={`pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-black/55 via-black/15 to-transparent ${showTitle
          ? "opacity-100 transition-opacity duration-700 motion-reduce:transition-none"
          : "opacity-0"
          }`}
      />

      {/* Final Cinematic Title */}
      <div
        aria-hidden={!showTitle}
        className="pointer-events-none absolute inset-0 z-20 flex items-end pb-8 pl-4 pr-4 sm:pb-12 sm:pl-10 md:pb-16 md:pl-16 lg:items-center lg:pb-0 lg:pl-20 xl:pl-28"
      >
        <div className="w-full max-w-[92%] sm:max-w-[78%] md:max-w-[58%] lg:max-w-[52%]">
          <h1
            className={`font-serif text-[clamp(1.85rem,6.8vw,5.3rem)] font-normal leading-[1.08] tracking-[0.04em] text-[#e8c37e] drop-shadow-[0_4px_15px_rgba(0,0,0,0.5)] ${showTitle
              ? "translate-y-0 opacity-100 blur-0 transition-all duration-700 ease-out motion-reduce:transition-none"
              : "translate-y-6 opacity-0 blur-sm"
              }`}
          >
            <span className="block">
              GOD&apos;S OWN
            </span>

            <span className="block">
              COUNTRY
            </span>
          </h1>
        </div>
      </div>
    </section>
  );
}
