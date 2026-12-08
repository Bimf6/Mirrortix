import { isValidConcertDate } from "./concerts";
import { sql, withTransaction } from "./db";
import type {
  CreateTicketInput,
  EntryStatus,
  EntryType,
  TicketEntry,
} from "./types";

interface TicketRow {
  id: number;
  show_date: string;
  entry_type: EntryType;
  owner_name: string;
  contact_info: string;
  quantity: number;
  price_tier: string;
  section: string;
  row_info: string;
  notes: string;
  status: EntryStatus;
  created_at: string | Date;
  updated_at: string | Date;
}

function mapRow(row: TicketRow): TicketEntry {
  return {
    id: Number(row.id),
    showDate: row.show_date,
    entryType: row.entry_type,
    ownerName: row.owner_name,
    contactInfo: row.contact_info,
    quantity: Number(row.quantity),
    priceTier: row.price_tier,
    section: row.section,
    rowInfo: row.row_info,
    notes: row.notes,
    status: row.status,
    createdAt:
      row.created_at instanceof Date
        ? row.created_at.toISOString()
        : String(row.created_at),
    updatedAt:
      row.updated_at instanceof Date
        ? row.updated_at.toISOString()
        : String(row.updated_at),
  };
}

export function validateCreateInput(
  raw: unknown,
): { ok: true; data: CreateTicketInput } | { ok: false; error: string } {
  if (!raw || typeof raw !== "object") {
    return { ok: false, error: "Invalid entry payload" };
  }
  const obj = raw as Record<string, unknown>;
  const showDate = typeof obj.showDate === "string" ? obj.showDate.trim() : "";
  if (!isValidConcertDate(showDate)) {
    return { ok: false, error: `Invalid concert date: ${showDate || "empty"}` };
  }

  const entryType = obj.entryType;
  if (entryType !== "holder" && entryType !== "looking") {
    return { ok: false, error: "Entry type must be holder or looking" };
  }

  const ownerName =
    typeof obj.ownerName === "string" ? obj.ownerName.trim().slice(0, 80) : "";
  if (!ownerName) {
    return { ok: false, error: "Owner / fan name is required" };
  }

  const contactInfo =
    typeof obj.contactInfo === "string"
      ? obj.contactInfo.trim().slice(0, 120)
      : "";
  if (!contactInfo) {
    return { ok: false, error: "Contact info is required" };
  }

  const quantityNum = Number(obj.quantity);
  if (!Number.isInteger(quantityNum) || quantityNum < 1 || quantityNum > 20) {
    return { ok: false, error: "Quantity must be an integer between 1 and 20" };
  }

  const priceTier =
    typeof obj.priceTier === "string" ? obj.priceTier.trim().slice(0, 40) : "";
  const section =
    typeof obj.section === "string" ? obj.section.trim().slice(0, 60) : "";
  const rowInfo =
    typeof obj.rowInfo === "string" ? obj.rowInfo.trim().slice(0, 60) : "";
  const notes =
    typeof obj.notes === "string" ? obj.notes.trim().slice(0, 300) : "";

  return {
    ok: true,
    data: {
      showDate,
      entryType,
      ownerName,
      contactInfo,
      quantity: quantityNum,
      priceTier,
      section,
      rowInfo,
      notes,
    },
  };
}

export async function listTickets(): Promise<TicketEntry[]> {
  const rows = await sql<TicketRow>(
    `select id, show_date, entry_type, owner_name, contact_info, quantity,
            price_tier, section, row_info, notes, status, created_at, updated_at
     from ticket_entries
     order by show_date asc,
              case when status = 'open' then 0 else 1 end asc,
              created_at desc`,
  );
  return rows.map(mapRow);
}

