import Link from "next/link";
import { ArrowRight, ScrollText, Trophy, Users } from "lucide-react";

import type { AdminOverview } from "@/lib/types";

type AdminOverviewProps = {
  adminName: string;
  overview: AdminOverview;
};

export function AdminOverview({ adminName, overview }: AdminOverviewProps) {
  return (
    <div className="space-y-6">
      <section className="glass-panel flex flex-col gap-4 rounded-[32px] p-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,139,31,0.18)] bg-[rgba(255,139,31,0.08)] px-4 py-2 text-xs uppercase tracking-[0.22em] text-[#ffb46f]">
            Operations Overview
          </div>
          <h1 className="font-heading mt-4 text-3xl font-bold text-white lg:text-4xl">
            Control the publishing flow
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-400">
            Welcome back, {adminName}. This screen is the summary layer. Use it to
            track user growth, subscription mix, and board composition, then move
            into the dedicated Users, Tips, or Results sections for operational work.
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <Link
            className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-4 transition hover:border-[rgba(255,139,31,0.2)] hover:bg-white/[0.05]"
            href="/dashboard/users"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Users className="h-4 w-4 text-[#ffb46f]" />
              User base
            </div>
            <div className="mt-2 text-sm text-slate-400">
              Review all registered users and subscription status.
            </div>
            <div className="mt-4 inline-flex items-center gap-2 text-sm text-[#ffb46f]">
              Open users
              <ArrowRight className="h-4 w-4" />
            </div>
          </Link>
          <Link
            className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-4 transition hover:border-[rgba(255,139,31,0.2)] hover:bg-white/[0.05]"
            href="/dashboard/tips"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <ScrollText className="h-4 w-4 text-[#ffb46f]" />
              Tip operations
            </div>
            <div className="mt-2 text-sm text-slate-400">
              Publish, filter, edit, and delete free or paid tip batches.
            </div>
            <div className="mt-4 inline-flex items-center gap-2 text-sm text-[#ffb46f]">
              Open tips
              <ArrowRight className="h-4 w-4" />
            </div>
          </Link>
          <Link
            className="rounded-[24px] border border-white/[0.08] bg-white/[0.03] p-4 transition hover:border-[rgba(255,139,31,0.2)] hover:bg-white/[0.05]"
            href="/dashboard/results"
          >
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Trophy className="h-4 w-4 text-[#ffb46f]" />
              Result operations
            </div>
            <div className="mt-2 text-sm text-slate-400">
              Settle outcomes, edit result rows, and control the subscriber archive.
            </div>
            <div className="mt-4 inline-flex items-center gap-2 text-sm text-[#ffb46f]">
              Open results
              <ArrowRight className="h-4 w-4" />
            </div>
          </Link>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {overview.metrics.map((metric) => (
          <article key={metric.id} className="glass-panel rounded-[28px] p-5">
            <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
              {metric.label}
            </div>
            <div className="font-heading mt-3 text-4xl font-bold text-white">
              {metric.value}
            </div>
            <p className="mt-3 text-sm leading-7 text-slate-400">{metric.caption}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-6 xl:grid-cols-[0.85fr_1.15fr_1fr]">
        <div className="glass-panel rounded-[32px] p-6">
          <div className="mb-4 text-sm font-semibold text-white">Recent users</div>
          <div className="space-y-3">
            {overview.recentMembers.map((member) => (
              <div
                key={member.id}
                className="rounded-[22px] border border-white/[0.08] bg-white/[0.03] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="font-semibold text-white">{member.name}</div>
                    <div className="mt-1 text-sm text-slate-400">{member.email}</div>
                  </div>
                  <span className="rounded-full border border-white/[0.08] px-3 py-1 text-xs uppercase tracking-[0.16em] text-slate-300">
                    {member.status}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-400">
                  <span>{member.planName}</span>
                  <span>|</span>
                  <span>Joined {member.joinedAt}</span>
                  <span>|</span>
                  <span>Active {member.lastActiveAt}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel rounded-[32px] p-6">
          <div className="mb-4 text-sm font-semibold text-white">Subscription mix</div>
          <div className="overflow-hidden rounded-[24px] border border-white/[0.08]">
            <table className="min-w-full text-left">
              <thead className="border-b border-white/[0.08] bg-white/[0.03] text-xs uppercase tracking-[0.18em] text-slate-500">
                <tr>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3">Members</th>
                  <th className="px-4 py-3">Share</th>
                </tr>
              </thead>
              <tbody>
                {overview.planMix.map((row) => (
                  <tr
                    key={row.id}
                    className="border-b border-white/[0.06] last:border-b-0"
                  >
                    <td className="px-4 py-4 font-semibold text-white">{row.planName}</td>
                    <td className="px-4 py-4 text-sm text-slate-300">{row.members}</td>
                    <td className="px-4 py-4 text-sm text-[#ffb46f]">{row.share}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="glass-panel rounded-[32px] p-6">
          <div className="mb-4 text-sm font-semibold text-white">Board composition</div>
          <div className="space-y-3">
            {overview.pickMix.map((row) => (
              <div
                key={row.id}
                className="rounded-[22px] border border-white/[0.08] bg-white/[0.03] p-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="font-semibold text-white">{row.label}</div>
                  <div className="font-heading text-2xl font-bold text-white">
                    {row.count}
                  </div>
                </div>
                <div className="mt-2 text-sm leading-6 text-slate-400">
                  {row.detail}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
