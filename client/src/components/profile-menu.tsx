"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { clearAuthTokenCache } from "@/lib/api";
import { SecondaryButton } from "@/components/ui/secondary-button";

export interface DashboardUser {
  id: string;
  email: string;
  name: string | null;
  image?: string | null;
}

function getDisplayName(user: DashboardUser) {
  return user.name?.trim() || user.email.split("@")[0] || "Account";
}

export function ProfileMenu({ user }: { user: DashboardUser }) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setError(null);
    setSigningOut(true);
    try {
      const { error: signOutError } = await authClient.signOut({});
      if (signOutError) throw signOutError;
      clearAuthTokenCache();
      router.replace("/");
    } catch (err) {
      setError(
        (err as { message?: string })?.message ??
          "Could not sign out. Please try again.",
      );
    } finally {
      setSigningOut(false);
    }
  }

  const displayName = getDisplayName(user);

  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-200/80 bg-white">
      {/* Misty top banner */}
      <div
        aria-hidden="true"
        style={{
          backgroundImage:
            "radial-gradient(85% 120% at 15% 15%, rgba(186,214,255,0.75) 0%, transparent 60%), radial-gradient(80% 110% at 88% 20%, rgba(212,226,250,0.8) 0%, transparent 62%), linear-gradient(180deg, #e8f1fc 0%, #f4f7fc 65%, #ffffff 100%)",
        }}
        className="h-24 w-full"
      />

      <div className="px-5 pb-5">
        {/* Misty gradient avatar */}
        <div
          aria-hidden="true"
          style={{
            backgroundImage:
              "radial-gradient(circle at 30% 28%, #eef4ff 0%, #bfdbfe 35%, #7ba7f7 70%, #5b8def 100%)",
          }}
          className="-mt-8 size-14 rounded-full ring-4 ring-white"
        />

        <div className="mt-3.5">
          <p className="truncate text-[15px] font-semibold tracking-[-0.02em] text-neutral-950">
            {displayName}
          </p>
          <p className="mt-0.5 truncate text-[12.5px] text-neutral-500">
            {user.email}
          </p>
        </div>

        {error && (
          <p role="alert" className="mt-3 text-[11.5px] text-red-600">
            {error}
          </p>
        )}

        <div className="mt-5 border-t border-neutral-100 pt-4">
          <SecondaryButton
            size="sm"
            disabled={signingOut}
            onClick={() => void signOut()}
            className="w-full"
          >
            {signingOut ? "Signing out..." : "Sign out"}
          </SecondaryButton>
        </div>
      </div>
    </div>
  );
}
