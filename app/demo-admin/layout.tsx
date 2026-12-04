import { Suspense, type ReactNode } from "react";
import type { Metadata } from "next";

import { DemoAdminProvider } from "@/component/demo-admin/DemoAdminContext";
import DemoAdminShell from "@/component/demo-admin/DemoAdminShell";

export const metadata: Metadata = {
  title: "Public Admin Portfolio Demo | Kerala Explorer",
  description:
    "Interactive portfolio demonstration of the Kerala Explorer Admin Studio featuring sample Kerala destinations, telemetry analytics, and simulated AI drafting.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

function DemoAdminLoading() {
  return (
    <div className="relative z-[60] flex min-h-screen items-center justify-center bg-[#F8F7F2]">
      <div className="flex flex-col items-center gap-4">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#14291c]/20 border-t-[#14291c]" />
        <p className="text-xs font-semibold uppercase tracking-[2.5px] text-[#A27C45]">
          Loading Portfolio Demo Studio...
        </p>
      </div>
    </div>
  );
}

export default function DemoAdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<DemoAdminLoading />}>
      <DemoAdminProvider>
        <DemoAdminShell>{children}</DemoAdminShell>
      </DemoAdminProvider>
    </Suspense>
  );
}
