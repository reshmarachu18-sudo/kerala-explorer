"use client";
import Image from "next/image";
import Link from "next/link";
import {
  Telescope,
  Rocket,
  Gem,
} from "lucide-react";
const sections = [
  {
    title: "Our Vision",
    subtitle: "Where We Want to Go",
    description:
      "To create a future where innovation, creativity, and meaningful solutions help people and businesses achieve their full potential.",
    Icon: Telescope,
    background: "bg-blue-50",
    iconColor: "text-blue-600",
    number: "01",
  },
  {
    title: "Our Mission",
    subtitle: "What Drives Us",
    description:
      "To deliver reliable, thoughtful, and effective solutions that solve real challenges, build lasting relationships, and create value.",
    Icon: Rocket,
    background: "bg-orange-50",
    iconColor: "text-orange-500",
    number: "02",
  },
  {
    title: "Our Values",
    subtitle: "What We Believe In",
    description:
      "Integrity, creativity, collaboration, and commitment guide every decision we make and every relationship we build.",
    Icon: Gem,
    background: "bg-green-50",
    iconColor: "text-green-600",
    number: "03",
  },
];
const aboutItems = [
  {
    title: "THE BEAUTY OF KERALA",
    subtitle: "Inspired by",
    image: "/keralanature.jpg",
    href: "#our-story",
    featured: true,
  },
  {
    title: "LIVING TRADITIONS",
    subtitle: "            ",
    image: "/theyyan.jpg",
    href: "#our-CULTURE",
  },
  {
    title: "FESTIVE SPIRIT",
    subtitle: "",
    image: "/elephant.jpg",
    href: "#our-HERITAGE",
  },
  {
    title: "BEYOND BOUNDARIES",
    subtitle: "",
    image: "/tourism-kerala.jpg",
    href: "#our-VISION",
  },
  {
    title: "THE JOY OF KERALA",
    subtitle: "",
    image: "/vallamkali.jpg",
    href: "#our-EXPERIENCES",
  },
];

