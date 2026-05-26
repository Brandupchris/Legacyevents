-- Status enum for availability
CREATE TYPE public.availability_status AS ENUM ('available', 'reserved', 'blocked');

CREATE TABLE public.availability (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  date DATE NOT NULL UNIQUE,
  status public.availability_status NOT NULL DEFAULT 'available',
  notes TEXT,
  request_id UUID REFERENCES public.booking_requests(id) ON DELETE SET NULL,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_availability_date ON public.availability(date);

ALTER TABLE public.availability ENABLE ROW LEVEL SECURITY;

-- Public read (guests need to see calendar without auth)
CREATE POLICY "Anyone can view availability"
  ON public.availability FOR SELECT
  USING (true);

CREATE POLICY "Owners insert availability"
  ON public.availability FOR INSERT
  TO authenticated
  WITH CHECK (public.has_role(auth.uid(), 'owner'));

CREATE POLICY "Owners update availability"
  ON public.availability FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'owner'));

CREATE POLICY "Owners delete availability"
  ON public.availability FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'owner'));

-- updated_at trigger
CREATE TRIGGER trg_availability_updated_at
  BEFORE UPDATE ON public.availability
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.availability;