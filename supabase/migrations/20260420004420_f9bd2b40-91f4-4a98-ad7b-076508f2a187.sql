-- Add 'cancelled' to event_status enum
ALTER TYPE public.event_status ADD VALUE IF NOT EXISTS 'cancelled';