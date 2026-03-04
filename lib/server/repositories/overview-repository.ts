import { createRelativeDate } from "@/lib/date-utils";
import type {
  AdminOverview,
  MemberSnapshot,
  PickMixRow,
  PlanMixRow,
} from "@/lib/types";

import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";

type UserRow = {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
  last_active_at: string;
};

type SubscriptionRow = {
  user_id: string;
  plan_id: string;
  status: "active" | "inactive" | "canceled";
};

type WalletRow = {
  user_id: string;
};

type PlanRow = {
  id: string;
  name: string;
};

type PickRow = {
  sport?: "football" | "basketball" | "tennis" | null;
  access_type?: "free" | "paid" | null;
  publish_status?: "draft" | "published" | null;
  match_date?: string | null;
  date_group?: "today" | "tomorrow" | null;
  high_confidence?: boolean | null;
};

function isMissingColumnError(error: unknown, column: string) {
  if (!error || typeof error !== "object") {
    return false;
  }

  const message =
    "message" in error && typeof error.message === "string" ? error.message : "";
  const details =
    "details" in error && typeof error.details === "string" ? error.details : "";
  const combined = `${message} ${details}`.toLowerCase();

  return combined.includes(column.toLowerCase());
}

function pickDateFromRow(row: PickRow) {
  if (row.match_date) {
    return row.match_date;
  }

  if (row.date_group === "tomorrow") {
    return createRelativeDate(1);
  }

  return createRelativeDate(0);
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(date));
}

