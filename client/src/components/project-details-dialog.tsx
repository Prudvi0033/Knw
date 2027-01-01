"use client";

import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ApiError,
  listDocuments,
  uploadDocument,
  type DocumentRecord,
  type PdfInspectionSummary,
  type Project,
} from "@/lib/api";
import { ProjectGlyph } from "@/components/project-glyph";

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

interface UploadNotice {
  kind: "success" | "duplicate" | "error";
  title: string;
  message: string;
}

export function ProjectDetailsDialog({
  project,
  onClose,
}: {
  project: Project | null;
  onClose: () => void;
}) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [documents, setDocuments] = useState<DocumentRecord[]>([]);
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [notice, setNotice] = useState<UploadNotice | null>(null);

  useEffect(() => {
    if (!project) {
      setDocuments([]);
      setLoadError(null);
      setNotice(null);
      return;
    }

    let active = true;
    const projectId = project.id;

    async function load() {
      setLoadingDocs(true);
      setLoadError(null);
      setNotice(null);
      try {
        const docs = await listDocuments(projectId);
        if (active) setDocuments(docs);
      } catch (err) {
        if (!active) return;
        setLoadError(
          err instanceof ApiError
            ? err.message
            : "Could not load documents for this project.",
        );
      } finally {
        if (active) setLoadingDocs(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [project]);

  async function handleFile(file: File | null) {
    if (!project || !file || uploading) return;
    setNotice(null);

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setNotice({
        kind: "error",
        title: "Unsupported file type",
        message: "Only PDF files (.pdf) with selectable text are supported.",
      });
      return;
    }

    setUploading(true);
    try {
      const result: { document: DocumentRecord; inspection: PdfInspectionSummary } =
        await uploadDocument(project.id, file);

      setDocuments((current) => [
        result.document,
        ...current.filter((item) => item.docId !== result.document.docId),
      ]);

      const { totalPages, scannedPages } = result.inspection;
      const scannedNote =
        scannedPages > 0 ? ` (${scannedPages} low-text page${scannedPages === 1 ? "" : "s"} allowed)` : "";

      setNotice({
        kind: "success",
        title: "PDF verified & registered",
        message: `"${result.document.filename}" passed text-layer checks across ${totalPages} page${totalPages === 1 ? "" : "s"}${scannedNote}. Raw PDF is not stored.`,
      });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "DUPLICATE_DOCUMENT" || err.status === 409) {
          setNotice({
            kind: "duplicate",
            title: "Duplicate document skipped",
            message: err.message,
          });
        } else if (err.code === "SCANNED_PDF") {
          setNotice({
            kind: "error",
            title: "Scanned PDF rejected",
            message: err.message,
          });
        } else {
          setNotice({
            kind: "error",
            title: "Upload failed",
            message: err.message,
          });
        }
      } else {
        setNotice({
          kind: "error",
          title: "Upload failed",
          message: "Something went wrong while uploading the PDF. Please try again.",
        });
      }
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <Dialog.Root open={project !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-neutral-950/20 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-black/[0.08] bg-white p-6 text-neutral-950 shadow-[0_24px_80px_rgba(0,0,0,0.18)] focus:outline-none">
          {project && (
            <>
              <div className="flex items-start gap-3.5">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-[11px] bg-neutral-950 text-white shadow-[0_4px_12px_rgba(0,0,0,0.18)]">
                  <ProjectGlyph seed={`${project.name}:${project.id}`} size={19} />
                </div>
                <div className="min-w-0 flex-1 pt-0.5">
                  <Dialog.Title className="break-words text-[19px] font-semibold leading-6 tracking-[-0.03em]">
                    {project.name}
                  </Dialog.Title>
                  <p className="mt-1 text-[12px] text-neutral-400">
                    Created {formatDate(project.createdAt)}
                  </p>
                </div>
                <Dialog.Close
                  aria-label="Close"
                  className="flex size-8 shrink-0 items-center justify-center rounded-lg text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-800"
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path
                      d="m6 6 12 12M18 6 6 18"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                    />
                  </svg>
                </Dialog.Close>
              </div>

              <Dialog.Description className="mt-4 whitespace-pre-wrap break-words text-[13px] leading-5 text-neutral-600">
                {project.description?.trim() || "No description has been added to this project."}
              </Dialog.Description>

              <section className="mt-6">
                <div className="flex items-center justify-between">
                  <h3 className="text-[12.5px] font-semibold tracking-[-0.01em] text-neutral-900">
                    Documents
                  </h3>
                  <span className="text-[11px] text-neutral-400">
                    Text-rich PDFs only · Max 50 MB
                  </span>
                </div>

                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => !uploading && fileInputRef.current?.click()}
                  onKeyDown={(event) => {
                    if ((event.key === "Enter" || event.key === " ") && !uploading) {
                      event.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  onDragOver={(event) => {
                    event.preventDefault();
                    if (!uploading) setDragActive(true);
                  }}
                  onDragLeave={() => setDragActive(false)}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDragActive(false);
                    const file = event.dataTransfer.files?.[0] ?? null;
                    void handleFile(file);
                  }}
                  className={`mt-2.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition ${
                    dragActive
                      ? "border-neutral-900 bg-neutral-100/80"
                      : "border-neutral-300 bg-neutral-50/60 hover:border-neutral-400 hover:bg-neutral-50"
                  } ${uploading ? "pointer-events-none opacity-70" : ""}`}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf,.pdf"
                    className="hidden"
                    onChange={(event) => {
                      const file = event.target.files?.[0] ?? null;
                      void handleFile(file);
                    }}
                  />
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="text-neutral-500"
                    aria-hidden="true"
                  >
                    <path
                      d="M12 16V4m0 0-4 4m4-4 4 4M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <p className="mt-2 text-[12.5px] font-medium text-neutral-800">
                    {uploading ? "Checking PDF for duplicates & text layer..." : "Click or drop a PDF to upload"}
                  </p>
                  <p className="mt-1 text-[11px] text-neutral-500">
                    Scanned PDFs (&gt;30% image-only pages) are rejected. Files are inspected in memory and not stored.
                  </p>
                </div>

                {notice && (
                  <div
                    role="alert"
                    className={`mt-3 rounded-xl border px-3.5 py-2.5 text-[12px] leading-5 ${
                      notice.kind === "success"
                        ? "border-emerald-200 bg-emerald-50/70 text-emerald-800"
                        : notice.kind === "duplicate"
                          ? "border-amber-200 bg-amber-50/70 text-amber-800"
                          : "border-red-200 bg-red-50/70 text-red-700"
                    }`}
                  >
                    <p className="font-semibold">{notice.title}</p>
                    <p className="mt-0.5">{notice.message}</p>
                  </div>
                )}

                {loadError && (
                  <p className="mt-3 rounded-xl border border-red-200 bg-red-50/60 px-3.5 py-2.5 text-[12px] text-red-700">
                    {loadError}
                  </p>
                )}

                <div className="mt-3 overflow-hidden rounded-xl border border-black/[0.07]">
                  {loadingDocs ? (
                    <div className="px-3.5 py-4 text-[12px] text-neutral-400">
                      Loading documents...
                    </div>
                  ) : documents.length === 0 ? (
                    <div className="px-3.5 py-4 text-[12px] text-neutral-400">
                      No documents uploaded to this project yet.
                    </div>
                  ) : (
                    <ul className="divide-y divide-black/[0.06]">
                      {documents.map((doc) => (
                        <li
                          key={doc.docId}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                        >
                          <div className="min-w-0">
                            <p
                              title={doc.filename}
                              className="truncate text-[12.5px] font-medium text-neutral-800"
                            >
                              {doc.filename}
                            </p>
                            <p className="text-[11px] text-neutral-400">
                              Added {formatDate(doc.createdAt)}
                            </p>
                          </div>
                          <span className="shrink-0 rounded-full border border-neutral-200 bg-neutral-50 px-2 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wide text-neutral-600">
                            {doc.state}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>

              <dl className="mt-5 divide-y divide-black/[0.06] rounded-xl border border-black/[0.07] text-[12px]">
                <div className="flex items-center justify-between gap-4 px-3 py-2.5">
                  <dt className="text-neutral-400">Project ID</dt>
                  <dd className="truncate font-mono text-[11px] text-neutral-600">{project.id}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-3 py-2.5">
                  <dt className="text-neutral-400">Last updated</dt>
                  <dd className="text-neutral-600">{formatDate(project.updatedAt)}</dd>
                </div>
              </dl>

              <div className="mt-5 flex justify-end">
                <Dialog.Close className="h-9 rounded-lg border border-black/[0.08] bg-white px-4 text-[12.5px] font-medium text-neutral-700 shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition hover:bg-neutral-50">
                  Close
                </Dialog.Close>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
