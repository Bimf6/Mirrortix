"use client";

import { useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Layers,
  Plus,
  Search,
  Ticket,
  X,
} from "lucide-react";
import { CONCERTS, PRICE_TIERS, SHOW_BY_DATE } from "@/lib/concerts";
import { parseMassTicketInput } from "@/lib/mass-parser";
import type { CreateTicketInput, EntryType, TicketEntry } from "@/lib/types";

interface TicketFormModalProps {
  isOpen: boolean;
  defaultDate: string | null;
  editingEntry: TicketEntry | null;
  onClose: () => void;
  onSaved: (createdOrUpdated: TicketEntry[], mode: "create" | "edit") => void;
}

const MASS_PLACEHOLDER = `13/12 1680 blk 11 row F x 1
15/12 1480 blk 15 row N x 2
16/12 1480 blk 14 row W x2
17/12 1680 blk 16 row D x 1
19/12 1680 blk2 row D x1
23/12 1480 blk14 row X x1`;

export default function TicketFormModal({
  isOpen,
  defaultDate,
  editingEntry,
  onClose,
  onSaved,
}: TicketFormModalProps) {
  const isEditing = Boolean(editingEntry);

  const [inputMode, setInputMode] = useState<"single" | "mass">("single");
  const [entryType, setEntryType] = useState<EntryType>(
    editingEntry?.entryType ?? "holder",
  );
  const [ownerName, setOwnerName] = useState(editingEntry?.ownerName ?? "");
  const [contactInfo, setContactInfo] = useState(
    editingEntry?.contactInfo ?? "",
  );
  const [showDate, setShowDate] = useState(
    editingEntry?.showDate ??
      (defaultDate && SHOW_BY_DATE.has(defaultDate)
        ? defaultDate
        : CONCERTS[0].date),
  );
  const [quantity, setQuantity] = useState(
    String(editingEntry?.quantity ?? 1),
  );
  const [priceTier, setPriceTier] = useState(
    editingEntry?.priceTier ?? "HK$1,680",
  );
  const [section, setSection] = useState(editingEntry?.section ?? "");
  const [rowInfo, setRowInfo] = useState(editingEntry?.rowInfo ?? "");
  const [notes, setNotes] = useState(editingEntry?.notes ?? "");
  const [massText, setMassText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const parsedLines = useMemo(
    () => (inputMode === "mass" ? parseMassTicketInput(massText) : []),
    [inputMode, massText],
  );

  const validParsed = parsedLines.filter((l) => l.valid);
  const invalidParsed = parsedLines.filter((l) => !l.valid);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!ownerName.trim()) {
      setError("Please enter owner / fan name.");
      return;
    }
    if (!contactInfo.trim()) {
      setError("Please enter contact info (e.g. TG / IG / WhatsApp).");
      return;
    }

    setSubmitting(true);
    try {
      if (isEditing && editingEntry) {
        const qtyNum = Number.parseInt(quantity, 10);
        const res = await fetch(`/api/tickets/${editingEntry.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            showDate,
            entryType,
            ownerName: ownerName.trim(),
            contactInfo: contactInfo.trim(),
            quantity: Number.isInteger(qtyNum) ? qtyNum : 1,
            priceTier,
            section: section.trim(),
            rowInfo: rowInfo.trim(),
            notes: notes.trim(),
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          ticket?: TicketEntry;
          error?: string;
        };
        if (!res.ok || !data.ticket) {
          setError(data.error ?? "Could not update entry.");
          return;
        }
        onSaved([data.ticket], "edit");
        onClose();
        return;
      }

      if (inputMode === "single") {
        const qtyNum = Number.parseInt(quantity, 10);
        if (!Number.isInteger(qtyNum) || qtyNum < 1 || qtyNum > 20) {
          setError("Quantity must be between 1 and 20.");
          return;
        }
        const payload: CreateTicketInput = {
          showDate,
          entryType,
          ownerName: ownerName.trim(),
          contactInfo: contactInfo.trim(),
          quantity: qtyNum,
          priceTier,
          section: section.trim(),
          rowInfo: rowInfo.trim(),
          notes: notes.trim(),
        };
        const res = await fetch("/api/tickets", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        const data = (await res.json().catch(() => ({}))) as {
          tickets?: TicketEntry[];
          error?: string;
        };
        if (!res.ok || !data.tickets) {
          setError(data.error ?? "Failed to save entry.");
          return;
        }
        onSaved(data.tickets, "create");
        onClose();
        return;
      }

      if (parsedLines.length === 0) {
        setError("Paste at least one ticket line.");
        return;
      }
      if (invalidParsed.length > 0) {
        setError(
          `Please fix ${invalidParsed.length} invalid line(s) before submitting.`,
        );
        return;
      }

      const items: CreateTicketInput[] = validParsed.map((line) => ({
        showDate: line.showDate,
        entryType,
        ownerName: ownerName.trim(),
        contactInfo: contactInfo.trim(),
        quantity: line.quantity,
        priceTier: line.priceTier,
        section: line.section,
        rowInfo: line.rowInfo,
        notes: [line.extraNotes, notes.trim()].filter(Boolean).join(" · "),
      }));

      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        tickets?: TicketEntry[];
        error?: string;
      };
      if (!res.ok || !data.tickets) {
        setError(data.error ?? "Failed to save entries.");
        return;
      }
      onSaved(data.tickets, "create");
      onClose();
    } catch {
      setError("Network error while saving.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={isEditing ? "Edit Ticket Entry" : "Add Ticket Entry"}
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-800 bg-slate-950 shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-800/90 bg-slate-950/95 px-5 py-4 backdrop-blur">
          <div>
            <h2 className="text-base font-semibold text-white sm:text-lg">
              {isEditing ? "Edit Ticket Entry" : "Post Tickets / Request"}
            </h2>
            <p className="text-xs text-slate-400">
              Share available tickets or post dates you are looking for
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          {!isEditing && (
            <div className="grid grid-cols-2 gap-2 rounded-xl border border-slate-800 bg-slate-900/70 p-1">
              <button
                type="button"
                onClick={() => {
                  setInputMode("single");
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                  inputMode === "single"
                    ? "bg-slate-800 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Plus className="h-4 w-4" />
                Single Input
              </button>
              <button
                type="button"
                onClick={() => {
                  setInputMode("mass");
                  setError(null);
                }}
                className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                  inputMode === "mass"
                    ? "bg-slate-800 text-white shadow-sm"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                <Layers className="h-4 w-4" />
                Mass Input (Paste)
              </button>
            </div>
          )}

          <div>
            <span className="mb-2 block text-xs font-medium tracking-wide text-slate-400 uppercase">
              Role
            </span>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setEntryType("holder")}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                  entryType === "holder"
                    ? "border-cyan-400/70 bg-cyan-500/15 text-cyan-200"
                    : "border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                <Ticket className="h-4 w-4" />
                Tix Holder (Have Tix)
              </button>
              <button
                type="button"
                onClick={() => setEntryType("looking")}
                className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-medium transition ${
                  entryType === "looking"
                    ? "border-amber-400/70 bg-amber-500/15 text-amber-200"
                    : "border-slate-800 bg-slate-900/50 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                <Search className="h-4 w-4" />
                Looking for Tix
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="owner-name"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Owner / Fan Name *
              </label>
              <input
                id="owner-name"
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="e.g. Anson / Mandy"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400"
              />
            </div>
            <div>
              <label
                htmlFor="contact-info"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Contact (TG / IG / WhatsApp) *
              </label>
              <input
                id="contact-info"
                type="text"
                required
                value={contactInfo}
                onChange={(e) => setContactInfo(e.target.value)}
                placeholder="e.g. TG @miro_fan / IG @handle"
                className="w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          {inputMode === "single" || isEditing ? (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="show-date"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Concert Date *
                  </label>
                  <select
                    id="show-date"
                    value={showDate}
                    onChange={(e) => setShowDate(e.target.value)}
                    className="w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                  >
                    {CONCERTS.map((show) => (
                      <option key={show.date} value={show.date}>
                        Dec {show.dayOfMonth} ({show.weekday}) · Show #
                        {show.showNumber} · {show.time}
                        {show.isMiroExclusive ? " [MIRO Exclusive]" : ""}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="quantity"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Number of Tix *
                  </label>
                  <input
                    id="quantity"
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="price-tier"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Price Tier
                  </label>
                  <select
                    id="price-tier"
                    value={priceTier}
                    onChange={(e) => setPriceTier(e.target.value)}
                    className="w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-cyan-400"
                  >
                    <option value="">Unspecified</option>
                    {PRICE_TIERS.map((tier) => (
                      <option key={tier} value={tier}>
                        {tier}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="section"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Block / Section
                  </label>
                  <input
                    id="section"
                    type="text"
                    value={section}
                    onChange={(e) => setSection(e.target.value)}
                    placeholder={
                      entryType === "holder" ? "e.g. Blk 11" : "e.g. Any / Blk 2"
                    }
                    className="w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                  />
                </div>

                <div>
                  <label
                    htmlFor="row-info"
                    className="mb-1.5 block text-xs font-medium text-slate-300"
                  >
                    Row / Seats
                  </label>
                  <input
                    id="row-info"
                    type="text"
                    value={rowInfo}
                    onChange={(e) => setRowInfo(e.target.value)}
                    placeholder={
                      entryType === "holder"
                        ? "e.g. Row F / Seats 12-13"
                        : "e.g. Row A-G / Consecutive"
                    }
                    className="w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400"
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="mass-input"
                  className="text-xs font-medium text-slate-300"
                >
                  Paste Ticket Lines (one per line) *
                </label>
                <span className="text-[11px] text-slate-400">
                  Format: DD/12 price blk row x qty
                </span>
              </div>
              <textarea
                id="mass-input"
                rows={6}
                value={massText}
                onChange={(e) => setMassText(e.target.value)}
                placeholder={MASS_PLACEHOLDER}
                className="w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2.5 font-mono text-xs leading-relaxed text-white placeholder-slate-500 outline-none focus:border-cyan-400 sm:text-sm"
              />

              {parsedLines.length > 0 && (
                <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-300">
                      Parsed Preview ({validParsed.length} valid
                      {invalidParsed.length > 0
                        ? `, ${invalidParsed.length} error`
                        : ""}
                      )
                    </span>
                  </div>
                  <div className="max-h-48 space-y-1.5 overflow-y-auto pr-1">
                    {parsedLines.map((item) => {
                      const show = item.showDate
                        ? SHOW_BY_DATE.get(item.showDate)
                        : undefined;
                      return (
                        <div
                          key={`${item.lineNumber}-${item.raw}`}
                          className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                            item.valid
                              ? "border-emerald-500/25 bg-emerald-500/5 text-slate-200"
                              : "border-rose-500/40 bg-rose-500/10 text-rose-200"
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            {item.valid ? (
                              <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
                            ) : (
                              <AlertCircle className="h-3.5 w-3.5 shrink-0 text-rose-400" />
                            )}
                            {item.valid && show ? (
                              <span className="flex flex-wrap items-center gap-1.5">
                                <span className="font-semibold text-white">
                                  Dec {show.dayOfMonth} ({show.weekday})
                                </span>
                                {item.priceTier && (
                                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px] text-cyan-300">
                                    {item.priceTier}
                                  </span>
                                )}
                                {item.section && (
                                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px]">
                                    {item.section}
                                  </span>
                                )}
                                {item.rowInfo && (
                                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[11px]">
                                    {item.rowInfo}
                                  </span>
                                )}
                                {item.extraNotes && (
                                  <span className="text-[11px] text-slate-400">
                                    {item.extraNotes}
                                  </span>
                                )}
                              </span>
                            ) : (
                              <span>
                                Line {item.lineNumber}: {item.error} (
                                <code className="text-[11px] opacity-80">
                                  {item.raw}
                                </code>
                                )
                              </span>
                            )}
                          </div>
                          {item.valid && (
                            <span className="font-semibold text-cyan-300">
                              x{item.quantity}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="notes"
              className="mb-1.5 block text-xs font-medium text-slate-300"
            >
              Notes {inputMode === "mass" && !isEditing ? "(applied to all lines)" : "(optional)"}
            </label>
            <input
              id="notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Face value, willing to trade for Dec 26, consecutive seats..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-900/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-400"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-200"
            >
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 border-t border-slate-800/80 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={
                submitting ||
                (!isEditing &&
                  inputMode === "mass" &&
                  (validParsed.length === 0 || invalidParsed.length > 0))
              }
              className="rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-5 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:from-cyan-300 hover:to-sky-400 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting
                ? "Saving..."
                : isEditing
                  ? "Save Changes"
                  : inputMode === "mass"
                    ? `Post ${validParsed.length || 0} ${validParsed.length === 1 ? "Entry" : "Entries"}`
                    : "Post Entry"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
