"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { BorderBeam } from "border-beam";
import { PikaIcon } from "@pikaicons/react";
import { ArrowRightIcon, ChevronRightIcon } from "@pikaicons/core-free";
import { Button } from "@/components/ui/cerevia-button";
import { AuthDialog, type Mode } from "@/components/auth-dialog";
import { authClient } from "@/lib/auth/client";
import { clearAuthTokenCache } from "@/lib/api";

// Colours sampled from the reference screenshot, top to bottom.
// Replace with your repository address.
const GITHUB_URL = "https://github.com/Prudvi0033/Knw";

const gradient = [
  "radial-gradient(45% 38% at 22% 45%, rgba(40,90,170,0.28), transparent)",
  "linear-gradient(180deg, #040f24 0%, #041129 8%, #031637 15%, #011c48 22%, #00235c 29%, #002a6f 35%, #003389 40%, #003da4 46%, #0045bc 51%, #004dd3 55%, #0053e6 59%, #005eee 62%, #0069f2 66%, #1b74f6 69%, #3482fb 74%, #4890ff 78%, #61a1ff 83%, #89b9fe 88%, #accdfd 92%, #c7defc 96%, #dceafb 100%)",
].join(", ");

// Placeholders: these do nothing until the sections exist.
const links = ["Product", "How it works", "Use cases", "FAQ"];

export function Landing() {
  const [mode, setMode] = useState<Mode | null>(null);
  const [email, setEmail] = useState<string | null>(null);

  const router = useRouter();

  const loadSession = useCallback(async () => {
    try {
      const { data } = await authClient.getSession({ query: {} });
      const sessionEmail = data?.user?.email ?? null;
      setEmail(sessionEmail);
      // Keep signed-in users on the dashboard when they reopen the app,
      // for as long as their Neon Auth session stays valid.
      if (data?.user) router.replace("/dashboard");
    } catch {
      setEmail(null);
    }
  }, [router]);
  useEffect(() => { void loadSession(); }, [loadSession]);
  // Redirect only once the session can be read back.
  const onSuccess = async () => {
    const { data, error } = await authClient.getSession({ query: {} });
    if (error) throw error;
    if (!data?.user) throw new Error("No session yet. If we emailed you a verification link, open it and sign in again.");
    router.push("/dashboard");
  };

  const signOut = async () => { await authClient.signOut({}); clearAuthTokenCache(); setEmail(null); };

  const quiet = "text-sm font-medium text-white/80 transition hover:text-white";

  return (
    <div style={{ background: gradient }} className="relative flex min-h-[max(100svh,680px)] flex-col text-left text-white antialiased">
      <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 right-3 mx-auto max-w-5xl md:left-6 md:right-6 border-x border-white/15 mask-[linear-gradient(to_bottom,black_55%,transparent_94%)]" />

      <header className="relative border-b border-white/15">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-7 md:grid md:grid-cols-[1fr_auto_1fr] md:px-12 lg:px-10">
          <span className="text-xl font-extrabold tracking-[-0.03em]">Cerevia</span>
          <nav aria-label="Main" className="hidden gap-5 md:flex lg:gap-9">
            {links.map((l) => <button key={l} type="button" className={quiet}>{l}</button>)}
          </nav>
          <div className="flex items-center justify-end gap-5">
            {email ? (
              <button className={quiet} onClick={signOut}>Sign out</button>
            ) : (
              <>
                <button className={quiet} onClick={() => setMode("sign-in")}>Sign in</button>
                <button className={`${quiet} group flex items-center gap-0.5`} onClick={() => setMode("sign-up")}>
                  Get started
                  <PikaIcon icon={ChevronRightIcon} size={15} className="group-hover:animate-[nudge_0.45s_ease-in-out_1]" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>

      <style>{"@keyframes nudge{50%{transform:translateX(6px)}}"}</style>
      <main className="relative mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center px-7 pb-[18vh] pt-16 md:px-12 lg:px-10">
        <section>
          <div className="w-fit max-w-full">
            <BorderBeam size="md" colorVariant="ocean" strength={0.6} theme="dark">
              <p className="rounded-full border border-white/30 bg-linear-to-b from-[#4a6ca8] to-[#2a4a85] shadow-[inset_0_1px_1px_rgba(255,255,255,0.45),0_3px_0_#162c57,0_10px_22px_rgba(0,8,35,0.45)] px-4 py-2 text-xs font-medium text-white">
                <strong className="font-bold">Everything connected.</strong>  Nothing overlooked.
              </p>
            </BorderBeam>
          </div>
          <h1 className="mt-7 text-[clamp(1.625rem,3.4vw,2.5rem)] font-medium leading-[1.14] tracking-tight">
            <span className="block lg:whitespace-nowrap">Stop searching for information.</span>
            <span className="block">Start <span className="text-[#b9dcff]">understanding it.</span></span>
          </h1>
          <p className="mt-5 max-w-xl text-sm leading-6 text-[#cfe5ff] sm:text-[15px]">
            Bring your reports, research and notes together, see how they connect, and check the sources behind every question you explore.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-between gap-4">
            <Button variant="royal" size="lg" className="gap-2" onClick={() => (email ? router.push("/dashboard") : setMode("sign-up"))}>
              {email ? "You’re signed in" : (
                <>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                    <path stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="m14.12 9.88-4.24 4.24m.7-7.78.71-.71c1.95-1.95 5.12-1.95 7.07 0 1.96 1.96 1.96 5.12 0 7.08l-.7.7M6.34 10.58l-.71.71c-1.95 1.95-1.95 5.12 0 7.07 1.96 1.96 5.12 1.96 7.08 0l.7-.7" />
                  </svg>
                  Connect your knowledge
                </>
              )}
            </Button>
            <a href={GITHUB_URL} target="_blank" rel="noopener noreferrer" className="group flex items-center gap-2 text-[15px] font-semibold text-white">
              View on GitHub
              <PikaIcon icon={ArrowRightIcon} size={17} className="group-hover:animate-[nudge_0.45s_ease-in-out_1]" />
            </a>
          </div>
        </section>
      </main>
      <AuthDialog mode={mode} setMode={setMode} onSuccess={onSuccess} />
    </div>
  );
}
