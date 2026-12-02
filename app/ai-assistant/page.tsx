import { Suspense } from "react";
import type { Metadata } from "next";
import AIChatInterface from "@/component/ai/AIChatInterface";

export const metadata: Metadata = {
  title: "Kera Buddy — Your Kerala Travel Companion | Kerala Explorer",
  description:
    "Plan your Kerala journey with Kera Buddy — voice-enabled destination ideas, custom itineraries, budgets in INR, and seasonal tips.",
};

type PageProps = {
  searchParams: Promise<{ conversationId?: string }>;
};

async function AiAssistantContent({ searchParams }: PageProps) {
  const sp = await searchParams;
  const parsed = sp?.conversationId ? Number(sp.conversationId) : null;
  const initialConversationId =
    parsed !== null && Number.isInteger(parsed) && parsed > 0 ? parsed : null;

  return <AIChatInterface initialConversationId={initialConversationId} />;
}

export default function AiAssistantPage({ searchParams }: PageProps) {
  return (
    <main className="min-h-screen bg-[#F5F5F5] pt-20 sm:pt-24">
      <Suspense
        fallback={
          <div className="flex min-h-[60vh] items-center justify-center">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#E5E5E5] border-t-[#111111]" />
          </div>
        }
      >
        <AiAssistantContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
