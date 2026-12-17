import { HDate, months } from "@hebcal/core";

export interface SeasonFacts {
  todayHebrew: string;
  todayYear: number;
  rh5787: string;
  pesach5786: string;
  omer5786: string;
  pesach5787: string;
  omer5787: string;
  day17_5787: string;
  day18_5787: string;
}

function civil(h: HDate): string {
  const g = h.greg();
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    month: "long",
    day: "numeric",
    year: "numeric",
  }).format(Date.UTC(g.getFullYear(), g.getMonth(), g.getDate()));
}

/** Dates come from @hebcal/core. Do not hardcode a Pesach date in the UI. */
export function seasonFacts(now = new Date()): SeasonFacts {
  const today = new HDate(now);
  return {
    todayHebrew: today.toString(),
    todayYear: today.getFullYear(),
    rh5787: civil(new HDate(1, months.TISHREI, 5787)),
    pesach5786: civil(new HDate(15, months.NISAN, 5786)),
    omer5786: civil(new HDate(16, months.NISAN, 5786)),
    pesach5787: civil(new HDate(15, months.NISAN, 5787)),
    omer5787: civil(new HDate(16, months.NISAN, 5787)),
    day17_5787: civil(new HDate(17, months.NISAN, 5787)),
    day18_5787: civil(new HDate(18, months.NISAN, 5787)),
  };
}