import { motion } from "framer-motion";
export default function AboutPage() {
  return (
    <main className="min-h-screen bg-white">

         <section className="relative flex min-h-[560px] w-full items-center overflow-hidden bg-[#FFF8EF] pb-16 pt-28 sm:pt-32 lg:min-h-[820px] lg:py-24">

      {/* Background Decorative Elements */}
      <div className="pointer-events-none absolute -left-32 top-20 h-[350px] w-[350px] rounded-full bg-[#FFE6C7]/50 blur-[100px]" />

      <div className="pointer-events-none absolute -right-24 bottom-0 h-[400px] w-[400px] rounded-full bg-[#DCEEE2]/60 blur-[120px]" />

      {/* Main Container */}
      <div className="relative z-10 mx-auto grid w-full max-w-[1300px] grid-cols-1 items-center gap-12 px-6 md:px-12 lg:grid-cols-2 lg:gap-16">

        {/* LEFT SIDE - Animated SVG */}
        <div className="relative flex items-center justify-center">

          <div className="animate-hero-float relative w-full max-w-[580px]">
            <Image
              src="/study-discussion.svg"
              alt="Kerala Explorer About Us Illustration"
              width={650}
              height={650}
              priority
              className="h-auto w-full object-contain"
            />
          </div>

        </div>

        {/* RIGHT SIDE - Hero Content */}
        <div className="text-center lg:text-left">

          {/* Small Label */}
          <span className="inline-block text-sm font-semibold uppercase tracking-[3px] text-[#A27C45]">
            Welcome to Kerala Explorer
          </span>

          {/* Main Heading */}
          <h1 className="mt-5 text-4xl font-bold leading-[1.15] tracking-tight text-[#152B48] md:text-5xl lg:text-[56px]">
            Explore the Beauty
            <br />
            <span className="">
              of Kerala
            </span>
          </h1>

          {/* Subheading */}
          <h2 className="mt-6 text-xl font-semibold text-[#152B48] md:text-2xl">
            Our Story. Your Adventure.
          </h2>

          {/* Description */}
          <p className="mx-auto mt-5 max-w-[540px] text-base leading-8 text-[#5B6573] lg:mx-0">
            At Kerala Explorer, we believe every journey
            should be extraordinary. Discover our passion
            for travel, authentic cultural experiences,
            breathtaking destinations, and unforgettable
            adventures across God&apos;s Own Country.
          </p>

          {/* CTA */}
          <div className="mt-9 flex justify-center lg:justify-start">
            <Link
              href="/destination"
              className="inline-flex items-center justify-center rounded-full bg-[#EB8C14] px-9 py-4 text-sm font-semibold uppercase tracking-wide text-white transition-all duration-300 hover:-translate-y-1 hover:bg-[#A27C45] hover:shadow-lg"
            >
              Explore More
            </Link>
          </div>

          {/* Bottom Text */}
          <p className="mt-6 text-sm text-[#78828D]">
            Creating memorable journeys, one adventure at a time.
          </p>

        </div>
      </div>
    </section>
{/* SECTION 2 - VESPERA INSPIRED SERVICES */}

<section className="relative min-h-screen bg-[#EDE8DE] py-24 md:py-32 overflow-hidden">

  {/* Background Photo */}
  <div className="absolute top-0 left-0 w-full h-[75%]">
    <div
      className="w-full h-full bg-cover bg-center"
      style={{
        backgroundImage: "url('/tour.jpg')",
      }}
    />
    <div className="absolute inset-0 bg-black/20" />
  </div>

  {/* Main Content Panel */}
  <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 md:px-12 pt-28 sm:pt-32 md:pt-52">

    <motion.div
      initial={{ opacity: 0, y: 80 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 1 }}
      className="bg-[#F5F1E9] px-5 py-9 sm:px-8 sm:py-12 md:px-16 md:py-20 shadow-2xl"
    >

      <div className="flex flex-wrap justify-between items-center gap-2 mb-8 sm:mb-10">
        <span className="text-[#A27C45] text-xs tracking-[0.25em] sm:tracking-[0.3em]">
          KERALA EXPLORER
        </span>
        <span className="text-gray-500 text-xs tracking-widest">
          02 — OUR SERVICES
        </span>
      </div>

      <div className="grid md:grid-cols-2 gap-10 md:gap-12">

        <div className="min-w-0">
          <p className="text-[#A27C45] text-xs sm:text-sm tracking-[0.2em] sm:tracking-[0.25em] mb-4 sm:mb-5">
            THE JOURNEY BEGINS
          </p>

          <h2 className="text-[clamp(2rem,8.5vw,4.5rem)] font-serif text-[#292722] leading-[1.1] break-words">
            Explore.
            <span className="block italic text-[#A27C45]">
              Experience.
            </span>
            Remember.
          </h2>

          <p className="text-gray-600 mt-8 leading-8 max-w-md">
            Discover Kerala through inspiring destinations,
            timeless traditions and extraordinary travel experiences.
          </p>
        </div>

        <div className="space-y-1">

          {[
            {
              number: "01",
              title: "Destination Discovery",
              icon: "✳",
              desc: "Discover extraordinary places across Kerala.",
            },
            {
              number: "02",
              title: "Travel Inspiration",
              icon: "↗",
              desc: "Find inspiration for your next journey.",
            },
            {
              number: "03",
              title: "Culture & Heritage",
              icon: "✧",
              desc: "Explore traditions and cultural stories.",
            },
            {
              number: "04",
              title: "Travel Guides",
              icon: "⌖",
              desc: "Useful insights for exploring Kerala.",
            },
          ].map((item, index) => (
            <motion.div
              key={item.number}
              initial={{ opacity: 0, x: 40 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.15, duration: 0.6 }}
              className="group border-b border-[#D7D0C4] py-6
              flex items-center gap-5 cursor-pointer"
            >
              <span className="text-[#A27C45] text-sm">
                {item.number}
              </span>

              <div className="flex-1">
                <h3 className="text-lg md:text-xl font-serif text-[#292722]
                group-hover:text-[#A27C45] transition-colors">
                  {item.title}
                </h3>

                <p className="text-gray-500 text-xs mt-2">
                  {item.desc}
                </p>
              </div>

              <span className="text-2xl text-[#A27C45]
              transition-transform group-hover:translate-x-2">
                {item.icon}
              </span>
            </motion.div>
          ))}

        </div>
      </div>

      <div className="mt-14 flex items-center gap-4">
        <div className="w-12 h-px bg-[#A27C45]" />
        <span className="text-[#A27C45] text-xs tracking-[0.3em]">
          THE BEAUTY OF KERALA
        </span>
      </div>

    </motion.div>
  </div>
</section>

{/* SHARED BACKGROUND FOR SECTION 2 AND 3 */}
<div className="relative bg-[url('/back.jpg')] bg-cover bg-center bg-scroll lg:bg-fixed">

  {/* DARK OVERLAY */}
  <div className="absolute inset-0 bg-black/50 pointer-events-none" />

  {/* SECTION 2 - ABOUT US */}
  <section
    id="our-story"
    className="relative z-10 py-24 md:py-32"
  >
    <div className="mx-auto max-w-[1200px] px-5 md:px-8">

      {/* Section Header */}
      <div className="mb-12 text-center">
        <span className="text-sm font-semibold uppercase tracking-[3px] text-orange-400">
          Get to Know Us
        </span>

        <h2 className="mt-3 text-4xl font-bold text-white md:text-5xl">
          About Us
        </h2>

        <p className="mx-auto mt-5 max-w-[650px] text-base leading-7 text-white">
          Explore the passion, vision, and inspiration behind Kerala Explorer — your gateway to discovering the beauty, culture, and unforgettable experiences of God&apos;s Own Country.
        </p>
      </div>

      {/* Image Grid */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7">
        {aboutItems.map((item) => (
          <Link
            key={item.title}
            href={item.href}
            className={`group relative block h-[260px] overflow-hidden rounded-[10px] sm:h-[380px] lg:h-[495px] ${
              item.featured ? "sm:col-span-2" : ""
            }`}
          >
            <Image
              src={item.image}
              alt={item.title}
              fill
              sizes="(max-width: 640px) 100vw, 50vw"
              className="object-cover transition-transform duration-700 group-hover:scale-105"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent" />

            <div className="absolute inset-0 flex flex-col justify-center px-6 text-white sm:px-8 md:px-10">
              {item.subtitle.trim() && (
                <span className="font-serif text-4xl italic leading-none sm:text-5xl md:text-6xl">
                  {item.subtitle}
                </span>
              )}

              <h3 className="mt-3 text-xl font-bold tracking-wide sm:text-2xl md:text-4xl">
                {item.title}
              </h3>
            </div>
          </Link>
        ))}
      </div>

    </div>
  </section>


  
{/* SECTION 4 - VISION MISSION VALUES */}
<section
  id="our-vision"
  className="relative z-10 py-24 md:py-32"
>
  <div className="mx-auto max-w-[1200px] px-5 md:px-8">

    {/* Heading */}
    <div className="mx-auto mb-16 max-w-[750px] text-center">
      <span className="text-sm font-semibold uppercase tracking-[3px] text-[#D7B783]">
        About Our Company
      </span>

      <h2 className="mt-4 text-4xl font-bold tracking-tight text-white md:text-5xl">
        Our Vision, Mission & Values
      </h2>

      <p className="mx-auto mt-5 max-w-[600px] text-base leading-8 text-white/85">
        The purpose, principles, and ambitions that define
        who we are and what we do.
      </p>
    </div>

    {/* Premium Cards */}
    <div className="grid grid-cols-1 gap-7 md:grid-cols-3">
      {sections.map((item) => {
        const Icon = item.Icon;

        return (
          <article
            key={item.title}
            className="
              group relative flex h-full flex-col
              overflow-hidden rounded-[24px]
              border border-[#E9E0D3]
              bg-[#FFFEFC]
              px-8 pb-12 pt-10
              shadow-[0_12px_45px_rgba(0,0,0,0.08)]
              transition-all duration-500
              hover:-translate-y-3
              hover:border-[#A27C45]/50
              hover:shadow-[0_25px_65px_rgba(0,0,0,0.16)]
            "
          >
            {/* Top Gold Accent Line */}
            <div className="absolute left-0 top-0 h-[4px] w-full bg-[#A27C45] transition-all duration-500" />

            {/* Card Number */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-[3px] text-[#A27C45]">
                {item.number}
              </span>

              <span className="h-[1px] w-14 bg-[#D8C6AA]" />
            </div>

            {/* Icon */}
            <div className="mt-10 flex justify-center">
              <div
                className="
                  relative flex h-32 w-32
                  items-center justify-center
                  rounded-full
                  border border-[#E7D7BF]
                  bg-[#F8F2E9]
                  transition-all duration-500
                  group-hover:scale-110
                  group-hover:border-[#A27C45]
                  group-hover:bg-[#F1E5D4]
                "
              >
                {/* Inner Circle */}
                <div className="absolute inset-3 rounded-full border border-[#E6D6BE]" />

                <Icon
                  size={58}
                  strokeWidth={1.4}
                  className="
                    relative z-10 text-[#A27C45]
                    transition-transform duration-500
                    group-hover:scale-110
                  "
                />
              </div>
            </div>

            {/* Card Content */}
            <div className="mt-9 flex flex-1 flex-col items-center text-center">

              <h3 className="text-[30px] font-bold tracking-tight text-[#152B48]">
                {item.title}
              </h3>

              {/* Subtitle */}
              <p className="mt-3 text-xs font-semibold uppercase tracking-[2px] text-[#A27C45]">
                {item.subtitle}
              </p>

              {/* Divider */}
              <div className="my-6 h-[2px] w-12 rounded-full bg-[#A27C45]/50 transition-all duration-500 group-hover:w-20" />

              {/* Description */}
              <p className="text-[15px] leading-8 text-[#62666C]">
                {item.description}
              </p>
            </div>

            {/* Bottom Decorative Detail */}
            <div className="absolute bottom-0 left-1/2 h-[3px] w-0 -translate-x-1/2 bg-[#A27C45] transition-all duration-500 group-hover:w-full" />
          </article>
        );
      })}
    </div>
  </div>
</section>

</div>






    </main>
  );
}
