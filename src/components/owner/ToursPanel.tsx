import { useEffect, useMemo, useState } from "react";
import { Check, X, RotateCcw, MapPin } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "@/hooks/use-toast";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";

export type TourStatus = "requested" | "approved" | "completed" | "rejected" | "cancelled" | "rescheduled";

const STATUS_LABEL: Record<TourStatus, string> = {
  requested: "Requested",
  approved: "Approved",
  completed: "Completed",
  rejected: "Rejected",
  cancelled: "Cancelled",
  rescheduled: "Rescheduled",
};

interface Props {
  profiles: Record<string, any>;
}

export const ToursPanel = ({ profiles }: Props) => {
  const [tours, setTours] = useState<any[]>([]);
  const [filter, setFilter] = useState<TourStatus | "all">("requested");
  const [rescheduleFor, setRescheduleFor] = useState<string | null>(null);
  const [newDate, setNewDate] = useState("");
  const [newTime, setNewTime] = useState("14:00");

  const load = async () => {
    const { data: t } = await (supabase as any).from("tours").select("*").order("created_at", { ascending: false });
    setTours(t ?? []);
  };

  useEffect(() => { load(); }, []);
  useRealtimeRefresh(["tours"], load, "owner-tours");

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: tours.length };
    (Object.keys(STATUS_LABEL) as TourStatus[]).forEach((k) => {
      c[k] = tours.filter((t) => t.status === k).length;
    });
    return c;
  }, [tours]);

  const filtered = filter === "all" ? tours : tours.filter((t) => t.status === filter);

  const setStatus = async (id: string, status: TourStatus, extra: any = {}) => {
    const { error } = await (supabase as any).from("tours").update({ status, ...extra }).eq("id", id);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    toast({ title: `Tour ${STATUS_LABEL[status].toLowerCase()}` });
    load();
  };

  const reschedule = async (tourId: string) => {
    if (!newDate) return toast({ title: "Pick a date", variant: "destructive" });
    const scheduled_at = new Date(`${newDate}T${newTime}:00`);
    if (scheduled_at.getTime() < Date.now()) {
      return toast({ title: "Pick a future time", variant: "destructive" });
    }
    const { error } = await (supabase as any).from("tours").update({
      scheduled_at: scheduled_at.toISOString(),
      status: "rescheduled",
    }).eq("id", tourId);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    toast({ title: "Tour rescheduled", description: "Guest has been notified." });
    setRescheduleFor(null);
    setNewDate("");
    setNewTime("14:00");
    load();
  };

  return (
    <div className="space-y-8">
      <section>
        <p className="text-neutral-500 text-sm mb-6">Filter by stage, approve guest tours, or propose a new tour time.</p>

        <div className="flex flex-wrap gap-2 mb-6">
          {(["all", "requested", "approved", "completed", "rejected", "cancelled", "rescheduled"] as const).map((k) => (
            <button
              key={k}
              onClick={() => setFilter(k as any)}
              className={`px-4 py-2 text-sm rounded-full transition-colors ${
                filter === k
                  ? "bg-neutral-900 text-white font-sans font-bold"
                  : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
              }`}
            >
              <span>{k === "all" ? "All" : STATUS_LABEL[k]}</span>
              <span className="ml-2 text-[10px] tabular-nums text-neutral-400">{counts[k] ?? 0}</span>
            </button>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-neutral-200 p-12 text-center bg-neutral-50/40">
            <MapPin className="text-neutral-300 mx-auto mb-4" size={32} strokeWidth={1.25} />
            <p className="text-xl font-medium text-neutral-900 mb-2">No tours here</p>
            <p className="text-neutral-500 text-sm max-w-sm mx-auto">Tour requests will appear here as guests submit, approve, reschedule, or complete them.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((t) => {
              const cust = profiles[t.customer_id] ?? {};
              const when = t.scheduled_at ? new Date(t.scheduled_at) : null;
              return (
                <article key={t.id} className="rounded-2xl border border-neutral-200 bg-white p-6 md:p-8">
                  <header className="flex flex-col md:flex-row md:items-start gap-4 justify-between mb-6">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2 mb-2">
                        <span className="text-[10px] uppercase tracking-wide text-neutral-400">Tour</span>
                        <span className="text-neutral-300 text-xs">·</span>
                      <span className={`text-[10px] uppercase tracking-wide px-2 py-0.5 rounded-full ${
                        t.status === "approved" ? "bg-lime-600 text-white"
                          : t.status === "requested" ? "bg-neutral-900 text-white"
                            : t.status === "rejected" || t.status === "cancelled" ? "bg-red-50 text-red-600"
                            : "bg-neutral-100 text-neutral-500"
                        }`}>{STATUS_LABEL[t.status as TourStatus]}</span>
                      </div>
                      <h3 className="text-2xl md:text-3xl font-sans font-bold text-neutral-900 tracking-tight">{cust.full_name ?? "Customer"}</h3>
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      {t.status === "requested" && (
                        <Button size="sm" className="rounded-none" onClick={() => setStatus(t.id, "approved")}>
                          <Check size={14} /> Approve
                        </Button>
                      )}
                      {(t.status === "requested" || t.status === "approved") && (
                        <Button size="sm" variant="outline" className="rounded-none border-hairline" onClick={() => setRescheduleFor(rescheduleFor === t.id ? null : t.id)}>
                          <RotateCcw size={14} /> Reschedule
                        </Button>
                      )}
                      {t.status === "approved" && (
                        <Button size="sm" variant="outline" className="rounded-none border-hairline" onClick={() => setStatus(t.id, "completed")}>
                          <Check size={14} /> Mark done
                        </Button>
                      )}
                      {t.status !== "rejected" && t.status !== "cancelled" && t.status !== "completed" && (
                        <>
                          <Button size="sm" variant="outline" className="rounded-none border-hairline" onClick={() => setStatus(t.id, "cancelled")}>
                            Cancel
                          </Button>
                          {t.status === "requested" && (
                            <Button size="sm" variant="outline" className="rounded-none border-hairline" onClick={() => setStatus(t.id, "rejected")}>
                              <X size={14} /> Reject
                            </Button>
                          )}
                        </>
                      )}
                    </div>
                  </header>

                  <div className="grid sm:grid-cols-3 gap-4">
                    <InfoTile label="Tour time">
                      <p className="text-lg text-neutral-900 tabular-nums font-bold">
                        {when ? when.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "No time"}
                      </p>
                      <p className="text-neutral-500 text-xs mt-0.5">
                        {when ? when.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) : "selected"}
                      </p>
                    </InfoTile>
                    <InfoTile label="Customer">
                      <p className="text-lg text-neutral-900 truncate font-bold">{cust.full_name ?? "—"}</p>
                      {cust.email && <p className="text-neutral-500 text-xs mt-0.5 truncate">{cust.email}</p>}
                    </InfoTile>
                    <InfoTile label="Status">
                      <p className="text-lg text-neutral-900 truncate font-bold">{STATUS_LABEL[t.status as TourStatus]}</p>
                      <p className="text-neutral-500 text-xs mt-0.5">current stage</p>
                    </InfoTile>
                  </div>

                  {t.customer_notes && (
                    <div className="mt-6 pt-6 border-t border-neutral-100">
                      <p className="text-[10px] uppercase tracking-wide text-neutral-400 mb-2">Guest notes</p>
                      <p className="text-sm text-neutral-700 whitespace-pre-wrap">{t.customer_notes}</p>
                    </div>
                  )}
                  {t.owner_notes && <p className="text-neutral-500 text-xs mt-4">Internal: {t.owner_notes}</p>}

                  {rescheduleFor === t.id && (
                    <div className="mt-6 p-4 bg-neutral-50 border border-neutral-100 rounded-xl">
                      <Label className="text-xs text-neutral-500 mb-3 block">Propose a new date & time</Label>
                      <div className="grid sm:grid-cols-[1fr_1fr_auto_auto] gap-3 items-end">
                        <div>
                          <Label className="eyebrow text-[10px] text-ink/45">Date</Label>
                          <Input
                            type="date"
                            value={newDate}
                            min={new Date().toISOString().split("T")[0]}
                            onChange={(e) => setNewDate(e.target.value)}
                            className="rounded-none border-hairline h-10 bg-canvas mt-1"
                          />
                        </div>
                        <div>
                          <Label className="eyebrow text-[10px] text-ink/45">Time</Label>
                          <Input
                            type="time"
                            value={newTime}
                            onChange={(e) => setNewTime(e.target.value)}
                            className="rounded-none border-hairline h-10 bg-canvas mt-1"
                          />
                        </div>
                        <Button onClick={() => reschedule(t.id)} className="rounded-none h-10">Send</Button>
                        <Button
                          variant="outline"
                          onClick={() => { setRescheduleFor(null); setNewDate(""); setNewTime("14:00"); }}
                          className="rounded-none border-hairline h-10"
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

const InfoTile = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="rounded-xl bg-neutral-50 border border-neutral-100 p-4">
    <p className="text-[10px] uppercase tracking-wide text-neutral-400 mb-2">{label}</p>
    {children}
  </div>
);
