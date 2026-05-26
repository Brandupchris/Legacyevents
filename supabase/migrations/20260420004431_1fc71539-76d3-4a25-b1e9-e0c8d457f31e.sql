CREATE POLICY "Customers cancel own events"
ON public.events
FOR UPDATE
TO authenticated
USING (auth.uid() = customer_id)
WITH CHECK (auth.uid() = customer_id AND status = 'cancelled');