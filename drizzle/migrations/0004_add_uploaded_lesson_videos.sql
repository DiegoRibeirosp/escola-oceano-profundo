ALTER TABLE public.lessons
  ADD COLUMN video_path TEXT;

ALTER TABLE public.lessons
  ADD CONSTRAINT lessons_exactly_one_video_source
  CHECK ((youtube_id <> '') <> (video_path IS NOT NULL));

COMMENT ON COLUMN public.lessons.video_path IS 'Caminho do vídeo no bucket privado lesson-videos; quando preenchido, youtube_id fica vazio.';

CREATE POLICY "Admins can view lesson videos"
ON storage.objects
FOR SELECT
TO authenticated
USING (bucket_id = 'lesson-videos' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can upload lesson videos"
ON storage.objects
FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'lesson-videos' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can update lesson videos"
ON storage.objects
FOR UPDATE
TO authenticated
USING (bucket_id = 'lesson-videos' AND public.has_role(auth.uid(), 'admin'))
WITH CHECK (bucket_id = 'lesson-videos' AND public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can delete lesson videos"
ON storage.objects
FOR DELETE
TO authenticated
USING (bucket_id = 'lesson-videos' AND public.has_role(auth.uid(), 'admin'));