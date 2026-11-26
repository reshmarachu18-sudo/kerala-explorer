
"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Suspense,
  useState,
  useRef,
  type FormEvent,
  type MouseEvent,
} from "react";

const destinations = [
  // HILL STATIONS
  {
    name: "Munnar",
    category: "Hill Stations",
    image: "/munnar2.jpg",
    description: "Misty mountains and beautiful tea plantations.",
    slug: "munnar",
  },
  {
    name: "Wayanad",
    category: "Hill Stations",
    image: "/destinations/wayanad.jpg",
    description: "Green valleys, ancient caves and scenic mountains.",
    slug: "wayanad",
  },
  {
    name: "Vagamon",
    category: "Hill Stations",
    image: "/destinations/vagamon.jpg",
    description: "Rolling meadows, pine forests and peaceful hills.",
    slug: "vagamon",
  },
  {
    name: "Ponmudi",
    category: "Hill Stations",
    image: "/destinations/ponmudi.jpg",
    description: "Winding mountain roads and mist-covered viewpoints.",
    slug: "ponmudi",
  },
  {
    name: "Nelliampathy",
    category: "Hill Stations",
    image: "/destinations/nelliampathy.jpg",
    description: "Lush plantations and breathtaking hilltop views.",
    slug: "nelliampathy",
  },
  {
    name: "Ramakkalmedu",
    category: "Hill Stations",
    image: "/destinations/ramakkalmedu.jpg",
    description: "Windy mountain landscapes and panoramic views.",
    slug: "ramakkalmedu",
  },

  // BACKWATERS
  {
    name: "Alappuzha",
    category: "Backwaters",
    image: "/alappuzha2.jpg",
    description: "Serene backwaters and traditional houseboats.",
    slug: "alappuzha",
  },
  {
    name: "Kumarakom",
    category: "Backwaters",
    image: "/destinations/kumarakom.jpg",
    description: "Beautiful lakeside resorts and peaceful waterways.",
    slug: "kumarakom",
  },
  {
    name: "Ashtamudi Lake",
    category: "Backwaters",
    image: "/destinations/ashtamudi.jpg",
    description: "Scenic lake cruises through Kerala's backwaters.",
    slug: "ashtamudi",
  },
  {
    name: "Munroe Island",
    category: "Backwaters",
    image: "/destinations/munroe-island.jpg",
    description: "Quiet village canals and traditional island life.",
    slug: "munroe-island",
  },
  {
    name: "Kuttanad",
    category: "Backwaters",
    image: "/destinations/kuttanad.jpg",
    description: "Picturesque paddy fields and peaceful waterways.",
    slug: "kuttanad",
  },

  // BEACHES
  {
    name: "Varkala",
    category: "Beaches",
    image: "/var.jpg",
    description: "Golden beaches and dramatic coastal cliffs.",
    slug: "varkala",
  },
  {
    name: "Kovalam",
    category: "Beaches",
    image: "/destinations/kovalam.jpg",
    description: "Palm-lined beaches and beautiful coastal sunsets.",
    slug: "kovalam",
  },
  {
    name: "Cherai Beach",
    category: "Beaches",
    image: "/destinations/cherai.jpg",
    description: "A peaceful coastline with golden sands.",
    slug: "cherai-beach",
  },
  {
    name: "Marari Beach",
    category: "Beaches",
    image: "/destinations/marari.jpg",
    description: "Relaxing beach escapes and traditional fishing villages.",
    slug: "marari-beach",
  },
  {
    name: "Bekal Beach",
    category: "Beaches",
    image: "/destinations/bekal.jpg",
    description: "Beautiful coastal scenery near historic Bekal Fort.",
    slug: "bekal-beach",
  },
  {
    name: "Muzhappilangad Beach",
    category: "Beaches",
    image: "/destinations/muzhappilangad.jpg",
    description: "Kerala's famous drive-in beach.",
    slug: "muzhappilangad",
  },

  // WATERFALLS
  {
    name: "Athirappilly",
    category: "Waterfalls",
    image: "/athira.jpg",
    description: "Majestic waterfalls surrounded by forests.",
    slug: "athirappilly",
  },
  {
    name: "Vazhachal",
    category: "Waterfalls",
    image: "/destinations/vazhachal.jpg",
    description: "Beautiful cascading waters and lush greenery.",
    slug: "vazhachal",
  },
  {
    name: "Meenmutty Falls",
    category: "Waterfalls",
    image: "/destinations/meenmutty.jpg",
    description: "Spectacular waterfalls amid Wayanad's forests.",
    slug: "meenmutty-falls",
  },
  {
    name: "Soochipara Falls",
    category: "Waterfalls",
    image: "/destinations/soochipara.jpg",
    description: "A scenic waterfall surrounded by rocky landscapes.",
    slug: "soochipara-falls",
  },
  {
    name: "Thommankuthu",
    category: "Waterfalls",
    image: "/destinations/thommankuthu.jpg",
    description: "A beautiful series of forest waterfalls.",
    slug: "thommankuthu",
  },

  // HERITAGE
  {
    name: "Fort Kochi",
    category: "Heritage",
    image: "/fort.jpg",
    description: "Historic streets, art and coastal heritage.",
    slug: "fort-kochi",
  },
  {
    name: "Mattancherry",
    category: "Heritage",
    image: "/destinations/mattancherry.jpg",
    description: "Historic palaces, spice markets and cultural landmarks.",
    slug: "mattancherry",
  },
  {
    name: "Thrissur",
    category: "Heritage",
    image: "/destinations/thrissur.jpg",
    description: "Traditional festivals, temples and Kerala culture.",
    slug: "thrissur",
  },
  {
    name: "Palakkad Fort",
    category: "Heritage",
    image: "/destinations/palakkad-fort.jpg",
    description: "Historic architecture surrounded by green landscapes.",
    slug: "palakkad-fort",
  },
  {
    name: "Bekal Fort",
    category: "Heritage",
    image: "/destinations/bekal-fort.jpg",
    description: "An impressive seaside fort overlooking the Arabian Sea.",
    slug: "bekal-fort",
  },

  // WILDLIFE
  {
    name: "Thekkady",
    category: "Wildlife",
    image: "/thek.jpg",
    description: "Lush forests and unforgettable wildlife.",
    slug: "thekkady",
  },
  {
    name: "Silent Valley",
    category: "Wildlife",
    image: "/destinations/silent-valley.jpg",
    description: "Pristine tropical forests and rich biodiversity.",
    slug: "silent-valley",
  },
  {
    name: "Parambikulam",
    category: "Wildlife",
    image: "/destinations/parambikulam.jpg",
    description: "Dense forests, wildlife safaris and natural beauty.",
    slug: "parambikulam",
  },
  {
    name: "Eravikulam National Park",
    category: "Wildlife",
    image: "/destinations/eravikulam.jpg",
    description: "Mountain grasslands and the endangered Nilgiri tahr.",
    slug: "eravikulam",
  },
  {
    name: "Thattekad",
    category: "Wildlife",
    image: "/destinations/thattekad.jpg",
    description: "A popular destination for birdwatching and nature.",
    slug: "thattekad",
  },
];

