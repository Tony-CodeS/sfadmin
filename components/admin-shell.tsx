"use client";

import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ScrollText, Trophy, Users } from "lucide-react";

import type { AdminUser } from "@/lib/types";
import { LogoutButton } from "@/components/logout-button";

type AdminShellProps = {
  user: AdminUser;
  children: ReactNode;
};

const navItems = [
  {
    href: "/dashboard/overview",
    label: "Overview",
    icon: LayoutDashboard,
  },
  {
    href: "/dashboard/users",
    label: "Users",
    icon: Users,
  },
  {
    href: "/dashboard/tips",
    label: "Tips",
    icon: ScrollText,
  },
  {
    href: "/dashboard/results",
    label: "Results",
    icon: Trophy,
  },
] as const;

export function AdminShell({ user, children }: AdminShellProps) {
  const pathname = usePathname();

  return (
    <main className="container-shell min-h-screen py-6">
      <div className="grid gap-6 xl:grid-cols-[270px_minmax(0,1fr)]">
        <aside className="glass-panel rounded-[32px] p-5 xl:sticky xl:top-6 xl:h-[calc(100vh-3rem)]">
          <div className="flex items-center gap-3 rounded-[24px] border border-[rgba(255,139,31,0.18)] bg-[rgba(255,139,31,0.08)] px-4 py-4">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-white/[0.04] shadow-[0_16px_36px_rgba(255,139,31,0.18)]">
              <Image
                alt="SportsFusion logo"
                className="h-full w-full object-cover"
                height={44}
                src="/images/sf.png"
                width={44}
              />
            </div>
            <div>
              <div className="font-heading text-lg font-bold text-white">
                SportsFusion
              </div>
              <div className="text-xs uppercase tracking-[0.18em] text-slate-400">
                Admin Desk
              </div>
            </div>
          </div>

          <div className="mt-6 rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-4">
            <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
              Signed in
            </div>
            <div className="mt-3 text-sm font-semibold text-white">{user.fullName}</div>
            <div className="mt-1 text-sm text-slate-400">{user.email}</div>
          </div>

          <nav className="mt-6 space-y-2">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  className={
                    "flex items-center gap-3 rounded-[22px] border px-4 py-3 text-sm font-medium transition " +
                    (active
                      ? "border-[rgba(255,139,31,0.26)] bg-[rgba(255,139,31,0.10)] text-white"
                      : "border-white/[0.08] bg-white/[0.03] text-slate-300 hover:border-[rgba(255,139,31,0.18)] hover:bg-white/[0.05]")
                  }
                  href={item.href}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-6 hidden xl:block">
            <LogoutButton />
          </div>
        </aside>

        <section className="min-w-0">
          <div className="mb-6 flex flex-col gap-4 rounded-[28px] border border-white/[0.08] bg-white/[0.03] px-5 py-4 sm:flex-row sm:items-center sm:justify-between xl:hidden">
            <div>
              <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                Signed in
              </div>
              <div className="mt-1 text-sm font-semibold text-white">
                {user.fullName} | {user.email}
              </div>
            </div>
            <LogoutButton />
          </div>

          <div className="mb-6 flex gap-2 overflow-x-auto pb-1 xl:hidden">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;

              return (
                <Link
                  key={item.href}
                  className={
                    "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-sm transition " +
                    (active
                      ? "border-[rgba(255,139,31,0.26)] bg-[rgba(255,139,31,0.10)] text-white"
                      : "border-white/[0.08] bg-white/[0.03] text-slate-300")
                  }
                  href={item.href}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="hidden items-center justify-between gap-4 rounded-[28px] border border-white/[0.08] bg-white/[0.03] px-5 py-4 xl:flex">
            <div>
              <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
                Signed in
              </div>
              <div className="mt-1 text-sm font-semibold text-white">
                {user.fullName} | {user.email}
              </div>
            </div>
            <LogoutButton />
          </div>

          <div className="mt-6">{children}</div>
        </section>
      </div>
    </main>
  );
}
