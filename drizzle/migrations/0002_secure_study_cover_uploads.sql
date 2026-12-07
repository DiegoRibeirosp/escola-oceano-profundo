CREATE POLICY "Anyone can view study covers"
ON storage.objects
FOR SELECT
TO anon, authenticated
USING (bucket_id = 'study-covers');

CREATE POLICY "Admins can upload study covers"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'study-covers' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update study covers"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'study-covers' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'study-covers' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete study covers"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'study-covers' AND public.has_role(auth.uid(), 'admin'));