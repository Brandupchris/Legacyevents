-- Allow customers to create tour requests directly (no approved booking_request required)
DROP POLICY IF EXISTS "Customers create own tours" ON public.tours;

CREATE POLICY "Customers create own tours"
ON public.tours
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = customer_id
  AND (
    request_id IS NULL
    OR EXISTS (
      SELECT 1 FROM public.booking_requests br
      WHERE br.id = tours.request_id
        AND br.customer_id = auth.uid()
    )
  )
);

-- Make request_id nullable so direct-tour-request flow works
ALTER TABLE public.tours ALTER COLUMN request_id DROP NOT NULL;