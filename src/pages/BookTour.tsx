import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, CalendarPlus, CheckCircle2 } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";

const tourSchema = z.object({
  date: z.string().min(1, "Pick a date"),
  time: z.string().min(1, "Pick a time"),
  notes: z.string().trim().max(1000).optional(),
});

const BookTour = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<{ when: Date } | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      navigate(`/auth?redirect=${encodeURIComponent("/book-tour")}`, { replace: true });
    }
  }, [user, loading, navigate]);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const parsed = tourSchema.safeParse(Object.fromEntries(form.entries()));
    if (!parsed.success) {
      toast({ title: "Invalid input", description: parsed.error.errors[0].message, variant: "destructive" });
      return;
    }
    const scheduled_at = new Date(`${parsed.data.date}T${parsed.data.time}:00`);
    if (scheduled_at.getTime() < Date.now()) {
      toast({ title: "Pick a future time", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    const { error } = await (supabase as any).from("tours").insert({
      customer_id: user!.id,
      scheduled_at: scheduled_at.toISOString(),
      status: "requested",
      customer_notes: parsed.data.notes || null,
    });
    setSubmitting(false);
    if (error) {
      toast({ title: "Could not submit", description: error.message, variant: "destructive" });
      return;
    }
    setConfirmed({ when: scheduled_at });
  };

  if (loading || !user) {
    return <main className="min-h-screen bg-canvas" />;
  }

  return (
    <main className="min-h-screen bg-canvas py-10 px-4">
      <div className="container max-w-2xl">
        <div className="mb-10">
          <Link to="/start" className="group inline-flex items-center gap-2 text-ink/60 hover:text-ink transition-colors">
            <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
            <span className="eyebrow">Back</span>
          </Link>
        </div>

        <p className="eyebrow text-clay mb-3">— Book a tour</p>
        <h1 className="text-4xl md:text-5xl text-ink mb-3 font-sans">Visit the venue</h1>
        <p className="text-ink/65 mb-10">
          Pick a date and time that works for you. We'll review and confirm shortly.
        </p>

        {confirmed ? (
          <div className="border border-hairline bg-bone p-8">
            <CheckCircle2 className="text-clay mb-4" size={32} />
            <h2 className="text-2xl text-ink mb-2 font-sans">Request received</h2>
            <p className="text-ink/70 mb-2">
              We've logged your tour request for{" "}
              <span className="text-ink font-medium tabular-nums">
                {confirmed.when.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
                {" · "}
                {confirmed.when.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
              </span>
              .
            </p>
            <p className="text-ink/55 text-sm mb-6">
              You'll see status updates in your dashboard once the team confirms.
            </p>
            <div className="flex gap-3">
              <Button onClick={() => navigate("/dashboard")} className="rounded-none">Go to dashboard</Button>
              <Button variant="outline" onClick={() => setConfirmed(null)} className="rounded-none border-hairline">
                Request another
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5 border border-hairline p-6 bg-bone">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="date">Preferred date</Label>
                <Input id="date" name="date" type="date" required min={new Date().toISOString().split("T")[0]} className="rounded-none border-hairline h-10" />
              </div>
              <div>
                <Label htmlFor="time">Preferred time</Label>
                <Input id="time" name="time" type="time" required defaultValue="14:00" className="rounded-none border-hairline h-10" />
              </div>
            </div>
            <div>
              <Label htmlFor="notes">Anything we should know? (optional)</Label>
              <Textarea id="notes" name="notes" rows={4} maxLength={1000} placeholder="Group size, accessibility, vibe you're going for…" className="rounded-none border-hairline" />
            </div>
            <Button type="submit" disabled={submitting} className="rounded-none">
              <CalendarPlus size={16} /> {submitting ? "Sending…" : "Request tour"}
            </Button>
          </form>
        )}
      </div>
    </main>
  );
};

export default BookTour;
