-- Study comments and testimonials
CREATE TABLE IF NOT EXISTS public.lesson_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL DEFAULT 'Aluno',
  kind TEXT NOT NULL CHECK (kind IN ('depoimento', 'duvida')),
  content TEXT NOT NULL CHECK (char_length(trim(content)) BETWEEN 3 AND 2000),
  admin_reply TEXT,
  is_hidden BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.set_lesson_comment_author()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $
BEGIN
  SELECT COALESCE(NULLIF(trim(full_name), ''), 'Aluno') INTO NEW.author_name
  FROM public.profiles WHERE id = NEW.user_id;
  RETURN NEW;
END;
$;
CREATE TRIGGER lesson_comment_set_author
  BEFORE INSERT ON public.lesson_comments
  FOR EACH ROW EXECUTE FUNCTION public.set_lesson_comment_author();

CREATE INDEX IF NOT EXISTS lesson_comments_lesson_created_idx ON public.lesson_comments (lesson_id, created_at DESC);
ALTER TABLE public.lesson_comments ENABLE ROW LEVEL SECURITY;
GRANT SELECT, INSERT ON public.lesson_comments TO authenticated;
GRANT UPDATE, DELETE ON public.lesson_comments TO authenticated;
GRANT ALL ON public.lesson_comments TO service_role;
CREATE POLICY "Students view visible lesson comments" ON public.lesson_comments
  FOR SELECT TO authenticated USING (is_hidden = false OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Students create own lesson comments" ON public.lesson_comments
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins update lesson comments" ON public.lesson_comments
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin')) WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete lesson comments" ON public.lesson_comments
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
