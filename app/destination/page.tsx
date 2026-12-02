"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import {
  Suspense,
  useEffect,
  useState,
  useRef,
  type FormEvent,
  type MouseEvent,
} from "react";

import {
  DestinationApiError,
  fetchWithClerkTokenRefresh,
  getDestinationCategories,
  getDestinations,
  isAbortError,
  resolveDestinationImageSrc,
  type Destination,
  type DestinationCategoryCount,
} from "@/lib/api/destinations";

function DestinationCard({
  place,
  headingAs = "h3",
}: {
  place: Destination;
  headingAs?: "h2" | "h3";
}) {
  const HeadingTag = headingAs;
  const imgSrc = resolveDestinationImageSrc(place.image);

  return (
    <Link
      href={`/destination/${place.slug}`}
      className="group relative block h-[280px] overflow-hidden rounded-[8px] sm:h-[320px] md:h-[380px]"
    >
      <Image
        src={imgSrc}
        alt={place.name}
        fill
        unoptimized={imgSrc.startsWith("http")}
        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        className="object-cover transition-transform duration-700 group-hover:scale-105"
      />

      <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-black/10 to-transparent" />

      <div className="absolute left-5 top-5 sm:left-6 sm:top-6">
        <span className="rounded-full border border-white/50 bg-black/15 px-3.5 py-1.5 text-[11px] font-medium text-white backdrop-blur-sm sm:px-4 sm:py-2">
          {place.category || "Destination"}
        </span>
      </div>

      <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-3 sm:bottom-7 sm:left-7 sm:right-7 sm:gap-4">
        <div className="min-w-0">
          <HeadingTag className="font-serif text-2xl text-white sm:text-3xl md:text-4xl">
            {place.name}
          </HeadingTag>

          <p className="mt-1.5 line-clamp-2 max-w-[300px] text-xs leading-5 text-white/85 sm:mt-2">
            {place.cardDescription ?? place.description ?? ""}
          </p>
        </div>

        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/70 bg-white/15 text-lg text-white backdrop-blur-sm transition-all group-hover:bg-white group-hover:text-[#1B261D] sm:h-11 sm:w-11 sm:text-xl">
          ↗
        </span>
      </div>
    </Link>
  );
}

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
  const { isLoaded, isSignedIn, getToken } = useAuth();

  const urlQuery = (searchParams.get("search") || "").trim();
  const urlCategory = (searchParams.get("category") || "").trim() || "All";
  const isSearchMode = urlQuery.length > 0;

  const [visibleCount, setVisibleCount] = useState(9);
  const [selectedCategory, setSelectedCategory] = useState(urlCategory);
  const [searchInput, setSearchInput] = useState(urlQuery);
  const [debouncedSearch, setDebouncedSearch] = useState(urlQuery);

  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery);
  if (prevUrlQuery !== urlQuery) {
    setPrevUrlQuery(urlQuery);
    setSearchInput(urlQuery);
    setDebouncedSearch(urlQuery);
    setVisibleCount(9);
  }

  const [prevUrlCategory, setPrevUrlCategory] = useState(urlCategory);
  if (prevUrlCategory !== urlCategory) {
    setPrevUrlCategory(urlCategory);
    setSelectedCategory(urlCategory);
    setVisibleCount(9);
  }

  // Database-driven destination state
  const [destinationsList, setDestinationsList] = useState<Destination[]>([]);
  const [categoryCounts, setCategoryCounts] = useState<DestinationCategoryCount[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [resolvedKey, setResolvedKey] = useState<string>("");
  const [apiError, setApiError] = useState<{ message: string; status: number } | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  // EXPERIENCE MOUSE MOVEMENT
  const [experienceOffset, setExperienceOffset] = useState(0);
  const lastExperienceMouseY = useRef<number | null>(null);

  const handleExperienceMouseMove = (e: MouseEvent<HTMLElement>) => {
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

  // Debounce hero search input (~300ms) for database-backed live filtering
  useEffect(() => {
    if (isSearchMode) return;

    const timer = window.setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 300);

    return () => window.clearTimeout(timer);
  }, [searchInput, isSearchMode]);

  const effectiveSearch = isSearchMode ? urlQuery : debouncedSearch;
  const effectiveCategory = isSearchMode ? "All" : selectedCategory;
  const activeKey = `${isLoaded}|${Boolean(isSignedIn)}|${effectiveSearch}|${effectiveCategory}|${retryNonce}`;

  const isLoading =
    !isLoaded || (Boolean(isSignedIn) && resolvedKey !== activeKey);

  // Load dynamic categories & counts from FastAPI once Clerk session is ready
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;

    const controller = new AbortController();

    async function loadCategories() {
      try {
        const data = await fetchWithClerkTokenRefresh(
          getToken,
          (token) =>
            getDestinationCategories({
              token,
              signal: controller.signal,
            }),
          controller.signal
        );
        if (controller.signal.aborted) return;

        setCategoryCounts(data.categories);
        setTotalCount(data.total);
      } catch (error) {
        if (isAbortError(error)) return;
        // Primary destination fetch handles surfaced error messaging.
      }
    }

    void loadCategories();

    return () => {
      controller.abort();
    };
  }, [isLoaded, isSignedIn, getToken, retryNonce]);

  // Load destinations & search results from FastAPI with request cancellation
  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;

    const controller = new AbortController();

    async function loadDestinations() {
      try {
        const rows = await fetchWithClerkTokenRefresh(
          getToken,
          (token) =>
            getDestinations({
              search: effectiveSearch,
              category: effectiveCategory,
              token,
              signal: controller.signal,
            }),
          controller.signal
        );
        if (controller.signal.aborted) return;

        setDestinationsList(rows);
        setApiError(null);
        setResolvedKey(activeKey);
      } catch (error) {
        if (isAbortError(error)) return;

        const status = error instanceof DestinationApiError ? error.status : 0;
        const message =
          status === 401
            ? "Your session has expired or is unauthorized. Please sign in again to view destinations."
            : error instanceof Error
              ? error.message
              : "Unable to load destinations from the server.";

        setDestinationsList([]);
        setApiError({ message, status });
        setResolvedKey(activeKey);
      }
    }

    void loadDestinations();

    return () => {
      controller.abort();
    };
  }, [
    isLoaded,
    isSignedIn,
    getToken,
    effectiveSearch,
    effectiveCategory,
    activeKey,
  ]);

  const categories = ["All", ...categoryCounts.map((item) => item.category)];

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
    setDebouncedSearch("");
    setVisibleCount(9);
    router.push("/destination", { scroll: false });
  };

  const resetDestinations = () => {
    setSelectedCategory("All");
    setSearchInput("");
    setDebouncedSearch("");
    setVisibleCount(9);
    router.push("/destination", { scroll: false });
  };

  const retryFetch = () => {
    setApiError(null);
    setRetryNonce((prev) => prev + 1);
  };

  const renderErrorState = () => {
    if (!apiError) return null;

    return (
      <div className="py-16 text-center">
        <h3 className="font-serif text-3xl text-[#1B261D]">
          {apiError.status === 401
            ? "Authentication Required"
            : "Unable to Load Destinations"}
        </h3>

        <p className="mx-auto mt-4 max-w-md text-sm leading-7 text-gray-500">
          {apiError.message}
        </p>

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {apiError.status === 401 && !isSignedIn ? (
            <Link
              href="/sign-in"
              className="rounded-full bg-[#1B3827] px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A27C45]"
            >
              Sign In
            </Link>
          ) : (
            <button
              type="button"
              onClick={retryFetch}
              className="rounded-full bg-[#1B3827] px-8 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A27C45]"
            >
              Try Again
            </button>
          )}
        </div>
      </div>
    );
  };

  if (isSearchMode) {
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
              {isLoading ? (
                "Searching destinations..."
              ) : (
                <>
                  {destinationsList.length}{" "}
                  {destinationsList.length === 1
                    ? "destination"
                    : "destinations"}{" "}
                  found for{" "}
                  <span className="font-semibold text-[#1B261D]">
                    &quot;{searchParams.get("search")}&quot;
                  </span>
                </>
              )}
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
          {isLoading ? (
            <div className="flex flex-col items-center justify-center gap-4 py-20">
              <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#1B3827]/20 border-t-[#1B3827]" />
              <p className="text-sm text-gray-500">
                Loading destinations...
              </p>
            </div>
          ) : apiError ? (
            renderErrorState()
          ) : destinationsList.length > 0 ? (
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {destinationsList.map((place) => (
                <DestinationCard
                  key={place.slug}
                  place={place}
                  headingAs="h2"
                />
              ))}
            </div>
          ) : (
            <div className="py-20 text-center">
              <h2 className="font-serif text-3xl">No destinations found</h2>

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
      <section className="px-4 pb-14 pt-24 sm:px-7 sm:pb-20 sm:pt-28 lg:px-10 lg:pt-32">
        <div className="relative mx-auto min-h-[420px] max-w-[1450px] overflow-hidden rounded-[18px] bg-[#233E2C] sm:min-h-[520px] md:min-h-[650px]">
          {/* BACKGROUND VIDEO */}
          <video
            autoPlay
            muted
            loop
            playsInline
            preload="metadata"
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
          <div className="relative z-10 flex min-h-[420px] flex-col justify-end px-5 pb-8 pt-20 text-white sm:min-h-[520px] sm:px-10 sm:pb-12 md:min-h-[650px] md:px-16 md:pb-16 lg:px-20">
            <p className="mb-4 text-[11px] font-medium uppercase tracking-[3px] text-white/85 sm:mb-5 sm:text-xs sm:tracking-[4px]">
              Your journey begins here
            </p>

            <h1 className="max-w-3xl font-serif text-[clamp(2.5rem,11vw,9rem)] font-normal leading-[0.96] tracking-tight sm:tracking-[-2px] lg:tracking-[-3px]">
              Explore
              <br />
              Kerala.
            </h1>

            <div className="mt-7 flex flex-col gap-6 sm:mt-9 sm:gap-7 lg:flex-row lg:items-end lg:justify-between">
              <p className="max-w-[300px] text-sm leading-7 text-white/85">
                Discover breathtaking landscapes, timeless traditions and
                unforgettable experiences across God&apos;s Own Country.
              </p>

              {/* HERO SEARCH */}
              <form
                onSubmit={handleSearch}
                className="flex w-full max-w-[420px] items-center rounded-full bg-white p-1.5 shadow-lg"
              >
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => {
                    setSearchInput(e.target.value);
                    setVisibleCount(9);
                  }}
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
            From peaceful backwaters and mist-covered hills to vibrant coastal
            towns, Kerala invites you to explore its natural beauty, culture
            and extraordinary places.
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
        {/* Mobile Layout (< md): Clean Header + Horizontal Touch-Scrollable Carousel */}
        <div className="px-5 py-16 md:hidden">
          <div className="mx-auto max-w-md text-center">
            <p className="mb-3 text-[11px] font-semibold uppercase tracking-[3px] text-[#A27C45]">
              Beyond the Destinations
            </p>

            <h2 className="font-serif text-[clamp(2rem,8vw,2.75rem)] font-normal leading-[1.1] tracking-tight text-[#1B261D]">
              Explore{" "}
              <span className="italic text-[#A27C45]">by Experience</span>
            </h2>

            <div className="mx-auto my-6 h-[1px] w-12 bg-[#A27C45]" />

            <p className="text-sm leading-7 text-gray-600">
              Discover the flavours, traditions, wellness and unforgettable
              experiences that make every journey through Kerala truly
              memorable.
            </p>

            <Link
              href="/experiences"
              className="mt-6 inline-flex items-center gap-2 border-b border-[#1B3827] pb-2 text-xs font-semibold uppercase tracking-[1.5px] text-[#1B3827]"
            >
              Explore Experiences
              <span aria-hidden="true">↗</span>
            </Link>
          </div>

          <div className="mt-10 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-4">
            {experiences.map((experience) => (
              <Link
                key={experience.category}
                href={`/experiences/${experience.category}`}
                className="group relative aspect-[4/5] w-[72vw] max-w-[260px] shrink-0 snap-start overflow-hidden rounded-[8px]"
              >
                <Image
                  src={experience.image}
                  alt={experience.title}
                  fill
                  sizes="260px"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
                <div className="absolute bottom-5 left-4 right-4">
                  <h3 className="font-serif text-xl leading-tight text-white">
                    {experience.title}
                  </h3>
                </div>
              </Link>
            ))}
          </div>
        </div>

        {/* Tablet & Desktop Layout (md+): Vertical Interactive Parallax Columns */}
        <div className="mx-auto hidden min-h-[780px] max-w-[1500px] grid-cols-[1fr_1.4fr_1fr] gap-6 px-6 md:grid lg:min-h-[900px] lg:gap-12 lg:px-12">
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
              <span className="italic text-[#A27C45]">by Experience</span>
            </h2>

            <div className="my-7 h-[1px] w-12 bg-[#A27C45] sm:my-9" />

            <p className="max-w-[420px] text-[11px] leading-6 text-gray-600 sm:text-sm sm:leading-8 lg:text-base">
              Discover the flavours, traditions, wellness and unforgettable
              experiences that make every journey through Kerala truly
              memorable.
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
              Find the perfect place for your next Kerala adventure. Explore
              landscapes, culture and experiences worth remembering.
            </p>
          </div>

          {/* CATEGORY FILTERS */}
          <div className="mb-10 flex gap-2.5 overflow-x-auto pb-2 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => selectCategory(category)}
                className={`shrink-0 rounded-full border px-4 py-2 text-xs font-medium transition-colors sm:px-5 sm:py-2.5 ${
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
          {effectiveSearch && (
            <div className="mb-8 flex flex-wrap items-center gap-3">
              <p className="text-sm text-gray-500">
                Results for{" "}
                <span className="font-semibold text-[#1B261D]">
                  &quot;{effectiveSearch}&quot;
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
          {isLoading ? (
            <div className="flex flex-col items-center justify-center gap-4 py-20">
              <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#1B3827]/20 border-t-[#1B3827]" />
              <p className="text-sm text-gray-500">Loading destinations...</p>
            </div>
          ) : apiError ? (
            renderErrorState()
          ) : destinationsList.length > 0 ? (
            <>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {destinationsList.slice(0, visibleCount).map((place) => (
                  <DestinationCard
                    key={place.slug}
                    place={place}
                    headingAs="h3"
                  />
                ))}
              </div>

              {/* LOAD MORE BUTTON */}
              {visibleCount < destinationsList.length && (
                <div className="mt-14 text-center">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((count) => count + 9)}
                    className="rounded-full border border-[#1B3827] px-9 py-3.5 text-sm font-semibold text-[#1B3827] transition-colors hover:bg-[#1B3827] hover:text-white"
                  >
                    Load More Destinations
                  </button>
                </div>
              )}

              {/* DESTINATION COUNT */}
              <p className="mt-6 text-center text-xs text-gray-500">
                Showing {Math.min(visibleCount, destinationsList.length)} of{" "}
                {selectedCategory === "All" && !effectiveSearch && totalCount > 0
                  ? totalCount
                  : destinationsList.length}{" "}
                destinations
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
            Every great journey begins with a destination. Discover the places
            and experiences that make Kerala truly unforgettable.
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
