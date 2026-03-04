"use client";

import type { FormEvent } from "react";
import { useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Search, Trophy, Trash2, X } from "lucide-react";

import { fetchApi } from "@/lib/fetch-api";
import { createRelativeDate, formatAdminMatchDate } from "@/lib/date-utils";
import type { ResultRow, ResultsPayload, ResultStatus, SportKey } from "@/lib/types";

type ResultFormState = {
  pickId: string;
  sport: SportKey;
  league: string;
  fixture: string;
  selection: string;
  odds: string;
  units: string;
  status: ResultStatus;
  playedOn: string;
};

function createEmptyForm(): ResultFormState {
  return {
    pickId: "",
    sport: "football",
    league: "",
    fixture: "",
    selection: "",
    odds: "1.80",
    units: "0.00",
    status: "pending",
    playedOn: createRelativeDate(0),
  };
}

function toFormState(item: ResultRow): ResultFormState {
  return {
    pickId: item.pickId ?? "",
    sport: item.sport,
    league: item.league,
    fixture: item.fixture,
    selection: item.selection,
    odds: item.odds.toString(),
    units: item.units.toString(),
    status: item.status,
    playedOn: item.playedOn,
  };
}

function toPayload(form: ResultFormState) {
  return {
    pickId: form.pickId.trim() || null,
    sport: form.sport,
    league: form.league.trim(),
    fixture: form.fixture.trim(),
    selection: form.selection.trim(),
    odds: Number(form.odds),
    units: Number(form.units),
    status: form.status,
    playedOn: form.playedOn,
  };
}