const categories = [
  "All",
  "Hill Stations",
  "Beaches",
  "Waterfalls",
  "Backwaters",
  "Heritage",
  "Wildlife",
];

const experiences = [
  {
    title: "Kerala Cuisine",
    image: "/experiences/sadhyaim.jpg",
    category: "cuisine",
    description: "A journey through Kerala's authentic flavours.",
  },
  {
    title: "Culture & Traditions",
    image: "/experiences/culture-traditions.jpg",
    category: "culture",
    description: "Discover Kerala's timeless cultural heritage.",
  },
  {
    title: "Ayurveda & Wellness",
    image: "/experiences/ayurvedha.jpg",
    category: "ayurveda",
    description: "Experience the art of traditional wellness.",
  },
  {
    title: "Stay & Hospitality",
    image: "/experiences/stay.jpg",
    category: "hospitality",
    description: "Experience warm hospitality and memorable stays.",
  },
  {
    title: "Adventure & Activities",
    image: "/experiences/adven.jpg",
    category: "adventure",
    description: "Explore exciting experiences across Kerala.",
  },
  {
    title: "Festivals & Celebrations",
    image: "/experiences/pooram.jpg",
    category: "festivals",
    description: "Celebrate Kerala's vibrant festivals and traditions.",
  },
];

function DestinationContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [visibleCount, setVisibleCount] = useState(9);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [searchInput, setSearchInput] = useState(
    searchParams.get("search") || ""
  );

  // EXPERIENCE MOUSE MOVEMENT
  const [experienceOffset, setExperienceOffset] = useState(0);
  const lastExperienceMouseY = useRef<number | null>(null);

  const handleExperienceMouseMove = (
    e: MouseEvent<HTMLElement>
  ) => {
    const currentY = e.clientY;

    if (lastExperienceMouseY.current === null) {
      lastExperienceMouseY.current = currentY;
      return;
    }

    const deltaY = currentY - lastExperienceMouseY.current;
    lastExperienceMouseY.current = currentY;

    setExperienceOffset((previous) =>
      Math.max(-160, Math.min(160, previous + deltaY * 0.7))
    );
  };

  const handleExperienceMouseLeave = () => {
    lastExperienceMouseY.current = null;
  };

  // SEARCH QUERY
  const query = (searchParams.get("search") || "")
    .trim()
    .toLowerCase();
    const isSearchMode = query.length > 0;
  const filteredDestinations = destinations.filter((place) => {
    const matchesCategory =
      selectedCategory === "All" ||
      place.category === selectedCategory;

    const searchableText =
      `${place.name} ${place.category} ${place.description}`.toLowerCase();

    const matchesSearch =
      !query || searchableText.includes(query);

    return matchesCategory && matchesSearch;
  });

  const handleSearch = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const value = searchInput.trim();
    setVisibleCount(9);

    router.push(
      value
        ? `/destination?search=${encodeURIComponent(value)}`
        : "/destination",
      { scroll: false }
    );

    document
      .getElementById("destinations")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const selectCategory = (category: string) => {
    setSelectedCategory(category);
    setVisibleCount(9);

    document
      .getElementById("destinations")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const clearSearch = () => {
    setSearchInput("");
    setVisibleCount(9);
    router.push("/destination", { scroll: false });
  };

  const resetDestinations = () => {
    setSelectedCategory("All");
    setSearchInput("");
    setVisibleCount(9);
    router.push("/destination", { scroll: false });
  };

  
if (isSearchMode) {
  const searchResults = destinations.filter((place) => {
    const searchableText =
      `${place.name} ${place.category} ${place.description}`.toLowerCase();

    return searchableText.includes(query);
  });

  return (
    <main className="min-h-screen bg-[#F7F7F3] px-5 pb-24 pt-36 text-[#1B261D] sm:px-8">
      <div className="mx-auto max-w-[1250px]">

        {/* Search heading */}
        <div className="mb-12 border-b border-[#E8E6DF] pb-10">
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[3px] text-[#A27C45]">
            KERALA EXPLORER
          </p>

          <h1 className="font-serif text-4xl leading-tight md:text-6xl">
            Search Results
          </h1>

          <p className="mt-5 text-sm text-gray-500">
            {searchResults.length}{" "}
            {searchResults.length === 1 ? "destination" : "destinations"}{" "}
            found for{" "}
            <span className="font-semibold text-[#1B261D]">
              &quot;{searchParams.get("search")}&quot;
            </span>
          </p>

          <button
            type="button"
            onClick={resetDestinations}
            className="mt-6 text-sm font-semibold text-[#A27C45] underline underline-offset-4"
          >
            ← View All Destinations
          </button>
        </div>

        {/* Search results */}
        {searchResults.length > 0 ? (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {searchResults.map((place) => (
              <Link
                key={place.slug}
                href={`/destination/${place.slug}`}
                className="group relative block h-[320px] overflow-hidden rounded-[8px] md:h-[380px]"
              >
                <Image
                  src={place.image}
                  alt={place.name}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                />

                <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />

                <div className="absolute left-6 top-6">
                  <span className="rounded-full border border-white/50 bg-black/15 px-4 py-2 text-[11px] font-medium text-white backdrop-blur-sm">
                    {place.category}
                  </span>
                </div>

                <div className="absolute bottom-7 left-7 right-7 flex items-end justify-between gap-4">
                  <div>
                    <h2 className="font-serif text-3xl text-white md:text-4xl">
                      {place.name}
                    </h2>

                    <p className="mt-2 max-w-[300px] text-xs leading-5 text-white/85">
                      {place.description}
                    </p>
                  </div>

                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/70 bg-white/15 text-xl text-white backdrop-blur-sm transition-all group-hover:bg-white group-hover:text-[#1B261D]">
                    ↗
                  </span>
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="py-20 text-center">
            <h2 className="font-serif text-3xl">
              No destinations found
            </h2>

            <p className="mt-4 text-sm text-gray-500">
              Try searching for another destination.
            </p>

            <button
              type="button"
              onClick={resetDestinations}
              className="mt-8 rounded-full bg-[#1B3827] px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A27C45]"
            >
              View All Destinations
            </button>
          </div>
        )}
      </div>
    </main>
  );
}

return (
  <main className="min-h-screen bg-white text-[#1B261D]">

      {/* HERO WRAPPER */}
      <section className="px-4 pb-20 pt-28 sm:px-7 lg:px-10 lg:pt-32">
        <div className="relative mx-auto min-h-[560px] max-w-[1450px] overflow-hidden rounded-[18px] bg-[#233E2C] md:min-h-[650px]">

          {/* BACKGROUND VIDEO */}
          <video
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            poster="/munnar2.jpg"
            className="absolute inset-0 h-full w-full object-cover"
            aria-hidden="true"
          >
            <source src="/river.mp4" type="video/mp4" />
            Your browser does not support HTML5 video.
          </video>

          {/* DARK OVERLAY */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/65 via-black/25 to-black/10" />

          {/* BOTTOM GRADIENT */}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/45 via-transparent to-transparent" />

          {/* HERO CONTENT */}
          <div className="relative z-10 flex min-h-[560px] flex-col justify-end px-7 pb-12 pt-24 text-white sm:px-12 md:min-h-[650px] md:px-16 md:pb-16 lg:px-20">
            <p className="mb-5 text-xs font-medium uppercase tracking-[4px] text-white/85">
              Your journey begins here
            </p>

            <h1 className="max-w-3xl font-serif text-[64px] font-normal leading-[0.95] tracking-[-3px] sm:text-[90px] md:text-[115px] lg:text-[145px]">
              Explore
              <br />
              Kerala.
            </h1>

            <div className="mt-9 flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
              <p className="max-w-[300px] text-sm leading-7 text-white/85">
                Discover breathtaking landscapes, timeless traditions
                and unforgettable experiences across God&apos;s Own Country.
              </p>

              {/* HERO SEARCH */}
              <form
                onSubmit={handleSearch}
                className="flex w-full max-w-[420px] items-center rounded-full bg-white p-1.5 shadow-lg"
              >
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search Kerala destinations..."
                  aria-label="Search Kerala destinations"
                  className="min-w-0 flex-1 bg-transparent px-4 py-3 text-sm text-[#1B261D] outline-none placeholder:text-gray-400"
                />

                <button
                  type="submit"
                  aria-label="Search destinations"
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#A27C45] text-white transition-colors hover:bg-[#866537]"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    className="h-5 w-5"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-4-4" />
                  </svg>
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* INTRODUCTION */}
      <section className="border-b border-[#E8E6DF] bg-[#F7F7F3] px-6 py-20 md:py-28">
        <div className="mx-auto max-w-[1000px] text-center">
          <p className="mb-7 text-[11px] font-semibold uppercase tracking-[4px] text-[#A27C45]">
            Discover your next experience
          </p>

          <h2 className="font-serif text-3xl font-normal leading-[1.3] tracking-[-1px] text-[#1B261D] sm:text-4xl md:text-[52px]">
            Every destination has a story.
            <br className="hidden sm:block" />
            Every journey creates a memory.
          </h2>

          <p className="mx-auto mt-7 max-w-2xl text-sm leading-8 text-gray-500">
            From peaceful backwaters and mist-covered hills to vibrant
            coastal towns, Kerala invites you to explore its natural
            beauty, culture and extraordinary places.
          </p>

          <p className="mt-8 text-xs font-semibold uppercase tracking-[3px] text-[#A27C45]">
            KERALA EXPLORER
          </p>
        </div>
      </section>

      {/* EXPLORE BY EXPERIENCE */}
      <section
        onMouseMove={handleExperienceMouseMove}
        onMouseLeave={handleExperienceMouseLeave}
        className="relative overflow-hidden border-b border-[#E8E6DF] bg-[#F7F5F0]"
      >
        <div className="mx-auto grid min-h-[780px] max-w-[1500px] grid-cols-[1fr_1.5fr_1fr] gap-3 px-3 sm:gap-6 sm:px-6 lg:min-h-[900px] lg:grid-cols-[1fr_1.4fr_1fr] lg:gap-12 lg:px-12">

          {/* LEFT VERTICAL IMAGE COLUMN */}
          <div className="relative h-[780px] overflow-hidden lg:h-[900px]">
            <div
              className="absolute left-0 right-0 flex flex-col gap-5 will-change-transform lg:gap-8"
              style={{
                top: "-170px",
                transform: `translate3d(0, ${-experienceOffset}px, 0)`,
              }}
            >
              {experiences.slice(0, 3).map((experience) => (
                <Link
                  key={experience.category}
                  href={`/experiences/${experience.category}`}
                  className="group relative block h-[280px] shrink-0 overflow-hidden sm:h-[350px] lg:h-[410px]"
                >
                  <Image
                    src={experience.image}
                    alt={experience.title}
                    fill
                    sizes="(max-width: 768px) 30vw, 28vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

                  <div className="absolute bottom-5 left-4 right-3 lg:bottom-8 lg:left-7">
                    <h3 className="font-serif text-sm leading-tight text-white sm:text-xl lg:text-[27px]">
                      {experience.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* CENTER FIXED CONTENT */}
          <div className="relative z-10 flex min-w-0 flex-col items-center justify-center py-24 text-center">
            <p className="mb-5 text-[9px] font-semibold uppercase tracking-[2px] text-[#A27C45] sm:text-[11px] sm:tracking-[4px]">
              Beyond the Destinations
            </p>

            <h2 className="font-serif text-[28px] font-normal leading-[1.1] tracking-[-1px] text-[#1B261D] sm:text-[45px] md:text-[60px] lg:text-[76px]">
              Explore
              <br />
              <span className="italic text-[#A27C45]">
                by Experience
              </span>
            </h2>

            <div className="my-7 h-[1px] w-12 bg-[#A27C45] sm:my-9" />

            <p className="max-w-[420px] text-[11px] leading-6 text-gray-600 sm:text-sm sm:leading-8 lg:text-base">
              Discover the flavours, traditions, wellness and
              unforgettable experiences that make every journey
              through Kerala truly memorable.
            </p>

            <Link
              href="/experiences"
              className="mt-9 inline-flex items-center gap-2 border-b border-[#1B3827] pb-2 text-[10px] font-semibold uppercase tracking-[1px] text-[#1B3827] transition-colors hover:border-[#A27C45] hover:text-[#A27C45] sm:gap-3 sm:text-xs sm:tracking-[2px]"
            >
              Explore Experiences
              <span aria-hidden="true">↗</span>
            </Link>
          </div>

          {/* RIGHT VERTICAL IMAGE COLUMN */}
          <div className="relative h-[780px] overflow-hidden lg:h-[900px]">
            <div
              className="absolute left-0 right-0 flex flex-col gap-5 will-change-transform lg:gap-8"
              style={{
                top: "-170px",
                transform: `translate3d(0, ${experienceOffset}px, 0)`,
              }}
            >
              {experiences.slice(3, 6).map((experience) => (
                <Link
                  key={experience.category}
                  href={`/experiences/${experience.category}`}
                  className="group relative block h-[280px] shrink-0 overflow-hidden sm:h-[350px] lg:h-[410px]"
                >
                  <Image
                    src={experience.image}
                    alt={experience.title}
                    fill
                    sizes="(max-width: 768px) 30vw, 28vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />

                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

                  <div className="absolute bottom-5 left-4 right-3 lg:bottom-8 lg:left-7">
                    <h3 className="font-serif text-sm leading-tight text-white sm:text-xl lg:text-[27px]">
                      {experience.title}
                    </h3>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* DESTINATIONS SECTION */}
      <section
        id="destinations"
        className="scroll-mt-28 border-b border-[#E8E6DF] bg-[#F7F7F3] px-5 py-24 sm:px-8 md:py-32"
      >
        <div className="mx-auto max-w-[1250px]">
          <div className="mb-12">
            <p className="mb-4 text-[11px] font-semibold uppercase tracking-[3px] text-[#A27C45]">
              Our destinations
            </p>

            <h2 className="font-serif text-4xl leading-tight text-[#1B261D] md:text-5xl">
              Experience Our Destinations
            </h2>

            <p className="mt-5 max-w-xl text-sm leading-7 text-gray-500">
              Find the perfect place for your next Kerala adventure.
              Explore landscapes, culture and experiences worth remembering.
            </p>
          </div>

          {/* CATEGORY FILTERS */}
          <div className="mb-10 flex flex-wrap gap-2.5">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => selectCategory(category)}
                className={`rounded-full border px-5 py-2.5 text-xs font-medium transition-colors ${
                  selectedCategory === category
                    ? "border-[#1B3827] bg-[#1B3827] text-white"
                    : "border-gray-200 bg-white text-gray-600 hover:border-[#A27C45] hover:text-[#A27C45]"
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {/* SEARCH RESULT INFO */}
          {query && (
            <div className="mb-8 flex flex-wrap items-center gap-3">
              <p className="text-sm text-gray-500">
                Results for{" "}
                <span className="font-semibold text-[#1B261D]">
                  &quot;{searchParams.get("search")}&quot;
                </span>
              </p>

              <button
                type="button"
                onClick={clearSearch}
                className="text-xs font-semibold text-[#A27C45] underline underline-offset-4"
              >
                Clear search
              </button>
            </div>
          )}

          {/* DESTINATION GRID WITH LOAD MORE */}
          {filteredDestinations.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filteredDestinations
                  .slice(0, visibleCount)
                  .map((place) => (
                    <Link
                      key={place.slug}
                      href={`/destination/${place.slug}`}
                      className="group relative block h-[320px] overflow-hidden rounded-[8px] md:h-[380px]"
                    >
                      <Image
                        src={place.image}
                        alt={place.name}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-105"
                      />

                      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />

                      <div className="absolute left-6 top-6">
                        <span className="rounded-full border border-white/50 bg-black/15 px-4 py-2 text-[11px] font-medium text-white backdrop-blur-sm">
                          {place.category}
                        </span>
                      </div>

                      <div className="absolute bottom-7 left-7 right-7 flex items-end justify-between gap-4">
                        <div>
                          <h3 className="font-serif text-3xl text-white md:text-4xl">
                            {place.name}
                          </h3>

                          <p className="mt-2 max-w-[300px] text-xs leading-5 text-white/85">
                            {place.description}
                          </p>
                        </div>

                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/70 bg-white/15 text-xl text-white backdrop-blur-sm transition-all group-hover:bg-white group-hover:text-[#1B261D]">
                          ↗
                        </span>
                      </div>
                    </Link>
                  ))}
              </div>

              {/* LOAD MORE BUTTON */}
              {visibleCount < filteredDestinations.length && (
                <div className="mt-14 text-center">
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((count) => count + 9)
                    }
                    className="rounded-full border border-[#1B3827] px-9 py-3.5 text-sm font-semibold text-[#1B3827] transition-colors hover:bg-[#1B3827] hover:text-white"
                  >
                    Load More Destinations
                  </button>
                </div>
              )}

              {/* DESTINATION COUNT */}
              <p className="mt-6 text-center text-xs text-gray-500">
                Showing{" "}
                {Math.min(visibleCount, filteredDestinations.length)}{" "}
                of {filteredDestinations.length} destinations
              </p>
            </>
          ) : (
            <div className="py-20 text-center">
              <h3 className="font-serif text-3xl text-[#1B261D]">
                No destinations found
              </h3>

              <p className="mt-4 text-sm text-gray-500">
                Try another destination or choose a different category.
              </p>

              <button
                type="button"
                onClick={resetDestinations}
                className="mt-6 rounded-full bg-[#A27C45] px-7 py-3 text-sm font-semibold text-white"
              >
                View All Destinations
              </button>
            </div>
          )}
        </div>
      </section>

      {/* CTA SECTION */}
      <section className="bg-[#EAEDE6] px-6 py-24 text-center md:py-32">
        <div className="mx-auto max-w-[800px]">
          <p className="mb-5 text-[11px] font-semibold uppercase tracking-[4px] text-[#A27C45]">
            Start exploring
          </p>

          <h2 className="font-serif text-4xl leading-tight text-[#1B261D] md:text-6xl">
            Your Kerala Story
            <br />
            Begins Here.
          </h2>

          <p className="mx-auto mt-6 max-w-xl text-sm leading-8 text-gray-500">
            Every great journey begins with a destination.
            Discover the places and experiences that make
            Kerala truly unforgettable.
          </p>

          <Link
            href="/contact"
            className="mt-9 inline-flex items-center gap-3 rounded-full bg-[#1B3827] px-8 py-4 text-sm font-semibold text-white transition-colors hover:bg-[#A27C45]"
          >
            Plan Your Trip
            <span aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
    </main>
  );
}

export default function DestinationPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white px-6 py-40 text-center text-gray-500">
          Loading destinations...
        </div>
      }
    >
      <DestinationContent />
    </Suspense>
  );
}
