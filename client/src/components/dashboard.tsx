"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/cerevia-button";
import { authClient } from "@/lib/auth/client";

interface User { id: string; email: string; name: string | null }

export function Dashboard() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const { data, error } = await authClient.getSession({ query: {} });
        if (error) throw error;
        const u = data?.user;
        if (!u) return router.replace("/");
        setUser({ id: u.id, email: u.email ?? "", name: u.name ?? null });
      } catch (err) {
        setError((err as { message?: string })?.message ?? "Failed to read session");
      }
    })();
  }, [router]);

  async function signOut() {
    try {
      const { error } = await authClient.signOut({});
      if (error) throw error;
      router.replace("/");
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Sign out failed");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-[#040f24] to-[#0053e6] px-5">
      <div className="w-full max-w-md rounded-2xl bg-white p-7 text-slate-900 shadow-2xl">
        <h1 className="text-xl font-semibold tracking-tight">Your account</h1>
        {!user && !error && <p className="mt-3 text-sm text-slate-500">Loading session…</p>}
        {error && <p role="alert" className="mt-3 text-sm text-red-600">{error}</p>}
        {user && (
          <>
            <dl className="mt-5 space-y-3 text-sm">
              {([["Name", user.name || "Not provided"], ["Email", user.email], ["User ID", user.id]]).map(([k, v]) => (
                <div key={k} className="border-b border-slate-100 pb-3">
                  <dt className="text-slate-500">{k}</dt>
                  <dd className="break-all font-medium">{v}</dd>
                </div>
              ))}
            </dl>
            <Button variant="royal" className="mt-6 w-full" onClick={signOut}>Sign out</Button>
          </>
        )}
      </div>
    </main>
  );
}
