import { Suspense } from "react";
import type { ReactNode } from "react";
import { auth } from "@clerk/nextjs/server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

type LayoutProps = {
  children: ReactNode;
};

async function ProtectedAiAssistant({ children }: LayoutProps) {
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

export default function AiAssistantLayout({ children }: LayoutProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F5F5F5]">
          <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#E5E5E5] border-t-[#111111]" />
        </div>
      }
    >
      <ProtectedAiAssistant>{children}</ProtectedAiAssistant>
    </Suspense>
  );
}
