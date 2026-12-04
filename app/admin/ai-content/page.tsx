import { Suspense } from "react";

import AIContentStudio from "@/component/admin/AIContentStudio";
import { AdminTableSkeleton } from "@/component/admin/AdminUsersShared";

export default function AdminAIContentPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl">
          <AdminTableSkeleton rows={5} label="Loading AI Content Studio..." />
        </div>
      }
    >
      <AIContentStudio />
    </Suspense>
  );
}
