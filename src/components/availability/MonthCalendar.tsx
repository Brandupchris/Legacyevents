import { useMemo } from "react";
import { AvailabilityRecord, DayStatus } from "./AvailabilityCalendar";

interface Props {
  year: number;
  month: number; // 0-indexed
  availability: Record<string, AvailabilityRecord>;
  onDayClick?: (dateISO: string, record: AvailabilityRecord | undefined) => void;
}

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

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

export const MonthCalendar = ({ year, month, availability, onDayClick }: Props) => {
  const today = useMemo(() => {
    const d = new Date();
    return toISO(d.getFullYear(), d.getMonth(), d.getDate());
  }, []);

  const firstDow = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDow; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);
  while (cells.length % 7 !== 0) cells.push(null);

  return (
    <div className="bg-canvas border border-hairline p-4 md:p-8">
      <div className="grid grid-cols-7 gap-px text-center mb-2">
        {DOW.map((d) => (
          <div key={d} className="eyebrow text-[10px] text-ink/40 pb-3">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1 md:gap-2">
        {cells.map((d, i) => {
          if (d === null) return <div key={i} className="aspect-square" />;
          const iso = toISO(year, month, d);
          const rec = availability[iso];
          const status: DayStatus = rec?.status ?? "available";
          const isPast = iso < today;
          const isToday = iso === today;
          const clickable = !!onDayClick && !isPast;

          return (
            <button
              key={i}
              type="button"
              disabled={!clickable}
              onClick={() => onDayClick?.(iso, rec)}
              title={rec?.notes ?? undefined}
              className={`
                aspect-square text-sm md:text-base tabular-nums flex items-start justify-start p-2 md:p-3
                transition-all border
                ${statusClasses(status)}
                ${isPast ? "opacity-30 cursor-not-allowed" : ""}
                ${clickable ? "cursor-pointer" : ""}
                ${isToday ? "ring-1 ring-clay ring-inset" : ""}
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
};

interface ListProps {
  year: number;
  availability: Record<string, AvailabilityRecord>;
  onDayClick?: (dateISO: string, record: AvailabilityRecord | undefined) => void;
}

export const AvailabilityList = ({ year, availability, onDayClick }: ListProps) => {
  const today = useMemo(() => {
    const d = new Date();
    return toISO(d.getFullYear(), d.getMonth(), d.getDate());
  }, []);

  const upcomingOpen = useMemo(() => {
    const all: { iso: string; rec: AvailabilityRecord | undefined }[] = [];
    const daysInYear = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 366 : 365;
    const start = new Date(year, 0, 1);
    for (let i = 0; i < daysInYear; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const iso = toISO(d.getFullYear(), d.getMonth(), d.getDate());
      if (iso < today) continue;
      const rec = availability[iso];
      if ((rec?.status ?? "available") === "available") {
        all.push({ iso, rec });
      }
    }
    return all;
  }, [year, availability, today]);

  if (upcomingOpen.length === 0) {
    return (
      <div className="bg-canvas border border-hairline p-12 text-center text-ink/50">
        No open dates remaining in {year}.
      </div>
    );
  }

  return (
    <div className="bg-canvas border border-hairline divide-y divide-hairline max-h-[600px] overflow-y-auto">
      {upcomingOpen.map(({ iso, rec }) => {
        const d = new Date(iso + "T00:00:00");
        const dow = d.toLocaleDateString(undefined, { weekday: "long" });
        const monthDay = d.toLocaleDateString(undefined, { month: "long", day: "numeric" });
        return (
          <button
            key={iso}
            onClick={() => onDayClick?.(iso, rec)}
            className="w-full flex items-center justify-between px-6 py-4 hover:bg-bone transition-colors text-left group"
          >
            <div className="flex items-baseline gap-6">
              <div className="tabular-nums text-2xl font-sans font-black text-ink w-12">
                {d.getDate()}
              </div>
              <div>
                <div className="text-ink font-medium">{monthDay}</div>
                <div className="text-xs text-ink/50 eyebrow">{dow}</div>
              </div>
            </div>
            <div className="text-xs text-ink/40 group-hover:text-clay transition-colors eyebrow">
              Inquire →
            </div>
          </button>
        );
      })}
    </div>
  );
};
