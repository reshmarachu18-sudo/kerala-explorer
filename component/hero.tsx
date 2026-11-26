
"use client";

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
      className="relative isolate h-[100svh] w-full overflow-hidden bg-black"
    >
      {/* Full HD Cinematic Background Video */}
      <video
        ref={videoRef}
        autoPlay
        muted
        playsInline
        preload="auto"
        disablePictureInPicture
        disableRemotePlayback
        onTimeUpdate={handleTimeUpdate}
        onSeeking={handleTimeUpdate}
        onEnded={handleVideoEnd}
        className="absolute inset-0 block h-full w-full object-cover object-center"
      >
        <source
          src="/first-hd.mp4"
          type="video/mp4"
        />
      </video>

      {/* Subtle Bottom Gradient */}
      <div
        className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-t from-black/45 via-transparent to-transparent"
      />

      {/* Animated Location Names */}
      {!showTitle && currentLocation && (
        <div
          key={currentLocation}
          className="hero-location-reveal pointer-events-none absolute bottom-10 left-6 z-20 sm:bottom-12 sm:left-10 md:bottom-16 md:left-16 lg:left-20"
        >
          <div className="flex items-center gap-3">
            {/* Location Icon */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="22"
              height="22"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#e8c37e"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
              <circle cx="12" cy="10" r="2.5" />
            </svg>

            {/* Location Name */}
            <span className="text-[16px] font-medium tracking-[0.08em] text-white drop-shadow-lg sm:text-[18px] md:text-[22px] lg:text-[26px]">
              {currentLocation}
            </span>
          </div>


        </div>
      )}

      {/* Left-side gradient for title readability */}
      <div
        className={`pointer-events-none absolute inset-0 z-10 bg-gradient-to-r from-black/50 via-black/10 to-transparent ${showTitle
          ? "opacity-100 transition-opacity duration-700"
          : "opacity-0"
          }`}
      />

      {/* Final Cinematic Title */}
      <div
        aria-hidden={!showTitle}
        className="pointer-events-none absolute inset-0 z-20 flex items-end pb-[18svh] pl-6 pr-4 sm:pl-10 md:items-center md:pb-0 md:pl-16 lg:pl-20 xl:pl-28"
      >
        <div className="w-[65%] md:w-[52%] lg:w-[50%]">
          <h1
            className={`font-serif text-[36px] font-normal leading-[1.08] tracking-[0.04em] text-[#e8c37e] drop-shadow-[0_4px_15px_rgba(0,0,0,0.5)] sm:text-[48px] md:text-[58px] lg:text-[72px] xl:text-[85px] ${showTitle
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
