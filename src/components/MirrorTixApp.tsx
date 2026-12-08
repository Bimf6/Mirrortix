"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Lock,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Ticket,
} from "lucide-react";
import { CONCERT_PRESENTER, CONCERT_TITLE, CONCERT_VENUE } from "@/lib/concerts";
import type { TicketEntry } from "@/lib/types";
import CalendarBoard from "./CalendarBoard";
import TicketFormModal from "./TicketFormModal";
import TicketList from "./TicketList";

interface MirrorTixAppProps {
  initialTickets: TicketEntry[];
}

export default function MirrorTixApp({ initialTickets }: MirrorTixAppProps) {
  const router = useRouter();
  const [tickets, setTickets] = useState<TicketEntry[]>(initialTickets);
  const [selectedDate, setSelectedDate] = useState<string>("all");
  const [modalOpen, setModalOpen] = useState(false);
  const [modalDefaultDate, setModalDefaultDate] = useState<string | null>(null);
  const [editingEntry, setEditingEntry] = useState<TicketEntry | null>(null);

  const stats = useMemo(() => {
    let availableTix = 0;
    let lookingTix = 0;
    let openHolderListings = 0;
    let openLookingListings = 0;

    for (const t of tickets) {
      if (t.status !== "open") continue;
      if (t.entryType === "holder") {
        availableTix += t.quantity;
        openHolderListings += 1;
      } else {
        lookingTix += t.quantity;
        openLookingListings += 1;
      }
    }
    return {
      availableTix,
      lookingTix,
      openHolderListings,
      openLookingListings,
    };
  }, [tickets]);

  async function refreshTickets() {
    const res = await fetch("/api/tickets");
    if (res.status === 401) {
      router.refresh();
      return;
    }
    if (res.ok) {
      const data = (await res.json()) as { tickets: TicketEntry[] };
      setTickets(data.tickets);
    }
  }

  async function handleToggleStatus(entry: TicketEntry) {
    const nextStatus = entry.status === "open" ? "matched" : "open";
    const res = await fetch(`/api/tickets/${entry.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    if (res.ok) {
      const data = (await res.json()) as { ticket: TicketEntry };
      setTickets((prev) =>
        prev.map((item) => (item.id === entry.id ? data.ticket : item)),
      );
    } else if (res.status === 401) {
      router.refresh();
    }
  }

  async function handleDelete(id: number) {
    const res = await fetch(`/api/tickets/${id}`, { method: "DELETE" });
    if (res.ok) {
      setTickets((prev) => prev.filter((item) => item.id !== id));
    } else if (res.status === 401) {
      router.refresh();
    }
  }

  async function handleLockSite() {
    await fetch("/api/auth", { method: "DELETE" });
    router.refresh();
  }

  return (
    <div className="relative min-h-screen overflow-x-hidden pb-14">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(34,211,238,0.12),_transparent_50%),radial-gradient(ellipse_at_bottom_left,_rgba(192,38,211,0.08),_transparent_45%)]" />

      <div className="relative mx-auto max-w-6xl space-y-6 px-4 pt-6 sm:px-6">
        <header className="flex flex-col gap-4 rounded-2xl border border-slate-800/90 bg-slate-950/80 p-5 shadow-xl backdrop-blur-xl sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-widest text-cyan-300 uppercase">
              <Sparkles className="h-3.5 w-3.5" />
              {CONCERT_PRESENTER}
            </p>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-white sm:text-2xl">
              {CONCERT_TITLE}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-cyan-400" />
                {CONCERT_VENUE}
              </span>
              <span>·</span>
              <span>Dec 11–13, 15–21, 23–26, 2026</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setEditingEntry(null);
                setModalDefaultDate(
                  selectedDate !== "all" ? selectedDate : null,
                );
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-sky-500 px-4 py-2.5 text-sm font-semibold text-slate-950 shadow-lg shadow-cyan-500/20 transition hover:from-cyan-300 hover:to-sky-400"
            >
              <Plus className="h-4 w-4" />
              Enter Tickets (Single / Mass)
            </button>

            <button
              type="button"
              onClick={handleLockSite}
              title="Lock site"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-900 px-3 py-2.5 text-xs font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
            >
              <Lock className="h-3.5 w-3.5" />
              Lock
            </button>
          </div>
        </header>

        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-emerald-500/25 bg-slate-950/75 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-300">
              <Ticket className="h-3.5 w-3.5" />
              Tix Available
            </div>
            <p className="mt-1 text-2xl font-bold text-white">
              {stats.availableTix}
            </p>
            <p className="text-[11px] text-slate-400">
              {stats.openHolderListings} holder posts
            </p>
          </div>

          <div className="rounded-xl border border-amber-500/25 bg-slate-950/75 p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-amber-300">
              <Search className="h-3.5 w-3.5" />
              Tix Requested
            </div>
            <p className="mt-1 text-2xl font-bold text-white">
              {stats.lookingTix}
            </p>
            <p className="text-[11px] text-slate-400">
              {stats.openLookingListings} looking posts
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5">
            <p className="text-xs font-medium text-slate-400">Total Shows</p>
            <p className="mt-1 text-2xl font-bold text-white">14</p>
            <p className="text-[11px] text-slate-400">
              12 public + 2 MIRO 專場
            </p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/75 p-3.5">
            <p className="text-xs font-medium text-slate-400">Price Tiers</p>
            <p className="mt-1 text-sm font-bold text-cyan-200 sm:text-base">
              $1,680 / $1,480
            </p>
            <p className="text-[11px] text-slate-400">$1,080 / $780 (HKD)</p>
          </div>
        </section>

        <CalendarBoard
          tickets={tickets}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
        />

        <TicketList
          tickets={tickets}
          selectedDate={selectedDate}
          onAddForDate={(date) => {
            setEditingEntry(null);
            setModalDefaultDate(date);
            setModalOpen(true);
          }}
          onEdit={(entry) => {
            setEditingEntry(entry);
            setModalDefaultDate(entry.showDate);
            setModalOpen(true);
          }}
          onToggleStatus={handleToggleStatus}
          onDelete={handleDelete}
        />
      </div>

      {modalOpen && (
        <TicketFormModal
          key={editingEntry ? `edit-${editingEntry.id}` : `new-${modalDefaultDate ?? "all"}`}
          isOpen={modalOpen}
          defaultDate={modalDefaultDate}
          editingEntry={editingEntry}
          onClose={() => {
            setModalOpen(false);
            setEditingEntry(null);
          }}
          onSaved={() => {
            void refreshTickets();
          }}
        />
      )}
    </div>
  );
}
