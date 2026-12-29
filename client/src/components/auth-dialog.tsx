"use client";
import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { PikaIcon } from "@pikaicons/react";
import { MultipleCrossCancelIcon } from "@pikaicons/core-free";
import { Button } from "@/components/ui/cerevia-button";
import { authClient } from "@/lib/auth/client";
import { clearAuthTokenCache } from "@/lib/api";

export type Mode = "sign-up" | "sign-in";

export function AuthDialog({ mode, setMode, onSuccess }: {
  mode: Mode | null;
  setMode: (m: Mode | null) => void;
  onSuccess: () => Promise<void>;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const signUp = mode === "sign-up";

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email"));
    const password = String(f.get("password"));
    const name = String(f.get("name") ?? "");
    try {
      if (signUp) {
        const { error } = await authClient.signUp.email({ email, password, name });
        if (error) throw error;
      }
      const { error } = await authClient.signIn.email({ email, password });
      if (error) throw error;
      clearAuthTokenCache();
      await onSuccess();
      setMode(null);
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const field = (name: string, label: string, type: string, auto: string) => (
    <label className="block text-sm font-medium text-slate-700">
      {label}
      <input name={name} type={type} autoComplete={auto} required={name !== "name"}
        className="mt-1 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100" />
    </label>
  );

  return (
    <div>
      <Dialog.Root open={mode !== null} onOpenChange={(o) => { if (!o) { setMode(null); setError(null); } }}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-sm" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl bg-white p-7 text-slate-900 shadow-2xl">
            <Dialog.Title className="text-xl font-semibold tracking-tight">
              {signUp ? "Create your Cerevia account" : "Welcome back"}
            </Dialog.Title>
            <Dialog.Description className="mt-1 text-sm text-slate-500">
              {signUp
                ? "Bring your information together and discover what connects it."
                : "Sign in to pick up where your knowledge journey left off."}
            </Dialog.Description>
            <Dialog.Close aria-label="Close" className="absolute right-4 top-4 text-slate-400 hover:text-slate-900">
              <PikaIcon icon={MultipleCrossCancelIcon} size={18} />
            </Dialog.Close>
            <form key={mode} onSubmit={onSubmit} className="mt-5 space-y-3">
              {signUp && field("name", "Full name (optional)", "text", "name")}
              {field("email", "Email address", "email", "email")}
              {field("password", "Password", "password", signUp ? "new-password" : "current-password")}
              {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
              <Button type="submit" disabled={loading} className="w-full">
                {loading ? "Please wait…" : signUp ? "Create account" : "Sign in"}
              </Button>
            </form>
            <p className="mt-4 text-center text-sm text-slate-500">
              {signUp ? "Already have a Cerevia account? " : "New to Cerevia? "}
              <button type="button" className="font-medium text-blue-600 hover:underline"
                onClick={() => { setError(null); setMode(signUp ? "sign-in" : "sign-up"); }}>
                {signUp ? "Sign in" : "Create an account"}
              </button>
            </p>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}