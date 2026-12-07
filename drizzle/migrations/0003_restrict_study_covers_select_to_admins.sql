DROP POLICY IF EXISTS "Anyone can view study covers" ON storage.objects;

CREATE POLICY "Admins can view study covers"
ON storage.objects
FOR SELECT
TO authenticated
USING (
  bucket_id = 'study-covers'
  AND public.has_role(auth.uid(), 'admin'::app_role)
);