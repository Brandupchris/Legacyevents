import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Check, X, Plus, Mail, Inbox, CalendarCheck, Clock, ArrowUpRight, Copy, UserPlus, MapPin, CalendarRange, Home, LogOut, Sparkles, AlertCircle, FolderOpen, Folder, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "@/hooks/use-toast";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import { AvailabilityPanel } from "@/components/owner/AvailabilityPanel";
import { ToursPanel } from "@/components/owner/ToursPanel";

type Stage = "booking_confirmed" | "planning" | "setup" | "day_of" | "complete";
type Section = "overview" | "requests" | "availability" | "tours" | "events" | "clients" | "invites";

const STAGES: Stage[] = ["booking_confirmed", "planning", "setup", "day_of", "complete"];
const STAGE_LABEL: Record<Stage, string> = {
  booking_confirmed: "Booking confirmed",
  planning: "Planning",
  setup: "Setup",
  day_of: "Day of",
  complete: "Complete",
};

const NAV: { key: Section; label: string }[] = [
  { key: "overview", label: "Overview" },
  { key: "requests", label: "Requests" },
  { key: "availability", label: "Availability" },
  { key: "tours", label: "Tours" },
  { key: "events", label: "Events" },
  { key: "clients", label: "Client folders" },
  { key: "invites", label: "Staff" },
];

const inviteSchema = z.object({ email: z.string().trim().email().max(255) });

