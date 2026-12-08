import { NextResponse } from "next/server";
import {
  isRequestAuthenticated,
  verifySameOriginRequest,
} from "@/lib/auth";
import {
  createTicketsBatch,
  listTickets,
  validateCreateInput,
} from "@/lib/tickets";
import type { CreateTicketInput } from "@/lib/types";

export async function GET() {
  if (!(await isRequestAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const tickets = await listTickets();
  return NextResponse.json({ tickets });
}

export async function POST(request: Request) {
  if (!(await isRequestAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!verifySameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden origin" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const rawItems: unknown[] =
    body &&
    typeof body === "object" &&
    Array.isArray((body as { items?: unknown[] }).items)
      ? (body as { items: unknown[] }).items
      : [body];

  if (rawItems.length === 0) {
    return NextResponse.json(
      { error: "At least one ticket entry is required" },
      { status: 400 },
    );
  }
  if (rawItems.length > 50) {
    return NextResponse.json(
      { error: "Maximum 50 entries per submission" },
      { status: 400 },
    );
  }

  const validated: CreateTicketInput[] = [];
  for (let i = 0; i < rawItems.length; i++) {
    const check = validateCreateInput(rawItems[i]);
    if (!check.ok) {
      return NextResponse.json(
        {
          error:
            rawItems.length > 1
              ? `Line ${i + 1}: ${check.error}`
              : check.error,
        },
        { status: 400 },
      );
    }
    validated.push(check.data);
  }

  const created = await createTicketsBatch(validated);
  return NextResponse.json({ tickets: created }, { status: 201 });
}
