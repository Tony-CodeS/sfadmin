import type {
  Pick,
  PickAccessType,
  PickPublishStatus,
  SportKey,
} from "@/lib/types";

import { createRelativeDate } from "@/lib/date-utils";
import { ApiRouteError } from "@/lib/server/response";
import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";

type PickRow = {
  id: string;
  sport?: string | null;
  league?: string | null;
  home_team?: string | null;
  away_team?: string | null;
  match_date?: string | null;
  date_group?: string | null;
  access_type?: string | null;
  publish_status?: string | null;
  kickoff_label?: string | null;
  market_label?: string | null;
  selection?: string | null;
  odds?: number | string | null;
  confidence?: number | string | null;
  reasoning?: string | null;
  high_confidence?: boolean | null;
  created_at?: string | null;
};

export type StoredPickInput = Omit<Pick, "id">;

const validSports = new Set<SportKey>(["football", "basketball", "tennis"]);
const validAccessTypes = new Set<PickAccessType>(["free", "paid"]);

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

function toLegacyDateGroup(matchDate: string) {
  const today = createRelativeDate(0);
  const tomorrow = createRelativeDate(1);

  if (matchDate === today) {
    return "today";
  }

  if (matchDate === tomorrow) {
    return "tomorrow";
  }

  throw new ApiRouteError(
    "LEGACY_SCHEMA",
    "Your picks table is still on the legacy date_group schema. Run the updated schema.sql to store real match dates beyond today and tomorrow.",
    400
  );
}

function fromLegacyDateGroup(value: string | null | undefined) {
  if (value === "tomorrow") {
    return createRelativeDate(1);
  }

  return createRelativeDate(0);
}

function normalizeString(value: string | null | undefined, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function normalizeNumber(value: number | string | null | undefined, fallback: number) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  return fallback;
}

function normalizeAccessType(value: string | null | undefined) {
  return value === "free" ? "free" : "paid";
}

function normalizePublishStatus(value: string | null | undefined) {
  return value === "draft" ? "draft" : "published";
}

function mapPickRow(row: PickRow): Pick {
  return {
    id: normalizeString(row.id, `pick-${crypto.randomUUID()}`),
    sport: validSports.has(row.sport as SportKey)
      ? (row.sport as SportKey)
      : "football",
    league: normalizeString(row.league, "Unknown League"),
    homeTeam: normalizeString(row.home_team, "Home Team"),
    awayTeam: normalizeString(row.away_team, "Away Team"),
    matchDate:
      normalizeString(row.match_date, "") || fromLegacyDateGroup(row.date_group),
    kickoff: normalizeString(row.kickoff_label, "TBD"),
    marketLabel: normalizeString(row.market_label, "Market"),
    selection: normalizeString(row.selection, "Selection pending"),
    odds: normalizeNumber(row.odds, 1),
    confidence: Math.max(1, Math.min(100, Math.round(normalizeNumber(row.confidence, 50)))),
    reasoning: normalizeString(
      row.reasoning,
      "No reasoning was stored for this tip."
    ),
    accessType: normalizeAccessType(row.access_type),
    publishStatus: normalizePublishStatus(row.publish_status),
    highConfidence:
      typeof row.high_confidence === "boolean"
        ? row.high_confidence
        : normalizeNumber(row.confidence, 50) >= 80,
  };
}

function toModernPickRecord(input: StoredPickInput) {
  return {
    sport: input.sport,
    league: input.league,
    home_team: input.homeTeam,
    away_team: input.awayTeam,
    match_date: input.matchDate,
    kickoff_label: input.kickoff,
    market_label: input.marketLabel,
    selection: input.selection,
    odds: input.odds,
    confidence: input.confidence,
    reasoning: input.reasoning,
    access_type: input.accessType,
    publish_status: input.publishStatus,
    high_confidence: input.highConfidence,
  };
}

function assertLegacyCompatible(input: StoredPickInput) {
  if (input.accessType !== "paid" || input.publishStatus !== "published") {
    throw new ApiRouteError(
      "LEGACY_SCHEMA",
      "Your picks table has not been migrated for free/paid and draft/published support yet. Run the updated schema.sql first.",
      400
    );
  }
}

function toLegacyPickRecord(input: StoredPickInput) {
  assertLegacyCompatible(input);

  return {
    sport: input.sport,
    league: input.league,
    home_team: input.homeTeam,
    away_team: input.awayTeam,
    date_group: toLegacyDateGroup(input.matchDate),
    kickoff_label: input.kickoff,
    market_label: input.marketLabel,
    selection: input.selection,
    odds: input.odds,
    confidence: input.confidence,
    reasoning: input.reasoning,
    high_confidence: input.highConfidence,
  };
}

function requireString(value: unknown, field: string) {
  if (typeof value !== "string" || !value.trim()) {
    throw new ApiRouteError("INVALID_INPUT", `${field} is required.`);
  }

  return value.trim();
}

