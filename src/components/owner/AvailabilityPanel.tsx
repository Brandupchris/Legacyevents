import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, X, Calendar as CalIcon, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";
import { useRealtimeRefresh } from "@/hooks/useRealtimeRefresh";
import { AvailabilityCalendar, AvailabilityLegend, AvailabilityRecord, DayStatus } from "@/components/availability/AvailabilityCalendar";

interface Props {
  pendingRequests: any[];
  profiles: Record<string, any>;
  onApproveRequest: (req: any) => Promise<any>;
}

export const AvailabilityPanel = ({ pendingRequests, profiles, onApproveRequest }: Props) => {
  const { user } = useAuth();
  const [year, setYear] = useState(new Date().getFullYear());
  const [records, setRecords] = useState<Record<string, AvailabilityRecord & { id?: string }>>({});
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkStatus, setBulkStatus] = useState<DayStatus>("blocked");
  const [bulkNotes, setBulkNotes] = useState("");

  const load = async () => {
    const { data, error } = await supabase
      .from("availability")
      .select("id,date,status,notes")
      .gte("date", `${year}-01-01`)
      .lte("date", `${year}-12-31`);
    if (error) return toast({ title: "Load failed", description: error.message, variant: "destructive" });
    setRecords(Object.fromEntries((data ?? []).map((r: any) => [r.date, r])));
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [year]);
  useRealtimeRefresh(["availability"], load, "owner-availability");

  const toggleSelect = (iso: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(iso)) next.delete(iso); else next.add(iso);
      return next;
    });
  };

  const upsertOne = async (iso: string, status: DayStatus, notes?: string) => {
    const existing = records[iso];
    if (status === "available" && existing) {
      // Reset to default by deleting the row
      const { error } = await supabase.from("availability").delete().eq("date", iso);
      if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    } else if (existing) {
      const { error } = await supabase
        .from("availability")
        .update({ status, notes: notes ?? existing.notes ?? null })
        .eq("date", iso);
      if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    } else {
      const { error } = await supabase.from("availability").insert({
        date: iso, status, notes: notes ?? null, created_by: user!.id,
      });
      if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    }
    load();
  };

  const cycleDay = async (iso: string) => {
    const current = records[iso]?.status ?? "available";
    const next: DayStatus =
      current === "available" ? "blocked" :
      current === "blocked" ? "reserved" : "available";
    await upsertOne(iso, next);
    toast({ title: `${iso} → ${next}` });
  };

  const handleDayClick = (iso: string) => {
    if (selected.size > 0 || bulkOpen) {
      toggleSelect(iso);
    } else {
      cycleDay(iso);
    }
  };

  const applyBulk = async () => {
    if (selected.size === 0) return;
    const dates = [...selected];
    // Delete existing rows for these dates first
    const { error: delErr } = await supabase.from("availability").delete().in("date", dates);
    if (delErr) return toast({ title: "Failed", description: delErr.message, variant: "destructive" });

    if (bulkStatus !== "available") {
      const rows = dates.map((d) => ({
        date: d, status: bulkStatus, notes: bulkNotes || null, created_by: user!.id,
      }));
      const { error } = await supabase.from("availability").insert(rows);
      if (error) return toast({ title: "Failed", description: error.message, variant: "destructive" });
    }
    toast({ title: `Updated ${dates.length} day${dates.length > 1 ? "s" : ""}` });
    setSelected(new Set());
    setBulkNotes("");
    setBulkOpen(false);
    load();
  };

  const clearSelection = () => setSelected(new Set());

  const requestsForCalendar = useMemo(() => {
    const map: Record<string, any[]> = {};
    pendingRequests.forEach((r) => {
      if (!map[r.event_date]) map[r.event_date] = [];
      map[r.event_date].push(r);
    });
    return map;
  }, [pendingRequests]);

  const approveAndReserve = async (req: any) => {
    await onApproveRequest(req);
    // Mark date reserved
    await upsertOne(req.event_date, "reserved", `${req.event_type} — ${profiles[req.customer_id]?.full_name ?? "Customer"}`);
  };

  return (
    <div className="space-y-10">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-hairline">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setYear((y) => y - 1)}
            className="h-9 w-9 flex items-center justify-center border border-hairline bg-canvas hover:bg-ink hover:text-canvas transition-colors"
          >
            <ChevronLeft size={16} />
          </button>
          <span className="text-2xl font-sans font-black tabular-nums text-ink">{year}</span>
          <button
            onClick={() => setYear((y) => y + 1)}
            className="h-9 w-9 flex items-center justify-center border border-hairline bg-canvas hover:bg-ink hover:text-canvas transition-colors"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {selected.size > 0 ? (
            <>
              <span className="eyebrow text-[10px] text-ink/60">
                {selected.size} selected
              </span>
              <Button size="sm" className="rounded-none" onClick={() => setBulkOpen(true)}>
                Bulk update
              </Button>
              <Button size="sm" variant="outline" className="rounded-none border-hairline" onClick={clearSelection}>
                <X size={14} /> Clear
              </Button>
            </>
          ) : (
            <p className="text-xs text-ink/50 italic">
              Click a day to cycle status · Shift-click multiple to bulk edit
            </p>
          )}
        </div>
      </div>

      <AvailabilityLegend />

      <AvailabilityCalendar
        year={year}
        availability={records}
        selectedDates={selected}
        mutePast={false}
        onDayClick={handleDayClick}
      />

      <div className="text-xs text-ink/55 leading-relaxed bg-bone border border-hairline p-4">
        <strong className="text-ink">Tip:</strong> A single click cycles a day through Available → Blocked → Reserved.
        To bulk-edit, click multiple days first (they'll outline in clay), then press <em>Bulk update</em>.
      </div>

      {/* Pending requests with quick-approve */}
      {pendingRequests.length > 0 && (
        <section>
          <div className="flex items-baseline gap-3 mb-5">
            <h2 className="font-display text-2xl text-ink tracking-tight">Pending inquiries</h2>
            <span className="eyebrow text-[10px] text-ink/40 tabular-nums">
              — {String(pendingRequests.length).padStart(2, "0")}
            </span>
          </div>
          <div className="border border-hairline bg-canvas divide-y divide-hairline">
            {pendingRequests.map((r) => (
              <div key={r.id} className="p-5 flex items-center justify-between gap-4">
                <div className="flex items-center gap-4 min-w-0">
                  <CalIcon size={16} className="text-ink/40 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-ink text-sm">
                      {new Date(r.event_date + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
                      <span className="text-ink/40 mx-2">·</span>
                      <span className="eyebrow text-[10px] text-clay">{r.event_type}</span>
                    </p>
                    <p className="text-ink/55 text-xs mt-1">
                      {profiles[r.customer_id]?.full_name ?? "Customer"} · {r.guest_count} guests
                    </p>
                  </div>
                </div>
                <Button
                  size="sm"
                  className="rounded-none shrink-0"
                  onClick={() => approveAndReserve(r)}
                >
                  Approve & reserve
                </Button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Bulk dialog */}
      <Dialog open={bulkOpen} onOpenChange={setBulkOpen}>
        <DialogContent className="rounded-none border-hairline">
          <DialogHeader>
            <DialogTitle className="font-sans">Bulk update availability</DialogTitle>
            <DialogDescription>
              Apply a status to {selected.size} selected day{selected.size !== 1 ? "s" : ""}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-2">
            <div>
              <Label className="eyebrow text-[10px]">Status</Label>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {(["available", "blocked", "reserved"] as DayStatus[]).map((s) => (
                  <button
                    key={s}
                    onClick={() => setBulkStatus(s)}
                    className={`px-3 py-2 text-sm capitalize border transition-colors ${
                      bulkStatus === s ? "bg-ink text-canvas border-ink" : "bg-canvas border-hairline text-ink hover:border-ink"
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
            {bulkStatus !== "available" && (
              <div>
                <Label className="eyebrow text-[10px]">Notes (optional)</Label>
                <Textarea
                  value={bulkNotes}
                  onChange={(e) => setBulkNotes(e.target.value)}
                  className="rounded-none border-hairline mt-1.5"
                  rows={3}
                  placeholder="Reason or internal note..."
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" className="rounded-none border-hairline" onClick={() => setBulkOpen(false)}>
              Cancel
            </Button>
            <Button className="rounded-none" onClick={applyBulk}>
              Apply to {selected.size} day{selected.size !== 1 ? "s" : ""}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
