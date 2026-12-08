export type EntryType = "holder" | "looking";
export type EntryStatus = "open" | "matched";

export interface TicketEntry {
  id: number;
  showDate: string;
  entryType: EntryType;
  ownerName: string;
  contactInfo: string;
  quantity: number;
  priceTier: string;
  section: string;
  rowInfo: string;
  notes: string;
  status: EntryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTicketInput {
  showDate: string;
  entryType: EntryType;
  ownerName: string;
  contactInfo: string;
  quantity: number;
  priceTier?: string;
  section?: string;
  rowInfo?: string;
  notes?: string;
}

export interface ConcertShow {
  date: string;
  dayOfMonth: number;
  weekday: string;
  showNumber: number;
  time: string;
  isMiroExclusive: boolean;
  badge?: string;
  note?: string;
}
