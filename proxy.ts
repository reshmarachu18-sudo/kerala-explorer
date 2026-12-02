import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export default clerkMiddleware(async (auth, request) => {
  const { pathname, searchParams } = request.nextUrl;

  if (
    pathname.startsWith("/destination") ||
    pathname.startsWith("/experiences") ||
    pathname.startsWith("/admin") ||
    pathname.startsWith("/ai-assistant")
  ) {
    await auth.protect();
    return;
  }

  if (
    pathname.startsWith("/sign-in") ||
    pathname.startsWith("/sign-up")
  ) {
    const { userId } = await auth();

    if (userId) {
      const redirectParam = searchParams.get("redirect_url");
      let targetPath = "/destination";

      if (redirectParam) {
        try {
          const parsed = new URL(
            redirectParam,
            request.nextUrl.origin
          );

          if (
            parsed.origin === request.nextUrl.origin &&
            !parsed.pathname.startsWith("/sign-in") &&
            !parsed.pathname.startsWith("/sign-up")
          ) {
            targetPath = `${parsed.pathname}${parsed.search}`;
          }
        } catch {
          // Fall back to /destination if redirect_url is malformed.
        }
      }

      return NextResponse.redirect(
        new URL(targetPath, request.url)
      );
    }
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and static files.
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|avif|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest|mp4|webm|ogg|mov|avi|mp3|wav|m4v)).*)",

    // Always run for API routes.
    "/(api|trpc)(.*)",
  ],
};