"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import {
  ApiError,
  clearAuthTokenCache,
  deleteDocument,
  getProject,
  listDocuments,
  updateDocumentNotes,
  uploadDocument,
  type DocumentRecord,
  type DocumentState,
  type Project,
} from "@/lib/api";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ProfileMenu, type DashboardUser } from "@/components/profile-menu";
import { FileUpload } from "@/components/ui/file-upload";
import { DeleteDustbin01 } from "@/components/ui/delete-dustbin-icon";
import Folder from "@/components/Folder";
import { SecondaryButton } from "@/components/ui/secondary-button";
import { PrimaryButton } from "@/components/ui/primary-button";
import { useToast } from "@/components/ui/toast";

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

const STATE_BADGE_STYLES: Record<DocumentState, string> = {
  REGISTERED: "bg-blue-50 text-[#1f5be3]",
  CHUNKED: "bg-sky-50 text-sky-700",
  EMBEDDED: "bg-indigo-50 text-indigo-700",
  EXTRACTED: "bg-violet-50 text-violet-700",
  RESOLVED: "bg-cyan-50 text-cyan-700",
  PUBLISHED: "bg-emerald-50 text-emerald-700",
  FAILED: "bg-red-50 text-red-700",
};

function DocumentCard({
  doc,
  projectId,
  onUpdated,
  onRequestDelete,
}: {
  doc: DocumentRecord;
  projectId: string;
  onUpdated: (updated: DocumentRecord) => void;
  onRequestDelete: (doc: DocumentRecord) => void;
}) {
  const { toast } = useToast();
  const [notesDraft, setNotesDraft] = useState(doc.notes ?? "");
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    setNotesDraft(doc.notes ?? "");
  }, [doc.notes]);

  const savedValue = doc.notes ?? "";
  const isDirty = notesDraft.trim() !== savedValue.trim();

  async function handleSaveNotes() {
    if (!isDirty || savingNotes) return;
    setSavingNotes(true);
    try {
      const updated = await updateDocumentNotes(projectId, doc.docId, notesDraft);
      onUpdated(updated);
      toast({
        variant: "success",
        title: "Notes saved",
        description: `Updated notes for "${doc.filename}".`,
      });
    } catch (err) {
      toast({
        variant: "error",
        title: "Could not save notes",
        description:
          err instanceof ApiError
            ? err.message
            : "Please try again in a moment.",
      });
    } finally {
      setSavingNotes(false);
    }
  }

  return (
    <article className="group rounded-2xl border border-neutral-200/80 bg-white p-4 transition-colors duration-200 hover:border-neutral-300">
      <div className="flex items-start gap-3.5">
        <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-gradient-to-b from-blue-50 to-blue-100/70 text-[#1f5be3]">
          <span className="text-[9.5px] font-bold tracking-[0.06em]">PDF</span>
          <span className="mt-0.5 text-[9px] font-medium text-blue-500/80">
            v{doc.docVersion}
          </span>
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h3
              title={doc.filename}
              className="truncate text-[14.5px] font-semibold tracking-[-0.015em] text-neutral-950"
            >
              {doc.filename}
            </h3>
            <div className="flex shrink-0 items-center gap-1.5">
              <span
                className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide uppercase ${STATE_BADGE_STYLES[doc.state]}`}
              >
                {doc.state}
              </span>
              <button
                type="button"
                aria-label={`Delete ${doc.filename}`}
                title="Delete document"
                onClick={() => onRequestDelete(doc)}
                className="flex size-7 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
              >
                <DeleteDustbin01 size={15} />
              </button>
            </div>
          </div>

          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-neutral-500">
            <span className="rounded-md bg-neutral-100/80 px-2 py-0.5 font-medium text-neutral-600">
              Added {formatDate(doc.createdAt)}
            </span>
            <span className="rounded-md bg-neutral-100/80 px-2 py-0.5 font-medium text-neutral-600">
              {doc.chunkTotal !== null
                ? `${doc.chunkTotal} chunks`
                : "Ready for chunking"}
            </span>
          </div>

          {doc.state === "FAILED" && doc.failureReason && (
            <p className="mt-2.5 rounded-lg bg-red-50/70 px-3 py-2 text-[12px] text-red-700">
              {doc.failureReason}
            </p>
          )}

          <div className="mt-3.5 rounded-xl bg-neutral-50/80 p-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor={`notes-${doc.filename}-${doc.docVersion}`}
                className="text-[11px] font-medium text-neutral-500"
              >
                Notes
              </label>
              <span className="text-[10.5px] text-neutral-400">
                {notesDraft.length}/5000
              </span>
            </div>
            <textarea
              id={`notes-${doc.filename}-${doc.docVersion}`}
              rows={2}
              maxLength={5000}
              value={notesDraft}
              onChange={(event) => setNotesDraft(event.target.value)}
              placeholder="Write a quick note about this document..."
              className="mt-1 w-full resize-none bg-transparent text-[12.5px] leading-5 text-neutral-700 outline-none placeholder:text-neutral-400"
            />
            <div className="mt-2 flex items-center justify-between gap-2">
              <span className="text-[11px] text-neutral-400">
                {isDirty ? "Unsaved changes" : `Saved ${formatDate(doc.updatedAt)}`}
              </span>
              <PrimaryButton
                size="sm"
                disabled={!isDirty || savingNotes}
                onClick={() => void handleSaveNotes()}
              >
                {savingNotes ? "Saving..." : "Save notes"}
              </PrimaryButton>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

function DocumentsSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 2 }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl border border-neutral-200/80 bg-white p-4"
        >
          <div className="flex items-start gap-3.5">
            <div className="size-11 animate-pulse rounded-xl bg-blue-50" />
            <div className="flex-1 space-y-2.5">
              <div className="h-4 w-2/5 animate-pulse rounded bg-neutral-100" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-neutral-100" />
              <div className="mt-3 h-20 w-full animate-pulse rounded-xl bg-neutral-50" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function DocumentsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const projectId = searchParams.get("project");
  const { toast } = useToast();

  const [user, setUser] = useState<DashboardUser | null>(null);
  const [project, setProject] = useState<Project | null>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadKey, setUploadKey] = useState(0);
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");
  const [docToDelete, setDocToDelete] = useState<DocumentRecord | null>(null);
  const [deletingDoc, setDeletingDoc] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        searchRef.current?.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const normalizedQuery = query.trim().toLowerCase();
  const filteredDocuments = useMemo(() => {
    if (!normalizedQuery) return documents;
    return documents.filter((doc) =>
      `${doc.filename} ${doc.state} ${doc.notes ?? ""}`.toLowerCase().includes(normalizedQuery),
    );
  }, [documents, normalizedQuery]);
  const hasQuery = normalizedQuery.length > 0;

  useEffect(() => {
    let active = true;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const { data, error: sessionError } = await authClient.getSession({ query: {} });
        if (sessionError) throw sessionError;
        const sessionUser = data?.user;
        if (!sessionUser) {
          clearAuthTokenCache();
          if (active) router.replace("/");
          return;
        }
        if (!active) return;

        setUser({
          id: sessionUser.id,
          email: sessionUser.email ?? "",
          name: sessionUser.name ?? null,
          image: (sessionUser as { image?: string | null }).image ?? null,
        });

        if (!projectId) {
          setError("No project selected. Please return to your projects list and open a project.");
          return;
        }

        const [loadedProject, loadedDocs] = await Promise.all([
          getProject(projectId),
          listDocuments(projectId),
        ]);

        if (!active) return;
        setProject(loadedProject);
        setDocuments(loadedDocs);
      } catch (err) {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          clearAuthTokenCache();
          try {
            await authClient.signOut({});
          } catch {
            // Ignore sign-out failures.
          }
          router.replace("/");
          return;
        }
        setError(
          err instanceof ApiError
            ? err.message
            : "We could not load this project's documents. Please try again.",
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [projectId, reloadKey, router]);

  async function handleFileSelected(files: File[]) {
    const file = files[0];
    if (!projectId || !file || uploading) return;

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      toast({
        variant: "error",
        title: "Unsupported file type",
        description: "Only text-rich PDF files (.pdf) are supported.",
      });
      setUploadKey((k) => k + 1);
      return;
    }

    setUploading(true);
    try {
      const result = await uploadDocument(projectId, file);
      setDocuments((current) => [
        result.document,
        ...current.filter((item) => item.docId !== result.document.docId),
      ]);

      const { totalPages, scannedPages } = result.inspection;
      const scannedNote =
        scannedPages > 0
          ? ` (${scannedPages} low-text page${scannedPages === 1 ? "" : "s"} allowed)`
          : "";

      toast({
        variant: "success",
        title: "PDF verified & registered",
        description: `"${result.document.filename}" passed text checks across ${totalPages} page${totalPages === 1 ? "" : "s"}${scannedNote}.`,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "DUPLICATE_DOCUMENT" || err.status === 409) {
          toast({
            variant: "warning",
            title: "Duplicate document skipped",
            description: err.message,
          });
        } else if (err.code === "SCANNED_PDF") {
          toast({
            variant: "error",
            title: "Scanned PDF rejected",
            description: err.message,
          });
        } else {
          toast({
            variant: "error",
            title: "Upload failed",
            description: err.message,
          });
        }
      } else {
        toast({
          variant: "error",
          title: "Upload failed",
          description: "Something went wrong while uploading the PDF. Please try again.",
        });
      }
    } finally {
      setUploading(false);
      setUploadKey((k) => k + 1);
    }
  }

  function handleDocumentUpdated(updated: DocumentRecord) {
    setDocuments((current) =>
      current.map((item) => (item.docId === updated.docId ? updated : item)),
    );
  }

  async function handleConfirmDeleteDoc() {
    if (!projectId || !docToDelete || deletingDoc) return;
    setDeletingDoc(true);
    try {
      await deleteDocument(projectId, docToDelete.docId);
      setDocuments((current) => current.filter((item) => item.docId !== docToDelete.docId));
      toast({
        variant: "success",
        title: "Document deleted",
        description: `"${docToDelete.filename}" was removed from this project.`,
      });
      setDocToDelete(null);
    } catch (err) {
      toast({
        variant: "error",
        title: "Could not delete document",
        description:
          err instanceof ApiError ? err.message : "Please try again in a moment.",
      });
    } finally {
      setDeletingDoc(false);
    }
  }

  return (
    <main className="relative min-h-screen bg-white text-neutral-950 antialiased">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-5 pb-28 pt-10 md:flex-row md:items-start md:gap-10 sm:px-8 sm:pt-14">
        <aside className="w-full shrink-0 md:sticky md:top-14 md:w-[272px]">
          <div className="flex h-9 items-center">
            <Link
              href="/dashboard"
              className="text-[20px] font-extrabold leading-none tracking-[-0.03em] text-neutral-950"
            >
              Cerevia
            </Link>
          </div>
          <div className="mt-6">
            {user && <ProfileMenu user={user} />}
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="flex flex-col gap-3">
            <Link
              href="/dashboard"
              className="inline-flex w-fit items-center gap-1.5 text-[12.5px] font-medium text-neutral-500 transition hover:text-neutral-900"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="m15 18-6-6 6-6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Back to projects
            </Link>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h1 className="truncate text-[22px] font-semibold tracking-[-0.03em] text-neutral-950">
                    {project ? project.name : loading ? "Loading project..." : "Documents"}
                  </h1>
                  {!loading && project && (
                    <span className="shrink-0 rounded-full bg-blue-50/80 px-2.5 py-0.5 text-[11px] font-medium text-[#1f5be3]">
                      {documents.length} {documents.length === 1 ? "doc" : "docs"}
                    </span>
                  )}
                </div>
                {project?.description?.trim() && (
                  <p className="mt-1 line-clamp-2 break-words text-[13px] leading-5 text-neutral-500">
                    {project.description}
                  </p>
                )}
              </div>

              {!error && (
                <div className="relative w-full shrink-0 sm:w-[230px]">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400">
                    <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none">
                      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 10c0 1.93-.78 3.68-2.05 4.95S11.93 17 10 17c-3.87 0-7-3.13-7-7s3.13-7 7-7 7 3.13 7 7" />
                      <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m21 21-6.05-6.05" />
                    </svg>
                  </span>
                  <input
                    ref={searchRef}
                    type="text"
                    role="searchbox"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    disabled={loading}
                    placeholder="Search documents..."
                    aria-label="Search documents"
                    className="h-9 w-full rounded-xl border border-neutral-200 bg-neutral-50/70 pl-9 pr-8 text-[12.5px] text-neutral-900 outline-none placeholder:text-neutral-400 transition focus:border-neutral-400 focus:bg-white disabled:opacity-60"
                  />
                  {hasQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuery("");
                        searchRef.current?.focus();
                      }}
                      aria-label="Clear search"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 transition hover:text-neutral-600"
                    >
                      <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                      </svg>
                    </button>
                  )}
                </div>
              )}
            </div>
          </header>

          {error ? (
            <div
              role="alert"
              className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/60 px-4 py-3 text-[12.5px] text-red-700"
            >
              <span>{error}</span>
              <div className="flex items-center gap-2">
                {projectId && (
                  <SecondaryButton
                    size="sm"
                    onClick={() => setReloadKey((v) => v + 1)}
                  >
                    Try again
                  </SecondaryButton>
                )}
                <Link href="/dashboard">
                  <SecondaryButton size="sm">Projects</SecondaryButton>
                </Link>
              </div>
            </div>
          ) : (
            <section className="mt-6">
              <div className="overflow-hidden rounded-2xl border border-dashed border-blue-200 bg-white">
                <FileUpload
                  key={uploadKey}
                  disabled={loading || uploading || !project}
                  accept={{ "application/pdf": [".pdf"] }}
                  title={uploading ? "Inspecting your PDF…" : "Drop your PDF here"}
                  description="Selectable text only — scanned documents aren't supported in this version."
                  onChange={(files) => void handleFileSelected(files)}
                />
              </div>

              <div className="mt-7">
                {loading ? (
                  <DocumentsSkeleton />
                ) : documents.length === 0 ? (
                  <div className="flex min-h-[260px] flex-col items-center justify-center px-6 py-10 text-center">
                    <div className="flex items-center justify-center">
                      <Folder className="scale-80" />
                    </div>
                    <h2 className="mt-4 text-[15px] font-semibold tracking-[-0.015em] text-neutral-950">
                      No documents yet
                    </h2>
                    <p className="mt-1.5 max-w-sm text-[12.5px] leading-5 text-neutral-500">
                      Upload a text-rich PDF above to get started. Duplicates are skipped automatically and raw files are never stored.
                    </p>
                  </div>
                ) : filteredDocuments.length === 0 ? (
                  <div className="flex min-h-[200px] flex-col items-center justify-center px-6 py-10 text-center">
                    <h2 className="text-[15px] font-semibold tracking-[-0.015em] text-neutral-950">
                      No documents found
                    </h2>
                    <p className="mt-1.5 max-w-sm text-[12.5px] leading-5 text-neutral-500">
                      Your search{" "}
                      <span className="font-medium text-neutral-700">&ldquo;{query.trim()}&rdquo;</span> did
                      not match any documents.
                    </p>
                    <div className="mt-4">
                      <SecondaryButton
                        size="sm"
                        onClick={() => {
                          setQuery("");
                          searchRef.current?.focus();
                        }}
                      >
                        Clear search
                      </SecondaryButton>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {filteredDocuments.map((doc) => (
                      <DocumentCard
                        key={doc.docId}
                        doc={doc}
                        projectId={projectId!}
                        onUpdated={handleDocumentUpdated}
                        onRequestDelete={setDocToDelete}
                      />
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={docToDelete !== null}
        title="Delete document?"
        description={
          docToDelete
            ? `Are you sure you want to delete "${docToDelete.filename}"?`
            : "Are you sure you want to delete this document?"
        }
        confirmLabel="Delete"
        loading={deletingDoc}
        onConfirm={() => void handleConfirmDeleteDoc()}
        onClose={() => setDocToDelete(null)}
      />
    </main>
  );
}
