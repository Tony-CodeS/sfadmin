import type { ResultRow, ResultStatus, SportKey } from "@/lib/types";

import { ApiRouteError } from "@/lib/server/response";
import { getSupabaseAdminClient } from "@/lib/server/supabase-admin";

type ResultDbRow = {
  id: string;
  pick_id: string | null;
  sport: SportKey | null;
  league: string | null;
  fixture: string | null;
  selection: string | null;
  odds: number | string | null;
  units: number | string | null;
  status: ResultStatus | null;
  played_on: string | null;
  created_at: string;
};

export type StoredResultInput = Omit<ResultRow, "id" | "playedAt">;

const validSports = new Set<SportKey>(["football", "basketball", "tennis"]);
const validStatuses = new Set<ResultStatus>(["won", "lost", "pending", "void"]);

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

function formatPlayedAt(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(value));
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

function mapResultRow(row: ResultDbRow): ResultRow {
  const playedOn = normalizeString(row.played_on, new Date().toISOString().slice(0, 10));

  return {
    id: row.id,
    pickId: row.pick_id,
    sport: validSports.has(row.sport as SportKey) ? (row.sport as SportKey) : "football",
    league: normalizeString(row.league, "Unknown League"),
    fixture: normalizeString(row.fixture, "Fixture pending"),
    selection: normalizeString(row.selection, "Selection pending"),
    odds: normalizeNumber(row.odds, 1),
    units: normalizeNumber(row.units, 0),
    status: validStatuses.has(row.status as ResultStatus)
      ? (row.status as ResultStatus)
      : "pending",
    playedOn,
    playedAt: formatPlayedAt(playedOn),
  };
}

function toRecord(input: StoredResultInput) {
  return {
    pick_id: input.pickId,
    sport: input.sport,
    league: input.league,
    fixture: input.fixture,
    selection: input.selection,
    odds: input.odds,
    units: input.units,
    status: input.status,
    played_on: input.playedOn,
  };
}

export function parseResultInput(payload: unknown): StoredResultInput {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new ApiRouteError("INVALID_INPUT", "Invalid result payload.");
  }

  const input = payload as Record<string, unknown>;
  const sport = requireString(input.sport, "sport");
  const status = requireString(input.status, "status");
  const playedOn = requireString(input.playedOn, "playedOn");

  if (!validSports.has(sport as SportKey)) {
    throw new ApiRouteError("INVALID_INPUT", "Unsupported sport.");
  }

  if (!validStatuses.has(status as ResultStatus)) {
    throw new ApiRouteError("INVALID_INPUT", "Unsupported status.");
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(playedOn)) {
    throw new ApiRouteError("INVALID_INPUT", "playedOn must be YYYY-MM-DD.");
  }

  return {
    pickId:
      typeof input.pickId === "string" && input.pickId.trim() ? input.pickId.trim() : null,
    sport: sport as SportKey,
    league: requireString(input.league, "league"),
    fixture: requireString(input.fixture, "fixture"),
    selection: requireString(input.selection, "selection"),
    odds: requireNumber(input.odds, "odds"),
    units: requireNumber(input.units, "units"),
    status: status as ResultStatus,
    playedOn,
  };
}

export async function listResults() {
  const client = getSupabaseAdminClient();
  const { data, error } = await client
    .from("results")
    .select("*")
    .order("played_on", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw error;
  }

  return ((data as ResultDbRow[] | null) ?? []).map(mapResultRow);
}

export async function createResult(input: StoredResultInput) {
  const client = getSupabaseAdminClient();
  const id = `result-${crypto.randomUUID()}`;
  const { data, error } = await client
    .from("results")
    .insert({ id, ...toRecord(input) })
    .select("*")
    .single();

  if (error) {
    throw error;
  }

  return mapResultRow(data as ResultDbRow);
}

export async function updateResult(id: string, input: StoredResultInput) {
  const client = getSupabaseAdminClient();
  const { data, error } = await client
    .from("results")
    .update(toRecord(input))
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapResultRow(data as ResultDbRow) : null;
}

export async function deleteResult(id: string) {
  const client = getSupabaseAdminClient();
  const { data, error } = await client
    .from("results")
    .delete()
    .eq("id", id)
    .select("*")
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data ? mapResultRow(data as ResultDbRow) : null;
}
