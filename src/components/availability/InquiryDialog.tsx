import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { z } from "zod";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { toast } from "@/hooks/use-toast";

const schema = z.object({
  event_type: z.string().min(1, "Pick an event type"),
  guest_count: z.number().int().min(1).max(600),
  message: z.string().max(1000).optional(),
});

const EVENT_TYPES = ["Wedding", "Quinceañera", "Birthday", "Anniversary", "Corporate", "Other"];

interface Props {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  date: string | null;
  onSubmitted?: () => void;
}

export const InquiryDialog = ({ open, onOpenChange, date, onSubmitted }: Props) => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [eventType, setEventType] = useState("Wedding");
  const [guests, setGuests] = useState(100);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!user) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="rounded-none border-hairline">
          <DialogHeader>
            <DialogTitle className="font-sans">Sign in to inquire</DialogTitle>
            <DialogDescription>
              You need an account to send a booking inquiry for this date.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" className="rounded-none border-hairline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button className="rounded-none" onClick={() => navigate("/auth")}>
              Sign in / Create account
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  const submit = async () => {
    if (!date) return;
    const parsed = schema.safeParse({ event_type: eventType, guest_count: guests, message });
    if (!parsed.success) {
      return toast({ title: "Check your inputs", description: parsed.error.issues[0]?.message, variant: "destructive" });
    }
    setSubmitting(true);
    const { error } = await supabase.from("booking_requests").insert({
      customer_id: user.id,
      event_date: date,
      event_type: eventType,
      guest_count: guests,
      message: message || null,
    });
    setSubmitting(false);
    if (error) {
      return toast({ title: "Could not submit", description: error.message, variant: "destructive" });
    }
    toast({ title: "Inquiry sent", description: "We'll get back to you shortly." });
    setMessage("");
    onSubmitted?.();
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none border-hairline">
        <DialogHeader>
          <DialogTitle className="font-sans">Inquire about this date</DialogTitle>
          <DialogDescription>
            {date && new Date(date + "T12:00:00").toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" })}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label className="eyebrow text-[10px]">Event type</Label>
            <Select value={eventType} onValueChange={setEventType}>
              <SelectTrigger className="rounded-none border-hairline mt-1.5"><SelectValue /></SelectTrigger>
              <SelectContent className="rounded-none">
                {EVENT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="eyebrow text-[10px]">
              Guest count <span className="text-ink/50 normal-case tracking-normal">(max 600)</span>
            </Label>
            <Input
              type="number"
              min={1}
              max={600}
              value={guests}
              onChange={(e) => setGuests(Math.min(600, Math.max(1, Number(e.target.value) || 0)))}
              className="rounded-none border-hairline mt-1.5"
            />
          </div>
          <div>
            <Label className="eyebrow text-[10px]">Message (optional)</Label>
            <Textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us about your event..."
              className="rounded-none border-hairline mt-1.5"
              rows={4}
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" className="rounded-none border-hairline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button className="rounded-none" onClick={submit} disabled={submitting}>
            {submitting ? "Sending..." : "Send inquiry"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
