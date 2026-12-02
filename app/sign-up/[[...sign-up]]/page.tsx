import { Show, SignUp } from "@clerk/nextjs";
import Link from "next/link";
import { Suspense } from "react";

export default function SignUpPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center px-4 pb-10 pt-24">
      <Suspense>
        <Show when="signed-out">
          <SignUp />
        </Show>
        <Show when="signed-in">
          <div className="text-center">
            <p className="text-sm text-[#14291c]">You are already signed in.</p>
            <Link
              href="/destination"
              className="mt-4 inline-block rounded-full bg-[#1B3827] px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#A27C45]"
            >
              Continue to Destinations
            </Link>
          </div>
        </Show>
      </Suspense>
    </div>
  );
}
