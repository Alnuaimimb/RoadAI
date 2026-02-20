import type { DailyAggregate } from "@/types/analytics";

function generateDay(daysAgo: number): DailyAggregate {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  const dateStr = date.toISOString().split("T")[0];
  const base = Math.floor(Math.random() * 20) + 10;

  return {
    date: dateStr,
    total: base,
    byType: {
      speeding: Math.floor(base * 0.3),
      red_light: Math.floor(base * 0.2),
      illegal_parking: Math.floor(base * 0.15),
      wrong_way: Math.floor(base * 0.05),
      no_seatbelt: Math.floor(base * 0.1),
      phone_usage: Math.floor(base * 0.1),
      illegal_turn: Math.floor(base * 0.05),
      tint_violation: Math.floor(base * 0.05),
    },
    byStatus: {
      pending: Math.floor(base * 0.4),
      verified: Math.floor(base * 0.45),
      rejected: Math.floor(base * 0.15),
    },
    byCamera: {
      cam001: Math.floor(base * 0.3),
      cam002: Math.floor(base * 0.25),
      cam003: Math.floor(base * 0.2),
      cam004: Math.floor(base * 0.15),
      cam005: Math.floor(base * 0.1),
    },
    byHour: Array.from({ length: 24 }, (_, i) => {
      if (i >= 7 && i <= 9) return Math.floor(Math.random() * 5) + 3;
      if (i >= 16 && i <= 19) return Math.floor(Math.random() * 5) + 3;
      if (i >= 22 || i <= 5) return Math.floor(Math.random() * 2);
      return Math.floor(Math.random() * 3) + 1;
    }),
  };
}

export const mockDailyAggregates: DailyAggregate[] = Array.from(
  { length: 30 },
  (_, i) => generateDay(29 - i)
);
