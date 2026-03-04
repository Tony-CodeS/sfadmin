import "server-only";

import type { FixtureOption, LeagueOption } from "@/lib/types";

type SupportedApiSportsSport = "football" | "basketball";

type FootballFixtureResponse = {
  fixture?: {
    id?: number | string | null;
    date?: string | null;
  } | null;
  league?: {
    id?: number | string | null;
    name?: string | null;
    country?: string | null;
  } | null;
  teams?: {
    home?: {
      name?: string | null;
    } | null;
    away?: {
      name?: string | null;
    } | null;
  } | null;
};

type BasketballGameResponse = {
  id?: number | string | null;
  date?:
    | string
    | {
        start?: string | null;
        date?: string | null;
      }
    | null;
  league?: {
    id?: number | string | null;
    name?: string | null;
    country?: {
      name?: string | null;
    } | string | null;
  } | null;
  teams?: {
    home?: {
      name?: string | null;
    } | null;
    away?: {
      name?: string | null;
    } | null;
  } | null;
};

type ApiSportsEnvelope<T> = {
  response?: T[] | null;
};

type ApiSportsCatalogPayload = {
  leagues: LeagueOption[];
  fixtures: FixtureOption[];
};

const DEFAULT_BASE_URLS: Record<SupportedApiSportsSport, string> = {
  football: "https://v3.football.api-sports.io",
  basketball: "https://v1.basketball.api-sports.io",
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function normalizeApiDate(value: string) {
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return {
    matchDate: parsed.toISOString().slice(0, 10),
    kickoff: new Intl.DateTimeFormat("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "UTC",
    }).format(parsed),
  };
}

function getApiSportsKey() {
  const key = process.env.APISPORTS_KEY?.trim();
  return key && key.length > 0 ? key : null;
}

function getBaseUrl(sport: SupportedApiSportsSport) {
  const envName =
    sport === "football"
      ? "APISPORTS_FOOTBALL_BASE_URL"
      : "APISPORTS_BASKETBALL_BASE_URL";
  const configured = process.env[envName]?.trim();

  return configured && configured.length > 0
    ? configured.replace(/\/+$/, "")
    : DEFAULT_BASE_URLS[sport];
}

async function requestApiSports<T>(
  sport: SupportedApiSportsSport,
  pathname: string,
  searchParams: URLSearchParams
) {
  const apiKey = getApiSportsKey();

  if (!apiKey) {
    return null;
  }

  const url = new URL(pathname, `${getBaseUrl(sport)}/`);
  url.search = searchParams.toString();

  const response = await fetch(url, {
    headers: {
      "x-apisports-key": apiKey,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(
      `API-SPORTS ${sport} request failed (${response.status}): ${body || "empty response"}`
    );
  }

  return (await response.json()) as ApiSportsEnvelope<T>;
}

function mapFootballCatalog(rows: FootballFixtureResponse[]): ApiSportsCatalogPayload {
  const leagueMap = new Map<string, LeagueOption>();
  const fixtures: FixtureOption[] = [];

  for (const row of rows) {
    const fixtureId = row.fixture?.id;
    const fixtureDate = row.fixture?.date;
    const leagueName = row.league?.name?.trim();
    const homeTeam = row.teams?.home?.name?.trim();
    const awayTeam = row.teams?.away?.name?.trim();

    if (!fixtureId || !fixtureDate || !leagueName || !homeTeam || !awayTeam) {
      continue;
    }

    const normalizedDate = normalizeApiDate(fixtureDate);

    if (!normalizedDate) {
      continue;
    }

    const country = row.league?.country?.trim() ?? "";
    const leagueIdSeed =
      row.league?.id?.toString() || `${slugify(leagueName)}-${slugify(country || "global")}`;
    const leagueId = `api-football-league-${leagueIdSeed}`;

    if (!leagueMap.has(leagueId)) {
      leagueMap.set(leagueId, {
        id: leagueId,
        sport: "football",
        name: country ? `${leagueName} · ${country}` : leagueName,
      });
    }

    fixtures.push({
      id: `api-football-fixture-${fixtureId}`,
      sport: "football",
      leagueId,
      leagueName: leagueMap.get(leagueId)?.name ?? leagueName,
      homeTeam,
      awayTeam,
      matchDate: normalizedDate.matchDate,
      kickoff: normalizedDate.kickoff,
    });
  }

  return {
    leagues: [...leagueMap.values()].sort((left, right) =>
      left.name.localeCompare(right.name)
    ),
    fixtures,
  };
}

function extractBasketballDate(value: BasketballGameResponse["date"]) {
  if (typeof value === "string") {
    return value;
  }

  if (value && typeof value === "object") {
    if (typeof value.start === "string" && value.start.trim()) {
      return value.start;
    }

    if (typeof value.date === "string" && value.date.trim()) {
      return value.date;
    }
  }

  return null;
}

function mapBasketballCatalog(rows: BasketballGameResponse[]): ApiSportsCatalogPayload {
  const leagueMap = new Map<string, LeagueOption>();
  const fixtures: FixtureOption[] = [];

  for (const row of rows) {
    const gameId = row.id;
    const rawDate = extractBasketballDate(row.date);
    const leagueName = row.league?.name?.trim();
    const homeTeam = row.teams?.home?.name?.trim();
    const awayTeam = row.teams?.away?.name?.trim();

    if (!gameId || !rawDate || !leagueName || !homeTeam || !awayTeam) {
      continue;
    }

    const normalizedDate = normalizeApiDate(rawDate);

    if (!normalizedDate) {
      continue;
    }

    const country =
      typeof row.league?.country === "string"
        ? row.league.country.trim()
        : row.league?.country?.name?.trim() ?? "";
    const leagueIdSeed =
      row.league?.id?.toString() || `${slugify(leagueName)}-${slugify(country || "global")}`;
    const leagueId = `api-basketball-league-${leagueIdSeed}`;

    if (!leagueMap.has(leagueId)) {
      leagueMap.set(leagueId, {
        id: leagueId,
        sport: "basketball",
        name: country ? `${leagueName} · ${country}` : leagueName,
      });
    }

    fixtures.push({
      id: `api-basketball-fixture-${gameId}`,
      sport: "basketball",
      leagueId,
      leagueName: leagueMap.get(leagueId)?.name ?? leagueName,
      homeTeam,
      awayTeam,
      matchDate: normalizedDate.matchDate,
      kickoff: normalizedDate.kickoff,
    });
  }

  return {
    leagues: [...leagueMap.values()].sort((left, right) =>
      left.name.localeCompare(right.name)
    ),
    fixtures,
  };
}

export async function getApiSportsCatalog(
  sport: SupportedApiSportsSport,
  date: string
): Promise<ApiSportsCatalogPayload | null> {
  const searchParams = new URLSearchParams({ date });

  if (sport === "football") {
    const payload = await requestApiSports<FootballFixtureResponse>(
      "football",
      "/fixtures",
      searchParams
    );

    if (!payload) {
      return null;
    }

    return mapFootballCatalog(payload.response ?? []);
  }

  const payload = await requestApiSports<BasketballGameResponse>(
    "basketball",
    "/games",
    searchParams
  );

  if (!payload) {
    return null;
  }

  return mapBasketballCatalog(payload.response ?? []);
}
