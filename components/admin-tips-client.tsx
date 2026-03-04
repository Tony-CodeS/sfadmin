"use client";

import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Search, Shield, Trash2, X } from "lucide-react";

import { fetchApi } from "@/lib/fetch-api";
import {
  createRelativeDate,
  formatAdminMatchDate,
  getRelativeAdminLabel,
  isWithinCurrentMonth,
  isWithinCurrentWeek,
} from "@/lib/date-utils";
import type {
  FixtureOption,
  Pick,
  PickAccessType,
  PickPublishStatus,
  PicksPayload,
  SportKey,
  TipCatalogPayload,
} from "@/lib/types";

type TipDateFilter = "all" | "today" | "tomorrow" | "week" | "month";

type PickFormState = {
  sport: SportKey;
  accessType: PickAccessType;
  publishStatus: PickPublishStatus;
  leagueId: string;
  fixtureId: string;
  matchDate: string;
  league: string;
  homeTeam: string;
  awayTeam: string;
  kickoff: string;
  marketLabel: string;
  selection: string;
  odds: string;
  confidence: string;
  reasoning: string;
  highConfidence: boolean;
};

function createEmptyForm(): PickFormState {
  return {
    sport: "football",
    accessType: "paid",
    publishStatus: "published",
    leagueId: "",
    fixtureId: "",
    matchDate: createRelativeDate(0),
    league: "",
    homeTeam: "",
    awayTeam: "",
    kickoff: "",
    marketLabel: "",
    selection: "",
    odds: "1.80",
    confidence: "80",
    reasoning: "",
    highConfidence: true,
  };
}

function toFormState(pick: Pick): PickFormState {
  return {
    sport: pick.sport,
    accessType: pick.accessType,
    publishStatus: pick.publishStatus,
    leagueId: "",
    fixtureId: "",
    matchDate: pick.matchDate,
    league: pick.league,
    homeTeam: pick.homeTeam,
    awayTeam: pick.awayTeam,
    kickoff: pick.kickoff,
    marketLabel: pick.marketLabel,
    selection: pick.selection,
    odds: pick.odds.toString(),
    confidence: pick.confidence.toString(),
    reasoning: pick.reasoning,
    highConfidence: pick.highConfidence,
  };
}

function toPayload(form: PickFormState) {
  return {
    sport: form.sport,
    accessType: form.accessType,
    publishStatus: form.publishStatus,
    matchDate: form.matchDate,
    league: form.league.trim(),
    homeTeam: form.homeTeam.trim(),
    awayTeam: form.awayTeam.trim(),
    kickoff: form.kickoff.trim(),
    marketLabel: form.marketLabel.trim(),
    selection: form.selection.trim(),
    odds: Number(form.odds),
    confidence: Number(form.confidence),
    reasoning: form.reasoning.trim(),
    highConfidence: form.highConfidence,
  };
}

