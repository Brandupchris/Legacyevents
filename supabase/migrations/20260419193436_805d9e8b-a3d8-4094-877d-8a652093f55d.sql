ALTER TABLE public.booking_requests REPLICA IDENTITY FULL;
ALTER TABLE public.events REPLICA IDENTITY FULL;
ALTER TABLE public.owner_invites REPLICA IDENTITY FULL;
ALTER TABLE public.event_updates REPLICA IDENTITY FULL;

ALTER PUBLICATION supabase_realtime ADD TABLE public.booking_requests;
ALTER PUBLICATION supabase_realtime ADD TABLE public.events;
ALTER PUBLICATION supabase_realtime ADD TABLE public.owner_invites;
ALTER PUBLICATION supabase_realtime ADD TABLE public.event_updates;