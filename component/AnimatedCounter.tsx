
"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  end: number;
  suffix?: string;
  prefix?: string;
  duration?: number;
}

export default function AnimatedCounter({
  end,
  suffix = "",
  prefix = "",
  duration = 2500,
}: Props) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const element = ref.current;

    if (!element) return;

    let animationFrame = 0;
    let observer: IntersectionObserver | null = null;
    let started = false;
    let cancelled = false;

    setCount(0);

    const startAnimation = () => {
      if (started || cancelled) return;

      started = true;

      const startTime = performance.now();
      const animationDuration = Math.max(duration, 1);

      const animate = (currentTime: number) => {
        if (cancelled) return;

        const elapsed = currentTime - startTime;

        const progress = Math.min(
          elapsed / animationDuration,
          1
        );

        // Smooth ease-out animation
        const easedProgress =
          1 - Math.pow(1 - progress, 3);

        setCount(
          Math.round(easedProgress * end)
        );

        if (progress < 1) {
          animationFrame =
            requestAnimationFrame(animate);
        } else {
          setCount(end);
        }
      };

      animationFrame =
        requestAnimationFrame(animate);
    };

    if (
      window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches
    ) {
      animationFrame = requestAnimationFrame(() => {
        if (!cancelled) {
          setCount(end);
        }
      });
      return () => {
        cancelled = true;
        cancelAnimationFrame(animationFrame);
      };
    }

    let fallbackTimer: number | null = null;

    if (typeof IntersectionObserver === "undefined") {
      startAnimation();
    } else {
      // Immediate check if element is already within viewport
      const rect = element.getBoundingClientRect();
      if (rect.top < window.innerHeight && rect.bottom > 0) {
        startAnimation();
      } else {
        // Failsafe timer: ensures counter starts even if observer is throttled or delayed on mobile
        fallbackTimer = window.setTimeout(() => {
          if (!started && !cancelled) {
            startAnimation();
            observer?.disconnect();
          }
        }, 1200);

        observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                startAnimation();
                observer?.disconnect();
              }
            });
          },
          {
            root: null,
            rootMargin: "0px",
            threshold: 0.1,
          }
        );

        observer.observe(element);
      }
    }

    return () => {
      cancelled = true;
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
      }
      observer?.disconnect();
      cancelAnimationFrame(animationFrame);
    };
  }, [end, duration]);

  return (
    <span
      ref={ref}
      className="inline-block tabular-nums"
    >
      {prefix}
      {count.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
}
