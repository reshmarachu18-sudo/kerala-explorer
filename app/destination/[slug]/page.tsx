
import { Suspense } from "react";
import { notFound } from "next/navigation";
import type { Metadata } from "next";

import {
  destinations,
  getDestination,
} from "../../../lib/destinations";

import DestinationBlogClient from "@/component/DestinationBlogClient";

type PageProps = {
  params: Promise<{ slug: string }>;
};

// Generate static destination routes
export function generateStaticParams() {
  return destinations.map((destination) => ({
    slug: destination.slug,
  }));
}

// Generate SEO metadata
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const place = getDestination(slug);

  if (!place) {
    return {
      title: "Destination Not Found",
    };
  }

  return {
    title: `${place.name} Travel Guide | Kerala Explorer`,
    description: place.description,
  };
}

// Asynchronous destination content
async function DestinationContent({
  params,
}: PageProps) {
  const { slug } = await params;

  const place = getDestination(slug);

  if (!place) {
    notFound();
  }

  const relatedDestinations = destinations
    .filter(
      (destination) =>
        destination.slug !== place.slug &&
        destination.category === place.category
    )
    .slice(0, 3);

  const related =
    relatedDestinations.length > 0
      ? relatedDestinations
      : destinations
        .filter(
          (destination) =>
            destination.slug !== place.slug
        )
        .slice(0, 3);

  return (
    <DestinationBlogClient
      place={place}
      related={related}
    />
  );
}

// Loading placeholder
function DestinationLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F8F7F2]">
      <div className="flex flex-col items-center gap-4">

        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#14291c]/20 border-t-[#14291c]" />

        <p className="text-sm tracking-wider text-[#14291c]">
          Loading destination...
        </p>

      </div>
    </div>
  );
}

// Main destination page
export default function DestinationBlog({
  params,
}: PageProps) {
  return (
    <Suspense fallback={<DestinationLoading />}>
      <DestinationContent params={params} />
    </Suspense>
  );
}
