
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import {
  experiences,
  getExperience,
  type Experience,
  type ExperienceSection,
} from "../../../lib/experiences";

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export function generateStaticParams() {
  return experiences.map((experience: Experience) => ({
    slug: experience.slug,
  }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;

  const experience = getExperience(slug);

  if (!experience) {
    return {
      title: "Experience Not Found",
    };
  }

  return {
    title: `${experience.title} in Kerala | Travel Experiences`,
    description: experience.description,
  };
}

async function ExperienceArticleContent({
  params,
}: PageProps) {
  const { slug } = await params;

  const experience = getExperience(slug);

  if (!experience) {
    notFound();
  }

  const relatedExperiences: Experience[] = experiences
    .filter((item: Experience) => item.slug !== slug)
    .slice(0, 3);

  return (
    <main className="bg-white text-[#1B261D]">
      {/* ARTICLE HEADER */}
      <section className="bg-[#F7F5F0] px-5 pb-12 pt-28 sm:px-6 sm:pb-16 sm:pt-36 md:pb-24 md:pt-44">
        <div className="mx-auto max-w-[1100px] text-center">
          {/* BREADCRUMB */}
          <div className="mb-8 flex flex-wrap items-center justify-center gap-3 text-xs text-gray-500 sm:mb-10">
            <Link
              href="/"
              className="transition-colors hover:text-[#A27C45]"
            >
              Home
            </Link>

            <span>/</span>

            <Link
              href="/experiences"
              className="transition-colors hover:text-[#A27C45]"
            >
              Experiences
            </Link>

            <span>/</span>

            <span className="text-[#1B261D]">
              {experience.title}
            </span>
          </div>

          <p className="mb-5 text-[11px] font-semibold uppercase tracking-[3px] text-[#A27C45] sm:mb-6 sm:tracking-[4px]">
            {experience.category}
          </p>

          <h1 className="break-words font-serif text-[clamp(2.15rem,7.5vw,5.375rem)] leading-[1.1] tracking-tight md:tracking-[-2px]">
            {experience.title}
          </h1>

          <p className="mx-auto mt-7 max-w-[650px] font-serif text-xl italic leading-relaxed text-[#A27C45] md:text-2xl">
            {experience.subtitle}
          </p>

          <p className="mx-auto mt-8 max-w-[650px] text-sm leading-8 text-gray-600 md:text-base">
            {experience.description}
          </p>

          <div className="mt-9 flex items-center justify-center gap-4 text-xs uppercase tracking-[2px] text-gray-500">
            <span>Kerala Travel Journal</span>

            <span className="h-1 w-1 rounded-full bg-[#A27C45]" />

            <span>{experience.readTime}</span>
          </div>
        </div>
      </section>

      {/* FEATURED IMAGE */}
      <section className="px-4 py-5 sm:px-6 lg:px-10">
        <div className="relative mx-auto h-[clamp(230px,56vw,420px)] max-w-[1450px] overflow-hidden rounded-[6px] sm:h-[500px] lg:h-[680px]">
          <Image
            src={experience.image}
            alt={experience.title}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        </div>
      </section>

      {/* ARTICLE CONTENT */}
      <section className="px-6 py-20 md:py-28">
        <div className="mx-auto max-w-[780px]">
          {/* INTRODUCTION */}
          <p className="font-serif text-xl leading-[1.8] text-[#1B261D] md:text-[25px]">
            {experience.introduction}
          </p>

          <div className="my-14 h-px w-full bg-[#E8E6DF]" />

          {/* CONTENT SECTIONS */}
          <article>
            {experience.sections.map(
              (
                section: ExperienceSection,
                index: number
              ) => (
                <section
                  key={index}
                  className="mb-14 last:mb-0"
                >
                  <h2 className="mb-6 font-serif text-[30px] leading-tight tracking-[-0.5px] md:text-[38px]">
                    {section.heading}
                  </h2>

                  <div className="space-y-5">
                    {section.paragraphs.map(
                      (
                        paragraph: string,
                        pIndex: number
                      ) => (
                        <p
                          key={pIndex}
                          className="text-[15px] leading-[2] text-gray-600 md:text-base"
                        >
                          {paragraph}
                        </p>
                      )
                    )}
                  </div>
                </section>
              )
            )}
          </article>

          {/* ARTICLE FOOTER */}
          <div className="mt-20 border-t border-[#E8E6DF] pt-8">
            <div className="flex flex-wrap items-center justify-between gap-5">
              <span className="text-xs uppercase tracking-[2px] text-gray-400">
                Discover More of Kerala
              </span>

              <Link
                href="/experiences"
                className="text-xs font-semibold uppercase tracking-[1px] text-[#A27C45] hover:text-[#1B261D]"
              >
                ← All Experiences
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* RELATED ARTICLES */}
      <section className="border-t border-[#E8E6DF] bg-[#F7F5F0] px-6 py-24 md:py-28">
        <div className="mx-auto max-w-[1200px]">
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="mb-4 text-[11px] font-semibold uppercase tracking-[3px] text-[#A27C45]">
                Continue Exploring
              </p>

              <h2 className="font-serif text-4xl md:text-5xl">
                More Experiences
              </h2>
            </div>

            <Link
              href="/experiences"
              className="border-b border-[#1B261D] pb-2 text-xs font-semibold uppercase tracking-[1px]"
            >
              View All Experiences
            </Link>
          </div>

          <div className="grid gap-8 md:grid-cols-3">
            {relatedExperiences.map(
              (item: Experience) => (
                <Link
                  key={item.slug}
                  href={`/experiences/${item.slug}`}
                  className="group"
                >
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[5px]">
                    <Image
                      src={item.image}
                      alt={item.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                    />
                  </div>

                  <p className="mt-5 text-[10px] font-semibold uppercase tracking-[2px] text-[#A27C45]">
                    {item.category}
                  </p>

                  <h3 className="mt-2 font-serif text-2xl transition-colors group-hover:text-[#A27C45]">
                    {item.title}
                  </h3>

                  <p className="mt-3 text-sm leading-7 text-gray-500">
                    {item.description}
                  </p>

                  <span className="mt-5 inline-block text-xs font-semibold uppercase tracking-[1px]">
                    Read Article ↗
                  </span>
                </Link>
              )
            )}
          </div>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="bg-[#1B3827] px-6 py-24 text-center text-white md:py-28">
        <div className="mx-auto max-w-[750px]">
          <p className="mb-5 text-[11px] font-semibold uppercase tracking-[3px] text-[#D5B783]">
            Explore God&apos;s Own Country
          </p>

          <h2 className="font-serif text-4xl leading-tight md:text-6xl">
            Your Next Kerala
            <br />
            Experience Awaits.
          </h2>

          <p className="mx-auto mt-6 max-w-lg text-sm leading-8 text-white/70">
            Explore remarkable destinations and discover
            the experiences that make Kerala special.
          </p>

          <Link
            href="/destination"
            className="mt-9 inline-block rounded-full bg-[#A27C45] px-9 py-4 text-xs font-semibold uppercase tracking-[2px] text-white transition-colors hover:bg-[#B58D53]"
          >
            Explore Destinations
          </Link>
        </div>
      </section>
    </main>
  );
}

// Loading placeholder for Instant UI
function ExperienceLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F7F2]">
      <div className="flex flex-col items-center gap-4">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#14291c]/20 border-t-[#14291c]" />
        <p className="text-xs font-medium uppercase tracking-[3px] text-[#A27C45]">
          Loading experience...
        </p>
      </div>
    </div>
  );
}

// Main experience page with Suspense for instant navigation
export default function ExperienceArticlePage({
  params,
}: PageProps) {
  return (
    <Suspense fallback={<ExperienceLoading />}>
      <ExperienceArticleContent params={params} />
    </Suspense>
  );
}
