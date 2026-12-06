-- Roles enum
CREATE TYPE public.app_role AS ENUM ('admin', 'student');

-- Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_study_date DATE,
  total_xp INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- User roles table
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function for role checks
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;
REVOKE EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO authenticated, service_role;

-- Policies for profiles & user_roles
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT TO authenticated USING (auth.uid() = id OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can view own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- Auto-create profile and student role on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)))
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student')
  ON CONFLICT (user_id, role) DO NOTHING;

  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Series (Modules / Seasons)
CREATE TABLE public.series (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  subtitle TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  cover_url TEXT NOT NULL DEFAULT '',
  badge_name TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.series TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.series TO authenticated;
GRANT ALL ON public.series TO service_role;
ALTER TABLE public.series ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view series" ON public.series
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can insert series" ON public.series
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update series" ON public.series
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete series" ON public.series
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Lessons
CREATE TABLE public.lessons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  series_id UUID NOT NULL REFERENCES public.series(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  youtube_id TEXT NOT NULL,
  bible_verse_ref TEXT NOT NULL DEFAULT '',
  bible_verse_text TEXT NOT NULL DEFAULT '',
  duration_seconds INTEGER NOT NULL DEFAULT 600,
  xp_reward INTEGER NOT NULL DEFAULT 100,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT ON public.lessons TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.lessons TO authenticated;
GRANT ALL ON public.lessons TO service_role;
ALTER TABLE public.lessons ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view lessons" ON public.lessons
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can insert lessons" ON public.lessons
  FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update lessons" ON public.lessons
  FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete lessons" ON public.lessons
  FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

-- Lesson progress
CREATE TABLE public.lesson_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  watched_seconds INTEGER NOT NULL DEFAULT 0,
  duration_seconds INTEGER NOT NULL DEFAULT 0,
  completed BOOLEAN NOT NULL DEFAULT false,
  completed_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, lesson_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_progress TO authenticated;
GRANT ALL ON public.lesson_progress TO service_role;
ALTER TABLE public.lesson_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own progress" ON public.lesson_progress
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Timestamped notes
CREATE TABLE public.lesson_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  timestamp_seconds INTEGER NOT NULL DEFAULT 0,
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.lesson_notes TO authenticated;
GRANT ALL ON public.lesson_notes TO service_role;
ALTER TABLE public.lesson_notes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own notes" ON public.lesson_notes
  FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- User badges
CREATE TABLE public.user_badges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  series_id UUID REFERENCES public.series(id) ON DELETE CASCADE,
  badge_key TEXT NOT NULL,
  badge_title TEXT NOT NULL,
  earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, badge_key)
);
GRANT SELECT, INSERT ON public.user_badges TO authenticated;
GRANT ALL ON public.user_badges TO service_role;
ALTER TABLE public.user_badges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own badges" ON public.user_badges
  FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own badges" ON public.user_badges
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- Starter series and lessons
INSERT INTO public.series (id, title, subtitle, description, badge_name, sort_order, is_featured) VALUES
  ('11111111-1111-1111-1111-111111111101', 'Gênesis', 'Temporada 1 • As Origens da Fé', 'Mergulhe nos primeiros capítulos das Escrituras e descubra o propósito eterno de Deus desde a criação.', 'Explorador de Gênesis', 1, true),
  ('11111111-1111-1111-1111-111111111102', 'Vida de Oração', 'Temporada 2 • Intimidade nas Águas Profundas', 'Aprenda a cultivar uma vida de oração constante, profunda e transformadora à luz da Palavra.', 'Guardião da Oração', 2, false),
  ('11111111-1111-1111-1111-111111111103', 'Salmos nas Águas Profundas', 'Temporada 3 • Adoração e Confiança', 'Estudo devocional pelos Salmos que renovam a esperança e fortalecem o coração nos dias difíceis.', 'Adorador das Profundezas', 3, false);

INSERT INTO public.lessons (series_id, title, description, youtube_id, bible_verse_ref, bible_verse_text, duration_seconds, xp_reward, sort_order) VALUES
  ('11111111-1111-1111-1111-111111111101', 'Aula 1: No Princípio, Deus', 'O Espírito de Deus pairava sobre as águas e trouxe luz ao caos.', 'dQw4w9WgXcQ', 'Gênesis 1:1-3', 'No princípio criou Deus os céus e a terra. E disse Deus: Haja luz; e houve luz.', 720, 100, 1),
  ('11111111-1111-1111-1111-111111111101', 'Aula 2: Imagem e Semelhança', 'Entendendo a identidade e o chamado do ser humano na criação.', 'M7lc1UVf-VE', 'Gênesis 1:26-27', 'Criou Deus o homem à sua imagem, à imagem de Deus o criou.', 840, 120, 2),
  ('11111111-1111-1111-1111-111111111101', 'Aula 3: A Aliança com Abraão', 'Fé que caminha mesmo sem ver o destino completo.', 'aqz-KE-bpKQ', 'Gênesis 12:1-3', 'Sai da tua terra, da tua parentela e da casa de teu pai, para a terra que eu te mostrarei.', 900, 150, 3),
  ('11111111-1111-1111-1111-111111111102', 'Aula 1: O Lugar Secreto', 'Como fechar a porta e encontrar descanso na presença do Pai.', 'M7lc1UVf-VE', 'Mateus 6:6', 'Mas tu, quando orares, entra no teu aposento e, fechando a tua porta, ora a teu Pai que está em secreto.', 660, 100, 1),
  ('11111111-1111-1111-1111-111111111102', 'Aula 2: Orando a Palavra', 'Transformando versículos bíblicos em orações vivas e eficazes.', 'aqz-KE-bpKQ', 'Jeremias 33:3', 'Clama a mim, e responder-te-ei, e anunciar-te-ei coisas grandes e firmes que não sabes.', 780, 120, 2),
  ('11111111-1111-1111-1111-111111111103', 'Aula 1: Um Abismo Chama Outro Abismo', 'A sede espiritual que só a presença profunda de Deus satisfaz.', 'M7lc1UVf-VE', 'Salmos 42:7', 'Um abismo chama outro abismo, ao ruído das tuas catadupas; todas as tuas ondas e vagas têm passado sobre mim.', 750, 120, 1),
  ('11111111-1111-1111-1111-111111111103', 'Aula 2: O Senhor é o Meu Pastor', 'Descansando em águas tranquilas mesmo em meio aos vales.', 'aqz-KE-bpKQ', 'Salmos 23:1-3', 'O Senhor é o meu pastor, nada me faltará. Guia-me mansamente a águas tranquilas.', 690, 100, 2);
