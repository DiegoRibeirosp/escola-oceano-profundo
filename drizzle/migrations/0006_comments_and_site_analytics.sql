-- Study comments and lightweight site analytics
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

CREATE TABLE IF NOT EXISTS public.site_visits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  visitor_id TEXT NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  path TEXT NOT NULL DEFAULT '/',
  event_type TEXT NOT NULL DEFAULT 'page_view' CHECK (event_type IN ('page_view', 'heartbeat')),
  visited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS site_visits_visited_at_idx ON public.site_visits (visited_at DESC);
CREATE INDEX IF NOT EXISTS site_visits_last_seen_idx ON public.site_visits (last_seen DESC);
ALTER TABLE public.site_visits ENABLE ROW LEVEL SECURITY;
GRANT INSERT ON public.site_visits TO anon, authenticated;
GRANT SELECT ON public.site_visits TO authenticated;
GRANT ALL ON public.site_visits TO service_role;
CREATE POLICY "Visitors can register site presence" ON public.site_visits
  FOR INSERT TO anon, authenticated WITH CHECK (user_id IS NULL OR user_id = auth.uid());
CREATE POLICY "Admins view site analytics" ON public.site_visits
  FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
