import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarPlus, CheckCircle2, Circle, Clock, X, MapPin, Inbox, LogOut, Home, ArrowUpRight, Sparkles } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import { ScheduleTourCard } from "@/components/customer/ScheduleTourCard";

type Stage = "booking_confirmed" | "planning" | "setup" | "day_of" | "complete";
type Section = "overview" | "events" | "tours" | "requests" | "new";

const STAGES: { key: Stage; label: string }[] = [
  { key: "booking_confirmed", label: "Booking confirmed" },
  { key: "planning", label: "Planning" },
  { key: "setup", label: "Setup" },
  { key: "day_of", label: "Day of" },
  { key: "complete", label: "Complete" },
];

const NAV: { key: Section; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "events", label: "Events" },
  { key: "tours", label: "Tours" },
  { key: "requests", label: "Requests" },
  { key: "new", label: "New booking" },
];

const requestSchema = z.object({
  event_type: z.string().trim().min(1).max(100),
  event_date: z.string().min(1),
  guest_count: z.coerce.number().int().min(1).max(600),
  message: z.string().trim().max(1000).optional(),
});

const Dashboard = () => {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [requests, setRequests] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [tours, setTours] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [section, setSection] = useState<Section>("overview");

  useEffect(() => { if (user) loadAll(); }, [user]);

  useRealtimeRefresh(
    ["booking_requests", "events", "profiles", "tours"],
    () => { if (user) loadAll(); },
    "customer-dashboard"
  );

  const loadAll = async () => {
    const [{ data: p }, { data: r }, { data: e }, { data: t }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user!.id).maybeSingle(),
      supabase.from("booking_requests").select("*").eq("customer_id", user!.id).order("created_at", { ascending: false }),
      supabase.from("events").select("*").eq("customer_id", user!.id).order("event_date", { ascending: true }),
      (supabase as any).from("tours").select("*").eq("customer_id", user!.id).order("created_at", { ascending: false }),
    ]);
    setProfile(p);
    setRequests(r ?? []);
    setEvents(e ?? []);
    setTours(t ?? []);
  };

  const handleRequest = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = requestSchema.safeParse(Object.fromEntries(form.entries()));
    if (!parsed.success) {
      toast({ title: "Invalid input", description: parsed.error.errors[0].message, variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.from("booking_requests").insert({
      customer_id: user!.id,
      event_type: parsed.data.event_type,
      event_date: parsed.data.event_date,
      guest_count: parsed.data.guest_count,
      message: parsed.data.message || null,
    });
    setSubmitting(false);
    if (error) toast({ title: "Could not submit", description: error.message, variant: "destructive" });
    else {
      toast({ title: "Request submitted", description: "We'll review and get back to you." });
      (e.target as HTMLFormElement).reset();
      loadAll();
      setSection("requests");
    }
  };

  const stageIndex = (s: Stage) => STAGES.findIndex((x) => x.key === s);

  const cancelEvent = async (id: string) => {
    if (!confirm("Cancel this event? This cannot be undone.")) return;
    const { error } = await supabase.from("events").update({ status: "cancelled" as any }).eq("id", id);
    if (error) toast({ title: "Could not cancel", description: error.message, variant: "destructive" });
    else { toast({ title: "Event cancelled" }); loadAll(); }
  };

  const activeEvents = useMemo(() => events.filter((e) => e.status !== "cancelled" && e.status !== "complete"), [events]);
  const upcomingTours = useMemo(() => tours.filter((t) => ["requested", "approved", "rescheduled"].includes(t.status)), [tours]);
  const pendingRequests = useMemo(() => requests.filter((r) => r.status === "pending"), [requests]);
  const approvedRequests = useMemo(() => requests.filter((r) => r.status === "approved"), [requests]);

  const firstName = (profile?.full_name?.split(" ")[0]) ?? "there";
  const nextEvent = activeEvents[0];
  const nextTour = upcomingTours
    .filter((t) => t.scheduled_at && new Date(t.scheduled_at).getTime() > Date.now())
    .sort((a, b) => new Date(a.scheduled_at).getTime() - new Date(b.scheduled_at).getTime())[0];

  return (
    <div className="min-h-screen bg-white">
      {/* Top nav */}
      <header className="sticky top-0 z-20 bg-white/85 backdrop-blur border-b border-neutral-200">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-neutral-900">
            <div className="h-7 w-7 rounded-full bg-neutral-900 text-white flex items-center justify-center">
              <Sparkles size={13} strokeWidth={1.75} />
            </div>
            <span className="text-sm font-medium tracking-tight">Guest portal</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((n) => {
              const active = section === n.key;
              const badge =
                n.key === "events" && activeEvents.length > 0 ? activeEvents.length :
                n.key === "tours" && upcomingTours.length > 0 ? upcomingTours.length :
                n.key === "requests" && pendingRequests.length > 0 ? pendingRequests.length : null;
              return (
                <button
                  key={n.key}
                  onClick={() => setSection(n.key)}
                  className={`relative px-3 py-2 text-sm rounded-full transition-colors ${
                    active ? "text-neutral-900 bg-neutral-100 font-sans font-bold" : "text-neutral-500 hover:text-neutral-900"
                  }`}
                >
                  {n.label}
                  {badge !== null && (
                    <span className="ml-1.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1.5 rounded-full bg-neutral-900 text-white text-[10px] font-medium tabular-nums">
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-1">
            <Button variant="ghost" size="sm" asChild className="rounded-full text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 gap-1.5">
              <Link to="/start"><Home size={15} /><span className="text-sm">Home</span></Link>
            </Button>
            <Button variant="ghost" size="sm" onClick={signOut} className="rounded-full text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 gap-1.5">
              <LogOut size={15} /><span className="text-sm">Sign out</span>
            </Button>
          </div>
        </div>
        {/* Mobile nav */}
        <div className="md:hidden border-t border-neutral-200 overflow-x-auto">
          <div className="flex gap-1 px-4 py-2 min-w-max">
            {NAV.map((n) => {
              const active = section === n.key;
              return (
                <button
                  key={n.key}
                  onClick={() => setSection(n.key)}
                  className={`px-3 py-1.5 text-xs rounded-full whitespace-nowrap ${
                    active ? "bg-neutral-900 text-white" : "text-neutral-500"
                  }`}
                >
                  {n.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12 md:py-16">
        {section === "overview" && (
          <Hero
            firstName={firstName}
            nextEvent={nextEvent}
            nextTour={nextTour}
            stats={{
              events: activeEvents.length,
              tours: upcomingTours.length,
              pending: pendingRequests.length,
            }}
            onJump={setSection}
          />
        )}

        {section !== "overview" && (
          <div className="mb-10">
            <h1 className="text-3xl md:text-4xl tracking-tight text-neutral-900 font-sans font-bold">
              {section === "events" && "Your events"}
              {section === "tours" && "Venue tours"}
              {section === "requests" && "Booking requests"}
              {section === "new" && "Submit a booking"}
            </h1>
            <p className="text-neutral-500 mt-2 text-sm">
              {section === "events" && "Track every step from booking to the big day."}
              {section === "tours" && "Schedule a visit and see the space in person."}
              {section === "requests" && "Everything you've sent the venue."}
              {section === "new" && "Tell us about your event and we'll be in touch."}
            </p>
          </div>
        )}

        {section === "events" && <EventsList events={events} stageIndex={stageIndex} onCancel={cancelEvent} />}
        {section === "tours" && <ToursView approvedRequests={approvedRequests} tours={tours} />}
        {section === "requests" && <RequestsList requests={requests} onNew={() => setSection("new")} />}
        {section === "new" && <NewBookingForm submitting={submitting} onSubmit={handleRequest} />}
      </main>
    </div>
  );
};

/* -------- Hero (Overview) -------- */
const Hero = ({ firstName, nextEvent, nextTour, stats, onJump }: {
  firstName: string; nextEvent: any; nextTour: any;
  stats: { events: number; tours: number; pending: number };
  onJump: (s: Section) => void;
}) => {
  const daysUntil = nextEvent ? Math.max(0, Math.ceil((new Date(nextEvent.event_date).getTime() - Date.now()) / 86400000)) : null;

  return (
    <div className="space-y-12">
      <div>
        <p className="text-sm text-neutral-500 mb-3">Welcome back</p>
        <h1 className="text-5xl md:text-7xl tracking-tight text-neutral-900 leading-[1.05] font-sans font-bold">
          Hello, <span className="text-neutral-400">{firstName}.</span>
        </h1>
        {nextEvent && daysUntil !== null && (
          <p className="text-neutral-500 mt-4 text-base md:text-lg max-w-xl">
            {daysUntil === 0 ? "Your event is today." : `${daysUntil} ${daysUntil === 1 ? "day" : "days"} until ${nextEvent.title}.`}
          </p>
        )}
        {!nextEvent && (
          <p className="text-neutral-500 mt-4 text-base md:text-lg max-w-xl">
            Let's plan something memorable. Submit a request when you're ready.
          </p>
        )}
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-px bg-neutral-200 border border-neutral-200 rounded-2xl overflow-hidden">
        <Stat label="Active events" value={stats.events} onClick={() => onJump("events")} />
        <Stat label="Upcoming tours" value={stats.tours} onClick={() => onJump("tours")} />
        <Stat label="Pending requests" value={stats.pending} onClick={() => onJump("requests")} />
      </div>

      {/* Next-up cards */}
      <div className="grid md:grid-cols-2 gap-4">
        <NextCard
          eyebrow="Next event"
          empty={!nextEvent}
          emptyText="No upcoming events yet."
          onClick={() => onJump("events")}
        >
          {nextEvent && (
            <>
              <p className="text-2xl font-medium text-neutral-900 mb-1">{nextEvent.title}</p>
              <p className="text-neutral-500 text-sm tabular-nums">
                {new Date(nextEvent.event_date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                {" · "}{nextEvent.guest_count} guests
              </p>
            </>
          )}
        </NextCard>
        <NextCard
          eyebrow="Next tour"
          empty={!nextTour}
          emptyText="No tours scheduled."
          onClick={() => onJump("tours")}
        >
          {nextTour && (
            <>
              <p className="text-2xl text-neutral-900 mb-1 tabular-nums font-sans font-bold">
                {new Date(nextTour.scheduled_at).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
              </p>
              <p className="text-neutral-500 text-sm">
                {new Date(nextTour.scheduled_at).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })} · {nextTour.status}
              </p>
            </>
          )}
        </NextCard>
      </div>

      {/* Quick actions */}
      <div className="flex flex-wrap gap-3 pt-4">
        <Button onClick={() => onJump("new")} className="rounded-full bg-neutral-900 hover:bg-neutral-800 text-white h-11 px-6">
          <CalendarPlus size={15} /> New booking request
        </Button>
        <Button variant="outline" onClick={() => onJump("tours")} className="rounded-full h-11 px-6 border-neutral-300 text-neutral-700 hover:text-neutral-900">
          <MapPin size={15} /> Schedule a tour
        </Button>
      </div>
    </div>
  );
};

const Stat = ({ label, value, onClick }: { label: string; value: number; onClick: () => void }) => (
  <button onClick={onClick} className="bg-white p-6 md:p-8 text-left hover:bg-neutral-50 transition-colors group">
    <p className="text-neutral-500 mb-2 text-sm">{label}</p>
    <p className="text-4xl md:text-5xl text-neutral-900 tabular-nums leading-none group-hover:text-neutral-700 font-bold">
      {value}
    </p>
  </button>
);

const NextCard = ({ eyebrow, empty, emptyText, onClick, children }: {
  eyebrow: string; empty: boolean; emptyText: string; onClick: () => void; children?: React.ReactNode;
}) => (
  <button onClick={onClick} className="group text-left bg-neutral-50 hover:bg-neutral-100 transition-colors rounded-2xl p-6 border border-neutral-200/70">
    <div className="flex items-start justify-between mb-4">
      <p className="text-xs text-neutral-500">{eyebrow}</p>
      <ArrowUpRight size={16} className="text-neutral-400 group-hover:text-neutral-900 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all" />
    </div>
    {empty ? <p className="text-neutral-400 italic text-sm">{emptyText}</p> : children}
  </button>
);

/* -------- Events -------- */
const EventCard = ({ ev, stageIndex, onCancel }: { ev: any; stageIndex: (s: Stage) => number; onCancel: (id: string) => void }) => {
  const isCancelled = ev.status === "cancelled";
  const isComplete = ev.status === "complete";
  const idx = stageIndex(ev.status);
  return (
    <div className={`rounded-2xl border border-neutral-200 bg-white p-6 md:p-8 ${isCancelled || isComplete ? "opacity-75" : ""}`}>
      <div className="flex justify-between items-start mb-6 gap-4">
        <div>
          <h3 className="text-2xl font-medium text-neutral-900 tracking-tight">{ev.title}</h3>
          <p className="text-neutral-500 text-sm mt-1">
            {ev.event_type} · {new Date(ev.event_date).toLocaleDateString()} · {ev.guest_count} guests
          </p>
          {isCancelled && <p className="text-xs text-red-600 mt-2">Cancelled</p>}
          {isComplete && <p className="text-xs text-lime-700 mt-2">Completed</p>}
        </div>
        {!isCancelled && !isComplete && (
          <Button variant="ghost" size="sm" onClick={() => onCancel(ev.id)} className="rounded-full text-neutral-500 hover:bg-neutral-100 hover:text-red-600">
            <X size={14} /> Cancel
          </Button>
        )}
      </div>
      {!isCancelled && (
        <ol className="grid grid-cols-2 md:grid-cols-5 gap-4 pt-4 border-t border-neutral-100">
          {STAGES.map((s, i) => {
            const done = i < idx || isComplete;
            const current = !isComplete && i === idx;
            return (
              <li key={s.key} className="flex flex-col items-start gap-2">
                {done ? <CheckCircle2 className="text-neutral-900" size={20} />
                  : current ? <Clock className="text-neutral-900" size={20} />
                  : <Circle className="text-neutral-300" size={20} />}
                <span className={`text-xs ${current ? "text-neutral-900 font-medium" : done ? "text-neutral-700" : "text-neutral-400"}`}>
                  {s.label}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      {ev.notes && <p className="mt-6 text-sm text-neutral-600 italic border-l-2 border-neutral-300 pl-4">{ev.notes}</p>}
    </div>
  );
};

const EventsList = ({ events, stageIndex, onCancel }: { events: any[]; stageIndex: (s: Stage) => number; onCancel: (id: string) => void }) => {
  if (events.length === 0) return <Empty icon={CheckCircle2} title="No events yet" body="Once a booking request is approved, your event will appear here." />;
  const upcoming = events.filter((e) => e.status !== "complete" && e.status !== "cancelled");
  const past = events.filter((e) => e.status === "complete" || e.status === "cancelled");
  return (
    <div className="space-y-10">
      {upcoming.length > 0 && (
        <section className="space-y-4">
          {past.length > 0 && <p className="text-xs uppercase tracking-wide text-neutral-500">Upcoming</p>}
          {upcoming.map((ev) => <EventCard key={ev.id} ev={ev} stageIndex={stageIndex} onCancel={onCancel} />)}
        </section>
      )}
      {past.length > 0 && (
        <section className="space-y-4">
          <p className="text-xs uppercase tracking-wide text-neutral-500">Past events</p>
          {past.map((ev) => <EventCard key={ev.id} ev={ev} stageIndex={stageIndex} onCancel={onCancel} />)}
        </section>
      )}
    </div>
  );
};

/* -------- Tours -------- */
const ToursView = ({ approvedRequests, tours }: { approvedRequests: any[]; tours: any[] }) => {
  const active = tours.filter((t) => ["requested", "approved", "rescheduled"].includes(t.status));
  const past = tours.filter((t) => ["completed", "rejected", "cancelled"].includes(t.status));
  return (
    <div className="space-y-12">
      {(approvedRequests.length > 0 || tours.length === 0 || active.length > 0) && (
        <div className="[&_section]:!mb-0 [&_h2]:!hidden [&>div>div]:!rounded-2xl [&>div>div]:!border-neutral-200 [&>div>div]:!bg-white">
          <ScheduleTourCard approvedRequests={approvedRequests} />
        </div>
      )}
      {approvedRequests.length === 0 && tours.length > 0 && active.length === 0 && (
        <Empty icon={MapPin} title="No active tours" body="Your completed, rejected, or cancelled tour requests are listed below." />
      )}

      {past.length > 0 && (
        <section>
          <p className="text-xs text-neutral-500 mb-4">Past tours</p>
          <ul className="space-y-2">
            {past.map((t) => {
              const when = t.scheduled_at ? new Date(t.scheduled_at) : null;
              return (
                <li key={t.id} className="rounded-xl border border-neutral-200 p-4 bg-white flex justify-between items-start gap-3">
                  <p className="text-neutral-700 text-sm tabular-nums">
                    {when ? `${when.toLocaleDateString("en-US", { month: "short", day: "numeric" })} · ${when.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}` : "Time TBD"}
                  </p>
                  <span className={`text-[10px] uppercase tracking-wide px-2.5 py-1 rounded-full shrink-0 ${
                    t.status === "approved" ? "bg-lime-600 text-white"
                      : t.status === "rejected" || t.status === "cancelled" ? "bg-red-50 text-red-600"
                      : "bg-amber-100 text-amber-700"
                  }`}>{t.status}</span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
};

/* -------- Requests -------- */
const RequestsList = ({ requests, onNew }: { requests: any[]; onNew: () => void }) => {
  if (requests.length === 0) {
    return (
      <Empty icon={Inbox} title="No requests yet" body="Send your first booking request to get started." action={
        <Button onClick={onNew} className="rounded-full bg-neutral-900 hover:bg-neutral-800 text-white mt-4">
          <CalendarPlus size={14} /> Submit a request
        </Button>
      } />
    );
  }
  return (
    <ul className="space-y-3">
      {requests.map((r) => (
        <li key={r.id} className="rounded-2xl border border-neutral-200 p-5 bg-white flex justify-between items-start gap-4">
          <div>
            <p className="text-neutral-900 font-medium">{r.event_type}</p>
            <p className="text-neutral-500 text-sm mt-1 tabular-nums">
              {new Date(r.event_date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })} · {r.guest_count} guests
            </p>
            {r.message && <p className="text-neutral-500 text-sm mt-2 italic line-clamp-2">"{r.message}"</p>}
          </div>
          <span className={`text-[10px] uppercase tracking-wide px-2.5 py-1 rounded-full shrink-0 ${
            r.status === "approved" ? "bg-lime-600 text-white"
              : r.status === "rejected" ? "bg-red-50 text-red-600"
              : "bg-amber-100 text-amber-700"
          }`}>
            {r.status}
          </span>
        </li>
      ))}
    </ul>
  );
};

/* -------- New booking -------- */
const NewBookingForm = ({ submitting, onSubmit }: { submitting: boolean; onSubmit: (e: React.FormEvent<HTMLFormElement>) => void }) => (
  <form onSubmit={onSubmit} className="space-y-5 rounded-2xl border border-neutral-200 p-8 bg-white max-w-2xl">
    <div className="grid sm:grid-cols-2 gap-5">
      <div>
        <Label htmlFor="event_type" className="text-neutral-700">Event type</Label>
        <Input id="event_type" name="event_type" required maxLength={100} placeholder="Wedding, gala…" className="rounded-xl border-neutral-300 h-11 mt-1.5" />
      </div>
      <div>
        <Label htmlFor="event_date" className="text-neutral-700">Event date</Label>
        <Input id="event_date" name="event_date" type="date" required className="rounded-xl border-neutral-300 h-11 mt-1.5" />
      </div>
    </div>
    <div>
      <Label htmlFor="guest_count" className="text-neutral-700">
        Guest count <span className="text-neutral-400 font-normal text-sm">(max 600)</span>
      </Label>
      <Input
        id="guest_count" name="guest_count" type="number" min={1} max={600} required
        className="rounded-xl border-neutral-300 h-11 mt-1.5"
        onInput={(e) => { const el = e.currentTarget; if (Number(el.value) > 600) el.value = "600"; }}
      />
    </div>
    <div>
      <Label htmlFor="message" className="text-neutral-700">Message <span className="text-neutral-400 font-normal text-sm">(optional)</span></Label>
      <Textarea id="message" name="message" maxLength={1000} rows={5} placeholder="Vibe, must-haves, questions…" className="rounded-xl border-neutral-300 mt-1.5" />
    </div>
    <Button type="submit" disabled={submitting} className="rounded-full bg-neutral-900 hover:bg-neutral-800 text-white h-11 px-6">
      {submitting ? "Submitting…" : "Submit request"}
    </Button>
  </form>
);

const Empty = ({ icon: Icon, title, body, action }: { icon: any; title: string; body: string; action?: React.ReactNode }) => (
  <div className="rounded-2xl border border-dashed border-neutral-200 p-12 text-center bg-neutral-50/40">
    <Icon className="text-neutral-300 mx-auto mb-4" size={32} strokeWidth={1.25} />
    <p className="text-xl font-medium text-neutral-900 mb-2">{title}</p>
    <p className="text-neutral-500 text-sm max-w-sm mx-auto">{body}</p>
    {action}
  </div>
);

export default Dashboard;