export async function createTicketsBatch(
  items: CreateTicketInput[],
): Promise<TicketEntry[]> {
  return withTransaction(async (query) => {
    const inserted: TicketEntry[] = [];
    for (const item of items) {
      const rows = await query<TicketRow>(
        `insert into ticket_entries
           (show_date, entry_type, owner_name, contact_info, quantity, price_tier, section, row_info, notes)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         returning id, show_date, entry_type, owner_name, contact_info, quantity,
                   price_tier, section, row_info, notes, status, created_at, updated_at`,
        [
          item.showDate,
          item.entryType,
          item.ownerName,
          item.contactInfo,
          item.quantity,
          item.priceTier ?? "",
          item.section ?? "",
          item.rowInfo ?? "",
          item.notes ?? "",
        ],
      );
      if (rows[0]) {
        inserted.push(mapRow(rows[0]));
      }
    }
    return inserted;
  });
}

export async function updateTicket(
  id: number,
  patch: {
    status?: EntryStatus;
    showDate?: string;
    entryType?: EntryType;
    ownerName?: string;
    contactInfo?: string;
    quantity?: number;
    priceTier?: string;
    section?: string;
    rowInfo?: string;
    notes?: string;
  },
): Promise<TicketEntry | null> {
  const existing = await sql<TicketRow>(
    `select id, show_date, entry_type, owner_name, contact_info, quantity,
            price_tier, section, row_info, notes, status, created_at, updated_at
     from ticket_entries where id = $1`,
    [id],
  );
  const current = existing[0];
  if (!current) return null;

  const nextStatus =
    patch.status === "open" || patch.status === "matched"
      ? patch.status
      : current.status;
  const nextShowDate =
    patch.showDate && isValidConcertDate(patch.showDate.trim())
      ? patch.showDate.trim()
      : current.show_date;
  const nextEntryType =
    patch.entryType === "holder" || patch.entryType === "looking"
      ? patch.entryType
      : current.entry_type;
  const nextOwner =
    typeof patch.ownerName === "string" && patch.ownerName.trim()
      ? patch.ownerName.trim().slice(0, 80)
      : current.owner_name;
  const nextContact =
    typeof patch.contactInfo === "string" && patch.contactInfo.trim()
      ? patch.contactInfo.trim().slice(0, 120)
      : current.contact_info;
  const nextQuantity =
    typeof patch.quantity === "number" &&
    Number.isInteger(patch.quantity) &&
    patch.quantity >= 1 &&
    patch.quantity <= 20
      ? patch.quantity
      : current.quantity;
  const nextPriceTier =
    typeof patch.priceTier === "string"
      ? patch.priceTier.trim().slice(0, 40)
      : current.price_tier;
  const nextSection =
    typeof patch.section === "string"
      ? patch.section.trim().slice(0, 60)
      : current.section;
  const nextRowInfo =
    typeof patch.rowInfo === "string"
      ? patch.rowInfo.trim().slice(0, 60)
      : current.row_info;
  const nextNotes =
    typeof patch.notes === "string"
      ? patch.notes.trim().slice(0, 300)
      : current.notes;

  const updated = await sql<TicketRow>(
    `update ticket_entries
     set show_date = $1,
         entry_type = $2,
         owner_name = $3,
         contact_info = $4,
         quantity = $5,
         price_tier = $6,
         section = $7,
         row_info = $8,
         notes = $9,
         status = $10,
         updated_at = now()
     where id = $11
     returning id, show_date, entry_type, owner_name, contact_info, quantity,
               price_tier, section, row_info, notes, status, created_at, updated_at`,
    [
      nextShowDate,
      nextEntryType,
      nextOwner,
      nextContact,
      nextQuantity,
      nextPriceTier,
      nextSection,
      nextRowInfo,
      nextNotes,
      nextStatus,
      id,
    ],
  );
  return updated[0] ? mapRow(updated[0]) : null;
}

export async function deleteTicket(id: number): Promise<boolean> {
  const rows = await sql<{ id: number }>(
    "delete from ticket_entries where id = $1 returning id",
    [id],
  );
  return rows.length > 0;
}
