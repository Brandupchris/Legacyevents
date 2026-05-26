
-- Status enum for tours
CREATE TYPE public.tour_status AS ENUM ('requested', 'approved', 'completed', 'rejected', 'cancelled', 'rescheduled');

-- Tour slots: owner-published available appointment windows
CREATE TABLE public.tour_slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slot_at timestamptz NOT NULL,
  duration_minutes integer NOT NULL DEFAULT 30,
  capacity integer NOT NULL DEFAULT 1,
  notes text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_tour_slots_slot_at ON public.tour_slots(slot_at);

ALTER TABLE public.tour_slots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view tour slots"
  ON public.tour_slots FOR SELECT TO authenticated, anon
  USING (true);

CREATE POLICY "Owners insert tour slots"
  ON public.tour_slots FOR INSERT TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'owner'));

CREATE POLICY "Owners update tour slots"
  ON public.tour_slots FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'owner'));

CREATE POLICY "Owners delete tour slots"
  ON public.tour_slots FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'owner'));

CREATE TRIGGER trg_tour_slots_updated_at
  BEFORE UPDATE ON public.tour_slots
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Tours: bookings tied to an approved booking_request
CREATE TABLE public.tours (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.booking_requests(id) ON DELETE CASCADE,
  customer_id uuid NOT NULL,
  slot_id uuid REFERENCES public.tour_slots(id) ON DELETE SET NULL,
  scheduled_at timestamptz,
  status public.tour_status NOT NULL DEFAULT 'requested',
  owner_notes text,
  customer_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_tours_customer ON public.tours(customer_id);
CREATE INDEX idx_tours_request ON public.tours(request_id);
CREATE INDEX idx_tours_status ON public.tours(status);

ALTER TABLE public.tours ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Customers view own tours"
  ON public.tours FOR SELECT TO authenticated
  USING (auth.uid() = customer_id);

CREATE POLICY "Owners view all tours"
  ON public.tours FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'owner'));

CREATE POLICY "Customers create own tours"
  ON public.tours FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = customer_id
    AND EXISTS (
      SELECT 1 FROM public.booking_requests br
      WHERE br.id = request_id
        AND br.customer_id = auth.uid()
        AND br.status = 'approved'
    )
  );

CREATE POLICY "Customers update own tours"
  ON public.tours FOR UPDATE TO authenticated
  USING (auth.uid() = customer_id);

CREATE POLICY "Owners update tours"
  ON public.tours FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(), 'owner'));

CREATE POLICY "Owners delete tours"
  ON public.tours FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'owner'));

CREATE TRIGGER trg_tours_updated_at
  BEFORE UPDATE ON public.tours
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.tour_slots;
ALTER PUBLICATION supabase_realtime ADD TABLE public.tours;
