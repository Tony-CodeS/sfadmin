export type SportKey = "football" | "basketball" | "tennis";
export type PickAccessType = "free" | "paid";
export type PickPublishStatus = "draft" | "published";
export type ResultStatus = "won" | "lost" | "pending" | "void";

export interface Pick {
  id: string;
  sport: SportKey;
  league: string;
  homeTeam: string;
  awayTeam: string;
  matchDate: string;
  kickoff: string;
  marketLabel: string;
  selection: string;
  odds: number;
  confidence: number;
  reasoning: string;
  accessType: PickAccessType;
  publishStatus: PickPublishStatus;
  highConfidence: boolean;
}

export interface AdminUser {
  id: string;
  email: string;
  fullName: string;
  role: string;
}

export interface OverviewMetric {
  id: string;
  label: string;
  value: string;
  caption: string;
}

export interface PlanMixRow {
  id: string;
  planName: string;
  members: number;
  share: string;
}

export interface MemberSnapshot {
  id: string;
  name: string;
  email: string;
  planName: string;
  status: "active" | "inactive" | "trial";
  joinedAt: string;
  lastActiveAt: string;
  walletConnected: boolean;
}

export interface PickMixRow {
  id: string;
  label: string;
  count: number;
  detail: string;
}

export interface AdminOverview {
  metrics: OverviewMetric[];
  planMix: PlanMixRow[];
  recentMembers: MemberSnapshot[];
  members: MemberSnapshot[];
  pickMix: PickMixRow[];
}

export interface ApiErrorShape {
  code: string;
  message: string;
}

export interface ApiResponse<T> {
  data: T | null;
  error: ApiErrorShape | null;
}

export interface PicksPayload {
  items: Pick[];
}

export interface ResultRow {
  id: string;
  pickId: string | null;
  sport: SportKey;
  league: string;
  fixture: string;
  selection: string;
  odds: number;
  units: number;
  status: ResultStatus;
  playedOn: string;
  playedAt: string;
}

export interface ResultsPayload {
  items: ResultRow[];
}

export interface LeagueOption {
  id: string;
  sport: SportKey;
  name: string;
}

export interface FixtureOption {
  id: string;
  sport: SportKey;
  leagueId: string;
  leagueName: string;
  homeTeam: string;
  awayTeam: string;
  matchDate: string;
  kickoff: string;
}

export interface TipCatalogPayload {
  leagues: LeagueOption[];
  fixtures: FixtureOption[];
}
