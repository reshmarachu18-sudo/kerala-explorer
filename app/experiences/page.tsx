
import Image from "next/image";
import Link from "next/link";
import type { Metadata } from "next";

import {
  experiences,
  type Experience,
} from "../../lib/experiences";

export const metadata: Metadata = {
  title: "Explore Kerala Experiences | Culture, Cuisine & Adventure",
  description:
    "Discover Kerala's cuisine, culture, Ayurveda, hospitality, adventures and vibrant festivals through our travel guides.",
};

export default function ExperiencesPage() {
  return (
    <main className="bg-white text-[#1B261D]">
      {/* HERO */}
      <section className="bg-[#F7F5F0] px-5 pb-14 pt-28 sm:px-6 sm:pb-20 sm:pt-36 md:pb-28 md:pt-44">
        <div className="mx-auto max-w-[1200px] text-center">
          <p className="mb-5 text-[11px] font-semibold uppercase tracking-[3px] text-[#A27C45] sm:mb-6 sm:tracking-[4px]">
            Discover Kerala
          </p>

          <h1 className="font-serif text-[clamp(2.35rem,8vw,5.625rem)] leading-[1.1] tracking-tight md:tracking-[-2px]">
            Beyond the
            <br />
            <span className="italic text-[#A27C45]">
              Destinations.
            </span>
          </h1>

          <p className="mx-auto mt-8 max-w-[620px] text-sm leading-8 text-gray-600 md:text-base">
            Discover the stories, traditions and experiences
            that make Kerala an unforgettable destination.
          </p>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="px-6 py-20 md:py-28">
        <div className="mx-auto max-w-[1200px]">
          <div className="max-w-[700px]">
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[3px] text-[#A27C45]">
              Travel Journal
            </p>

            <h2 className="font-serif text-4xl leading-tight md:text-5xl">
              Explore Kerala,
              <br />
              One Experience at a Time.
            </h2>

            <p className="mt-6 text-sm leading-8 text-gray-500">
              From authentic culinary traditions to peaceful
              wellness retreats and colourful celebrations,
              explore the many experiences Kerala has to offer.
            </p>
          </div>
        </div>
      </section>

      {/* EXPERIENCE ARTICLES */}
      <section className="px-6 pb-28">
        <div className="mx-auto grid max-w-[1200px] gap-x-8 gap-y-16 md:grid-cols-2 lg:grid-cols-3">
          {experiences.map((experience: Experience) => (
            <Link
              key={experience.slug}
              href={`/experiences/${experience.slug}`}
              className="group block"
            >
              <div className="relative aspect-[4/5] overflow-hidden rounded-[5px] bg-[#EAEDE6]">
                <Image
                  src={experience.image}
                  alt={experience.title}
                  fill
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />
              </div>

              <div className="mt-6">
                <p className="text-[10px] font-semibold uppercase tracking-[2px] text-[#A27C45]">
                  {experience.category}
                </p>

                <h3 className="mt-3 font-serif text-[29px] leading-tight transition-colors group-hover:text-[#A27C45]">
                  {experience.title}
                </h3>

                <p className="mt-4 text-sm leading-7 text-gray-500">
                  {experience.description}
                </p>

                <div className="mt-6 flex items-center justify-between border-t border-[#E8E6DF] pt-4">
                  <span className="text-xs text-gray-400">
                    {experience.readTime}
                  </span>

                  <span className="text-xs font-semibold uppercase tracking-[1px] text-[#1B261D]">
                    Read Article ↗
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="bg-[#EAEDE6] px-6 py-24 text-center">
        <div className="mx-auto max-w-[750px]">
          <p className="mb-5 text-[11px] font-semibold uppercase tracking-[3px] text-[#A27C45]">
            Your Journey Starts Here
          </p>

          <h2 className="font-serif text-4xl md:text-5xl">
            Ready to Explore Kerala?
          </h2>

          <p className="mx-auto mt-6 max-w-lg text-sm leading-8 text-gray-600">
            Discover beautiful destinations and start planning
            your next memorable journey.
          </p>

          <Link
            href="/destination"
            className="mt-9 inline-block rounded-full bg-[#1B3827] px-9 py-4 text-xs font-semibold uppercase tracking-[2px] text-white transition-colors hover:bg-[#A27C45]"
          >
            Explore Destinations
          </Link>
        </div>
      </section>
    </main>
  );
}
