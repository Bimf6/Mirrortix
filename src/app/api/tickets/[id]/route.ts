import { NextResponse } from "next/server";
import {
  isRequestAuthenticated,
  verifySameOriginRequest,
} from "@/lib/auth";
import { deleteTicket, updateTicket } from "@/lib/tickets";
import type { EntryStatus, EntryType } from "@/lib/types";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isRequestAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  const { id: rawId } = await context.params;
  const id = Number.parseInt(rawId, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid ticket ID" }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const updated = await updateTicket(id, {
    status:
      body.status === "open" || body.status === "matched"
        ? (body.status as EntryStatus)
        : undefined,
    showDate: typeof body.showDate === "string" ? body.showDate : undefined,
    entryType:
      body.entryType === "holder" || body.entryType === "looking"
        ? (body.entryType as EntryType)
        : undefined,
    ownerName: typeof body.ownerName === "string" ? body.ownerName : undefined,
    contactInfo:
      typeof body.contactInfo === "string" ? body.contactInfo : undefined,
    quantity:
      typeof body.quantity === "number" ? body.quantity : undefined,
    priceTier: typeof body.priceTier === "string" ? body.priceTier : undefined,
    section: typeof body.section === "string" ? body.section : undefined,
    rowInfo: typeof body.rowInfo === "string" ? body.rowInfo : undefined,
    notes: typeof body.notes === "string" ? body.notes : undefined,
  });

  if (!updated) {
    return NextResponse.json({ error: "Ticket entry not found" }, { status: 404 });
  }
  return NextResponse.json({ ticket: updated });
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isRequestAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  const { id: rawId } = await context.params;
  const id = Number.parseInt(rawId, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: "Invalid ticket ID" }, { status: 400 });
  }

  const deleted = await deleteTicket(id);
  if (!deleted) {
    return NextResponse.json({ error: "Ticket entry not found" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
