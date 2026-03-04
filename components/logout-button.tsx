"use client";

import { useRouter } from "next/navigation";

export function LogoutButton() {
  const router = useRouter();

  return (
    <button
      className="rounded-2xl border border-white/10 bg-white/[0.05] px-4 py-2 text-sm font-medium text-slate-200 transition hover:border-[rgba(255,139,31,0.28)] hover:bg-white/[0.08]"
      onClick={async () => {
        await fetch("/api/auth/logout", {
          method: "POST",
        });
        router.push("/login");
        router.refresh();
      }}
      type="button"
    >
      Log Out
    </button>
  );
}
