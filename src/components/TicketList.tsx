"use client";

import { useMemo, useState } from "react";
import {
  Check,
  CheckCircle2,
  Copy,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Ticket,
  Trash2,
  User,
} from "lucide-react";
import { SHOW_BY_DATE } from "@/lib/concerts";
import type { EntryType, TicketEntry } from "@/lib/types";

interface TicketListProps {
  tickets: TicketEntry[];
  selectedDate: string;
  onAddForDate: (date: string | null) => void;
  onEdit: (entry: TicketEntry) => void;
  onToggleStatus: (entry: TicketEntry) => Promise<void>;
  onDelete: (id: number) => Promise<void>;
}

export default function TicketList({
  tickets,
  selectedDate,
  onAddForDate,
  onEdit,
  onToggleStatus,
  onDelete,
}: TicketListProps) {
  const [roleFilter, setRoleFilter] = useState<"all" | EntryType>("all");
  const [showMatched, setShowMatched] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const selectedShow =
    selectedDate !== "all" ? SHOW_BY_DATE.get(selectedDate) : undefined;

  const dateScoped = useMemo(() => {
    return selectedDate === "all"
      ? tickets
      : tickets.filter((t) => t.showDate === selectedDate);
  }, [tickets, selectedDate]);

  const counts = useMemo(() => {
    let holderOpen = 0;
    let lookingOpen = 0;
    for (const t of dateScoped) {
      if (t.status !== "open") continue;
      if (t.entryType === "holder") holderOpen += 1;
      else lookingOpen += 1;
    }
    return {
      allOpen: holderOpen + lookingOpen,
      holderOpen,
      lookingOpen,
    };
  }, [dateScoped]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return dateScoped.filter((t) => {
      if (!showMatched && t.status !== "open") return false;
      if (roleFilter !== "all" && t.entryType !== roleFilter) return false;
      if (!q) return true;
      return (
        t.ownerName.toLowerCase().includes(q) ||
        t.contactInfo.toLowerCase().includes(q) ||
        t.section.toLowerCase().includes(q) ||
        t.rowInfo.toLowerCase().includes(q) ||
        t.priceTier.toLowerCase().includes(q) ||
        t.notes.toLowerCase().includes(q)
      );
    });
  }, [dateScoped, showMatched, roleFilter, searchQuery]);

  async function handleCopyContact(entry: TicketEntry) {
    try {
      await navigator.clipboard.writeText(entry.contactInfo);
      setCopiedId(entry.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === entry.id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard API unavailable
    }
  }

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-slate-950/75 p-4 shadow-xl backdrop-blur-md sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-white sm:text-lg">
            {selectedShow
              ? `Dec ${selectedShow.dayOfMonth} (${selectedShow.weekday}) · Show #${selectedShow.showNumber}`
              : "All 14 Shows · Ticket Board"}
          </h2>
          <p className="text-xs text-slate-400">
            {selectedShow
              ? `${selectedShow.time}${selectedShow.note ? ` · ${selectedShow.note}` : ""}`
              : "Browse every ticket holder and fan request across Dec 11–26"}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            onAddForDate(selectedDate !== "all" ? selectedDate : null)
          }
          className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-md shadow-cyan-500/15 transition hover:from-cyan-300 hover:to-sky-400 sm:text-sm"
        >
          <Plus className="h-4 w-4" />
          {selectedShow
            ? `Add for Dec ${selectedShow.dayOfMonth}`
            : "Add Ticket / Request"}
        </button>
      </div>

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setRoleFilter("all")}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              roleFilter === "all"
                ? "bg-slate-800 text-white"
                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            }`}
          >
            All ({counts.allOpen})
          </button>
          <button
            type="button"
            onClick={() => setRoleFilter("holder")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              roleFilter === "holder"
                ? "bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-500/40"
                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            }`}
          >
            <Ticket className="h-3.5 w-3.5" />
            Tix Available ({counts.holderOpen})
          </button>
          <button
            type="button"
            onClick={() => setRoleFilter("looking")}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              roleFilter === "looking"
                ? "bg-amber-500/20 text-amber-200 ring-1 ring-amber-500/40"
                : "text-slate-400 hover:bg-slate-900 hover:text-slate-200"
            }`}
          >
            <Search className="h-3.5 w-3.5" />
            Looking for Tix ({counts.lookingOpen})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter owner, blk, row, contact..."
              className="w-full rounded-xl border border-slate-800 bg-slate-900/80 py-1.5 pr-3 pl-8 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
            />
          </div>

          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900/60 px-3 py-1.5 text-xs text-slate-300 select-none">
            <input
              type="checkbox"
              checked={showMatched}
              onChange={(e) => setShowMatched(e.target.checked)}
              className="accent-cyan-400"
            />
            Show matched
          </label>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-slate-900/30 px-4 py-10 text-center">
          <p className="text-sm font-medium text-slate-300">
            No matching ticket entries
            {selectedShow ? ` for Dec ${selectedShow.dayOfMonth}` : ""}.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Add available tickets or post a request so other MIRO can contact
            you.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {filtered.map((entry) => {
            const show = SHOW_BY_DATE.get(entry.showDate);
            const isMatched = entry.status === "matched";
            const isHolder = entry.entryType === "holder";

            return (
              <article
                key={entry.id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition ${
                  isMatched
                    ? "border-slate-800/60 bg-slate-900/30 opacity-65"
                    : isHolder
                      ? "border-emerald-500/25 bg-slate-900/65 hover:border-emerald-400/45"
                      : "border-amber-500/25 bg-slate-900/65 hover:border-amber-400/45"
                }`}
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold tracking-wide uppercase ${
                          isHolder
                            ? "bg-emerald-500/20 text-emerald-300"
                            : "bg-amber-500/20 text-amber-300"
                        }`}
                      >
                        {isHolder ? "Tix Holder" : "Looking for Tix"}
                      </span>

                      {show && (
                        <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-semibold text-slate-200">
                          Dec {show.dayOfMonth} ({show.weekday}) · #
                          {show.showNumber}
                        </span>
                      )}

                      {show?.isMiroExclusive && (
                        <span className="rounded-md bg-fuchsia-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-fuchsia-200">
                          MIRO
                        </span>
                      )}

                      {isMatched && (
                        <span className="rounded-md bg-slate-700 px-2 py-0.5 text-[10px] font-semibold text-slate-300 uppercase">
                          Matched
                        </span>
                      )}
                    </div>

                    <span className="rounded-lg border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-0.5 text-xs font-bold text-cyan-200">
                      {entry.quantity} {entry.quantity === 1 ? "tix" : "tix"}
                    </span>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    {entry.priceTier && (
                      <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-1 font-semibold text-cyan-200">
                        {entry.priceTier}
                      </span>
                    )}
                    {entry.section && (
                      <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-1 font-medium text-white">
                        {entry.section}
                      </span>
                    )}
                    {entry.rowInfo && (
                      <span className="rounded-md border border-slate-700 bg-slate-800/80 px-2 py-1 font-medium text-white">
                        {entry.rowInfo}
                      </span>
                    )}
                    {!entry.priceTier && !entry.section && !entry.rowInfo && (
                      <span className="text-slate-400">Any section / row</span>
                    )}
                  </div>

                  {entry.notes && (
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                      {entry.notes}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 font-semibold text-white">
                      <User className="h-3.5 w-3.5 text-slate-400" />
                      {entry.ownerName}
                    </span>
                    <span className="text-slate-600">·</span>
                    <button
                      type="button"
                      onClick={() => handleCopyContact(entry)}
                      title="Copy contact"
                      className="inline-flex items-center gap-1 rounded-md bg-slate-800/90 px-2 py-1 text-xs font-medium text-cyan-300 transition hover:bg-slate-800 hover:text-cyan-200"
                    >
                      {copiedId === entry.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-400" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          {entry.contactInfo}
                        </>
                      )}
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={busyId === entry.id}
                      onClick={async () => {
                        setBusyId(entry.id);
                        try {
                          await onToggleStatus(entry);
                        } finally {
                          setBusyId(null);
                        }
                      }}
                      title={isMatched ? "Reopen entry" : "Mark as matched"}
                      className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white disabled:opacity-50"
                    >
                      {isMatched ? (
                        <>
                          <RotateCcw className="h-3.5 w-3.5" />
                          Reopen
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                          Matched
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onEdit(entry)}
                      aria-label="Edit entry"
                      className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>

                    {confirmDeleteId === entry.id ? (
                      <button
                        type="button"
                        disabled={busyId === entry.id}
                        onClick={async () => {
                          setBusyId(entry.id);
                          try {
                            await onDelete(entry.id);
                          } finally {
                            setBusyId(null);
                            setConfirmDeleteId(null);
                          }
                        }}
                        className="rounded-lg bg-rose-500/20 px-2 py-1 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/30"
                      >
                        Confirm
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(entry.id)}
                        aria-label="Delete entry"
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
