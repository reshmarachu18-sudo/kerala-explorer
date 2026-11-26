
import { Suspense } from "react";
import type { ReactNode } from "react";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

type LayoutProps = {
  children: ReactNode;
};

async function ProtectedDestination({
  children,
}: LayoutProps) {
  const { userId } = await auth();

  if (!userId) {
    const reqHeaders = await headers();
    const isPrefetch =
      reqHeaders.get("next-router-prefetch") === "1" ||
      reqHeaders.get("purpose") === "prefetch" ||
      reqHeaders.get("sec-purpose") === "prefetch";

    if (!isPrefetch) {
      redirect("/sign-in");
    }
    return null;
  }

  return <>{children}</>;
}

export default function DestinationLayout({
  children,
}: LayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8F7F2]">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#14291c]/20 border-t-[#14291c]" />
        </div>
      }
    >
      <ProtectedDestination>
        {children}
      </ProtectedDestination>
    </Suspense>
  );
}
