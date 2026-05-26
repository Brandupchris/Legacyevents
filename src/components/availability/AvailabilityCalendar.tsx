import { useMemo } from "react";

export type DayStatus = "available" | "reserved" | "blocked";

export interface AvailabilityRecord {
  date: string; // YYYY-MM-DD
  status: DayStatus;
  notes?: string | null;
}

interface Props {
  year: number;
  availability: Record<string, AvailabilityRecord>;
  onDayClick?: (dateISO: string, record: AvailabilityRecord | undefined) => void;
  selectedDates?: Set<string>;
  /** Visually mute past days */
  mutePast?: boolean;
}

const MONTHS = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DOW = ["S","M","T","W","T","F","S"];

const toISO = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;

const statusClasses = (status: DayStatus) => {
  switch (status) {
    case "reserved":
      return "bg-ink text-canvas hover:bg-ink/90";
    case "blocked":
      return "bg-clay-soft text-ink/40 line-through hover:bg-clay-soft";
    default:
      return "bg-canvas text-ink hover:bg-bone";
  }
};

export const AvailabilityCalendar = ({
  year,
  availability,
  onDayClick,
  selectedDates,
  mutePast = true,
}: Props) => {
  const today = useMemo(() => {
    const d = new Date();
    return toISO(d.getFullYear(), d.getMonth(), d.getDate());
  }, []);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-hairline border border-hairline">
      {MONTHS.map((monthName, m) => {
        const firstDow = new Date(year, m, 1).getDay();
        const daysInMonth = new Date(year, m + 1, 0).getDate();
        const cells: (number | null)[] = [];
        for (let i = 0; i < firstDow; i++) cells.push(null);
        for (let d = 1; d <= daysInMonth; d++) cells.push(d);
        while (cells.length % 7 !== 0) cells.push(null);

        return (
          <div key={m} className="bg-canvas p-5">
            <div className="flex items-baseline justify-between mb-4">
              <h3 className="text-base text-ink tracking-tight font-sans font-bold">{monthName}</h3>
              <span className="eyebrow text-[9px] text-ink/30 tabular-nums">
                {String(m + 1).padStart(2, "0")}
              </span>
            </div>
            <div className="grid grid-cols-7 gap-px text-center">
              {DOW.map((d, i) => (
                <div key={i} className="eyebrow text-[8px] text-ink/35 pb-2">
                  {d}
                </div>
              ))}
              {cells.map((d, i) => {
                if (d === null) return <div key={i} className="aspect-square" />;
                const iso = toISO(year, m, d);
                const rec = availability[iso];
                const status: DayStatus = rec?.status ?? "available";
                const isPast = mutePast && iso < today;
                const isToday = iso === today;
                const isSelected = selectedDates?.has(iso);
                const clickable = !!onDayClick && !isPast;

                return (
                  <button
                    key={i}
                    type="button"
                    disabled={!clickable}
                    onClick={() => onDayClick?.(iso, rec)}
                    title={rec?.notes ?? undefined}
                    className={`
                      aspect-square text-[11px] tabular-nums flex items-center justify-center
                      transition-all border
                      ${statusClasses(status)}
                      ${isPast ? "opacity-30 cursor-not-allowed" : ""}
                      ${clickable ? "cursor-pointer" : ""}
                      ${isToday ? "ring-1 ring-clay ring-inset" : ""}
                      ${isSelected ? "outline outline-2 outline-clay outline-offset-[-2px]" : ""}
                      ${status === "available" ? "border-hairline" : "border-transparent"}
                    `}
                  >
                    {d}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export const AvailabilityLegend = () => (
  <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink/60">
    <span className="flex items-center gap-2">
      <span className="h-3 w-3 bg-canvas border border-hairline" /> Available
    </span>
    <span className="flex items-center gap-2">
      <span className="h-3 w-3 bg-ink" /> Reserved
    </span>
    <span className="flex items-center gap-2">
      <span className="h-3 w-3 bg-clay-soft" /> Blocked
    </span>
    <span className="flex items-center gap-2">
      <span className="h-3 w-3 border border-clay" /> Today
    </span>
  </div>
);
