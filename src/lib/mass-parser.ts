import { REST_DAYS, SHOW_BY_DATE } from "./concerts";

export interface ParsedMassLine {
  lineNumber: number;
  raw: string;
  valid: boolean;
  error?: string;
  showDate: string;
  priceTier: string;
  section: string;
  rowInfo: string;
  quantity: number;
  extraNotes: string;
}

const VALID_PRICE_TIERS = new Map<string, string>([
  ["1680", "HK$1,680"],
  ["1,680", "HK$1,680"],
  ["1480", "HK$1,480"],
  ["1,480", "HK$1,480"],
  ["1080", "HK$1,080"],
  ["1,080", "HK$1,080"],
  ["780", "HK$780"],
]);

function extractShowDate(line: string): {
  date: string | null;
  rest: string;
  error?: string;
} {
  let working = line;
  let dayNum: number | null = null;

  const isoMatch = working.match(/\b2026-12-(\d{1,2})\b/);
  if (isoMatch) {
    dayNum = Number.parseInt(isoMatch[1], 10);
    working = working.replace(isoMatch[0], " ");
  }

  if (dayNum === null) {
    const slashDmMatch = working.match(/\b(\d{1,2})\/12(?:\/2026)?\b/);
    if (slashDmMatch) {
      dayNum = Number.parseInt(slashDmMatch[1], 10);
      working = working.replace(slashDmMatch[0], " ");
    }
  }

  if (dayNum === null) {
    const slashMdMatch = working.match(/\b12\/(\d{1,2})\b/);
    if (slashMdMatch) {
      dayNum = Number.parseInt(slashMdMatch[1], 10);
      working = working.replace(slashMdMatch[0], " ");
    }
  }

  if (dayNum === null) {
    const zhMatch = working.match(/12月(\d{1,2})日?/);
    if (zhMatch) {
      dayNum = Number.parseInt(zhMatch[1], 10);
      working = working.replace(zhMatch[0], " ");
    }
  }

  if (dayNum === null) {
    const enMatch = working.match(
      /\b(?:dec(?:ember)?\s*(\d{1,2})|(\d{1,2})\s*dec(?:ember)?)\b/i,
    );
    if (enMatch) {
      dayNum = Number.parseInt(enMatch[1] ?? enMatch[2], 10);
      working = working.replace(enMatch[0], " ");
    }
  }

  if (dayNum === null || Number.isNaN(dayNum) || dayNum < 1 || dayNum > 31) {
    return {
      date: null,
      rest: working,
      error: "Missing or invalid Dec date (use e.g. 13/12)",
    };
  }

  const formatted = `2026-12-${String(dayNum).padStart(2, "0")}`;
  if (REST_DAYS.has(formatted)) {
    return {
      date: formatted,
      rest: working,
      error: `Dec ${dayNum} is a rest day (no concert)`,
    };
  }
  if (!SHOW_BY_DATE.has(formatted)) {
    return {
      date: formatted,
      rest: working,
      error: `No concert on Dec ${dayNum}`,
    };
  }

  return { date: formatted, rest: working };
}

export function parseMassTicketInput(text: string): ParsedMassLine[] {
  const lines = text.split(/\r?\n/);
  const results: ParsedMassLine[] = [];

  lines.forEach((rawLine, index) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    const lineNumber = index + 1;
    const { date, rest: afterDate, error: dateError } = extractShowDate(trimmed);
    let working = afterDate;

    let quantity = 1;
    const qtyPattern = /(?:^|\s)[x×*]\s*(\d{1,2})(?=\s|$)/i;
    const qtyMatch = working.match(qtyPattern);
    if (qtyMatch) {
      const parsedQty = Number.parseInt(qtyMatch[1], 10);
      if (parsedQty > 0 && parsedQty <= 20) {
        quantity = parsedQty;
      }
      working = working.replace(qtyMatch[0], " ");
    } else {
      const zhQtyMatch = working.match(/\b(\d{1,2})\s*(?:張|連|tix)\b/i);
      if (zhQtyMatch) {
        const parsedQty = Number.parseInt(zhQtyMatch[1], 10);
        if (parsedQty > 0 && parsedQty <= 20) {
          quantity = parsedQty;
        }
        working = working.replace(zhQtyMatch[0], " ");
      }
    }

    let priceTier = "";
    const isWheelchair = /wheelchair|輪椅/i.test(working);
    const priceMatch = working.match(
      /(?:hk\$|\$)?\s*\b(1,?680|1,?480|1,?080|780)\b/i,
    );
    if (priceMatch) {
      priceTier = VALID_PRICE_TIERS.get(priceMatch[1]) ?? "";
      working = working.replace(priceMatch[0], " ");
    }
    if (isWheelchair) {
      priceTier = "Wheelchair HK$1,080";
      working = working.replace(/wheelchair|輪椅/gi, " ");
    }

    let section = "";
    const blkMatch = working.match(
      /\b(?:blk|block|sec|section|zone|區)\s*([a-z0-9-]+)\b/i,
    );
    if (blkMatch) {
      section = `Blk ${blkMatch[1].toUpperCase()}`;
      working = working.replace(blkMatch[0], " ");
    } else if (/\bstanding\b|企位/i.test(working)) {
      section = "Standing";
      working = working.replace(/\bstanding\b|企位/gi, " ");
    }

    let rowInfo = "";
    const rowMatch = working.match(/\b(?:row|行)\s*([a-z0-9]+)\b/i);
    if (rowMatch) {
      rowInfo = `Row ${rowMatch[1].toUpperCase()}`;
      working = working.replace(rowMatch[0], " ");
    }

    const extraNotes = working.replace(/\s+/g, " ").trim();

    if (dateError || !date) {
      results.push({
        lineNumber,
        raw: trimmed,
        valid: false,
        error: dateError ?? "Invalid date",
        showDate: date ?? "",
        priceTier,
        section,
        rowInfo,
        quantity,
        extraNotes,
      });
      return;
    }

    results.push({
      lineNumber,
      raw: trimmed,
      valid: true,
      showDate: date,
      priceTier,
      section,
      rowInfo,
      quantity,
      extraNotes,
    });
  });

  return results;
}
