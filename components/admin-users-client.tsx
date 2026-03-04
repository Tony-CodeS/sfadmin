"use client";

import { useMemo, useState } from "react";
import { Search, Users } from "lucide-react";

import type { MemberSnapshot, OverviewMetric } from "@/lib/types";

type AdminUsersClientProps = {
  metrics: OverviewMetric[];
  members: MemberSnapshot[];
};

export function AdminUsersClient({
  metrics,
  members,
}: AdminUsersClientProps) {
  const [memberQuery, setMemberQuery] = useState("");
  const [memberStatusFilter, setMemberStatusFilter] = useState<
    "all" | "active" | "inactive" | "trial"
  >("all");

  const filteredMembers = useMemo(() => {
    const normalizedQuery = memberQuery.trim().toLowerCase();

    return members.filter((member) => {
      const matchesQuery =
        !normalizedQuery ||
        [member.name, member.email, member.planName].some((value) =>
          value.toLowerCase().includes(normalizedQuery)
        );
      const matchesStatus =
        memberStatusFilter === "all" || member.status === memberStatusFilter;

      return matchesQuery && matchesStatus;
    });
  }, [memberQuery, memberStatusFilter, members]);

  const summaryMetrics = metrics.filter((metric) =>
    ["metric-users", "metric-subscribers", "metric-wallets", "metric-inactive"].includes(
      metric.id
    )
  );

  return (
    <div className="space-y-6">
      <section className="glass-panel flex flex-col gap-4 rounded-[32px] p-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,139,31,0.18)] bg-[rgba(255,139,31,0.08)] px-4 py-2 text-xs uppercase tracking-[0.22em] text-[#ffb46f]">
            <Users className="h-4 w-4" />
            User Directory
          </div>
          <h1 className="font-heading mt-4 text-3xl font-bold text-white lg:text-4xl">
            Members and subscribers
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-400">
            This screen is the full membership view. Review registered users,
            active subscribers, trial accounts, inactive subscribers, and wallet
            connection coverage from one searchable table.
          </p>
        </div>
        <div className="rounded-[28px] border border-white/[0.08] bg-white/[0.03] px-5 py-4 text-sm text-slate-300">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
            Visible rows
          </div>
          <div className="mt-2 font-semibold text-white">
            {filteredMembers.length} of {members.length}
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {summaryMetrics.map((metric) => (
          <article key={metric.id} className="glass-panel rounded-[28px] p-5">
            <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
              {metric.label}
            </div>
            <div className="font-heading mt-3 text-3xl font-bold text-white">
              {metric.value}
            </div>
            <p className="mt-3 text-sm leading-7 text-slate-400">{metric.caption}</p>
          </article>
        ))}
      </section>

      <section className="glass-panel rounded-[32px] p-6">
        <div className="font-heading text-2xl font-bold text-white">
          User table
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-7 text-slate-400">
          Filter by status, search by name or email, and keep the full subscriber
          base visible in one dense operations table.
        </p>

        <div className="mt-5 grid gap-3 lg:grid-cols-[1.2fr_0.8fr]">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              className="field-input pl-11"
              onChange={(event) => setMemberQuery(event.target.value)}
              placeholder="Search user, email, or plan..."
              value={memberQuery}
            />
          </label>

          <select
            className="field-input"
            onChange={(event) =>
              setMemberStatusFilter(
                event.target.value as "all" | "active" | "inactive" | "trial"
              )
            }
            value={memberStatusFilter}
          >
            <option className="bg-[#09101a]" value="all">
              All statuses
            </option>
            <option className="bg-[#09101a]" value="active">
              Active
            </option>
            <option className="bg-[#09101a]" value="inactive">
              Inactive
            </option>
            <option className="bg-[#09101a]" value="trial">
              Trial
            </option>
          </select>
        </div>

        <div className="premium-scrollbar mt-5 overflow-auto rounded-[24px] border border-white/[0.08]">
          <table className="min-w-[960px] text-left">
            <thead className="sticky top-0 z-10 border-b border-white/[0.08] bg-[#0b1220] text-xs uppercase tracking-[0.18em] text-slate-500">
              <tr>
                <th className="px-4 py-3">Member</th>
                <th className="px-4 py-3">Plan</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Wallet</th>
                <th className="px-4 py-3">Joined</th>
                <th className="px-4 py-3">Last active</th>
              </tr>
            </thead>
            <tbody>
              {filteredMembers.length ? (
                filteredMembers.map((member) => (
                  <tr
                    key={member.id}
                    className="border-b border-white/[0.06] bg-white/[0.02] last:border-b-0"
                  >
                    <td className="px-4 py-4">
                      <div className="font-semibold text-white">{member.name}</div>
                      <div className="mt-1 text-sm text-slate-400">
                        {member.email}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-300">
                      {member.planName}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={
                          "inline-flex rounded-full px-3 py-1 text-xs uppercase tracking-[0.16em] " +
                          (member.status === "active"
                            ? "bg-[rgba(52,211,153,0.12)] text-emerald-300"
                            : member.status === "inactive"
                              ? "bg-[rgba(248,113,113,0.12)] text-rose-300"
                              : "bg-white/[0.05] text-slate-300")
                        }
                      >
                        {member.status}
                      </span>
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-300">
                      {member.walletConnected ? "Connected" : "Not linked"}
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-300">
                      {member.joinedAt}
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-300">
                      {member.lastActiveAt}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    className="px-4 py-12 text-center text-sm text-slate-400"
                    colSpan={6}
                  >
                    No users match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
