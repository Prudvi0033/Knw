import { Suspense } from "react";
import { DocumentsPage } from "@/components/documents-page";

export default function Page() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <DocumentsPage />
    </Suspense>
  );
}
