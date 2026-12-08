"use client";

import { Calendar, Clock, Sparkles } from "lucide-react";
import { CONCERTS, REST_DAYS, SHOW_BY_DATE } from "@/lib/concerts";
import type { TicketEntry } from "@/lib/types";

interface CalendarBoardProps {
  tickets: TicketEntry[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
}

interface DaySummary {
  holderQty: number;
  lookingQty: number;
  holderPosts: number;
  lookingPosts: number;
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function CalendarBoard({
  tickets,
  selectedDate,
  onSelectDate,
}: CalendarBoardProps) {
  const summaryByDate = new Map<string, DaySummary>();
  for (const t of tickets) {
    if (t.status !== "open") continue;
    const prev = summaryByDate.get(t.showDate) ?? {
      holderQty: 0,
      lookingQty: 0,
      holderPosts: 0,
      lookingPosts: 0,
    };
    if (t.entryType === "holder") {
      prev.holderQty += t.quantity;
      prev.holderPosts += 1;
    } else {
      prev.lookingQty += t.quantity;
      prev.lookingPosts += 1;
    }
    summaryByDate.set(t.showDate, prev);
  }

  // Dec 1, 2026 is Tuesday (index 2 in Sun-Sat)
  const cells: Array<{ day: number | null; dateStr: string | null }> = [];
  for (let i = 0; i < 2; i++) {
    cells.push({ day: null, dateStr: null });
  }
  for (let day = 1; day <= 31; day++) {
    cells.push({
      day,
      dateStr: `2026-12-${String(day).padStart(2, "0")}`,
    });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ day: null, dateStr: null });
  }

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-slate-950/75 p-4 shadow-xl backdrop-blur-md sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/25 bg-cyan-500/10 text-cyan-300">
            <Calendar className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-white sm:text-lg">
              December 2026 Concert Calendar
            </h2>
            <p className="text-xs text-slate-400">
              14 shows · Click any show date to filter tickets
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-3 text-[11px] text-slate-300">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              Available
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
              Looking
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-fuchsia-400" />
              MIRO 專場
            </span>
          </div>

          <button
            type="button"
            onClick={() => onSelectDate("all")}
            className={`rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
              selectedDate === "all"
                ? "border-cyan-400 bg-cyan-400/20 text-cyan-200"
                : "border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-600 hover:text-white"
            }`}
          >
            All 14 Shows
          </button>
        </div>
      </div>