function requireNumber(value: unknown, field: string) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new ApiRouteError("INVALID_INPUT", `${field} must be a valid number.`);
  }

  return value;
}

export function parsePickInput(payload: unknown): StoredPickInput {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new ApiRouteError("INVALID_INPUT", "Invalid pick payload.");
  }

  const input = payload as Record<string, unknown>;
  const sport = requireString(input.sport, "sport");
  const accessType = requireString(input.accessType, "accessType");
  const publishStatus = requireString(input.publishStatus, "publishStatus");
  const matchDate = requireString(input.matchDate, "matchDate");
  const odds = requireNumber(input.odds, "odds");
  const confidence = Math.round(requireNumber(input.confidence, "confidence"));

  if (!validSports.has(sport as SportKey)) {
    throw new ApiRouteError("INVALID_INPUT", "Unsupported sport.");
  }

  if (!validAccessTypes.has(accessType as PickAccessType)) {
    throw new ApiRouteError("INVALID_INPUT", "Unsupported accessType.");
  }

  if (publishStatus !== "draft" && publishStatus !== "published") {
    throw new ApiRouteError("INVALID_INPUT", "Unsupported publishStatus.");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(matchDate)) {
    throw new ApiRouteError("INVALID_INPUT", "matchDate must be YYYY-MM-DD.");
  }

  if (odds <= 0) {
    throw new ApiRouteError("INVALID_INPUT", "odds must be greater than 0.");
  }

  if (confidence < 1 || confidence > 100) {
    throw new ApiRouteError(
      "INVALID_INPUT",
      "confidence must be between 1 and 100."
    );
  }

  return {
    sport: sport as SportKey,
    league: requireString(input.league, "league"),
    homeTeam: requireString(input.homeTeam, "homeTeam"),
    awayTeam: requireString(input.awayTeam, "awayTeam"),
    matchDate,
    kickoff: requireString(input.kickoff, "kickoff"),
    marketLabel: requireString(input.marketLabel, "marketLabel"),
    selection: requireString(input.selection, "selection"),
    odds,
    confidence,
    reasoning: requireString(input.reasoning, "reasoning"),
    accessType: accessType as PickAccessType,
    publishStatus: publishStatus as PickPublishStatus,
    highConfidence:
      typeof input.highConfidence === "boolean"
        ? input.highConfidence
        : confidence >= 80,
  };
}

export async function listPicks() {
  const client = getSupabaseAdminClient();
  const modernResult = await client
    .from("picks")
    .select("*")
    .order("match_date", { ascending: true })
    .order("confidence", { ascending: false });

  if (!modernResult.error) {
    return ((modernResult.data as PickRow[] | null) ?? []).map(mapPickRow);
  }

  if (!isMissingColumnError(modernResult.error, "match_date")) {
    throw modernResult.error;
  }

  const legacyResult = await client
    .from("picks")
    .select("*")
    .order("date_group", { ascending: true })
    .order("confidence", { ascending: false });

  if (legacyResult.error) {
    throw legacyResult.error;
  }

  return ((legacyResult.data as PickRow[] | null) ?? []).map(mapPickRow);
}

export async function createPick(input: StoredPickInput) {
  const client = getSupabaseAdminClient();
  const id = `pick-${crypto.randomUUID()}`;
  const modernResult = await client
    .from("picks")
    .insert({
      id,
      ...toModernPickRecord(input),
    })
    .select("*")
    .single();

  if (!modernResult.error) {
    return mapPickRow(modernResult.data as PickRow);
  }

  if (
    !isMissingColumnError(modernResult.error, "match_date") &&
    !isMissingColumnError(modernResult.error, "access_type") &&
    !isMissingColumnError(modernResult.error, "publish_status")
  ) {
    throw modernResult.error;
  }

  const legacyResult = await client
    .from("picks")
    .insert({
      id,
      ...toLegacyPickRecord(input),
    })
    .select("*")
    .single();

  if (legacyResult.error) {
    throw legacyResult.error;
  }

  return mapPickRow(legacyResult.data as PickRow);
}

export async function updatePick(id: string, input: StoredPickInput) {
  const client = getSupabaseAdminClient();
  const modernResult = await client
    .from("picks")
    .update(toModernPickRecord(input))
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (!modernResult.error) {
    return modernResult.data ? mapPickRow(modernResult.data as PickRow) : null;
  }

  if (
    !isMissingColumnError(modernResult.error, "match_date") &&
    !isMissingColumnError(modernResult.error, "access_type") &&
    !isMissingColumnError(modernResult.error, "publish_status")
  ) {
    throw modernResult.error;
  }

  const legacyResult = await client
    .from("picks")
    .update(toLegacyPickRecord(input))
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (legacyResult.error) {
    throw legacyResult.error;
  }

  return legacyResult.data ? mapPickRow(legacyResult.data as PickRow) : null;
}

export async function deletePick(id: string) {
  const client = getSupabaseAdminClient();
  const { data, error } = await client
    .from("picks")
    .delete()
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapPickRow(data as PickRow) : null;
}
