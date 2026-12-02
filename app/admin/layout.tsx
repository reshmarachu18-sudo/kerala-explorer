import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";

import { DestinationApiError, getAdminMe } from "@/lib/api/admin";
import AdminShell from "@/component/admin/AdminShell";

type LayoutProps = {
  children: ReactNode;
};

function AdminLoading() {
  return (
    <div className="relative z-[60] flex min-h-screen items-center justify-center bg-[#F8F7F2]">
      <div className="flex flex-col items-center gap-4">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[#14291c]/20 border-t-[#14291c]" />
        <p className="text-xs font-semibold uppercase tracking-[2.5px] text-[#A27C45]">
          Verifying Administrator Access...
        </p>
      </div>
    </div>
  );
}

function AdminAccessDenied() {
  return (
    <main className="relative z-[60] flex min-h-screen items-center justify-center bg-[#F8F7F2] px-6 py-20 text-[#14291c]">
      <div className="w-full max-w-lg rounded-2xl border border-[#e5e2d8] bg-white p-10 text-center shadow-sm">
        <p className="text-[11px] font-semibold uppercase tracking-[3px] text-[#A27C45]">
          HTTP 403 · RESTRICTED AREA
        </p>
        <h1 className="mt-3 font-serif text-3xl text-[#14291c]">
          Access Denied
        </h1>
        <p className="mt-4 text-sm leading-7 text-gray-600">
          Your account does not have administrator permissions for the Kerala
          Explorer Admin Studio. Only authorised Clerk user IDs configured on
          the backend can manage destinations.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/destination"
            className="rounded-full bg-[#14291c] px-6 py-3 text-xs font-semibold uppercase tracking-[1.5px] text-white transition-colors hover:bg-[#A27C45]"
          >
            Explore Destinations
          </Link>
          <Link
            href="/"
            className="rounded-full border border-[#14291c]/25 px-6 py-3 text-xs font-semibold uppercase tracking-[1.5px] text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
          >
            Back Home
          </Link>
        </div>
      </div>
    </main>
  );
}

function AdminServiceError({ message }: { message: string }) {
  return (
    <main className="relative z-[60] flex min-h-screen items-center justify-center bg-[#F8F7F2] px-6 py-20 text-[#14291c]">
      <div className="w-full max-w-lg rounded-2xl border border-[#e5e2d8] bg-white p-10 text-center shadow-sm">
        <p className="text-[11px] font-semibold uppercase tracking-[3px] text-[#A27C45]">
          ADMIN VERIFICATION UNAVAILABLE
        </p>
        <h1 className="mt-3 font-serif text-3xl text-[#14291c]">
          Unable to Verify Permissions
        </h1>
        <p className="mt-4 text-sm leading-7 text-gray-600">{message}</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link
            href="/admin"
            className="rounded-full bg-[#14291c] px-6 py-3 text-xs font-semibold uppercase tracking-[1.5px] text-white transition-colors hover:bg-[#A27C45]"
          >
            Retry
          </Link>
          <Link
            href="/"
            className="rounded-full border border-[#14291c]/25 px-6 py-3 text-xs font-semibold uppercase tracking-[1.5px] text-[#14291c] transition-colors hover:border-[#A27C45] hover:text-[#A27C45]"
          >
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}

async function ProtectedAdmin({ children }: LayoutProps) {
  const reqHeaders = await headers();
  const isPrefetch =
    reqHeaders.get("next-router-prefetch") === "1" ||
    reqHeaders.get("purpose") === "prefetch" ||
    reqHeaders.get("sec-purpose") === "prefetch";

  const { userId, getToken } = await auth();
  if (!userId) {
    if (isPrefetch) return null;
    redirect("/sign-in?redirect_url=%2Fadmin");
  }

  const token = await getToken();
  if (!token) {
    if (isPrefetch) return null;
    redirect("/sign-in?redirect_url=%2Fadmin");
  }

  let isAdmin = false;
  let denied = false;
  let unauthenticated = false;
  let serviceErrorMessage: string | null = null;

  try {
    const me = await getAdminMe({ token });
    isAdmin = me.isAdmin;
  } catch (error) {
    if (error instanceof DestinationApiError) {
      if (error.status === 401) {
        unauthenticated = true;
      } else if (error.status === 403) {
        denied = true;
      } else {
        serviceErrorMessage = error.message;
      }
    } else {
      serviceErrorMessage =
        "Unable to connect to the FastAPI backend to verify administrator privileges.";
    }
  }

  if (unauthenticated) {
    if (isPrefetch) return null;
    redirect("/sign-in?redirect_url=%2Fadmin");
  }

  if (denied || (!isAdmin && !serviceErrorMessage)) {
    if (isPrefetch) return null;
    return <AdminAccessDenied />;
  }

  if (serviceErrorMessage) {
    if (isPrefetch) return null;
    return <AdminServiceError message={serviceErrorMessage} />;
  }

  return <AdminShell>{children}</AdminShell>;
}

export default function AdminLayout({ children }: LayoutProps) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ProtectedAdmin>{children}</ProtectedAdmin>
    </Suspense>
  );
}