function titleCase(value: string) {
  if (value === "paid") {
    return "Paid";
  }

  if (value === "free") {
    return "Free";
  }

  return value
    .split("-")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

function matchesDateWindow(matchDate: string, filter: TipDateFilter) {
  const relative = getRelativeAdminLabel(matchDate);

  if (filter === "all") {
    return true;
  }

  if (filter === "today") {
    return relative === "Today";
  }

  if (filter === "tomorrow") {
    return relative === "Tomorrow";
  }

  if (filter === "week") {
    return isWithinCurrentWeek(matchDate);
  }

  return isWithinCurrentMonth(matchDate);
}

function getLegacyFixtureId(seed: string) {
  return `legacy-${seed}`;
}

function fixturesMatch(
  pick: {
    sport: SportKey;
    matchDate: string;
    league: string;
    homeTeam: string;
    awayTeam: string;
    kickoff: string;
  },
  fixture: FixtureOption
) {
  return (
    pick.sport === fixture.sport &&
    pick.matchDate === fixture.matchDate &&
    pick.league === fixture.leagueName &&
    pick.homeTeam === fixture.homeTeam &&
    pick.awayTeam === fixture.awayTeam &&
    pick.kickoff === fixture.kickoff
  );
}

export function AdminTipsClient() {
  const [items, setItems] = useState<Pick[]>([]);
  const [catalog, setCatalog] = useState<TipCatalogPayload>({
    leagues: [],
    fixtures: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isCatalogLoading, setIsCatalogLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingPick, setEditingPick] = useState<Pick | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState<PickFormState>(createEmptyForm);
  const [searchQuery, setSearchQuery] = useState("");
  const [sportFilter, setSportFilter] = useState<SportKey | "all">("all");
  const [accessFilter, setAccessFilter] = useState<PickAccessType | "all">("all");
  const [dateFilter, setDateFilter] = useState<TipDateFilter>("all");
  const [publishFilter, setPublishFilter] = useState<PickPublishStatus | "all">("all");
  const [confidenceFilter, setConfidenceFilter] = useState<"all" | "high">("all");

  async function loadPicks() {
    setIsLoading(true);
    setLoadError(null);

    try {
      const payload = await fetchApi<PicksPayload>("/api/picks", {
        cache: "no-store",
      });
      setItems(payload.items);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to load tips.");
    } finally {
      setIsLoading(false);
    }
  }

  async function loadCatalog(sport: SportKey, matchDate: string) {
    setIsCatalogLoading(true);
    setCatalogError(null);

    try {
      const params = new URLSearchParams({
        sport,
        date: matchDate,
      });
      const payload = await fetchApi<TipCatalogPayload>(`/api/catalog?${params.toString()}`, {
        cache: "no-store",
      });
      setCatalog(payload);
    } catch (error) {
      setCatalog({
        leagues: [],
        fixtures: [],
      });
      setCatalogError(
        error instanceof Error
          ? error.message
          : "Unable to load live league and fixture catalog."
      );
    } finally {
      setIsCatalogLoading(false);
    }
  }

  useEffect(() => {
    void loadPicks();
  }, []);

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }

    void loadCatalog(form.sport, form.matchDate);
  }, [form.matchDate, form.sport, isModalOpen]);

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSubmitting) {
        setIsModalOpen(false);
        setEditingPick(null);
        setForm(createEmptyForm());
        setFormError(null);
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isModalOpen, isSubmitting]);

  const filteredItems = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return items.filter((item) => {
      const matchesQuery =
        !normalizedQuery ||
        [
          item.homeTeam,
          item.awayTeam,
          item.league,
          item.selection,
          item.marketLabel,
          item.matchDate,
        ].some((value) => value.toLowerCase().includes(normalizedQuery));
      const matchesSport = sportFilter === "all" || item.sport === sportFilter;
      const matchesAccess =
        accessFilter === "all" || item.accessType === accessFilter;
      const matchesDate = matchesDateWindow(item.matchDate, dateFilter);
      const matchesPublish =
        publishFilter === "all" || item.publishStatus === publishFilter;
      const matchesConfidence =
        confidenceFilter === "all" || item.highConfidence;

      return (
        matchesQuery &&
        matchesSport &&
        matchesAccess &&
        matchesDate &&
        matchesPublish &&
        matchesConfidence
      );
    });
  }, [
    accessFilter,
    confidenceFilter,
    dateFilter,
    items,
    publishFilter,
    searchQuery,
    sportFilter,
  ]);

  const availableLeagues = useMemo(
    () => catalog.leagues.filter((league) => league.sport === form.sport),
    [catalog.leagues, form.sport]
  );

  const filteredFixtures = useMemo(
    () =>
      catalog.fixtures.filter((fixture) => {
        const matchesSport = fixture.sport === form.sport;
        const matchesLeague = !form.leagueId || fixture.leagueId === form.leagueId;
        const matchesDate = fixture.matchDate === form.matchDate;

        return matchesSport && matchesLeague && matchesDate;
      }),
    [catalog.fixtures, form.leagueId, form.matchDate, form.sport]
  );

  const legacyFixtureId = editingPick ? getLegacyFixtureId(editingPick.id) : "legacy-draft";

  const fixtureOptions = useMemo(() => {
    const options = [...filteredFixtures];
    const hasCurrentFixture =
      Boolean(form.league) &&
      Boolean(form.homeTeam) &&
      Boolean(form.awayTeam) &&
      Boolean(form.kickoff);

    if (
      hasCurrentFixture &&
      !options.some((fixture) =>
        fixturesMatch(
          {
            sport: form.sport,
            matchDate: form.matchDate,
            league: form.league,
            homeTeam: form.homeTeam,
            awayTeam: form.awayTeam,
            kickoff: form.kickoff,
          },
          fixture
        )
      )
    ) {
      options.unshift({
        id: legacyFixtureId,
        sport: form.sport,
        leagueId:
          form.leagueId ||
          availableLeagues.find((league) => league.name === form.league)?.id ||
          "",
        leagueName: form.league,
        homeTeam: form.homeTeam,
        awayTeam: form.awayTeam,
        matchDate: form.matchDate,
        kickoff: form.kickoff,
      });
    }

    return options;
  }, [
    availableLeagues,
    filteredFixtures,
    form.awayTeam,
    form.homeTeam,
    form.kickoff,
    form.league,
    form.leagueId,
    form.matchDate,
    form.sport,
    legacyFixtureId,
  ]);

  useEffect(() => {
    if (!isModalOpen || form.fixtureId || !catalog.leagues.length) {
      return;
    }

    const matchedLeague =
      availableLeagues.find((league) => league.name === form.league) ?? null;
    const matchedFixture =
      catalog.fixtures.find((fixture) =>
        fixturesMatch(
          {
            sport: form.sport,
            matchDate: form.matchDate,
            league: form.league,
            homeTeam: form.homeTeam,
            awayTeam: form.awayTeam,
            kickoff: form.kickoff,
          },
          fixture
        )
      ) ?? null;

    const nextLeagueId = matchedFixture?.leagueId ?? matchedLeague?.id ?? form.leagueId;
    const nextFixtureId =
      matchedFixture?.id ??
      (form.homeTeam && form.awayTeam && form.kickoff ? legacyFixtureId : "");

    if (nextLeagueId === form.leagueId && nextFixtureId === form.fixtureId) {
      return;
    }

    setForm((current) => ({
      ...current,
      leagueId: nextLeagueId,
      fixtureId: nextFixtureId,
    }));
  }, [
    availableLeagues,
    catalog.fixtures,
    catalog.leagues.length,
    form.awayTeam,
    form.fixtureId,
    form.homeTeam,
    form.kickoff,
    form.league,
    form.leagueId,
    form.matchDate,
    form.sport,
    isModalOpen,
    legacyFixtureId,
  ]);

  function updateField<Key extends keyof PickFormState>(
    field: Key,
    value: PickFormState[Key]
  ) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function clearFormState() {
    setForm(createEmptyForm());
    setEditingPick(null);
    setFormError(null);
  }

  function openCreateModal() {
    clearFormState();
    setIsModalOpen(true);
  }

  function closeModal() {
    if (isSubmitting) {
      return;
    }

    setIsModalOpen(false);
    clearFormState();
  }

  function startEdit(pick: Pick) {
    setEditingPick(pick);
    setForm(toFormState(pick));
    setFormError(null);
    setIsModalOpen(true);
  }

  function handleSportChange(nextSport: SportKey) {
    setForm((current) => ({
      ...current,
      sport: nextSport,
      leagueId: "",
      fixtureId: "",
      league: "",
      homeTeam: "",
      awayTeam: "",
      kickoff: "",
    }));
  }

  function handleLeagueChange(nextLeagueId: string) {
    const nextLeague = availableLeagues.find((league) => league.id === nextLeagueId);

    setForm((current) => ({
      ...current,
      leagueId: nextLeagueId,
      fixtureId: "",
      league: nextLeague?.name ?? "",
      homeTeam: "",
      awayTeam: "",
      kickoff: "",
    }));
  }

  function handleMatchDateChange(nextMatchDate: string) {
    setForm((current) => ({
      ...current,
      matchDate: nextMatchDate,
      leagueId: "",
      league: "",
      fixtureId: "",
      homeTeam: "",
      awayTeam: "",
      kickoff: "",
    }));
  }

  function handleFixtureChange(nextFixtureId: string) {
    const nextFixture = fixtureOptions.find((fixture) => fixture.id === nextFixtureId);

    if (!nextFixture) {
      setForm((current) => ({
        ...current,
        fixtureId: "",
        homeTeam: "",
        awayTeam: "",
        kickoff: "",
      }));
      return;
    }

    setForm((current) => ({
      ...current,
      fixtureId: nextFixture.id,
      leagueId: nextFixture.leagueId,
      league: nextFixture.leagueName,
      matchDate: nextFixture.matchDate,
      homeTeam: nextFixture.homeTeam,
      awayTeam: nextFixture.awayTeam,
      kickoff: nextFixture.kickoff,
    }));
  }

  async function savePick(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form.fixtureId) {
      setFormError(
        "Select a fixture from the sport, league, and date catalog before publishing."
      );
      return;
    }

    setIsSubmitting(true);
    setFormError(null);
    setNotice(null);

    try {
      const endpoint = editingPick ? `/api/picks/${editingPick.id}` : "/api/picks";
      const method = editingPick ? "PATCH" : "POST";
      await fetchApi<{ item: Pick }>(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(toPayload(form)),
      });

      await loadPicks();
      setNotice(editingPick ? "Tip updated." : "Tip created.");
      setIsModalOpen(false);
      clearFormState();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to save tip.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function removePick(id: string) {
    const currentPick = items.find((item) => item.id === id);
    const confirmed = window.confirm(
      currentPick
        ? `Delete ${currentPick.homeTeam} vs ${currentPick.awayTeam}?`
        : "Delete this tip?"
    );

    if (!confirmed) {
      return;
    }

    setIsSubmitting(true);
    setFormError(null);
    setNotice(null);

    try {
      await fetchApi<{ item: Pick }>(`/api/picks/${id}`, {
        method: "DELETE",
      });

      if (editingPick?.id === id) {
        setIsModalOpen(false);
        clearFormState();
      }

      await loadPicks();
      setNotice("Tip deleted.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to delete tip.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="glass-panel flex flex-col gap-4 rounded-[32px] p-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,139,31,0.18)] bg-[rgba(255,139,31,0.08)] px-4 py-2 text-xs uppercase tracking-[0.22em] text-[#ffb46f]">
            <Shield className="h-4 w-4" />
            Tips Desk
          </div>
          <h1 className="font-heading mt-4 text-3xl font-bold text-white lg:text-4xl">
            Publish and manage betting tips
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-400">
            The creation flow is now live-fixture driven. Select a sport and
            date, then work from provider-fed leagues and fixtures so teams and
            kickoff populate automatically.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:items-end">
          <div className="rounded-[28px] border border-white/[0.08] bg-white/[0.03] px-5 py-4 text-sm text-slate-300">
            <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
              Board size
            </div>
            <div className="mt-2 font-semibold text-white">
              {filteredItems.length} visible | {items.length} total
            </div>
          </div>
          <button
            className="primary-button"
            onClick={openCreateModal}
            type="button"
          >
            <Plus className="h-4 w-4" />
            Add Tip
          </button>
        </div>
      </section>

      {notice ? <div className="form-notice">{notice}</div> : null}
      {loadError ? <div className="form-error">{loadError}</div> : null}
      {catalogError ? <div className="form-error">{catalogError}</div> : null}

      <section className="glass-panel rounded-[32px] p-6">
        <div className="font-heading text-2xl font-bold text-white">
          Tips table
        </div>
        <p className="mt-2 text-sm leading-7 text-slate-400">
          Search by fixture or date, filter by access or publish status, and
          manage tips from a dense table built for larger daily volumes.
        </p>

        <div className="mt-5 grid gap-3 xl:grid-cols-[1.15fr_0.7fr_0.7fr_0.8fr_0.7fr_0.7fr]">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              className="field-input pl-11"
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search fixture, market, selection, date..."
              value={searchQuery}
            />
          </label>

          <select
            className="field-input"
            onChange={(event) =>
              setSportFilter(event.target.value as SportKey | "all")
            }
            value={sportFilter}
          >
            <option className="bg-[#09101a]" value="all">
              All Sports
            </option>
            {(["football", "basketball", "tennis"] as SportKey[]).map((sport) => (
              <option key={sport} className="bg-[#09101a]" value={sport}>
                {titleCase(sport)}
              </option>
            ))}
          </select>

          <select
            className="field-input"
            onChange={(event) =>
              setAccessFilter(event.target.value as PickAccessType | "all")
            }
            value={accessFilter}
          >
            <option className="bg-[#09101a]" value="all">
              All Access
            </option>
            {(["free", "paid"] as PickAccessType[]).map((accessType) => (
              <option key={accessType} className="bg-[#09101a]" value={accessType}>
                {titleCase(accessType)}
              </option>
            ))}
          </select>

          <select
            className="field-input"
            onChange={(event) =>
              setDateFilter(event.target.value as TipDateFilter)
            }
            value={dateFilter}
          >
            <option className="bg-[#09101a]" value="all">
              All Dates
            </option>
            <option className="bg-[#09101a]" value="today">
              Today
            </option>
            <option className="bg-[#09101a]" value="tomorrow">
              Tomorrow
            </option>
            <option className="bg-[#09101a]" value="week">
              This Week
            </option>
            <option className="bg-[#09101a]" value="month">
              This Month
            </option>
          </select>

          <select
            className="field-input"
            onChange={(event) =>
              setPublishFilter(event.target.value as PickPublishStatus | "all")
            }
            value={publishFilter}
          >
            <option className="bg-[#09101a]" value="all">
              All Statuses
            </option>
            <option className="bg-[#09101a]" value="published">
              Published
            </option>
            <option className="bg-[#09101a]" value="draft">
              Draft
            </option>
          </select>

          <select
            className="field-input"
            onChange={(event) =>
              setConfidenceFilter(event.target.value as "all" | "high")
            }
            value={confidenceFilter}
          >
            <option className="bg-[#09101a]" value="all">
              All Confidence
            </option>
            <option className="bg-[#09101a]" value="high">
              High Only
            </option>
          </select>
        </div>

        <div className="premium-scrollbar mt-5 overflow-auto rounded-[24px] border border-white/[0.08]">
          <table className="min-w-[1260px] text-left">
            <thead className="sticky top-0 z-10 border-b border-white/[0.08] bg-[#0b1220] text-xs uppercase tracking-[0.18em] text-slate-500">
              <tr>
                <th className="px-4 py-3">Fixture</th>
                <th className="px-4 py-3">Sport</th>
                <th className="px-4 py-3">League</th>
                <th className="px-4 py-3">Access</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Market</th>
                <th className="px-4 py-3">Selection</th>
                <th className="px-4 py-3">Odds</th>
                <th className="px-4 py-3">Conf.</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td
                    className="px-4 py-12 text-center text-sm text-slate-400"
                    colSpan={12}
                  >
                    Loading tips...
                  </td>
                </tr>
              ) : filteredItems.length ? (
                filteredItems.map((pick) => (
                  <tr
                    key={pick.id}
                    className="border-b border-white/[0.06] bg-white/[0.02] last:border-b-0"
                  >
                    <td className="px-4 py-4">
                      <div className="font-semibold text-white">
                        {pick.homeTeam} vs {pick.awayTeam}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm capitalize text-slate-300">
                      {pick.sport}
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-300">{pick.league}</td>
                    <td className="px-4 py-4 text-sm text-slate-300">
                      {titleCase(pick.accessType)}
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-300">
                      {titleCase(pick.publishStatus)}
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-300">
                      <div>{formatAdminMatchDate(pick.matchDate)}</div>
                      <div className="mt-1 text-xs uppercase tracking-[0.16em] text-slate-500">
                        {getRelativeAdminLabel(pick.matchDate)}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-300">{pick.kickoff}</td>
                    <td className="px-4 py-4 text-sm text-slate-300">
                      {pick.marketLabel}
                    </td>
                    <td className="px-4 py-4 text-sm text-white">{pick.selection}</td>
                    <td className="px-4 py-4 font-semibold text-white">
                      {pick.odds.toFixed(2)}
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-300">
                      <div className="flex items-center gap-2">
                        <span>{pick.confidence}%</span>
                        {pick.highConfidence ? (
                          <span className="rounded-full bg-[rgba(255,139,31,0.12)] px-2 py-1 text-[10px] uppercase tracking-[0.16em] text-[#ffb46f]">
                            High
                          </span>
                        ) : null}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex gap-2">
                        <button
                          className="secondary-button !h-9 !px-3"
                          onClick={() => startEdit(pick)}
                          type="button"
                        >
                          <Pencil className="h-4 w-4" />
                          Edit
                        </button>
                        <button
                          className="danger-button !h-9 !px-3"
                          disabled={isSubmitting}
                          onClick={() => void removePick(pick.id)}
                          type="button"
                        >
                          <Trash2 className="h-4 w-4" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    className="px-4 py-12 text-center text-sm text-slate-400"
                    colSpan={12}
                  >
                    No tips match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#02040ab8] px-4 py-6 backdrop-blur-md">
          <div
            aria-hidden="true"
            className="absolute inset-0"
            onClick={closeModal}
          />
          <form
            className="glass-panel premium-scrollbar relative z-10 max-h-[90vh] w-full max-w-5xl overflow-auto rounded-[32px] p-6 lg:p-7"
            onSubmit={savePick}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,139,31,0.18)] bg-[rgba(255,139,31,0.08)] px-4 py-2 text-xs uppercase tracking-[0.22em] text-[#ffb46f]">
                  {editingPick ? "Edit Tip" : "Add Tip"}
                </div>
                <div className="font-heading mt-4 text-3xl font-bold text-white">
                  {editingPick ? "Update betting tip" : "Create betting tip"}
                </div>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">
                  Use the live catalog to reduce input errors. Sport and match
                  date fetch the available board from API-SPORTS, and the chosen
                  fixture then fills league, teams, and kickoff automatically.
                </p>
              </div>

              <button
                className="secondary-button !h-11 !w-11 !rounded-2xl !px-0"
                onClick={closeModal}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              <label className="field-block">
                <span className="field-label">Sport</span>
                <select
                  className="field-input"
                  onChange={(event) =>
                    handleSportChange(event.target.value as PickFormState["sport"])
                  }
                  value={form.sport}
                >
                  {(["football", "basketball", "tennis"] as SportKey[]).map((sport) => (
                    <option key={sport} className="bg-[#09101a]" value={sport}>
                      {titleCase(sport)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field-block">
                <span className="field-label">Match Date</span>
                <input
                  className="field-input"
                  onChange={(event) => handleMatchDateChange(event.target.value)}
                  type="date"
                  value={form.matchDate}
                />
              </label>

              <label className="field-block">
                <span className="field-label">League</span>
                <select
                  className="field-input"
                  disabled={isCatalogLoading || !availableLeagues.length}
                  onChange={(event) => handleLeagueChange(event.target.value)}
                  value={form.leagueId}
                >
                  <option className="bg-[#09101a]" value="">
                    {isCatalogLoading
                      ? "Loading leagues..."
                      : availableLeagues.length
                        ? "Select league"
                        : "No leagues on this date"}
                  </option>
                  {availableLeagues.map((league) => (
                    <option key={league.id} className="bg-[#09101a]" value={league.id}>
                      {league.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field-block xl:col-span-2">
                <span className="field-label">Fixture</span>
                <select
                  className="field-input"
                  disabled={isCatalogLoading || !form.leagueId || !fixtureOptions.length}
                  onChange={(event) => handleFixtureChange(event.target.value)}
                  value={form.fixtureId}
                >
                  <option className="bg-[#09101a]" value="">
                    {!form.leagueId
                      ? "Select league first"
                      : fixtureOptions.length
                        ? "Select fixture"
                        : "No fixtures for this league and date"}
                  </option>
                  {fixtureOptions.map((fixture) => (
                    <option key={fixture.id} className="bg-[#09101a]" value={fixture.id}>
                      {fixture.homeTeam} vs {fixture.awayTeam} | {fixture.kickoff}
                    </option>
                  ))}
                </select>
              </label>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <div className="field-label">Selected league</div>
                <div className="mt-2 text-sm text-white">
                  {form.league || "Choose a league"}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <div className="field-label">Home team</div>
                <div className="mt-2 text-sm text-white">
                  {form.homeTeam || "Choose a fixture"}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <div className="field-label">Away team</div>
                <div className="mt-2 text-sm text-white">
                  {form.awayTeam || "Choose a fixture"}
                </div>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
                <div className="field-label">Kickoff</div>
                <div className="mt-2 text-sm text-white">
                  {form.kickoff || "Auto-filled from fixture"}
                </div>
              </div>

              <label className="field-block">
                <span className="field-label">Access Type</span>
                <select
                  className="field-input"
                  onChange={(event) =>
                    updateField(
                      "accessType",
                      event.target.value as PickFormState["accessType"]
                    )
                  }
                  value={form.accessType}
                >
                  {(["free", "paid"] as PickAccessType[]).map((accessType) => (
                    <option key={accessType} className="bg-[#09101a]" value={accessType}>
                      {titleCase(accessType)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field-block">
                <span className="field-label">Publish Status</span>
                <select
                  className="field-input"
                  onChange={(event) =>
                    updateField(
                      "publishStatus",
                      event.target.value as PickFormState["publishStatus"]
                    )
                  }
                  value={form.publishStatus}
                >
                  {(["published", "draft"] as PickPublishStatus[]).map((publishStatus) => (
                    <option
                      key={publishStatus}
                      className="bg-[#09101a]"
                      value={publishStatus}
                    >
                      {titleCase(publishStatus)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field-block">
                <span className="field-label">Odds</span>
                <input
                  className="field-input"
                  inputMode="decimal"
                  min="1.01"
                  onBlur={() => {
                    const nextValue = Number(form.odds);
                    if (Number.isFinite(nextValue) && nextValue > 0) {
                      updateField("odds", nextValue.toFixed(2));
                    }
                  }}
                  onChange={(event) => updateField("odds", event.target.value)}
                  step="0.01"
                  type="number"
                  value={form.odds}
                />
              </label>

              <label className="field-block">
                <span className="field-label">Confidence</span>
                <input
                  className="field-input"
                  inputMode="numeric"
                  max="100"
                  min="1"
                  onChange={(event) => updateField("confidence", event.target.value)}
                  step="1"
                  type="number"
                  value={form.confidence}
                />
              </label>

              <label className="field-block xl:col-span-2">
                <span className="field-label">Market</span>
                <input
                  className="field-input"
                  onChange={(event) => updateField("marketLabel", event.target.value)}
                  placeholder="Match Winner"
                  value={form.marketLabel}
                />
              </label>

              <label className="field-block xl:col-span-1">
                <span className="field-label">Selection</span>
                <input
                  className="field-input"
                  onChange={(event) => updateField("selection", event.target.value)}
                  placeholder="Liverpool to Win"
                  value={form.selection}
                />
              </label>

              <label className="flex h-12 items-center gap-3 rounded-2xl border border-white/10 bg-white/[0.04] px-4 md:col-span-2 xl:col-span-3">
                <input
                  checked={form.highConfidence}
                  className="h-4 w-4 accent-[#ff8b1f]"
                  onChange={(event) =>
                    updateField("highConfidence", event.target.checked)
                  }
                  type="checkbox"
                />
                <span className="text-sm text-slate-300">High confidence</span>
              </label>
            </div>

            <label className="field-block mt-4">
              <span className="field-label">Reasoning</span>
              <textarea
                className="field-textarea"
                onChange={(event) => updateField("reasoning", event.target.value)}
                placeholder="Explain the edge behind this betting tip."
                value={form.reasoning}
              />
            </label>

            {formError ? <div className="form-error mt-4">{formError}</div> : null}
            {catalogError ? <div className="form-error mt-4">{catalogError}</div> : null}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button className="primary-button" disabled={isSubmitting} type="submit">
                <Plus className="h-4 w-4" />
                {isSubmitting
                  ? editingPick
                    ? "Saving..."
                    : "Publishing..."
                  : editingPick
                    ? "Save Tip"
                    : "Publish Tip"}
              </button>
              <button
                className="secondary-button"
                onClick={closeModal}
                type="button"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
