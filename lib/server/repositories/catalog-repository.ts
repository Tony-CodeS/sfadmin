import type { FixtureOption, LeagueOption, SportKey, TipCatalogPayload } from "@/lib/types";

import { getApiSportsCatalog } from "@/lib/server/api-sports";
import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";

type LeagueRow = {
  id: string;
  sport: SportKey | null;
  name: string | null;
  sort_order: number | null;
};

type FixtureRow = {
  id: string;
  sport: SportKey | null;
  league_id: string | null;
  home_team: string | null;
  away_team: string | null;
  match_date: string | null;
  kickoff_label: string | null;
  is_active: boolean | null;
};

type CatalogQuery = {
  sport: SportKey;
  date: string;
};

function normalizeString(value: string | null | undefined, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function normalizeSport(value: SportKey | null | undefined) {
  if (value === "football" || value === "basketball" || value === "tennis") {
    return value;
  }

  return "football";
}

async function getFallbackCatalog({ sport, date }: CatalogQuery): Promise<TipCatalogPayload> {
  const client = getSupabaseAdminClient();
  const fixtureResult = await client
    .from("fixtures")
    .select("*")
    .eq("is_active", true)
    .eq("sport", sport)
    .eq("match_date", date)
    .order("kickoff_label", { ascending: true });

  if (fixtureResult.error) {
    throw fixtureResult.error;
  }

  const fixtureRows = (fixtureResult.data as FixtureRow[] | null) ?? [];
  const leagueIds = [...new Set(fixtureRows.map((row) => row.league_id).filter(Boolean))];

  let leagueRows: LeagueRow[] = [];

  if (leagueIds.length) {
    const leagueResult = await client
      .from("leagues")
      .select("*")
      .in("id", leagueIds)
      .order("sort_order", { ascending: true });

    if (leagueResult.error) {
      throw leagueResult.error;
    }

    leagueRows = (leagueResult.data as LeagueRow[] | null) ?? [];
  }

  const leagues = leagueRows.map<LeagueOption>((row) => ({
    id: row.id,
    sport: normalizeSport(row.sport),
    name: normalizeString(row.name, "Unknown League"),
  }));

  const leagueNameById = new Map(leagues.map((league) => [league.id, league.name]));

  const fixtures = fixtureRows.map<FixtureOption>((row) => ({
    id: row.id,
    sport: normalizeSport(row.sport),
    leagueId: normalizeString(row.league_id, ""),
    leagueName: leagueNameById.get(normalizeString(row.league_id, "")) ?? "Unknown League",
    homeTeam: normalizeString(row.home_team, "Home Team"),
    awayTeam: normalizeString(row.away_team, "Away Team"),
    matchDate: normalizeString(row.match_date, date),
    kickoff: normalizeString(row.kickoff_label, "TBD"),
  }));

  return {
    leagues,
    fixtures,
  };
}

export async function getTipCatalog(query: CatalogQuery): Promise<TipCatalogPayload> {
  if (query.sport === "football" || query.sport === "basketball") {
    try {
      const providerCatalog = await getApiSportsCatalog(query.sport, query.date);

      if (providerCatalog) {
        return providerCatalog;
      }
    } catch {
      // Fall back to local catalog if the provider is unavailable or misconfigured.
    }
  }

  return getFallbackCatalog(query);
}
