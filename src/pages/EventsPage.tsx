import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Footer } from "@/components/venue/Footer";
import { BackLink } from "@/components/venue/BackLink";
import { AvailabilityCalendar, AvailabilityLegend, AvailabilityRecord } from "@/components/availability/AvailabilityCalendar";
import { MonthCalendar, AvailabilityList } from "@/components/availability/MonthCalendar";
import { InquiryDialog } from "@/components/availability/InquiryDialog";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import { toast } from "@/hooks/use-toast";

type ViewMode = "year" | "month" | "list";
const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];

const EventsPage = () => {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [view, setView] = useState<ViewMode>("year");
  const [records, setRecords] = useState<Record<string, AvailabilityRecord>>({});
  const [dialogDate, setDialogDate] = useState<string | null>(null);

  const load = async () => {
    const start = `${year}-01-01`;
    const end = `${year}-12-31`;
    const { data, error } = await supabase
      .from("availability")
      .select("date,status,notes")
      .gte("date", start)
      .lte("date", end);
    if (error) {
      toast({ title: "Could not load availability", description: error.message, variant: "destructive" });
      return;
    }
    setRecords(Object.fromEntries((data ?? []).map((r: any) => [r.date, r])));
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [year]);
  useRealtimeRefresh(["availability"], load, "events-page-availability");

  const handleDayClick = (iso: string, rec: AvailabilityRecord | undefined) => {
    const status = rec?.status ?? "available";
    if (status !== "available") {
      toast({
        title: status === "reserved" ? "Date reserved" : "Date unavailable",
        description: rec?.notes || "Pick another open date.",
      });
      return;
    }
    setDialogDate(iso);
  };

  const stats = useMemo(() => {
    const reserved = Object.values(records).filter((r) => r.status === "reserved").length;
    const blocked = Object.values(records).filter((r) => r.status === "blocked").length;
    const total = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 366 : 365;
    return { open: total - reserved - blocked, reserved, blocked };
  }, [records, year]);

  return (
    <main className="bg-background min-h-screen">
      <div className="container pt-10 md:pt-14">
        <BackLink />
      </div>

      <section className="py-16 md:py-20 bg-bone">
        <div className="container">
          <div className="mb-12 md:mb-16">
            <p className="eyebrow text-clay mb-6">— Event Availability</p>
            <h1 className="text-4xl md:text-6xl text-ink leading-[1.02] text-balance font-sans max-w-3xl">
              See what's open. Reserve your date.
            </h1>
            <p className="text-ink/65 max-w-2xl mt-6 leading-relaxed">
              Browse the full year at a glance. Click any open day to send an inquiry — we'll confirm
              within 48 hours.
            </p>
          </div>

          {/* View toggle */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <p className="eyebrow text-[10px] text-ink/40">View as</p>
            <div className="inline-flex border border-hairline bg-canvas">
              {(["year", "month", "list"] as ViewMode[]).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`px-4 py-2 text-xs eyebrow transition-colors ${
                    view === v ? "bg-ink text-canvas" : "text-ink/60 hover:text-ink"
                  }`}
                >
                  {v === "year" ? "Full Year" : v === "month" ? "Month" : "Open Dates"}
                </button>
              ))}
            </div>
          </div>

          {/* Period selector + stats */}
          <div className="flex flex-wrap items-center justify-between gap-6 mb-8 pb-6 border-b border-hairline">
            <div className="flex items-center gap-4">
              {view === "month" ? (
                <>
                  <button
                    onClick={() => {
                      if (month === 0) { setMonth(11); setYear((y) => y - 1); }
                      else setMonth((m) => m - 1);
                    }}
                    className="h-9 w-9 flex items-center justify-center border border-hairline bg-canvas hover:bg-ink hover:text-canvas transition-colors"
                    aria-label="Previous month"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <div className="text-2xl md:text-3xl font-sans font-black text-ink tracking-tight tabular-nums min-w-[220px] text-center">
                    {MONTH_NAMES[month]} {year}
                  </div>
                  <button
                    onClick={() => {
                      if (month === 11) { setMonth(0); setYear((y) => y + 1); }
                      else setMonth((m) => m + 1);
                    }}
                    className="h-9 w-9 flex items-center justify-center border border-hairline bg-canvas hover:bg-ink hover:text-canvas transition-colors"
                    aria-label="Next month"
                  >
                    <ChevronRight size={16} />
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setYear((y) => y - 1)}
                    className="h-9 w-9 flex items-center justify-center border border-hairline bg-canvas hover:bg-ink hover:text-canvas transition-colors"
                    aria-label="Previous year"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <div className="text-3xl md:text-4xl font-sans font-black text-ink tracking-tight tabular-nums">
                    {year}
                  </div>
                  <button
                    onClick={() => setYear((y) => y + 1)}
                    className="h-9 w-9 flex items-center justify-center border border-hairline bg-canvas hover:bg-ink hover:text-canvas transition-colors"
                    aria-label="Next year"
                  >
                    <ChevronRight size={16} />
                  </button>
                </>
              )}
            </div>

            <div className="flex gap-8 text-sm">
              <div>
                <p className="eyebrow text-[10px] text-ink/40">Open</p>
                <p className="text-2xl font-sans font-black tabular-nums text-ink">{stats.open}</p>
              </div>
              <div>
                <p className="eyebrow text-[10px] text-ink/40">Reserved</p>
                <p className="text-2xl font-sans font-black tabular-nums text-ink">{stats.reserved}</p>
              </div>
              <div>
                <p className="eyebrow text-[10px] text-ink/40">Blocked</p>
                <p className="text-2xl font-sans font-black tabular-nums text-ink">{stats.blocked}</p>
              </div>
            </div>
          </div>

          {view !== "list" && (
            <div className="mb-6">
              <AvailabilityLegend />
            </div>
          )}

          {view === "year" && (
            <AvailabilityCalendar
              year={year}
              availability={records}
              onDayClick={handleDayClick}
            />
          )}
          {view === "month" && (
            <MonthCalendar
              year={year}
              month={month}
              availability={records}
              onDayClick={handleDayClick}
            />
          )}
          {view === "list" && (
            <AvailabilityList
              year={year}
              availability={records}
              onDayClick={handleDayClick}
            />
          )}

          <p className="text-xs text-ink/45 mt-6 italic">
            Submitting an inquiry doesn't reserve the date — an owner reviews each request.
          </p>
        </div>
      </section>

      <InquiryDialog
        open={dialogDate !== null}
        onOpenChange={(o) => !o && setDialogDate(null)}
        date={dialogDate}
        onSubmitted={load}
      />

      <Footer />
    </main>
  );
};

export default EventsPage;