function titleCase(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function statusTone(status: ResultStatus) {
  if (status === "won") {
    return "bg-[rgba(52,211,153,0.12)] text-emerald-300";
  }

  if (status === "lost") {
    return "bg-[rgba(248,113,113,0.12)] text-rose-300";
  }

  if (status === "pending") {
    return "bg-[rgba(255,139,31,0.12)] text-[#ffb46f]";
  }

  return "bg-white/[0.05] text-slate-300";
}

export function AdminResultsClient() {
  const [items, setItems] = useState<ResultRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingItem, setEditingItem] = useState<ResultRow | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState<ResultFormState>(createEmptyForm);
  const [searchQuery, setSearchQuery] = useState("");
  const [sportFilter, setSportFilter] = useState<SportKey | "all">("all");
  const [statusFilter, setStatusFilter] = useState<ResultStatus | "all">("all");

  async function loadResults() {
    setIsLoading(true);
    setLoadError(null);

    try {
      const payload = await fetchApi<ResultsPayload>("/api/results", {
        cache: "no-store",
      });
      setItems(payload.items);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : "Unable to load results.");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void loadResults();
  }, []);

  useEffect(() => {
    if (!isModalOpen) {
      return;
    }

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !isSubmitting) {
        setIsModalOpen(false);
        setEditingItem(null);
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
        [item.fixture, item.league, item.selection, item.playedAt].some((value) =>
          value.toLowerCase().includes(normalizedQuery)
        );
      const matchesSport = sportFilter === "all" || item.sport === sportFilter;
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;

      return matchesQuery && matchesSport && matchesStatus;
    });
  }, [items, searchQuery, sportFilter, statusFilter]);

  const summary = useMemo(() => {
    const settled = filteredItems.filter(
      (item) => item.status === "won" || item.status === "lost"
    );
    return {
      won: filteredItems.filter((item) => item.status === "won").length,
      lost: filteredItems.filter((item) => item.status === "lost").length,
      pending: filteredItems.filter((item) => item.status === "pending").length,
      units: filteredItems.reduce((sum, item) => sum + item.units, 0),
      winRate: settled.length
        ? `${Math.round(
            (settled.filter((item) => item.status === "won").length / settled.length) * 100
          )}%`
        : "0%",
    };
  }, [filteredItems]);

  function updateField<Key extends keyof ResultFormState>(
    field: Key,
    value: ResultFormState[Key]
  ) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function clearFormState() {
    setForm(createEmptyForm());
    setEditingItem(null);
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

  function startEdit(item: ResultRow) {
    setEditingItem(item);
    setForm(toFormState(item));
    setFormError(null);
    setIsModalOpen(true);
  }

  async function saveResult(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setFormError(null);
    setNotice(null);

    try {
      const endpoint = editingItem ? `/api/results/${editingItem.id}` : "/api/results";
      const method = editingItem ? "PATCH" : "POST";

      await fetchApi<{ item: ResultRow }>(endpoint, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(toPayload(form)),
      });

      await loadResults();
      setNotice(editingItem ? "Result updated." : "Result created.");
      setIsModalOpen(false);
      clearFormState();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to save result.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function removeResult(id: string) {
    const currentItem = items.find((item) => item.id === id);
    const confirmed = window.confirm(
      currentItem ? `Delete ${currentItem.fixture}?` : "Delete this result?"
    );

    if (!confirmed) {
      return;
    }

    setIsSubmitting(true);
    setNotice(null);
    setFormError(null);

    try {
      await fetchApi<{ item: ResultRow }>(`/api/results/${id}`, {
        method: "DELETE",
      });

      if (editingItem?.id === id) {
        setIsModalOpen(false);
        clearFormState();
      }

      await loadResults();
      setNotice("Result deleted.");
    } catch (error) {
      setFormError(error instanceof Error ? error.message : "Unable to delete result.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <section className="glass-panel flex flex-col gap-4 rounded-[32px] p-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,139,31,0.18)] bg-[rgba(255,139,31,0.08)] px-4 py-2 text-xs uppercase tracking-[0.22em] text-[#ffb46f]">
            <Trophy className="h-4 w-4" />
            Results Desk
          </div>
          <h1 className="font-heading mt-4 text-3xl font-bold text-white lg:text-4xl">
            Settle and manage result rows
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-slate-400">
            This is the source of truth for the subscriber results page. Create,
            edit, settle, and remove rows from a dedicated operations table.
          </p>
        </div>
        <div className="flex flex-col gap-3 sm:items-end">
          <div className="rounded-[28px] border border-white/[0.08] bg-white/[0.03] px-5 py-4 text-sm text-slate-300">
            <div className="text-xs uppercase tracking-[0.18em] text-slate-500">
              Result rows
            </div>
            <div className="mt-2 font-semibold text-white">
              {filteredItems.length} visible | {items.length} total
            </div>
          </div>
          <button className="primary-button" onClick={openCreateModal} type="button">
            <Plus className="h-4 w-4" />
            Add Result
          </button>
        </div>
      </section>

      {notice ? <div className="form-notice">{notice}</div> : null}
      {loadError ? <div className="form-error">{loadError}</div> : null}

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <article className="glass-panel rounded-[28px] p-5">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Win Rate</div>
          <div className="font-heading mt-3 text-3xl font-bold text-white">{summary.winRate}</div>
          <p className="mt-3 text-sm leading-7 text-slate-400">
            Computed across settled visible rows.
          </p>
        </article>
        <article className="glass-panel rounded-[28px] p-5">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Units</div>
          <div className="font-heading mt-3 text-3xl font-bold text-white">
            {summary.units > 0 ? `+${summary.units.toFixed(2)}` : summary.units.toFixed(2)}
          </div>
          <p className="mt-3 text-sm leading-7 text-slate-400">
            Net units across the active filter lane.
          </p>
        </article>
        <article className="glass-panel rounded-[28px] p-5">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Won / Lost</div>
          <div className="font-heading mt-3 text-3xl font-bold text-white">
            {summary.won} / {summary.lost}
          </div>
          <p className="mt-3 text-sm leading-7 text-slate-400">
            Rapid settlement count for visible results.
          </p>
        </article>
        <article className="glass-panel rounded-[28px] p-5">
          <div className="text-xs uppercase tracking-[0.18em] text-slate-500">Pending</div>
          <div className="font-heading mt-3 text-3xl font-bold text-white">{summary.pending}</div>
          <p className="mt-3 text-sm leading-7 text-slate-400">
            Rows still open or awaiting grading.
          </p>
        </article>
      </section>

      <section className="glass-panel rounded-[32px] p-6">
        <div className="font-heading text-2xl font-bold text-white">Results table</div>
        <p className="mt-2 text-sm leading-7 text-slate-400">
          Search by fixture or selection, filter by sport and status, and keep
          the subscriber results feed under direct admin control.
        </p>

        <div className="mt-5 grid gap-3 xl:grid-cols-[1.2fr_0.7fr_0.7fr]">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
            <input
              className="field-input pl-11"
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search fixture, league, selection, date..."
              value={searchQuery}
            />
          </label>

          <select
            className="field-input"
            onChange={(event) => setSportFilter(event.target.value as SportKey | "all")}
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
              setStatusFilter(event.target.value as ResultStatus | "all")
            }
            value={statusFilter}
          >
            <option className="bg-[#09101a]" value="all">
              All Statuses
            </option>
            {(["won", "lost", "pending", "void"] as ResultStatus[]).map((status) => (
              <option key={status} className="bg-[#09101a]" value={status}>
                {titleCase(status)}
              </option>
            ))}
          </select>
        </div>

        <div className="premium-scrollbar mt-5 overflow-auto rounded-[24px] border border-white/[0.08]">
          <table className="min-w-[1180px] text-left">
            <thead className="sticky top-0 z-10 border-b border-white/[0.08] bg-[#0b1220] text-xs uppercase tracking-[0.18em] text-slate-500">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Sport</th>
                <th className="px-4 py-3">League</th>
                <th className="px-4 py-3">Fixture</th>
                <th className="px-4 py-3">Pick</th>
                <th className="px-4 py-3">Odds</th>
                <th className="px-4 py-3">Units</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td className="px-4 py-12 text-center text-sm text-slate-400" colSpan={9}>
                    Loading results...
                  </td>
                </tr>
              ) : filteredItems.length ? (
                filteredItems.map((item) => (
                  <tr
                    key={item.id}
                    className="border-b border-white/[0.06] bg-white/[0.02] last:border-b-0"
                  >
                    <td className="px-4 py-4 text-sm text-slate-300">
                      {formatAdminMatchDate(item.playedOn)}
                    </td>
                    <td className="px-4 py-4 text-sm capitalize text-slate-300">
                      {item.sport}
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-300">{item.league}</td>
                    <td className="px-4 py-4 font-semibold text-white">{item.fixture}</td>
                    <td className="px-4 py-4 text-sm text-slate-300">{item.selection}</td>
                    <td className="px-4 py-4 font-semibold text-white">
                      {item.odds.toFixed(2)}
                    </td>
                    <td className="px-4 py-4 text-sm text-slate-300">
                      {item.units > 0 ? `+${item.units.toFixed(2)}` : item.units.toFixed(2)}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs uppercase tracking-[0.16em] ${statusTone(
                          item.status
                        )}`}
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex gap-2">
                        <button
                          className="secondary-button !h-9 !px-3"
                          onClick={() => startEdit(item)}
                          type="button"
                        >
                          <Pencil className="h-4 w-4" />
                          Edit
                        </button>
                        <button
                          className="danger-button !h-9 !px-3"
                          disabled={isSubmitting}
                          onClick={() => void removeResult(item.id)}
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
                  <td className="px-4 py-12 text-center text-sm text-slate-400" colSpan={9}>
                    No results match the current filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {isModalOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#02040ab8] px-4 py-6 backdrop-blur-md">
          <div aria-hidden="true" className="absolute inset-0" onClick={closeModal} />
          <form
            className="glass-panel premium-scrollbar relative z-10 max-h-[90vh] w-full max-w-3xl overflow-auto rounded-[32px] p-6 lg:p-7"
            onSubmit={saveResult}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <div className="inline-flex items-center gap-2 rounded-full border border-[rgba(255,139,31,0.18)] bg-[rgba(255,139,31,0.08)] px-4 py-2 text-xs uppercase tracking-[0.22em] text-[#ffb46f]">
                  {editingItem ? "Edit Result" : "Add Result"}
                </div>
                <div className="font-heading mt-4 text-3xl font-bold text-white">
                  {editingItem ? "Update result row" : "Create result row"}
                </div>
                <p className="mt-3 max-w-2xl text-sm leading-7 text-slate-400">
                  Write the subscriber-facing result exactly as it should appear
                  in the live results terminal.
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

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <label className="field-block">
                <span className="field-label">Sport</span>
                <select
                  className="field-input"
                  onChange={(event) =>
                    updateField("sport", event.target.value as ResultFormState["sport"])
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
                <span className="field-label">Status</span>
                <select
                  className="field-input"
                  onChange={(event) =>
                    updateField("status", event.target.value as ResultFormState["status"])
                  }
                  value={form.status}
                >
                  {(["won", "lost", "pending", "void"] as ResultStatus[]).map((status) => (
                    <option key={status} className="bg-[#09101a]" value={status}>
                      {titleCase(status)}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field-block">
                <span className="field-label">League</span>
                <input
                  className="field-input"
                  onChange={(event) => updateField("league", event.target.value)}
                  placeholder="Premier League"
                  value={form.league}
                />
              </label>

              <label className="field-block">
                <span className="field-label">Played On</span>
                <input
                  className="field-input"
                  onChange={(event) => updateField("playedOn", event.target.value)}
                  type="date"
                  value={form.playedOn}
                />
              </label>

              <label className="field-block md:col-span-2">
                <span className="field-label">Fixture</span>
                <input
                  className="field-input"
                  onChange={(event) => updateField("fixture", event.target.value)}
                  placeholder="Liverpool vs Wolves"
                  value={form.fixture}
                />
              </label>

              <label className="field-block md:col-span-2">
                <span className="field-label">Selection</span>
                <input
                  className="field-input"
                  onChange={(event) => updateField("selection", event.target.value)}
                  placeholder="Liverpool to Win"
                  value={form.selection}
                />
              </label>

              <label className="field-block">
                <span className="field-label">Odds</span>
                <input
                  className="field-input"
                  inputMode="decimal"
                  onChange={(event) => updateField("odds", event.target.value)}
                  placeholder="1.80"
                  value={form.odds}
                />
              </label>

              <label className="field-block">
                <span className="field-label">Units</span>
                <input
                  className="field-input"
                  inputMode="decimal"
                  onChange={(event) => updateField("units", event.target.value)}
                  placeholder="1.00 or -1.00"
                  value={form.units}
                />
              </label>

              <label className="field-block md:col-span-2">
                <span className="field-label">Linked Pick ID (optional)</span>
                <input
                  className="field-input"
                  onChange={(event) => updateField("pickId", event.target.value)}
                  placeholder="pick-123"
                  value={form.pickId}
                />
              </label>
            </div>

            {formError ? <div className="form-error mt-4">{formError}</div> : null}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button className="primary-button" disabled={isSubmitting} type="submit">
                <Plus className="h-4 w-4" />
                {isSubmitting
                  ? editingItem
                    ? "Saving..."
                    : "Creating..."
                  : editingItem
                    ? "Save Result"
                    : "Create Result"}
              </button>
              <button className="secondary-button" onClick={closeModal} type="button">
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
