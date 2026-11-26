
"use client";

import { useSearchParams } from "next/navigation";
import Image from "next/image";
import { useMemo } from "react";

const destinations = [
  {
    name: "Alleppey Backwaters",
    image: "/alappuzha.jpg",
    description: "Explore Kerala's beautiful backwaters.",
  },
  {
    name: "Munnar",
    image: "/munnar2.jpg",
    description: "Discover misty mountains and tea gardens.",
  },
  {
    name: "Athirappilly Waterfalls",
    image: "/athira.jpg",
    description: "Experience magnificent waterfalls.",
  },
  {
    name: "Varkala",
    image: "/var.jpg",
    description: "Enjoy beautiful beaches and coastal views.",
  },
  {
    name: "Fort Kochi",
    image: "/fortkochi.jpg",
    description: "Discover Kerala's culture and heritage.",
  },
  {
    name: "Thekkady",
    image: "/thekkadi.jpg",
    description: "Explore forests and wildlife.",
  },
];

export default function DestinationSearch() {
  const searchParams = useSearchParams();

  const query = (searchParams.get("search") || "")
    .trim()
    .toLowerCase();

  const filteredDestinations = useMemo(() => {
    if (!query) return destinations;

    return destinations.filter((destination) =>
      `${destination.name} ${destination.description}`
        .toLowerCase()
        .includes(query)
    );
  }, [query]);

  return (
    <section className="min-h-screen bg-white px-6 py-20">
      <div className="mx-auto max-w-7xl">

        {/* Heading */}
        <div className="mb-12 text-center">
          <p className="mb-3 text-sm font-semibold uppercase tracking-[3px] text-[#A27C45]">
            Explore Kerala
          </p>

          <h1 className="text-3xl font-bold text-[#152B48] md:text-5xl">
            {query
              ? `Search Results for "${searchParams.get("search")}"`
              : "Discover Kerala Destinations"}
          </h1>

          <p className="mt-4 text-gray-500">
            {filteredDestinations.length}{" "}
            {filteredDestinations.length === 1
              ? "destination"
              : "destinations"}{" "}
            found
          </p>
        </div>

        {/* Destination Grid */}
        {filteredDestinations.length > 0 ? (
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDestinations.map((destination) => (
              <article
                key={destination.name}
                className="group overflow-hidden rounded-xl border border-gray-100 bg-white shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
              >
                <div className="relative h-[250px] overflow-hidden">
                  <Image
                    src={destination.image}
                    alt={destination.name}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    className="object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>

                <div className="p-6">
                  <h2 className="text-xl font-bold text-[#152B48]">
                    {destination.name}
                  </h2>

                  <p className="mt-3 text-sm leading-7 text-gray-500">
                    {destination.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="py-20 text-center">
            <h2 className="text-2xl font-semibold text-[#152B48]">
              No destinations found
            </h2>

            <p className="mt-3 text-gray-500">
              Try searching for Munnar, Alleppey, Varkala,
              Thekkady, or another destination.
            </p>
          </div>
        )}

      </div>
    </section>
  );
}