      {/* Desktop & Tablet Calendar Grid */}
      <div className="hidden sm:block">
        <div className="mb-2 grid grid-cols-7 gap-2 text-center text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
          {WEEKDAYS.map((day) => (
            <div key={day} className="py-1">
              {day}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-2">
          {cells.map((cell, idx) => {
            if (!cell.day || !cell.dateStr) {
              return (
                <div
                  key={`empty-${idx}`}
                  className="min-h-[104px] rounded-xl border border-slate-900/60 bg-slate-950/30"
                />
              );
            }

            const show = SHOW_BY_DATE.get(cell.dateStr);
            const isRestDay = REST_DAYS.has(cell.dateStr);
            const isSelected = selectedDate === cell.dateStr;
            const summary = summaryByDate.get(cell.dateStr);

            if (!show) {
              return (
                <div
                  key={cell.dateStr}
                  className={`flex min-h-[104px] flex-col justify-between rounded-xl border p-2.5 ${
                    isRestDay
                      ? "border-slate-800/70 bg-slate-900/40"
                      : "border-slate-900/80 bg-slate-950/40 opacity-55"
                  }`}
                >
                  <span className="text-xs font-medium text-slate-500">
                    {cell.day}
                  </span>
                  {isRestDay && (
                    <span className="rounded-md bg-slate-800/80 px-1.5 py-0.5 text-center text-[10px] font-medium text-slate-400">
                      Rest Day · 休館
                    </span>
                  )}
                </div>
              );
            }

            return (
              <button
                key={cell.dateStr}
                type="button"
                onClick={() =>
                  onSelectDate(isSelected ? "all" : cell.dateStr!)
                }
                className={`group flex min-h-[104px] flex-col justify-between rounded-xl border p-2.5 text-left transition ${
                  isSelected
                    ? "border-cyan-400 bg-cyan-500/15 ring-2 ring-cyan-400/30"
                    : show.isMiroExclusive
                      ? "border-fuchsia-500/35 bg-fuchsia-950/20 hover:border-fuchsia-400/70 hover:bg-fuchsia-950/35"
                      : "border-slate-800 bg-slate-900/65 hover:border-cyan-500/50 hover:bg-slate-900"
                }`}
              >
                <div className="flex w-full items-start justify-between gap-1">
                  <span
                    className={`text-sm font-bold ${
                      isSelected ? "text-cyan-200" : "text-white"
                    }`}
                  >
                    {cell.day}
                  </span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                      show.isMiroExclusive
                        ? "bg-fuchsia-500/20 text-fuchsia-200"
                        : "bg-slate-800 text-slate-300"
                    }`}
                  >
                    #{show.showNumber}
                  </span>
                </div>

                <div className="my-1 space-y-1">
                  <div
                    className={`flex items-center gap-1 text-[10px] font-medium ${
                      show.date === "2026-12-24"
                        ? "text-amber-300"
                        : "text-slate-400"
                    }`}
                  >
                    <Clock className="h-2.5 w-2.5 shrink-0" />
                    <span>{show.time}</span>
                  </div>
                  {show.badge && (
                    <div
                      className={`truncate rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        show.isMiroExclusive
                          ? "bg-fuchsia-500/20 text-fuchsia-200"
                          : show.date === "2026-12-24"
                            ? "bg-amber-500/20 text-amber-200"
                            : "bg-cyan-500/15 text-cyan-200"
                      }`}
                    >
                      {show.isMiroExclusive && (
                        <Sparkles className="mr-0.5 inline h-2.5 w-2.5" />
                      )}
                      {show.badge}
                    </div>
                  )}
                </div>

                <div className="flex w-full flex-col gap-1">
                  {summary && summary.holderQty > 0 ? (
                    <span className="inline-flex items-center justify-between rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                      <span>Avail</span>
                      <span>{summary.holderQty} tix</span>
                    </span>
                  ) : null}
                  {summary && summary.lookingQty > 0 ? (
                    <span className="inline-flex items-center justify-between rounded-md bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                      <span>Looking</span>
                      <span>{summary.lookingQty} tix</span>
                    </span>
                  ) : null}
                  {!summary && (
                    <span className="text-[10px] text-slate-500">
                      No posts yet
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Mobile Show Cards Grid */}
      <div className="grid grid-cols-2 gap-2 sm:hidden">
        {CONCERTS.map((show) => {
          const isSelected = selectedDate === show.date;
          const summary = summaryByDate.get(show.date);
          return (
            <button
              key={show.date}
              type="button"
              onClick={() => onSelectDate(isSelected ? "all" : show.date)}
              className={`flex flex-col justify-between rounded-xl border p-2.5 text-left transition ${
                isSelected
                  ? "border-cyan-400 bg-cyan-500/15 ring-2 ring-cyan-400/30"
                  : show.isMiroExclusive
                    ? "border-fuchsia-500/35 bg-fuchsia-950/20"
                    : "border-slate-800 bg-slate-900/70"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white">
                  Dec {show.dayOfMonth} ({show.weekday})
                </span>
                <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-300">
                  #{show.showNumber}
                </span>
              </div>
              <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400">
                <span>{show.time}</span>
                {show.isMiroExclusive && (
                  <span className="text-[10px] font-semibold text-fuchsia-300">
                    MIRO 專場
                  </span>
                )}
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {summary && summary.holderQty > 0 && (
                  <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                    {summary.holderQty} avail
                  </span>
                )}
                {summary && summary.lookingQty > 0 && (
                  <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                    {summary.lookingQty} looking
                  </span>
                )}
                {!summary && (
                  <span className="text-[10px] text-slate-500">0 posts</span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
