"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { SecondaryButton } from "@/components/ui/secondary-button";

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Delete",
  loading = false,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next && !loading) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-neutral-950/20 backdrop-blur-[2px]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-black/[0.08] bg-white p-6 text-neutral-950 shadow-[0_24px_70px_rgba(0,0,0,0.16)] focus:outline-none">
          <Dialog.Title className="text-[16px] font-semibold tracking-[-0.02em] text-neutral-950">
            {title}
          </Dialog.Title>
          <Dialog.Description className="mt-2 text-[13px] leading-5 text-neutral-500">
            {description}
          </Dialog.Description>

          <div className="mt-6 flex items-center justify-end gap-2">
            <SecondaryButton size="sm" disabled={loading} onClick={onClose}>
              Cancel
            </SecondaryButton>
            <button
              type="button"
              disabled={loading}
              onClick={onConfirm}
              className="inline-flex h-8 cursor-pointer items-center justify-center rounded-full border border-red-200 bg-red-50 px-3.5 text-[12.5px] font-medium text-red-700 transition hover:border-red-300 hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? "Deleting..." : confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