const Owner = () => {
  const { user, signOut } = useAuth();
  const [section, setSection] = useState<Section>("overview");
  const [requests, setRequests] = useState<any[]>([]);
  const [events, setEvents] = useState<any[]>([]);
  const [invites, setInvites] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<Record<string, any>>({});
  const [pendingTourCount, setPendingTourCount] = useState(0);
  const [requestedTours, setRequestedTours] = useState<any[]>([]);
  const [ownerProfile, setOwnerProfile] = useState<any>(null);

  useEffect(() => { if (user) loadAll(); }, [user]);

  useRealtimeRefresh(
    ["booking_requests", "events", "owner_invites", "profiles", "tours"],
    () => { if (user) loadAll(); },
    "owner-console"
  );

  const loadAll = async () => {
    const [{ data: r }, { data: e }, { data: i }, { data: p }, { data: rt }, { data: me }] = await Promise.all([
      supabase.from("booking_requests").select("*").order("created_at", { ascending: false }),
      supabase.from("events").select("*").order("event_date", { ascending: true }),
      supabase.from("owner_invites").select("*").order("created_at", { ascending: false }),
      supabase.from("profiles").select("id,full_name,email,phone"),
      (supabase as any).from("tours").select("*").eq("status", "requested").order("created_at", { ascending: false }),
      supabase.from("profiles").select("full_name").eq("id", user!.id).maybeSingle(),
    ]);
    setRequests(r ?? []);
    setEvents(e ?? []);
    setInvites(i ?? []);
    setProfiles(Object.fromEntries((p ?? []).map((x: any) => [x.id, x])));
    setRequestedTours(rt ?? []);
    setPendingTourCount((rt ?? []).length);
    setOwnerProfile(me);
  };

  const approveRequest = async (req: any) => {
    const { error: e1 } = await supabase.from("booking_requests").update({
      status: "approved", reviewed_by: user!.id, reviewed_at: new Date().toISOString(),
    }).eq("id", req.id);
    if (e1) return toast({ title: "Failed", description: e1.message, variant: "destructive" });

    const { error: e2 } = await supabase.from("events").insert({
      customer_id: req.customer_id,
      request_id: req.id,
      title: `${req.event_type} — ${profiles[req.customer_id]?.full_name ?? "Customer"}`,
      event_type: req.event_type,
      event_date: req.event_date,
      guest_count: req.guest_count,
      created_by: user!.id,
    });
    if (e2) return toast({ title: "Failed to create event", description: e2.message, variant: "destructive" });
    toast({ title: "Approved & event created" });
    loadAll();
  };

  const rejectRequest = async (id: string) => {
    const { error } = await supabase.from("booking_requests").update({
      status: "rejected", reviewed_by: user!.id, reviewed_at: new Date().toISOString(),
    }).eq("id", id);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    toast({ title: "Rejected" });
    loadAll();
  };

  const updateStatus = async (eventId: string, status: Stage) => {
    const { error } = await supabase.from("events").update({ status }).eq("id", eventId);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    toast({ title: "Status updated" });
    loadAll();
  };

  const updateNotes = async (eventId: string, notes: string) => {
    const { error } = await supabase.from("events").update({ notes }).eq("id", eventId);
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    toast({ title: "Notes saved" });
  };

  const createInvite = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = inviteSchema.safeParse({ email: form.get("email") });
    if (!parsed.success) return toast({ title: "Invalid email", variant: "destructive" });
    const { error } = await supabase.from("owner_invites").insert({
      email: parsed.data.email.toLowerCase(),
      invited_by: user!.id,
    });
    if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    (e.target as HTMLFormElement).reset();
    toast({ title: "Invite created", description: "Share the code with the new coordinator." });
    loadAll();
  };

  const pending = useMemo(() => requests.filter((r) => r.status === "pending"), [requests]);
  const upcoming = useMemo(
    () => events.filter((e) => e.status !== "complete" && e.status !== "cancelled" && new Date(e.event_date) >= new Date(new Date().toDateString())),
    [events]
  );
  const todayEvents = useMemo(() => {
    const today = new Date().toDateString();
    return events.filter((e) => new Date(e.event_date).toDateString() === today && e.status !== "cancelled");
  }, [events]);

  const firstName = (ownerProfile?.full_name?.split(" ")[0]) ?? "there";
  const openInvites = invites.filter((i) => !i.used_at).length;

  const sectionMeta: Record<Section, { title: string; sub: string }> = {
    overview: { title: "Overview", sub: "" },
    requests: { title: "Booking requests", sub: "Approve or decline incoming inquiries." },
    availability: { title: "Availability", sub: "Open, reserve, or block dates across the year." },
    tours: { title: "Tour requests", sub: "Publish open slots and confirm guest tours." },
    events: { title: "Active events", sub: "Update status and notes for each event." },
    clients: { title: "Client folders", sub: "Completed events grouped by client, sorted A–Z." },
    invites: { title: "Staff invites", sub: "Invite coordinators with a one-time code." },
  };

  return (
    <div className="min-h-screen bg-white">
      {/* Top nav */}
      <header className="sticky top-0 z-20 bg-white/85 backdrop-blur border-b border-neutral-200">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/start" className="flex items-center gap-2 text-neutral-900">
            <div className="h-7 w-7 rounded-full bg-neutral-900 text-white flex items-center justify-center">
              <Sparkles size={13} strokeWidth={1.75} />
            </div>
            <span className="text-sm font-medium tracking-tight">Owner console</span>
          </Link>

          <nav className="hidden md:flex items-center gap-1">
            {NAV.map((n) => {
              const active = section === n.key;
              const badge =
                n.key === "requests" && pending.length > 0 ? pending.length :
                n.key === "tours" && pendingTourCount > 0 ? pendingTourCount :
                n.key === "events" && upcoming.length > 0 ? upcoming.length :
                n.key === "invites" && openInvites > 0 ? openInvites : null;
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
        {section === "overview" ? (
          <OverviewHero
            firstName={firstName}
            pending={pending}
            upcoming={upcoming}
            todayEvents={todayEvents}
            pendingTourCount={pendingTourCount}
            openInvites={openInvites}
            profiles={profiles}
            onJump={setSection}
          />
        ) : (
          <div className="mb-10">
            <h1 className="text-3xl md:text-4xl tracking-tight text-neutral-900 font-sans font-bold">
              {sectionMeta[section].title}
            </h1>
            <p className="text-neutral-500 mt-2 text-sm">{sectionMeta[section].sub}</p>
          </div>
        )}

        {section === "requests" && (
          <RequestsPanel
            pending={pending}
            all={requests}
            profiles={profiles}
            onApprove={approveRequest}
            onReject={rejectRequest}
          />
        )}

        {section === "availability" && (
          <div className="[&_.bg-canvas]:!bg-white [&_.border-hairline]:!border-neutral-200 [&_.bg-bone]:!bg-neutral-50">
            <AvailabilityPanel
              pendingRequests={pending}
              profiles={profiles}
              onApproveRequest={approveRequest}
            />
          </div>
        )}

        {section === "tours" && (
          <div className="[&_.bg-canvas]:!bg-white [&_.border-hairline]:!border-neutral-200 [&_.bg-bone]:!bg-neutral-50">
            <ToursPanel profiles={profiles} />
          </div>
        )}

        {section === "events" && (
          <EventsPanel
            events={events}
            pendingRequests={pending}
            profiles={profiles}
            onStatus={updateStatus}
            onNotes={updateNotes}
            onReload={loadAll}
            onApprove={approveRequest}
            onReject={rejectRequest}
            onJump={setSection}
          />
        )}

        {section === "clients" && (
          <ClientsPanel events={events} profiles={profiles} />
        )}

        {section === "invites" && (
          <InvitesPanel invites={invites} onCreate={createInvite} />
        )}
      </main>
    </div>
  );
};

/* -------- Overview hero (Today's actions) -------- */
const OverviewHero = ({ firstName, pending, upcoming, todayEvents, pendingTourCount, openInvites, profiles, onJump }: any) => {
  const today = new Date();
  const dateStr = today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  const nextRequest = pending[0];
  const nextEvent = upcoming[0];
  const actionsCount = pending.length + pendingTourCount;

  return (
    <div className="space-y-12">
      <div>
        <p className="text-sm text-neutral-500 mb-3">{dateStr}</p>
        <h1 className="text-5xl md:text-7xl tracking-tight text-neutral-900 leading-[1.05] font-sans font-bold">
          Hello, <span className="text-neutral-400">{firstName}.</span>
        </h1>
        <p className="text-neutral-500 mt-4 text-base md:text-lg max-w-xl">
          {actionsCount === 0
            ? "You're all caught up — no pending actions today."
            : `${actionsCount} ${actionsCount === 1 ? "item needs" : "items need"} your attention.`}
          {todayEvents.length > 0 && ` ${todayEvents.length} ${todayEvents.length === 1 ? "event is" : "events are"} happening today.`}
        </p>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-px bg-neutral-200 border border-neutral-200 rounded-2xl overflow-hidden">
        <Stat label="Pending requests" value={pending.length} onClick={() => onJump("requests")} />
        <Stat label="Tour requests" value={pendingTourCount} onClick={() => onJump("tours")} />
        <Stat label="Upcoming events" value={upcoming.length} onClick={() => onJump("events")} />
        <Stat label="Open invites" value={openInvites} onClick={() => onJump("invites")} />
      </div>

      {/* Today section */}
      {todayEvents.length > 0 && (
        <div className="rounded-2xl border border-neutral-900 bg-neutral-900 text-white p-6 md:p-8">
          <div className="flex items-start justify-between mb-5">
            <div>
              <p className="text-xs text-neutral-400 mb-2 uppercase tracking-wide">Today</p>
              <h2 className="text-2xl md:text-3xl font-sans font-bold tracking-tight">
                {todayEvents.length} {todayEvents.length === 1 ? "event" : "events"} happening
              </h2>
            </div>
            <button onClick={() => onJump("events")} className="text-neutral-400 hover:text-white transition-colors">
              <ArrowUpRight size={20} />
            </button>
          </div>
          <div className="space-y-3">
            {todayEvents.map((e: any) => (
              <div key={e.id} className="flex items-center justify-between border-t border-neutral-700 pt-3">
                <div>
                  <p className="font-medium">{e.title}</p>
                  <p className="text-neutral-400 text-sm tabular-nums">{e.guest_count} guests · {STAGE_LABEL[e.status as Stage]}</p>
                </div>
                <span className="text-xs uppercase tracking-wide text-neutral-400">{e.event_type}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Next-up cards */}
      <div className="grid md:grid-cols-2 gap-4">
        <NextCard
          eyebrow="Next request"
          empty={!nextRequest}
          emptyText="No pending requests."
          onClick={() => onJump("requests")}
          accent
        >
          {nextRequest && (
            <>
              <p className="text-neutral-900 mb-1 font-sans font-bold text-xl">{profiles[nextRequest.customer_id]?.full_name ?? "Customer"}</p>
              <p className="text-neutral-500 text-sm tabular-nums">
                {nextRequest.event_type} · {new Date(nextRequest.event_date).toLocaleDateString("en-US", { month: "long", day: "numeric" })} · {nextRequest.guest_count} guests
              </p>
            </>
          )}
        </NextCard>
        <NextCard
          eyebrow="Next event"
          empty={!nextEvent}
          emptyText="No upcoming events."
          onClick={() => onJump("events")}
        >
          {nextEvent && (
            <>
              <p className="text-2xl text-neutral-900 mb-1 font-bold">{nextEvent.title}</p>
              <p className="text-neutral-500 text-sm tabular-nums">
                {new Date(nextEvent.event_date).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })} · {STAGE_LABEL[nextEvent.status as Stage]}
              </p>
            </>
          )}
        </NextCard>
      </div>

      {/* Quick actions */}
      <div className="flex flex-wrap gap-3 pt-4">
        <Button onClick={() => onJump("availability")} className="rounded-full bg-neutral-900 hover:bg-neutral-800 text-white h-11 px-6">
          <CalendarRange size={15} /> Manage availability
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

const NextCard = ({ eyebrow, empty, emptyText, onClick, accent, children }: {
  eyebrow: string; empty: boolean; emptyText: string; onClick: () => void; accent?: boolean; children?: React.ReactNode;
}) => (
  <button onClick={onClick} className={`group text-left transition-colors rounded-2xl p-6 border ${accent && !empty ? "bg-white hover:bg-neutral-50 border-neutral-900/20 ring-1 ring-neutral-900/10" : "bg-neutral-50 hover:bg-neutral-100 border-neutral-200/70"}`}>
    <div className="flex items-start justify-between mb-4">
      <p className="text-xs text-neutral-500 flex items-center gap-1.5">
        {accent && !empty && <AlertCircle size={12} className="text-neutral-900" />}
        {eyebrow}
      </p>
      <ArrowUpRight size={16} className="text-neutral-400 group-hover:text-neutral-900 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 transition-all" />
    </div>
    {empty ? <p className="text-neutral-400 italic text-sm">{emptyText}</p> : children}
  </button>
);

/* -------- Requests -------- */
const RequestsPanel = ({ pending, all, profiles, onApprove, onReject }: any) => {
  const reviewed = all.filter((r: any) => r.status !== "pending").slice(0, 10);
  return (
    <div className="space-y-12">
      <section>
        <SubLabel count={pending.length}>Pending</SubLabel>
        {pending.length === 0 ? (
          <Empty icon={Inbox} title="All caught up" body="No pending booking requests right now." />
        ) : (
          <div className="space-y-3">
            {pending.map((r: any) => (
              <div key={r.id} className="rounded-2xl border border-neutral-200 bg-white p-6 md:p-7 flex flex-col md:flex-row md:items-center gap-5 justify-between hover:border-neutral-300 transition-colors">
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-3 mb-1.5 flex-wrap">
                    <p className="text-neutral-900 font-bold">{profiles[r.customer_id]?.full_name ?? "Customer"}</p>
                    <span className="text-[10px] uppercase tracking-wide text-neutral-400">{r.event_type}</span>
                  </div>
                  <p className="text-neutral-500 text-sm tabular-nums">
                    {new Date(r.event_date).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                    <span className="text-neutral-300 mx-2">·</span>
                    {r.guest_count} guests
                    <span className="text-neutral-300 mx-2">·</span>
                    {profiles[r.customer_id]?.email}
                  </p>
                  {r.message && (
                    <p className="text-neutral-600 text-sm mt-3 italic border-l-2 border-neutral-200 pl-3">"{r.message}"</p>
                  )}
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button size="sm" onClick={() => onApprove(r)} className="rounded-full bg-neutral-900 hover:bg-neutral-800 text-white"><Check size={14} /> Approve</Button>
                  <Button size="sm" variant="outline" onClick={() => onReject(r.id)} className="rounded-full border-neutral-300"><X size={14} /> Decline</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {reviewed.length > 0 && (
        <section>
          <SubLabel>Recently reviewed</SubLabel>
          <ul className="space-y-2">
            {reviewed.map((r: any) => (
              <li key={r.id} className="rounded-xl border border-neutral-200 bg-white px-5 py-3.5 flex justify-between items-center text-sm gap-4">
                <div className="flex items-baseline gap-3 min-w-0 flex-wrap">
                  <span className="text-neutral-900 truncate">{profiles[r.customer_id]?.full_name ?? "Customer"}</span>
                  <span className="text-neutral-400 text-xs uppercase tracking-wide">{r.event_type}</span>
                  <span className="text-neutral-400 text-xs tabular-nums hidden sm:inline">{new Date(r.event_date).toLocaleDateString()}</span>
                </div>
                <span className={`text-[10px] uppercase tracking-wide px-2.5 py-1 rounded-full shrink-0 ${
                  r.status === "approved" ? "bg-lime-600 text-white" : "bg-red-50 text-red-600"
                }`}>
                  {r.status}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};

const SubLabel = ({ children, count }: any) => (
  <div className="flex items-baseline gap-3 mb-5">
    <h2 className="text-xl text-neutral-900 tracking-tight font-sans font-bold">{children}</h2>
    {typeof count === "number" && (
      <span className="text-[10px] uppercase tracking-wide text-neutral-400 tabular-nums">— {String(count).padStart(2, "0")}</span>
    )}
  </div>
);

const Empty = ({ icon: Icon, title, body, action }: { icon: any; title: string; body: string; action?: React.ReactNode }) => (
  <div className="rounded-2xl border border-dashed border-neutral-200 p-12 text-center bg-neutral-50/40">
    <Icon className="text-neutral-300 mx-auto mb-4" size={32} strokeWidth={1.25} />
    <p className="text-xl font-medium text-neutral-900 mb-2">{title}</p>
    <p className="text-neutral-500 text-sm max-w-sm mx-auto">{body}</p>
    {action}
  </div>
);

/* -------- Events -------- */
type EventTab = "requested" | Stage;
const EVENT_TABS: EventTab[] = ["requested", ...STAGES];
const EVENT_TAB_LABEL: Record<EventTab, string> = {
  requested: "Requested",
  ...STAGE_LABEL,
};

const EventsPanel = ({ events, pendingRequests, profiles, onStatus, onNotes, onReload, onApprove, onReject }: any) => {
  const [activeStage, setActiveStage] = useState<EventTab>("requested");
  const counts: Record<EventTab, number> = {
    requested: pendingRequests?.length ?? 0,
    booking_confirmed: 0, planning: 0, setup: 0, day_of: 0, complete: 0,
  };
  STAGES.forEach((s) => { counts[s] = events.filter((e: any) => e.status === s).length; });
  const filtered = activeStage === "requested"
    ? []
    : events.filter((e: any) => e.status === activeStage);

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <p className="text-neutral-500 text-sm">Filter by stage, or confirm a new booking and create the guest's account.</p>
        <NewGuestEventDialog onCreated={onReload} />
      </div>

      {/* Stage tabs */}
      <div className="flex flex-wrap gap-2">
        {EVENT_TABS.map((s) => (
          <button
            key={s}
            onClick={() => setActiveStage(s)}
            className={`px-4 py-2 text-sm rounded-full transition-colors ${
              activeStage === s
                ? "bg-neutral-900 text-white font-sans font-bold"
                : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
            }`}
          >
            {EVENT_TAB_LABEL[s]}
            <span className={`ml-2 text-[10px] tabular-nums ${activeStage === s ? "text-neutral-400" : "text-neutral-400"}`}>
              {counts[s]}
            </span>
          </button>
        ))}
      </div>

      {activeStage === "requested" ? (
        <RequestedEventsList requests={pendingRequests ?? []} profiles={profiles} onApprove={onApprove} onReject={onReject} />
      ) : filtered.length === 0 ? (
        <Empty icon={CalendarCheck} title={`No events in "${STAGE_LABEL[activeStage]}"`} body="Move events through stages as you plan, set up, and wrap." />
      ) : (
        <div className="space-y-4">
          {filtered.map((ev: any) => {
            const customer = profiles[ev.customer_id] ?? {};
            const eventDate = new Date(ev.event_date);
            return (
              <article key={ev.id} className="rounded-2xl border border-neutral-200 bg-white p-6 md:p-8">
                <header className="flex justify-between items-start mb-6 gap-4 flex-wrap">
                  <div>
                    <div className="flex items-baseline gap-2 mb-2">
                      <span className="text-[10px] uppercase tracking-wide text-neutral-400">{ev.event_type}</span>
                      <span className="text-neutral-300 text-xs">·</span>
                      <span className="text-[10px] uppercase tracking-wide text-neutral-500">{STAGE_LABEL[ev.status as Stage]}</span>
                    </div>
                    <h3 className="text-2xl md:text-3xl font-sans font-bold text-neutral-900 tracking-tight">{ev.title}</h3>
                  </div>
                </header>

                {/* Three-column info */}
                <div className="grid sm:grid-cols-3 gap-4 mb-6">
                  <InfoTile label="Date">
                    <p className="text-lg text-neutral-900 tabular-nums font-bold">
                      {eventDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </p>
                    <p className="text-neutral-500 text-xs mt-0.5">{eventDate.toLocaleDateString("en-US", { weekday: "long" })}</p>
                  </InfoTile>
                  <InfoTile label="Guests">
                    <p className="text-lg text-neutral-900 tabular-nums font-bold">{ev.guest_count}</p>
                    <p className="text-neutral-500 text-xs mt-0.5">expected</p>
                  </InfoTile>
                  <InfoTile label="Customer">
                    <p className="text-lg text-neutral-900 truncate font-bold">{customer.full_name ?? "—"}</p>
                    {customer.email && <p className="text-neutral-500 text-xs mt-0.5 truncate">{customer.email}</p>}
                  </InfoTile>
                </div>

                {/* Stage progress */}
                <div className="mb-6">
                  <div className="flex items-center gap-1">
                    {STAGES.map((s) => {
                      const reached = STAGES.indexOf(ev.status as Stage) >= STAGES.indexOf(s);
                      const current = ev.status === s;
                      return (
                        <div key={s} className="flex-1 flex flex-col gap-1.5">
                          <div className={`h-[2px] rounded-full ${reached ? "bg-neutral-900" : "bg-neutral-200"}`} />
                          <span className={`text-[9px] uppercase tracking-wide ${current ? "text-neutral-900 font-medium" : reached ? "text-neutral-600" : "text-neutral-400"}`}>
                            {STAGE_LABEL[s]}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Update controls */}
                <div className="grid md:grid-cols-[280px_1fr] gap-4 pt-6 border-t border-neutral-100">
                  <div>
                    <Label className="text-xs text-neutral-500 mb-2 block">Stage</Label>
                    <Select value={ev.status} onValueChange={(v) => onStatus(ev.id, v as Stage)}>
                      <SelectTrigger className="rounded-xl border-neutral-300 h-10"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {STAGES.map((s) => <SelectItem key={s} value={s}>{STAGE_LABEL[s]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label className="text-xs text-neutral-500 mb-2 block">Notes for customer</Label>
                    <Textarea
                      defaultValue={ev.notes ?? ""}
                      rows={2}
                      placeholder="Share an update with the customer…"
                      className="rounded-xl border-neutral-300 resize-none"
                      onBlur={(e) => e.target.value !== (ev.notes ?? "") && onNotes(ev.id, e.target.value)}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* -------- Requested events list (inside Events panel) -------- */
const RequestedEventsList = ({ requests, profiles, onApprove, onReject }: { requests: any[]; profiles: Record<string, any>; onApprove: (r: any) => void; onReject: (id: string) => void }) => {
  if (requests.length === 0) {
    return <Empty icon={Inbox} title="No event requests" body="New event requests from guests will appear here before they become confirmed bookings." />;
  }
  return (
    <div className="space-y-4">
      {requests.map((r) => {
        const customer = profiles[r.customer_id] ?? {};
        const eventDate = new Date(r.event_date);
        const created = new Date(r.created_at);
        return (
          <article key={r.id} className="rounded-2xl border border-neutral-200 bg-white p-6 md:p-8">
            <header className="flex justify-between items-start mb-6 gap-4 flex-wrap">
              <div>
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-[10px] uppercase tracking-wide text-neutral-400 capitalize">{r.event_type}</span>
                  <span className="text-neutral-300 text-xs">·</span>
                  <span className="text-[10px] uppercase tracking-wide text-neutral-500">Requested</span>
                </div>
                <h3 className="text-2xl md:text-3xl font-sans font-bold text-neutral-900 tracking-tight">
                  {customer.full_name ?? "Event request"}
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => onReject(r.id)}
                  className="rounded-full border-neutral-300 text-neutral-700 hover:bg-neutral-100 gap-1.5"
                >
                  <X size={14} /> Decline
                </Button>
                <Button
                  size="sm"
                  onClick={() => onApprove(r)}
                  className="rounded-full bg-neutral-900 hover:bg-neutral-800 text-white gap-1.5"
                >
                  <Check size={14} /> Approve
                </Button>
              </div>
            </header>

            <div className="grid sm:grid-cols-3 gap-4">
              <InfoTile label="Event date">
                <p className="text-lg text-neutral-900 tabular-nums font-bold">
                  {eventDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                </p>
                <p className="text-neutral-500 text-xs mt-0.5">
                  {eventDate.toLocaleDateString("en-US", { weekday: "long" })}
                </p>
              </InfoTile>
              <InfoTile label="Guests">
                <p className="text-lg text-neutral-900 tabular-nums font-bold">{r.guest_count}</p>
                <p className="text-neutral-500 text-xs mt-0.5">expected</p>
              </InfoTile>
              <InfoTile label="Customer">
                <p className="text-lg text-neutral-900 truncate font-bold">{customer.full_name ?? "—"}</p>
                {customer.email && <p className="text-neutral-500 text-xs mt-0.5 truncate">{customer.email}</p>}
              </InfoTile>
            </div>

            {r.message && (
              <div className="mt-6 pt-6 border-t border-neutral-100">
                <p className="text-[10px] uppercase tracking-wide text-neutral-400 mb-2">Guest message</p>
                <p className="text-sm text-neutral-700 whitespace-pre-wrap">{r.message}</p>
              </div>
            )}

            <p className="text-[10px] uppercase tracking-wide text-neutral-400 mt-6">
              Submitted {created.toLocaleDateString("en-US", { month: "short", day: "numeric" })} · {created.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
            </p>
          </article>
        );
      })}
    </div>
  );
};

const InfoTile = ({ label, children }: any) => (
  <div className="rounded-xl bg-neutral-50 border border-neutral-100 p-4">
    <p className="text-[10px] uppercase tracking-wide text-neutral-400 mb-2">{label}</p>
    {children}
  </div>
);

/* -------- Invites -------- */
const InvitesPanel = ({ invites, onCreate }: any) => {
  const copy = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: "Code copied" });
  };
  return (
    <div className="max-w-3xl space-y-10">
      <div className="rounded-2xl border border-neutral-200 bg-white p-7 md:p-8">
        <p className="text-xs text-neutral-500 mb-2">New invite</p>
        <h3 className="text-2xl font-sans font-bold text-neutral-900 mb-5 tracking-tight">Invite a coordinator</h3>
        <form onSubmit={onCreate} className="flex flex-col sm:flex-row gap-3">
          <Input
            name="email"
            type="email"
            placeholder="coordinator@email.com"
            required
            className="rounded-xl border-neutral-300 h-11"
          />
          <Button type="submit" className="rounded-full bg-neutral-900 hover:bg-neutral-800 text-white h-11 px-6"><Plus size={14} /> Generate code</Button>
        </form>
        <p className="text-neutral-500 text-xs mt-3">A one-time code is generated. Share it with the new staff member to claim owner access.</p>
      </div>

      {invites.length === 0 ? (
        <Empty icon={Mail} title="No invites yet" body="Generate one above to onboard a new coordinator." />
      ) : (
        <div>
          <SubLabel count={invites.length}>All invites</SubLabel>
          <ul className="space-y-2">
            {invites.map((inv: any) => (
              <li key={inv.id} className="rounded-xl border border-neutral-200 bg-white px-5 py-4 flex justify-between items-center gap-4">
                <div className="min-w-0 flex-1">
                  <p className="text-neutral-900 text-sm truncate">{inv.email}</p>
                  <button
                    onClick={() => copy(inv.invite_code)}
                    className="group inline-flex items-center gap-1.5 mt-1 text-neutral-500 hover:text-neutral-900 transition-colors"
                  >
                    <code className="text-[11px] tabular-nums tracking-wider bg-neutral-100 px-2 py-0.5 rounded">{inv.invite_code}</code>
                    <Copy size={11} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                </div>
                <span className={`text-[10px] uppercase tracking-wide px-2.5 py-1 rounded-full shrink-0 ${inv.used_at ? "bg-neutral-100 text-neutral-500" : "bg-neutral-900 text-white"}`}>
                  {inv.used_at ? "used" : "active"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

/* -------- New guest + event dialog -------- */
const guestEventSchema = z.object({
  full_name: z.string().trim().min(1, "Required").max(100),
  email: z.string().trim().email("Invalid email").max(255),
  phone: z.string().trim().max(30),
  password: z.string().min(8, "Min 8 characters").max(72),
  event_type: z.string().trim().min(1, "Required").max(80),
  event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date"),
  guest_count: z.coerce.number().int().positive().max(600),
  title: z.string().trim().max(160).optional(),
  notes: z.string().trim().max(2000).optional(),
});

const NewGuestEventDialog = ({ onCreated }: { onCreated: () => void }) => {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const raw = {
      full_name: form.get("full_name"),
      email: form.get("email"),
      phone: form.get("phone") ?? "",
      password: form.get("password"),
      event_type: form.get("event_type"),
      event_date: form.get("event_date"),
      guest_count: form.get("guest_count"),
      title: form.get("title") ?? "",
      notes: form.get("notes") ?? "",
    };
    const parsed = guestEventSchema.safeParse(raw);
    if (!parsed.success) {
      return toast({
        title: "Invalid input",
        description: parsed.error.errors[0].message,
        variant: "destructive",
      });
    }
    setSubmitting(true);
    const { data, error } = await supabase.functions.invoke("create-guest-event", {
      body: parsed.data,
    });
    setSubmitting(false);
    if (error || (data as any)?.error) {
      return toast({
        title: "Could not create",
        description: error?.message ?? JSON.stringify((data as any)?.error),
        variant: "destructive",
      });
    }
    toast({ title: "Guest account & event created", description: "Share the login with your guest." });
    setOpen(false);
    onCreated();
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="rounded-full bg-neutral-900 hover:bg-neutral-800 text-white h-10 px-5"><UserPlus size={14} /> New event + guest</Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl rounded-2xl border-neutral-200 bg-white max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <p className="text-xs text-neutral-500">Confirm booking</p>
          <DialogTitle className="font-sans font-bold text-2xl text-neutral-900 tracking-tight">Create guest account & event</DialogTitle>
          <DialogDescription className="text-neutral-500 text-sm">
            Set up the guest's login and lock in their date. They'll sign in with the email and password you set here.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 mt-2">
          <section>
            <p className="text-xs text-neutral-500 mb-3">Guest</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="g-name" className="text-xs">Full name *</Label>
                <Input id="g-name" name="full_name" required maxLength={100} className="rounded-xl border-neutral-300 mt-1" />
              </div>
              <div>
                <Label htmlFor="g-phone" className="text-xs">Phone</Label>
                <Input id="g-phone" name="phone" maxLength={30} className="rounded-xl border-neutral-300 mt-1" />
              </div>
              <div>
                <Label htmlFor="g-email" className="text-xs">Email *</Label>
                <Input id="g-email" name="email" type="email" required className="rounded-xl border-neutral-300 mt-1" />
              </div>
              <div>
                <Label htmlFor="g-pwd" className="text-xs">Password *</Label>
                <Input id="g-pwd" name="password" type="text" required minLength={8} placeholder="Min 8 chars" className="rounded-xl border-neutral-300 mt-1" />
              </div>
            </div>
          </section>

          <section>
            <p className="text-xs text-neutral-500 mb-3">Event</p>
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="g-type" className="text-xs">Event type *</Label>
                <Input id="g-type" name="event_type" required maxLength={80} placeholder="Wedding, Gala…" className="rounded-xl border-neutral-300 mt-1" />
              </div>
              <div>
                <Label htmlFor="g-count" className="text-xs">Guest count *</Label>
                <Input id="g-count" name="guest_count" type="number" min={1} max={600} required className="rounded-xl border-neutral-300 mt-1" />
              </div>
              <div>
                <Label htmlFor="g-date" className="text-xs">Event date *</Label>
                <Input id="g-date" name="event_date" type="date" required className="rounded-xl border-neutral-300 mt-1" />
              </div>
              <div>
                <Label htmlFor="g-title" className="text-xs">Title (optional)</Label>
                <Input id="g-title" name="title" maxLength={160} placeholder="Auto-generated if blank" className="rounded-xl border-neutral-300 mt-1" />
              </div>
            </div>
            <div className="mt-3">
              <Label htmlFor="g-notes" className="text-xs">Notes (optional)</Label>
              <Textarea id="g-notes" name="notes" rows={2} maxLength={2000} className="rounded-xl border-neutral-300 resize-none mt-1" />
            </div>
          </section>

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="rounded-full border-neutral-300">Cancel</Button>
            <Button type="submit" disabled={submitting} className="rounded-full bg-neutral-900 hover:bg-neutral-800 text-white">
              {submitting ? "Creating…" : "Create account & event"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

/* -------- Clients folders panel -------- */
const ClientsPanel = ({ events, profiles }: { events: any[]; profiles: Record<string, any> }) => {
  const [openId, setOpenId] = useState<string | null>(null);

  const folders = useMemo(() => {
    const completed = events.filter((e) => e.status === "complete");
    const byCustomer = new Map<string, any[]>();
    completed.forEach((e) => {
      const list = byCustomer.get(e.customer_id) ?? [];
      list.push(e);
      byCustomer.set(e.customer_id, list);
    });
    const arr = Array.from(byCustomer.entries()).map(([customer_id, evs]) => {
      const profile = profiles[customer_id];
      const fullName = profile?.full_name ?? "Unknown client";
      const firstName = fullName.trim().split(/\s+/)[0] ?? fullName;
      const sortedEvents = [...evs].sort(
        (a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime()
      );
      return { customer_id, fullName, firstName, email: profile?.email, events: sortedEvents };
    });
    arr.sort((a, b) => a.firstName.localeCompare(b.firstName, undefined, { sensitivity: "base" }));
    return arr;
  }, [events, profiles]);

  if (folders.length === 0) {
    return (
      <div className="rounded-2xl border border-neutral-200 bg-neutral-50 p-12 text-center">
        <FolderOpen size={28} className="mx-auto text-neutral-400 mb-3" strokeWidth={1.5} />
        <p className="text-neutral-900 font-bold">No client folders yet</p>
        <p className="text-neutral-500 text-sm mt-1">
          Folders are created automatically when you mark an event as complete.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {folders.map((f) => {
        const isOpen = openId === f.customer_id;
        return (
          <div key={f.customer_id} className="rounded-2xl border border-neutral-200 bg-white overflow-hidden">
            <button
              onClick={() => setOpenId(isOpen ? null : f.customer_id)}
              className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-neutral-50 transition-colors"
            >
              <div className="h-10 w-10 rounded-lg bg-neutral-100 flex items-center justify-center shrink-0">
                {isOpen ? <FolderOpen size={18} className="text-neutral-700" strokeWidth={1.5} /> : <Folder size={18} className="text-neutral-700" strokeWidth={1.5} />}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-neutral-900 font-bold truncate">{f.fullName}</p>
                {f.email && <p className="text-neutral-500 text-xs truncate">{f.email}</p>}
              </div>
              <span className="text-xs text-neutral-500 tabular-nums">
                {f.events.length} {f.events.length === 1 ? "event" : "events"}
              </span>
              <ChevronRight
                size={16}
                className={`text-neutral-400 transition-transform ${isOpen ? "rotate-90" : ""}`}
              />
            </button>
            {isOpen && (
              <div className="border-t border-neutral-200 divide-y divide-neutral-100">
                {f.events.map((ev) => {
                  const d = new Date(ev.event_date);
                  return (
                    <div key={ev.id} className="px-5 py-3 flex items-center gap-4">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-neutral-900 font-medium truncate">{ev.title}</p>
                        <p className="text-xs text-neutral-500 mt-0.5 capitalize">{ev.event_type}</p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="text-sm text-neutral-900 tabular-nums">
                          {d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                        </p>
                        <p className="text-xs text-neutral-500 mt-0.5">
                          {ev.guest_count} guests
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default Owner;
