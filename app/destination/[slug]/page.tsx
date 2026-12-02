
import { cache, Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { auth } from "@clerk/nextjs/server";

import {
  DestinationApiError,
  getDestinationBySlug,
  getDestinationCategories,
  getDestinations,
  type Destination,
  type DestinationCategoryCount,
} from "@/lib/api/destinations";
import DestinationBlogClient from "@/component/DestinationBlogClient";

type PageProps = {
  params: Promise<{ slug: string }>;
};

// Deduplicate the authenticated destination lookup between generateMetadata and DestinationContent
// within the same React server render pass (never cached across requests or users).
const getDestinationForRequest = cache(
  async (slug: string, token: string): Promise<Destination> =>
    getDestinationBySlug(slug, { token })
);

// Generate SEO metadata dynamically from FastAPI
export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const { userId, getToken } = await auth();
  const token = userId ? await getToken() : null;

  if (!token) {
    return {
      title: "Destination Travel Guide | Kerala Explorer",
    };
  }

  try {

    const place = await getDestinationForRequest(slug, token);
    return {
      title: `${place.name} Travel Guide | Kerala Explorer`,
      description: place.description ?? place.cardDescription ?? undefined,
    };
  } catch (error) {
    if (error instanceof DestinationApiError && error.status === 404) {
      return {
        title: "Destination Not Found",
      };
    }

    return {
      title: "Destination Travel Guide | Kerala Explorer",
    };
  }
}

function DestinationErrorState({
  message,
  isAuthError,
}: {
  message: string;
  isAuthError: boolean;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8F7F2] px-6 py-32">
      <div className="max-w-md text-center">
        <p className="mb-3 text-[11px] font-semibold uppercase tracking-[3px] text-[#A27C45]">
          KERALA EXPLORER
        </p>

        <h1 className="font-serif text-3xl text-[#14291c]">
          {isAuthError
            ? "Authentication Required"
            : "Unable to Load Destination"}
        </h1>

        <p className="mt-4 text-sm leading-7 text-[#555555]">{message}</p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {isAuthError ? (
            <Link
              href="/sign-in"
              className="rounded-full bg-[#14291c] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A27C45]"
            >
              Sign In
            </Link>
          ) : (
            <Link
              href="/destination"
              className="rounded-full bg-[#14291c] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#A27C45]"
            >
              Back to Destinations
            </Link>
          )}
        </div>
      </div>
    </main>
  );
}

// Asynchronous database-backed destination content
async function DestinationContent({ params }: PageProps) {
  const { slug } = await params;
  const { userId, getToken } = await auth();
  const token = userId ? await getToken() : null;

  if (!token) {
    redirect("/sign-in");
  }

  let place: Destination | null = null;
  let allDestinations: Destination[] = [];
  let categories: DestinationCategoryCount[] = [];
  let fetchError: { message: string; isAuthError: boolean } | null = null;

  try {

    place = await getDestinationForRequest(slug, token);

    const [destinationsRes, categoriesRes] = await Promise.all([
      getDestinations({ token }),
      getDestinationCategories({ token }),
    ]);

    allDestinations = destinationsRes;
    categories = categoriesRes.categories;
  } catch (error) {
    if (error instanceof DestinationApiError && error.status === 404) {
      place = null;
    } else if (error instanceof DestinationApiError && error.status === 401) {
      fetchError = {
        message: "Your session has expired. Please sign in again.",
        isAuthError: true,
      };
    } else {
      fetchError = {
        message:
          error instanceof Error
            ? error.message
            : "Unable to connect to the destination service.",
        isAuthError: false,
      };
    }
  }

  if (fetchError) {
    return (
      <DestinationErrorState
        message={fetchError.message}
        isAuthError={fetchError.isAuthError}
      />
    );
  }

  if (!place) {
    notFound();
  }

  const relatedDestinations = allDestinations
    .filter(
      (destination) =>
        destination.slug !== place.slug &&
        destination.category === place.category
    )
    .slice(0, 3);

  const related =
    relatedDestinations.length > 0
      ? relatedDestinations
      : allDestinations
        .filter((destination) => destination.slug !== place.slug)
        .slice(0, 3);

  return (
    <DestinationBlogClient
      place={place}
      related={related}
      categories={categories}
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

// Main dynamic destination page
export default function DestinationBlog({ params }: PageProps) {
  return (
    <Suspense fallback={<DestinationLoading />}>
      <DestinationContent params={params} />
    </Suspense>
  );
}
