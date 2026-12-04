"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { useDemoAdmin } from "@/component/demo-admin/DemoAdminContext";
import DemoDestinationForm from "@/component/demo-admin/DemoDestinationForm";

export default function DemoAdminEditDestinationPage() {
  const params = useParams<{ id: string }>();
  const rawId = Array.isArray(params?.id) ? params.id[0] : params?.id ?? "";
  const numericId = Number(rawId);

  const { destinations, resetNonce } = useDemoAdmin();
  const target = destinations.find((d) => d.id === numericId);

  if (!target) {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-[#e5e2d8] bg-white p-10 text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[2.5px] text-[#A27C45]">
          Sample Record Not Found
        </p>
        <h2 className="mt-2 font-serif text-2xl text-[#14291c]">
          Destination Unavailable in Current Session
        </h2>
        <p className="mt-3 text-sm text-gray-600">
          This sample destination may have been temporarily removed or the URL
          ID does not match an active demo record.
        </p>
        <Link
          href="/demo-admin/destinations"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#14291c] px-6 py-2.5 text-xs font-semibold text-white hover:bg-[#A27C45]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Sample Destinations
        </Link>
      </div>
    );
  }

  return (
    <DemoDestinationForm
      key={`${target.id}-${resetNonce}`}
      mode="edit"
      initialData={target}
    />
  );
}