function formatRelative(date: string) {
  const diffMs = Date.now() - new Date(date).getTime();
  const diffMinutes = Math.max(1, Math.floor(diffMs / (1000 * 60)));

  if (diffMinutes < 60) {
    return `${diffMinutes} min ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours} hr ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays} day${diffDays === 1 ? "" : "s"} ago`;
}

async function loadPickRows(client: ReturnType<typeof getSupabaseAdminClient>) {
  const modernResult = await client
    .from("picks")
    .select("sport, access_type, publish_status, match_date, high_confidence");

  if (!modernResult.error) {
    return (modernResult.data as PickRow[] | null) ?? [];
  }

  if (!isMissingColumnError(modernResult.error, "match_date")) {
    throw modernResult.error;
  }

  const legacyResult = await client
    .from("picks")
    .select("sport, date_group, high_confidence");

  if (legacyResult.error) {
    throw legacyResult.error;
  }

  return (legacyResult.data as PickRow[] | null) ?? [];
}

export async function getDashboardOverview(): Promise<AdminOverview> {
  const client = getSupabaseAdminClient();
  const [usersResult, subscriptionsResult, walletsResult, plansResult, picks] =
    await Promise.all([
      client.from("users").select("*").order("created_at", { ascending: false }),
      client.from("subscriptions").select("user_id, plan_id, status"),
      client.from("wallets").select("user_id"),
      client.from("plans").select("id, name"),
      loadPickRows(client),
    ]);

  if (usersResult.error) {
    throw usersResult.error;
  }
  if (subscriptionsResult.error) {
    throw subscriptionsResult.error;
  }
  if (walletsResult.error) {
    throw walletsResult.error;
  }
  if (plansResult.error) {
    throw plansResult.error;
  }

  const users = (usersResult.data as UserRow[] | null) ?? [];
  const subscriptions = (subscriptionsResult.data as SubscriptionRow[] | null) ?? [];
  const wallets = (walletsResult.data as WalletRow[] | null) ?? [];
  const plans = (plansResult.data as PlanRow[] | null) ?? [];

  const planMap = new Map(plans.map((plan) => [plan.id, plan.name]));
  const subscriptionByUser = new Map(
    subscriptions.map((subscription) => [subscription.user_id, subscription])
  );
  const walletUsers = new Set(wallets.map((wallet) => wallet.user_id));

  const members: MemberSnapshot[] = users.map((user) => {
    const subscription = subscriptionByUser.get(user.id);
    const status = subscription
      ? subscription.status === "active"
        ? "active"
        : "inactive"
      : "trial";

    return {
      id: user.id,
      name: user.full_name,
      email: user.email,
      planName: subscription
        ? planMap.get(subscription.plan_id) ?? subscription.plan_id
        : "Trial",
      status,
      joinedAt: formatDate(user.created_at),
      lastActiveAt: formatRelative(user.last_active_at),
      walletConnected: walletUsers.has(user.id),
    };
  });

  const activeSubscribers = members.filter((member) => member.status === "active").length;
  const inactiveSubscribers = members.filter((member) => member.status === "inactive").length;
  const walletLinked = members.filter((member) => member.walletConnected).length;
  const today = createRelativeDate(0);
  const todayPicks = picks.filter(
    (pick) =>
      pickDateFromRow(pick) === today &&
      (pick.publish_status ?? "published") === "published"
  ).length;
  const highConfidencePicks = picks.filter((pick) => Boolean(pick.high_confidence)).length;

  const metrics = [
    {
      id: "metric-users",
      label: "Registered Users",
      value: users.length.toLocaleString("en-US"),
      caption: "Profiles currently stored in the shared SportsFusion database",
    },
    {
      id: "metric-subscribers",
      label: "Active Subscribers",
      value: activeSubscribers.toLocaleString("en-US"),
      caption: "Members with an active paid subscription attached",
    },
    {
      id: "metric-tips",
      label: "Today's Published Tips",
      value: todayPicks.toString(),
      caption: "Published tips currently scheduled for the live day",
    },
    {
      id: "metric-confidence",
      label: "High Confidence",
      value: highConfidencePicks.toString(),
      caption: "Tips marked high-confidence across the current board",
    },
    {
      id: "metric-wallets",
      label: "Wallet Linked",
      value: walletLinked.toLocaleString("en-US"),
      caption: "Accounts with a connected wallet profile on record",
    },
    {
      id: "metric-inactive",
      label: "Inactive Subs",
      value: inactiveSubscribers.toLocaleString("en-US"),
      caption: "Former subscribers who may need reactivation campaigns",
    },
  ];

  const planCounts = members.reduce<Map<string, number>>((accumulator, member) => {
    accumulator.set(member.planName, (accumulator.get(member.planName) ?? 0) + 1);
    return accumulator;
  }, new Map());

  const planMix: PlanMixRow[] = Array.from(planCounts.entries())
    .sort((left, right) => right[1] - left[1])
    .map(([planName, membersCount], index) => ({
      id: `plan-${index + 1}`,
      planName,
      members: membersCount,
      share: users.length ? `${Math.round((membersCount / users.length) * 100)}%` : "0%",
    }));

  const pickMix: PickMixRow[] = [
    {
      id: "pickmix-paid",
      label: "Paid Tips",
      count: picks.filter((pick) => (pick.access_type ?? "paid") === "paid").length,
      detail: "Locked behind an active subscription in the member app",
    },
    {
      id: "pickmix-free",
      label: "Free Tips",
      count: picks.filter((pick) => pick.access_type === "free").length,
      detail: "Visible to public users without subscription",
    },
    {
      id: "pickmix-published",
      label: "Published",
      count: picks.filter((pick) => (pick.publish_status ?? "published") === "published")
        .length,
      detail: "Tips currently visible to either the public or paid boards",
    },
    {
      id: "pickmix-draft",
      label: "Draft",
      count: picks.filter((pick) => pick.publish_status === "draft").length,
      detail: "Saved internally and hidden from the subscriber app",
    },
    {
      id: "pickmix-football",
      label: "Football Tips",
      count: picks.filter((pick) => pick.sport === "football").length,
      detail: "Largest volume lane for the trading desk",
    },
    {
      id: "pickmix-basketball",
      label: "Basketball Tips",
      count: picks.filter((pick) => pick.sport === "basketball").length,
      detail: "Spread, totals, and player-market coverage",
    },
    {
      id: "pickmix-tennis",
      label: "Tennis Tips",
      count: picks.filter((pick) => pick.sport === "tennis").length,
      detail: "Smaller slate, but still part of the subscriber offer",
    },
  ];

  return {
    metrics,
    planMix,
    recentMembers: members.slice(0, 6),
    members,
    pickMix,
  };
}
