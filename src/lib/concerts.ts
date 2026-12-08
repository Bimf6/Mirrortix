import type { ConcertShow } from "./types";

export const CONCERT_TITLE = 'MIRROR "12 AS 1" LIVE 2026';
export const CONCERT_PRESENTER = "FWD 富衛保險 呈獻";
export const CONCERT_VENUE = "AsiaWorld-Arena (Hall 1) · 亞洲國際博覽館";

export const PRICE_TIERS = [
  "HK$1,680",
  "HK$1,480",
  "HK$1,080",
  "HK$780",
  "Wheelchair HK$1,080",
  "Any Tier",
] as const;

export const CONCERTS: ConcertShow[] = [
  {
    date: "2026-12-11",
    dayOfMonth: 11,
    weekday: "Fri",
    showNumber: 1,
    time: "8:15 PM",
    isMiroExclusive: false,
    badge: "Opening Night",
    note: "頭場首演",
  },
  {
    date: "2026-12-12",
    dayOfMonth: 12,
    weekday: "Sat",
    showNumber: 2,
    time: "8:15 PM",
    isMiroExclusive: false,
  },
  {
    date: "2026-12-13",
    dayOfMonth: 13,
    weekday: "Sun",
    showNumber: 3,
    time: "8:15 PM",
    isMiroExclusive: false,
  },
  {
    date: "2026-12-15",
    dayOfMonth: 15,
    weekday: "Tue",
    showNumber: 4,
    time: "8:15 PM",
    isMiroExclusive: false,
  },
  {
    date: "2026-12-16",
    dayOfMonth: 16,
    weekday: "Wed",
    showNumber: 5,
    time: "8:15 PM",
    isMiroExclusive: false,
  },
  {
    date: "2026-12-17",
    dayOfMonth: 17,
    weekday: "Thu",
    showNumber: 6,
    time: "8:15 PM",
    isMiroExclusive: false,
  },
  {
    date: "2026-12-18",
    dayOfMonth: 18,
    weekday: "Fri",
    showNumber: 7,
    time: "8:15 PM",
    isMiroExclusive: true,
    badge: "MIRO Exclusive",
    note: "MIRO 專場 (不設公售)",
  },
  {
    date: "2026-12-19",
    dayOfMonth: 19,
    weekday: "Sat",
    showNumber: 8,
    time: "8:15 PM",
    isMiroExclusive: false,
  },
  {
    date: "2026-12-20",
    dayOfMonth: 20,
    weekday: "Sun",
    showNumber: 9,
    time: "8:15 PM",
    isMiroExclusive: false,
  },
  {
    date: "2026-12-21",
    dayOfMonth: 21,
    weekday: "Mon",
    showNumber: 10,
    time: "8:15 PM",
    isMiroExclusive: false,
    badge: "Added Show",
    note: "冬至前夕加場",
  },
  {
    date: "2026-12-23",
    dayOfMonth: 23,
    weekday: "Wed",
    showNumber: 11,
    time: "8:15 PM",
    isMiroExclusive: true,
    badge: "MIRO Exclusive",
    note: "MIRO 專場 (不設公售)",
  },
  {
    date: "2026-12-24",
    dayOfMonth: 24,
    weekday: "Thu",
    showNumber: 12,
    time: "9:30 PM",
    isMiroExclusive: false,
    badge: "Christmas Eve 9:30 PM",
    note: "平安夜特別場",
  },
  {
    date: "2026-12-25",
    dayOfMonth: 25,
    weekday: "Fri",
    showNumber: 13,
    time: "8:15 PM",
    isMiroExclusive: false,
    badge: "Christmas Day",
    note: "聖誕節加場",
  },
  {
    date: "2026-12-26",
    dayOfMonth: 26,
    weekday: "Sat",
    showNumber: 14,
    time: "8:15 PM",
    isMiroExclusive: false,
    badge: "Finale",
    note: "Boxing Day 終極尾場",
  },
];

export const REST_DAYS = new Set(["2026-12-14", "2026-12-22"]);

export const SHOW_BY_DATE = new Map<string, ConcertShow>(
  CONCERTS.map((show) => [show.date, show]),
);

export function isValidConcertDate(date: string): boolean {
  return SHOW_BY_DATE.has(date);
}

export function formatShowShort(date: string): string {
  const show = SHOW_BY_DATE.get(date);
  if (!show) return date;
  return `Dec ${show.dayOfMonth} (${show.weekday}) · #${show.showNumber}`;
}
