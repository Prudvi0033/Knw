"use client";

import * as Dialog from "@radix-ui/react-dialog";
import type { Project } from "@/lib/api";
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

export function ProjectDetailsDialog({
  project,
  onClose,
}: {
  project: Project | null;
  onClose: () => void;
}) {
  return (
    <Dialog.Root open={project !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-neutral-950/20 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl border border-black/[0.08] bg-white p-6 text-neutral-950 shadow-[0_24px_80px_rgba(0,0,0,0.18)] focus:outline-none">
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

              <Dialog.Description className="mt-5 whitespace-pre-wrap break-words text-[13px] leading-5 text-neutral-600">
                {project.description?.trim() || "No description has been added to this project."}
              </Dialog.Description>

              <dl className="mt-6 divide-y divide-black/[0.06] rounded-xl border border-black/[0.07] text-[12px]">
                <div className="flex items-center justify-between gap-4 px-3 py-2.5">
                  <dt className="text-neutral-400">Project ID</dt>
                  <dd className="truncate font-mono text-[11px] text-neutral-600">{project.id}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 px-3 py-2.5">
                  <dt className="text-neutral-400">Last updated</dt>
                  <dd className="text-neutral-600">{formatDate(project.updatedAt)}</dd>
                </div>
              </dl>

              <div className="mt-6 flex justify-end">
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
