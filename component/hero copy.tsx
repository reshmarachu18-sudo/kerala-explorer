"use client";

import { useState } from "react";
import Image from "next/image";

// Preset positions for floating golden fireflies/embers
const FIREFLIES = [
  { id: 1, left: "48%", bottom: "28%", size: 4, delay: "0s", duration: "7s" },
  { id: 2, left: "54%", bottom: "35%", size: 6, delay: "1.5s", duration: "8.5s" },
  { id: 3, left: "45%", bottom: "42%", size: 3, delay: "3s", duration: "6s" },
  { id: 4, left: "58%", bottom: "25%", size: 5, delay: "0.8s", duration: "9s" },
  { id: 5, left: "51%", bottom: "50%", size: 4, delay: "2.2s", duration: "7.5s" },
  { id: 6, left: "42%", bottom: "32%", size: 5, delay: "4s", duration: "8s" },
  { id: 7, left: "62%", bottom: "40%", size: 3, delay: "1.2s", duration: "6.5s" },
  { id: 8, left: "49%", bottom: "20%", size: 6, delay: "2.8s", duration: "10s" },
  { id: 9, left: "56%", bottom: "48%", size: 4, delay: "3.5s", duration: "7s" },
  { id: 10, left: "38%", bottom: "38%", size: 3, delay: "0.4s", duration: "8s" },
  { id: 11, left: "65%", bottom: "30%", size: 5, delay: "2.1s", duration: "9.5s" },
  { id: 12, left: "53%", bottom: "18%", size: 4, delay: "4.5s", duration: "6.8s" },
];

export default function Hero() {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  // Smooth mouse parallax tracking
  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    const { clientX, clientY, currentTarget } = e;
    const { width, height } = currentTarget.getBoundingClientRect();
    const x = (clientX / width - 0.5) * 2; // -1 to 1
    const y = (clientY / height - 0.5) * 2;
    setMousePos({ x, y });
  };

  const handleMouseLeave = () => {
    setMousePos({ x: 0, y: 0 });
  };

  return (
    <section
      id="home"
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative isolate flex h-[100svh] min-h-[750px] w-full items-center justify-center overflow-hidden bg-[#050c07] text-white select-none"
    >
      {/* ── Background Masterpiece: Elephant & Hornbill in Rainforest (elehorn.png) ── */}
      <div
        className="hero-forest-zoom absolute inset-0 z-0 transition-transform duration-700 ease-out"
        style={{
          transform: `scale(1.05) translate3d(${mousePos.x * 12}px, ${mousePos.y * 8}px, 0)`,
        }}
      >
        <Image
          src="/eleee.png"
          alt="Sacred Elephant and Great Indian Hornbill in Kerala Rainforest"
          fill
          priority
          sizes="100vw"
          className="object-cover object-top brightness-[0.88] contrast-[1.08]"
        />

        {/* Ambient atmospheric shading */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-[#050c07]/90" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_35%,rgba(0,0,0,0.65)_100%)]" />
      </div>

      {/* ── Shimmering Sunbeams / God Rays (Originating from top canopy) ── */}
      <div
        className="animate-god-rays pointer-events-none absolute -top-10 left-[52%] h-[800px] w-[600px] -translate-x-1/2 transition-transform duration-700 ease-out"
        style={{
          transform: `rotate(-2deg) translate3d(${mousePos.x * -16}px, ${mousePos.y * -10}px, 0)`,
          background:
            "conic-gradient(from 180deg at 50% 0%, rgba(254,235,178,0.22) 0deg, transparent 25deg, rgba(254,235,178,0.18) 45deg, transparent 70deg, rgba(254,235,178,0.25) 90deg, transparent 110deg)",
          filter: "blur(22px)",
        }}
      />

      {/* Additional warm sunlight bloom */}
      <div
        className="pointer-events-none absolute -top-32 left-[50%] h-[500px] w-[500px] -translate-x-1/2 rounded-full"
        style={{
          background:
            "radial-gradient(circle, rgba(253,224,142,0.28) 0%, rgba(253,224,142,0.08) 50%, transparent 70%)",
          filter: "blur(50px)",
        }}
      />

      {/* ── Golden Glint Reflection on Elephant Nettipattam (Temple Gold Ornament) ── */}
      <div className="pointer-events-none absolute left-[15.5%] top-[22%] sm:left-[16.5%] sm:top-[23%] md:left-[17.5%] md:top-[24%] z-10 hidden sm:block">
        <div className="animate-gold-glint relative flex h-6 w-6 items-center justify-center">
          <div className="absolute h-6 w-0.5 rounded-full bg-white shadow-[0_0_12px_#FDC300]" />
          <div className="absolute h-0.5 w-6 rounded-full bg-white shadow-[0_0_12px_#FDC300]" />
          <div className="absolute h-3 w-3 rounded-full bg-[#FFE27D] blur-[2px]" />
        </div>
      </div>

      {/* ── Floating Forest Fireflies / Embers ── */}
      <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
        {FIREFLIES.map((f) => (
          <span
            key={f.id}
            className="absolute rounded-full bg-[#FFE380] shadow-[0_0_10px_#FDC300]"
            style={{
              left: f.left,
              bottom: f.bottom,
              width: `${f.size}px`,
              height: `${f.size}px`,
              animation: `floatParticle ${f.duration} ease-in-out infinite`,
              animationDelay: f.delay,
            }}
          />
        ))}
      </div>

      {/* ── Drifting Volumetric Morning Mist ── */}
      <div className="hero-mist-1 pointer-events-none absolute inset-0 z-10" />
      <div className="hero-mist-2 pointer-events-none absolute inset-0 z-10" />

      {/* ── CENTER: ICONIC KERALA HEADING WITH CINEMATIC ENTRANCE ── */}
      <div
        className="relative z-20 flex flex-col items-center justify-center px-4 pt-16 text-center pointer-events-none transition-transform duration-700 ease-out"
        style={{
          transform: `translate3d(${mousePos.x * -8}px, ${mousePos.y * -6}px, 0)`,
        }}
      >
        <span className="mb-2 text-[11px] sm:text-[13px] font-bold tracking-[0.38em] uppercase text-[#E8C37E] drop-shadow-md animate-fadeIn">
          God&apos;s Own Country
        </span>

        <h1 className="animate-title-entrance text-[clamp(68px,17vw,240px)] font-black uppercase tracking-[0.16em] sm:tracking-[0.24em] text-[#FAF2E8] leading-none drop-shadow-[0_25px_60px_rgba(0,0,0,0.95)]">
          KERALA
        </h1>
      </div>


    </section>
  );
}
