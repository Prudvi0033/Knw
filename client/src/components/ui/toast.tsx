"use client";

import * as ToastPrimitive from "@radix-ui/react-toast";
import { createContext, useCallback, useContext, useMemo, useState } from "react";

export type ToastVariant = "success" | "info" | "warning" | "error";

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  duration?: number;
}

interface ToastItem extends ToastInput {
  id: number;
  variant: ToastVariant;
  open: boolean;
}

interface ToastContextValue {
  toast: (input: ToastInput) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const DOT_STYLES: Record<ToastVariant, string> = {
  success: "bg-blue-600",
  info: "bg-sky-500",
  warning: "bg-amber-500",
  error: "bg-red-500",
};

const BORDER_STYLES: Record<ToastVariant, string> = {
  success: "border-blue-200/80",
  info: "border-sky-200/80",
  warning: "border-amber-200/90",
  error: "border-red-200/90",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const toast = useCallback((input: ToastInput) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setItems((prev) => [
      ...prev.slice(-3),
      {
        id,
        title: input.title,
        description: input.description,
        variant: input.variant ?? "info",
        duration: input.duration ?? 4500,
        open: true,
      },
    ]);
  }, []);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      <ToastPrimitive.Provider swipeDirection="right">
        {children}
        {items.map((item) => (
          <ToastPrimitive.Root
            key={item.id}
            open={item.open}
            duration={item.duration}
            onOpenChange={(open) => {
              if (!open) {
                setItems((prev) => prev.filter((t) => t.id !== item.id));
              }
            }}
            className={`group flex w-full max-w-[360px] items-start gap-3 rounded-xl border bg-white/95 px-4 py-3 text-neutral-900 shadow-[0_8px_30px_rgba(19,50,115,0.10)] backdrop-blur-md transition data-[state=open]:animate-in data-[state=closed]:animate-out ${BORDER_STYLES[item.variant]}`}
          >
            <span
              aria-hidden="true"
              className={`mt-1.5 size-2 shrink-0 rounded-full ${DOT_STYLES[item.variant]}`}
            />
            <div className="min-w-0 flex-1">
              <ToastPrimitive.Title className="text-[12.5px] font-semibold leading-4 text-neutral-900">
                {item.title}
              </ToastPrimitive.Title>
              {item.description && (
                <ToastPrimitive.Description className="mt-1 text-[12px] leading-[1.45] text-neutral-500">
                  {item.description}
                </ToastPrimitive.Description>
              )}
            </div>
            <ToastPrimitive.Close
              aria-label="Dismiss notification"
              className="shrink-0 rounded-md p-0.5 text-neutral-400 transition hover:bg-neutral-100 hover:text-neutral-700"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="m6 6 12 12M18 6 6 18"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </ToastPrimitive.Close>
          </ToastPrimitive.Root>
        ))}
        <ToastPrimitive.Viewport className="fixed bottom-5 right-5 z-[100] flex max-w-[calc(100vw-2rem)] flex-col gap-2 outline-none" />
      </ToastPrimitive.Provider>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider");
  }
  return ctx;
}
