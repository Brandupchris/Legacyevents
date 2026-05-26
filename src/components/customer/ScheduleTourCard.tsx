import { useEffect, useState } from "react";
import { CalendarPlus, Clock, X, Check, RotateCcw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";

interface Props {
  approvedRequests: any[]; // booking_requests with status = 'approved'
}

const STATUS_LABEL: Record<string, string> = {
  requested: "Awaiting confirmation",
  approved: "Confirmed",
  completed: "Completed",
  rejected: "Rejected",
  cancelled: "Cancelled",
  rescheduled: "New time proposed",
};

// Statuses that count as an "active" tour blocking new requests
const ACTIVE_STATUSES = ["requested", "approved", "rescheduled"];

const TOUR_REASONS = [
  "Simple venue tour",
  "Tour to inquire for an event",
];

export const ScheduleTourCard = ({ approvedRequests }: Props) => {
  const { user } = useAuth();
  const [tours, setTours] = useState<any[]>([]);
  const [pickFor, setPickFor] = useState<string | null>(null);
  const [counterFor, setCounterFor] = useState<string | null>(null);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("14:00");
  const [note, setNote] = useState("");
  const [tourReason, setTourReason] = useState(TOUR_REASONS[0]);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    const { data: t } = await (supabase as any)
      .from("tours")
      .select("*")
      .eq("customer_id", user!.id)
      .order("created_at", { ascending: false });
    setTours(t ?? []);
  };

  useEffect(() => { if (user) load(); /* eslint-disable-next-line */ }, [user]);
  useRealtimeRefresh(["tours"], () => { if (user) load(); }, "customer-tours");

  // Active tour for a booking request
  const activeTourFor = (reqId: string) =>
    tours.find((t) => t.request_id === reqId && ACTIVE_STATUSES.includes(t.status));

  // ANY active tour across all bookings — blocks new requests globally
  const anyActiveTour = tours.find((t) => ACTIVE_STATUSES.includes(t.status));

  // Most recent tour overall (to show last rejection/cancellation context)
  const lastTourFor = (reqId: string) =>
    tours.find((t) => t.request_id === reqId);

  const reset = () => {
    setPickFor(null);
    setCounterFor(null);
    setDate("");
    setTime("14:00");
    setNote("");
    setTourReason(TOUR_REASONS[0]);
  };

  const buildCustomerNote = () => {
    const trimmedNote = note.trim();
    return trimmedNote ? `Tour reason: ${tourReason}\n\n${trimmedNote}` : `Tour reason: ${tourReason}`;
  };

  const submitTour = async (requestId: string | null = null) => {
    if (!date) return toast({ title: "Pick a date", variant: "destructive" });
    const scheduled_at = new Date(`${date}T${time}:00`);
    if (scheduled_at.getTime() < Date.now()) {
      return toast({ title: "Pick a future time", variant: "destructive" });
    }
    setBusy(true);
    const { error } = await (supabase as any).from("tours").insert({
      request_id: requestId,
      customer_id: user!.id,
      scheduled_at: scheduled_at.toISOString(),
      status: "requested",
      customer_notes: buildCustomerNote(),
    });
    setBusy(false);
    if (error) return toast({ title: "Could not request", description: error.message, variant: "destructive" });
    toast({ title: "Tour requested", description: "We'll confirm shortly." });
    reset();
    load();
  };

  const cancel = async (id: string) => {
    if (!confirm("Cancel this tour?")) return;
    const { error } = await (supabase as any).from("tours").update({ status: "cancelled" }).eq("id", id);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    toast({ title: "Tour cancelled" });
    load();
  };

  const approveProposal = async (id: string) => {
    const { error } = await (supabase as any).from("tours").update({ status: "approved" }).eq("id", id);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    toast({ title: "Tour confirmed" });
    load();
  };

  const sendCounter = async (tourId: string) => {
    if (!date) return toast({ title: "Pick a date", variant: "destructive" });
    const scheduled_at = new Date(`${date}T${time}:00`);
    if (scheduled_at.getTime() < Date.now()) {
      return toast({ title: "Pick a future time", variant: "destructive" });
    }
    setBusy(true);
    const { error } = await (supabase as any).from("tours").update({
      scheduled_at: scheduled_at.toISOString(),
      status: "requested",
      customer_notes: note || null,
    }).eq("id", tourId);
    setBusy(false);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    toast({ title: "New time proposed", description: "Owner will review." });
    reset();
    load();
  };

  const firstTimeTour = tours.find((t) => !t.request_id && ACTIVE_STATUSES.includes(t.status));
  const hasEverRequestedTour = tours.length > 0;
  const showFirstTimeTour = approvedRequests.length === 0 && (!hasEverRequestedTour || Boolean(firstTimeTour));
  const isPickingFirstTour = pickFor === "first-tour";

  if (approvedRequests.length === 0 && !showFirstTimeTour) return null;

  return (
    <section className="mb-16">
      <h2 className="font-display text-2xl text-ink mb-6 flex items-center gap-2">
        <CalendarPlus size={22} /> Schedule a venue tour
      </h2>
      <div className="space-y-4">
        {showFirstTimeTour && (
          <div className="border border-hairline p-6 bg-bone">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-3">
              <div>
                <p className="text-ink font-medium">First-time venue tour</p>
                <p className="text-ink/55 text-sm">Request one tour before submitting an event booking request.</p>
              </div>
            </div>

            {firstTimeTour ? (
              <div className="border-t border-hairline pt-4 mt-2">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-start gap-2 text-sm text-ink/75">
                    <Clock size={14} className="mt-0.5 text-ink/50" />
                    {firstTimeTour.scheduled_at ? (
                      <span className="tabular-nums">
                        {new Date(firstTimeTour.scheduled_at).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                        {" · "}
                        {new Date(firstTimeTour.scheduled_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                      </span>
                    ) : (
                      <span>Time TBD</span>
                    )}
                  </div>
                  <span className={`eyebrow text-[10px] px-2 py-1 shrink-0 ${
                    firstTimeTour.status === "approved" ? "bg-lime-600 text-canvas"
                      : firstTimeTour.status === "requested" ? "bg-amber-100 text-clay"
                      : firstTimeTour.status === "rescheduled" ? "bg-clay/30 text-clay"
                      : "bg-bone text-ink/50"
                  }`}>
                    {STATUS_LABEL[firstTimeTour.status]}
                  </span>
                </div>
                {firstTimeTour.owner_notes && (
                  <p className="text-ink/60 text-sm italic border-l-2 border-clay pl-3 mb-3">{firstTimeTour.owner_notes}</p>
                )}
                {firstTimeTour.status === "rescheduled" && !counterFor && (
                  <p className="text-ink/65 text-sm mb-3">
                    The venue proposed this new time. Confirm to lock it in, or propose a different time.
                  </p>
                )}
                {counterFor === firstTimeTour.id ? (
                  <div className="space-y-3">
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div>
                        <Label className="eyebrow text-[10px] text-ink/45">Your preferred date</Label>
                        <Input type="date" value={date} min={new Date().toISOString().split("T")[0]} onChange={(e) => setDate(e.target.value)} className="rounded-none border-hairline h-10 bg-canvas mt-1" />
                      </div>
                      <div>
                        <Label className="eyebrow text-[10px] text-ink/45">Preferred time</Label>
                        <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="rounded-none border-hairline h-10 bg-canvas mt-1" />
                      </div>
                    </div>
                    <div>
                      <Label className="eyebrow text-[10px] text-ink/45">Note (optional)</Label>
                      <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} className="rounded-none border-hairline mt-1 bg-canvas" />
                    </div>
                    <div className="flex gap-2">
                      <Button onClick={() => sendCounter(firstTimeTour.id)} disabled={busy || !date} className="rounded-none">
                        {busy ? "Sending…" : "Propose this time"}
                      </Button>
                      <Button variant="outline" onClick={reset} className="rounded-none border-hairline">Cancel</Button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {firstTimeTour.status === "rescheduled" && (
                      <Button size="sm" onClick={() => approveProposal(firstTimeTour.id)} className="rounded-none">
                        <Check size={14} /> Confirm this time
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setCounterFor(firstTimeTour.id);
                        setPickFor(null);
                        const d = firstTimeTour.scheduled_at ? new Date(firstTimeTour.scheduled_at) : new Date();
                        setDate(d.toISOString().split("T")[0]);
                        setTime(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
                        setNote("");
                      }}
                      className="rounded-none border-hairline"
                    >
                      <RotateCcw size={14} /> {firstTimeTour.status === "rescheduled" ? "Propose another time" : "Reschedule"}
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => cancel(firstTimeTour.id)} className="rounded-none border-hairline">
                      <X size={14} /> Cancel tour
                    </Button>
                  </div>
                )}
              </div>
            ) : isPickingFirstTour ? (
              <div className="border-t border-hairline pt-4 mt-2 space-y-3">
                <div>
                  <Label className="eyebrow text-[10px] text-ink/45">Reason for tour</Label>
                  <select
                    value={tourReason}
                    onChange={(e) => setTourReason(e.target.value)}
                    className="w-full rounded-none border border-hairline h-10 bg-canvas mt-1 px-3 text-sm text-ink"
                  >
                    {TOUR_REASONS.map((reason) => <option key={reason} value={reason}>{reason}</option>)}
                  </select>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <Label className="eyebrow text-[10px] text-ink/45">Preferred date</Label>
                    <Input type="date" value={date} min={new Date().toISOString().split("T")[0]} onChange={(e) => setDate(e.target.value)} className="rounded-none border-hairline h-10 bg-canvas mt-1" />
                  </div>
                  <div>
                    <Label className="eyebrow text-[10px] text-ink/45">Preferred time</Label>
                    <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="rounded-none border-hairline h-10 bg-canvas mt-1" />
                  </div>
                </div>
                <div>
                  <Label className="eyebrow text-[10px] text-ink/45">Note (optional)</Label>
                  <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} className="rounded-none border-hairline mt-1 bg-canvas" />
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => submitTour()} disabled={busy || !date} className="rounded-none">
                    {busy ? "Requesting…" : "Request tour"}
                  </Button>
                  <Button variant="outline" onClick={reset} className="rounded-none border-hairline">Cancel</Button>
                </div>
              </div>
            ) : (
              <Button onClick={() => { setPickFor("first-tour"); setCounterFor(null); setDate(""); setTime("14:00"); setNote(""); setTourReason(TOUR_REASONS[0]); }} size="sm" className="rounded-none">
                <CalendarPlus size={14} /> Request a tour
              </Button>
            )}
          </div>
        )}
        {approvedRequests.map((req) => {
          const tour = activeTourFor(req.id);
          const lastTour = lastTourFor(req.id);
          const isPicking = pickFor === req.id;
          const isCountering = tour && counterFor === tour.id;
          const lastWasClosed = !tour && lastTour && (lastTour.status === "rejected" || lastTour.status === "cancelled");

          return (
            <div key={req.id} className="border border-hairline p-6 bg-bone">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-3">
                <div>
                  <p className="text-ink font-medium">
                    {req.event_type} · {new Date(req.event_date).toLocaleDateString()}
                  </p>
                  <p className="text-ink/55 text-sm">{req.guest_count} guests</p>
                </div>
                {tour && (
                  <span className={`eyebrow text-[10px] px-2 py-1 self-start ${
                    tour.status === "approved" ? "bg-lime-600 text-canvas"
                      : tour.status === "requested" ? "bg-amber-100 text-clay"
                      : tour.status === "rescheduled" ? "bg-clay/30 text-clay"
                      : "bg-bone text-ink/50"
                  }`}>
                    {STATUS_LABEL[tour.status]}
                  </span>
                )}
              </div>

              {tour ? (
                <div className="border-t border-hairline pt-4 mt-2">
                  <div className="flex items-start gap-2 text-sm text-ink/75 mb-2">
                    <Clock size={14} className="mt-0.5 text-ink/50" />
                    {tour.scheduled_at ? (
                      <span className="tabular-nums">
                        {new Date(tour.scheduled_at).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                        {" · "}
                        {new Date(tour.scheduled_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
                      </span>
                    ) : (
                      <span>Time TBD</span>
                    )}
                  </div>
                  {tour.owner_notes && (
                    <p className="text-ink/60 text-sm italic border-l-2 border-clay pl-3 mb-3">{tour.owner_notes}</p>
                  )}
                  {tour.status === "rescheduled" && !isCountering && (
                    <p className="text-ink/65 text-sm mb-3">
                      The venue proposed this new time. Confirm to lock it in, or propose a different time.
                    </p>
                  )}

                  {isCountering ? (
                    <div className="space-y-3">
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div>
                          <Label className="eyebrow text-[10px] text-ink/45">Your preferred date</Label>
                          <Input
                            type="date"
                            value={date}
                            min={new Date().toISOString().split("T")[0]}
                            onChange={(e) => setDate(e.target.value)}
                            className="rounded-none border-hairline h-10 bg-canvas mt-1"
                          />
                        </div>
                        <div>
                          <Label className="eyebrow text-[10px] text-ink/45">Preferred time</Label>
                          <Input
                            type="time"
                            value={time}
                            onChange={(e) => setTime(e.target.value)}
                            className="rounded-none border-hairline h-10 bg-canvas mt-1"
                          />
                        </div>
                      </div>
                      <div>
                        <Label className="eyebrow text-[10px] text-ink/45">Note (optional)</Label>
                        <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} className="rounded-none border-hairline mt-1 bg-canvas" />
                      </div>
                      <div className="flex gap-2">
                        <Button onClick={() => sendCounter(tour.id)} disabled={busy || !date} className="rounded-none">
                          {busy ? "Sending…" : "Propose this time"}
                        </Button>
                        <Button variant="outline" onClick={reset} className="rounded-none border-hairline">
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap gap-2">
                      {tour.status === "rescheduled" && (
                        <Button size="sm" onClick={() => approveProposal(tour.id)} className="rounded-none">
                          <Check size={14} /> Confirm this time
                        </Button>
                      )}
                      {(tour.status === "requested" || tour.status === "approved" || tour.status === "rescheduled") && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setCounterFor(tour.id);
                            setPickFor(null);
                            const d = tour.scheduled_at ? new Date(tour.scheduled_at) : new Date();
                            setDate(d.toISOString().split("T")[0]);
                            setTime(`${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`);
                            setNote("");
                          }}
                          className="rounded-none border-hairline"
                        >
                          <RotateCcw size={14} /> {tour.status === "rescheduled" ? "Propose another time" : "Reschedule"}
                        </Button>
                      )}
                      <Button variant="outline" size="sm" onClick={() => cancel(tour.id)} className="rounded-none border-hairline">
                        <X size={14} /> Cancel tour
                      </Button>
                    </div>
                  )}
                </div>
              ) : isPicking ? (
                <div className="border-t border-hairline pt-4 mt-2 space-y-3">
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <Label className="eyebrow text-[10px] text-ink/45">Preferred date</Label>
                      <Input
                        type="date"
                        value={date}
                        min={new Date().toISOString().split("T")[0]}
                        onChange={(e) => setDate(e.target.value)}
                        className="rounded-none border-hairline h-10 bg-canvas mt-1"
                      />
                    </div>
                    <div>
                      <Label className="eyebrow text-[10px] text-ink/45">Preferred time</Label>
                      <Input
                        type="time"
                        value={time}
                        onChange={(e) => setTime(e.target.value)}
                        className="rounded-none border-hairline h-10 bg-canvas mt-1"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="eyebrow text-[10px] text-ink/45">Note (optional)</Label>
                    <Textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} className="rounded-none border-hairline mt-1 bg-canvas" />
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={() => submitTour(req.id)} disabled={busy || !date} className="rounded-none">
                      {busy ? "Requesting…" : "Request tour"}
                    </Button>
                    <Button variant="outline" onClick={reset} className="rounded-none border-hairline">
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  {anyActiveTour ? (
                    <p className="text-ink/55 text-sm italic">
                      You already have a pending tour request. Wait until it's confirmed, rejected, or cancelled before scheduling another.
                    </p>
                  ) : (
                    <>
                      {lastWasClosed && (
                        <p className="text-ink/55 text-sm mb-3 italic">
                          Your previous tour was {lastTour.status}. You can schedule a new one below.
                        </p>
                      )}
                      <Button onClick={() => { setPickFor(req.id); setCounterFor(null); setDate(""); setTime("14:00"); setNote(""); }} size="sm" className="rounded-none">
                        <CalendarPlus size={14} /> Schedule a tour
                      </Button>
                    </>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
