import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Play, CheckCircle2, Clock, Award, Sparkles, BookOpen, Search, X, Headphones, Video, FileDown, Quote, Mail, Instagram, Youtube, MessageCircle, Heart, ChevronDown, Share2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { formatTimestamp } from "@/lib/youtube";
import { getLessonThumbnail } from "@/lib/videos";
import { getSeriesCoverUrl, resolveSeriesCoverUrls } from "@/lib/covers";
import { isDrawingBibleSeries, isPodcastSeries, isSermonSeries, seriesAwardsCertificate } from "@/lib/rewards";
import { Button } from "@/components/ui/button";

const PUBLIC_SITE_URL = "https://id-preview--490e502c-e788-4d05-90d1-5e32915756ce.lovable.app";

// Conteúdo institucional de exemplo: edite estas constantes para personalizar a página sem usar créditos do Lovable.
const schoolProfile = {
  name: "Pastor Diego Ribeiro",
  age: "28 anos",
  bio: "Me converti aos 18 anos e sirvo como pastor desde 2019. Criei a Escola Oceano Profundo de Deus com um propósito: levar a Palavra de Deus de forma simples, ajudando cada pessoa a conhecer a profundidade das Escrituras e a viver seus ensinamentos no dia a dia.",
};
const sampleTestimonials = [
  { quote: "As aulas me ajudaram a compreender passagens que eu lia sem perceber toda a riqueza da Palavra.", author: "Ana", context: "Relato ilustrativo" },
  { quote: "Poder anotar durante a aula e voltar ao ponto certo deixou meu estudo mais tranquilo e organizado.", author: "João", context: "Relato ilustrativo" },
  { quote: "A plataforma me incentiva a seguir firme. Cada série concluída é uma alegria na minha caminhada.", author: "Mariana", context: "Relato ilustrativo" },
];
const faqItems = [
  { question: "É gratuito?", answer: "Sim. O acesso aos estudos disponíveis é gratuito. Você pode criar uma conta sem custo para acompanhar sua jornada." },
  { question: "Preciso fazer cadastro?", answer: "Sim. O cadastro gratuito é necessário para entrar no app, salvar o progresso das aulas e guardar suas anotações." },
  { question: "Como funciona o certificado?", answer: "Ao concluir todas as aulas de uma série de estudo, você libera um certificado digital em PDF. Podcasts não geram certificados: eles dão XP e medalhas por quantidade de episódios ouvidos." },
  { question: "Funciona no celular?", answer: "Sim. A Escola pode ser acessada pelo navegador do celular, com páginas adaptadas para telas menores." },
];
const footerPlaceholders = {
  email: "[adicione o e-mail da escola]",
  whatsapp: "[adicione o WhatsApp]",
  instagram: "[adicione o perfil do Instagram]",
  youtube: "[adicione o canal do YouTube]",
};

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Estudo Bíblico Online com Certificado | Escola Oceano Profundo de Deus" },
      { name: "description", content: "Estudo bíblico em vídeo com séries, anotações no minuto da aula e certificados digitais para aprender a Palavra de Deus no seu ritmo e crescer com fé." },
      { property: "og:title", content: "Estudo Bíblico Online com Certificado | Escola Oceano Profundo de Deus" },
      { property: "og:description", content: "Estudo bíblico em vídeo com séries, anotações no minuto da aula e certificados digitais para aprender a Palavra de Deus no seu ritmo e crescer com fé." },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${PUBLIC_SITE_URL}/` },
      { property: "og:image", content: `${PUBLIC_SITE_URL}/og-escola.svg` },
      { property: "og:image:secure_url", content: `${PUBLIC_SITE_URL}/og-escola.svg` },
      { property: "og:image:type", content: "image/svg+xml" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "Escola Oceano Profundo de Deus — estudo bíblico online com certificado" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "Estudo Bíblico Online com Certificado | Escola Oceano Profundo de Deus" },
      { name: "twitter:description", content: "Estudo bíblico em vídeo com séries, anotações no minuto da aula e certificados digitais para aprender a Palavra de Deus no seu ritmo e crescer com fé." },
      { name: "twitter:image", content: `${PUBLIC_SITE_URL}/og-escola.svg` },
    ],
    links: [{ rel: "canonical", href: `${PUBLIC_SITE_URL}/` }],
  }),
  component: Index,
});

function Index() {
  const { user, isAdmin } = useAuth();
  const [searchText, setSearchText] = useState("");
  const [contentFilter, setContentFilter] = useState<"all" | "studies" | "drawings" | "podcasts" | "sermons" | "live">("all");
  const [showHowItWorks, setShowHowItWorks] = useState(false);
  const howItWorksRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (showHowItWorks) howItWorksRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [showHowItWorks]);

  const { data: catalog, isLoading } = useQuery({
    queryKey: ["catalog"],
    queryFn: async () => {
      const [{ data: series }, { data: lessons }] = await Promise.all([
        supabase.from("series").select("*").order("sort_order", { ascending: true }),
        supabase.from("lessons").select("*").order("sort_order", { ascending: true }),
      ]);
      return { series: await resolveSeriesCoverUrls(series ?? []), lessons: lessons ?? [] };
    },
  });

  const { data: progressRows } = useQuery({
    queryKey: ["progress", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from("lesson_progress")
        .select("*")
        .eq("user_id", user!.id)
        .order("updated_at", { ascending: false });
      return data ?? [];
    },
  });

  useEffect(() => {
    const cards = Array.from(document.querySelectorAll<HTMLElement>(".catalog-reveal:not(.is-visible)"));
    if (!("IntersectionObserver" in window)) {
      cards.forEach((card) => card.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px 36px 0px" });
    cards.forEach((card, index) => {
      card.style.transitionDelay = String((index % 6) * 65) + "ms";
      observer.observe(card);
    });
    return () => observer.disconnect();
  }, [catalog]);

  const seriesList = catalog?.series ?? [];
  const lessonsList = catalog?.lessons ?? [];
  const liveSeries = seriesList.find((series) => series.title.trim().toLocaleLowerCase("pt-BR") === "ao vivo");
  const liveLessons = lessonsList.filter((lesson) => lesson.series_id === liveSeries?.id);
  const drawingSeries = seriesList.find((series) => isDrawingBibleSeries(series.title));
  const drawingLessons = lessonsList.filter((lesson) => lesson.series_id === drawingSeries?.id);
  const courseSeriesList = seriesList.filter((series) => !["podcasts", "ao vivo"].includes(series.title.trim().toLocaleLowerCase("pt-BR")) && !isSermonSeries(series.title) && !isDrawingBibleSeries(series.title));
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "EducationalOrganization",
        "@id": `${PUBLIC_SITE_URL}/#organization`,
        name: "Escola Oceano Profundo de Deus",
        url: `${PUBLIC_SITE_URL}/`,
        description: "Escola de estudos bíblicos online criada pelo Pastor Diego Ribeiro para ensinar a Palavra de Deus de forma simples e profunda.",
        logo: { "@type": "ImageObject", url: `${PUBLIC_SITE_URL}/logo-escola.svg`, width: 256, height: 256 },
        founder: { "@type": "Person", name: "Pastor Diego Ribeiro" },
        areaServed: { "@type": "Country", name: "Brasil" },
      },
      {
        "@type": "Course",
        "@id": `${PUBLIC_SITE_URL}/#curso-estudo-biblico`,
        name: "Estudo Bíblico Online",
        description: "Estudo bíblico em vídeo com séries, anotações no minuto da aula e certificados digitais para aprender a Palavra de Deus no seu ritmo e crescer com fé.",
        provider: { "@id": `${PUBLIC_SITE_URL}/#organization` },
        url: `${PUBLIC_SITE_URL}/#catalogo`,
        inLanguage: "pt-BR",
        isAccessibleForFree: true,
      },
      ...courseSeriesList.map((series) => ({
        "@type": "Course",
        "@id": `${PUBLIC_SITE_URL}/#curso-${series.id}`,
        name: series.title,
        description: series.description || `Série de estudo bíblico: ${series.title}`,
        provider: { "@id": `${PUBLIC_SITE_URL}/#organization` },
        url: `${PUBLIC_SITE_URL}/#catalogo`,
        inLanguage: "pt-BR",
        isAccessibleForFree: true,
      })),
    ],
  };


  const podcastSeries = seriesList.find((series) => series.title.trim().toLowerCase() === "podcasts");
  const podcastLessons = lessonsList.filter((lesson) => lesson.series_id === podcastSeries?.id);
  const sermonSeries = seriesList.find((series) => isSermonSeries(series.title));
  const sermonLessons = lessonsList.filter((lesson) => lesson.series_id === sermonSeries?.id);
  const progressMap = new Map((progressRows ?? []).map((p) => [p.lesson_id, p]));

  const featuredSeries = courseSeriesList.find((s) => s.is_featured) ?? courseSeriesList[0];
  const featuredFirstLesson = featuredSeries
    ? lessonsList.find((l) => l.series_id === featuredSeries.id)
    : undefined;

  const resumableItems = (progressRows ?? [])
    .filter((p) => !p.completed && p.watched_seconds > 0)
    .map((p) => ({
      progress: p,
      lesson: lessonsList.find((l) => l.id === p.lesson_id),
    }))
    .filter((item): item is { progress: NonNullable<typeof item.progress>; lesson: NonNullable<typeof item.lesson> } => Boolean(item.lesson));
  const continueWatching = resumableItems.filter(({ lesson }) => !podcastLessons.some((podcast) => podcast.id === lesson.id));
  const continueListening = resumableItems.filter(({ lesson }) => podcastLessons.some((podcast) => podcast.id === lesson.id));
  const resumeLesson = resumableItems[0]?.lesson;

  const normalizedSearch = searchText.trim().toLocaleLowerCase("pt-BR");
  const visibleCourseSeries = courseSeriesList.filter((series) => {
    const seriesLessons = lessonsList.filter((lesson) => lesson.series_id === series.id);
    const searchable = [series.title, series.subtitle, series.description, ...seriesLessons.flatMap((lesson) => [lesson.title, lesson.description, lesson.bible_verse_ref])].join(" ").toLocaleLowerCase("pt-BR");
    return !normalizedSearch || searchable.includes(normalizedSearch);
  });
  const featuredCatalogSeries = visibleCourseSeries.filter((series) => series.is_featured).length > 0
    ? visibleCourseSeries.filter((series) => series.is_featured)
    : visibleCourseSeries.slice(0, 3);
  const recentlyAddedSeries = [...visibleCourseSeries]
    .sort((a, b) => Date.parse(b.created_at || "") - Date.parse(a.created_at || ""))
    .slice(0, 6);
  const isEmptyCatalog = !isLoading && !normalizedSearch && courseSeriesList.length === 0 && drawingLessons.length === 0 && podcastLessons.length === 0 && sermonLessons.length === 0 && liveLessons.length === 0;
  const visiblePodcastLessons = podcastLessons.filter((podcast) =>
    !normalizedSearch || `${podcast.title} ${podcast.description}`.toLocaleLowerCase("pt-BR").includes(normalizedSearch),
  );
  const visibleDrawingLessons = drawingLessons.filter((drawing) =>
    !normalizedSearch || `${drawing.title} ${drawing.description}`.toLocaleLowerCase("pt-BR").includes(normalizedSearch),
  );
  const visibleSermonLessons = sermonLessons.filter((sermon) =>
    !normalizedSearch || `${sermon.title} ${sermon.description} ${sermon.bible_verse_ref}`.toLocaleLowerCase("pt-BR").includes(normalizedSearch),
  );
  const visibleContinueWatching = continueWatching.filter(({ lesson }) =>
    !normalizedSearch || `${lesson.title} ${lesson.description}`.toLocaleLowerCase("pt-BR").includes(normalizedSearch),
  );
  const visibleContinueListening = continueListening.filter(({ lesson }) =>
    !normalizedSearch || `${lesson.title} ${lesson.description}`.toLocaleLowerCase("pt-BR").includes(normalizedSearch),
  );

  const renderSeriesShelf = (title: string, items: typeof visibleCourseSeries) => {
    if (items.length === 0) return null;
    return (
      <section aria-label={title}>
        <h2 className="mb-4 text-xl font-bold text-foreground sm:text-2xl">{title}</h2>
        <div className="catalog-scroller flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-3">
          {items.map((series) => {
            const firstLesson = lessonsList.find((lesson) => lesson.series_id === series.id);
            const coverUrl = getSeriesCoverUrl(series) || (firstLesson ? getLessonThumbnail(firstLesson) : "");
            const seriesLessons = lessonsList.filter((lesson) => lesson.series_id === series.id);
            const completedCount = seriesLessons.filter((lesson) => progressMap.get(lesson.id)?.completed).length;
            const pct = seriesLessons.length > 0 ? Math.round((completedCount / seriesLessons.length) * 100) : 0;
            const card = (
              <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-lg shadow-black/15 ocean-card-hover">
                <div className="relative aspect-video overflow-hidden bg-gradient-to-br from-secondary via-ocean-deep to-background">
                  {coverUrl ? (
                    <img src={coverUrl} alt={`Capa da série ${series.title}`} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  ) : (
                    <div className="flex h-full items-center justify-center text-ocean-glow"><BookOpen className="h-10 w-10 opacity-80" /></div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-ocean-deep/90 via-transparent to-transparent" />
                  <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-ocean-deep/75 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gold-reward">Série</span>
                </div>
                <div className="p-3.5">
                  <h3 className="line-clamp-1 font-semibold text-foreground group-hover:text-ocean-glow">{series.title}</h3>
                  <p className="mt-1 line-clamp-2 min-h-9 text-xs leading-relaxed text-muted-foreground">{series.description || series.subtitle || "Estudo bíblico em vídeo."}</p>
                  <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground"><span>{completedCount}/{seriesLessons.length} aulas</span><span>{pct}%</span></div>
                  <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-secondary/80" role="progressbar" aria-label={`Progresso de ${series.title}`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
                    <div className="progress-fill bg-gold-reward" style={{ "--progress": String(pct / 100) } as CSSProperties} />
                  </div>
                </div>
              </div>
            );
            return firstLesson ? (
              <Link key={series.id} to="/aula/$lessonId" params={{ lessonId: firstLesson.id }} className="catalog-reveal group w-[min(82vw,18rem)] shrink-0 snap-start rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-glow">{card}</Link>
            ) : (
              <a key={series.id} href={`#serie-${series.id}`} className="group w-[min(82vw,18rem)] shrink-0 snap-start rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ocean-glow">{card}</a>
            );
          })}
        </div>
      </section>
    );
  };

  return (
    <div className="pb-20">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
      {/* Full-bleed animated deep-ocean hero */}
      <section className="relative min-h-[28rem] overflow-hidden border-b border-border/50 bg-gradient-to-b from-background via-secondary/55 to-ocean-deep sm:min-h-[34rem]">
        {featuredFirstLesson && (
          <img
            src={featuredSeries ? getSeriesCoverUrl(featuredSeries) || getLessonThumbnail(featuredFirstLesson) : getLessonThumbnail(featuredFirstLesson)}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 h-full w-full scale-105 object-cover opacity-25 blur-[1px]"
          />
        )}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-ocean-deep via-ocean-deep/85 to-ocean-deep/35" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-background via-transparent to-ocean-deep/30" />
        <div aria-hidden="true" className="ocean-wave-layer pointer-events-none absolute" />
        <div aria-hidden="true" className="ocean-light-shaft pointer-events-none absolute -inset-x-1/4 -inset-y-1/2" />
        <div aria-hidden="true" className="ocean-bubbles">{[0,1,2,3,4,5,6,7].map((n) => <i key={n} style={{ "--bubble-index": n } as CSSProperties} />)}</div>
        <div className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-primary/20 blur-3xl ocean-float" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 h-80 w-80 rounded-full bg-ocean-glow/15 blur-3xl ocean-pulse" />

        <div className="relative mx-auto flex min-h-[28rem] max-w-7xl flex-col justify-center px-4 py-14 sm:min-h-[34rem] sm:px-6 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-ocean-glow">
            Escola Oceano Profundo de Deus
          </p>
          <h1 className="mt-3 flex max-w-3xl flex-wrap gap-x-[.25em] text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
            {["Mergulhe", "na", "Palavra"].map((word, index) => <span key={word} className="hero-word" style={{ "--word-index": index } as CSSProperties}>{word}</span>)}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
            Estude a Bíblia em séries, acompanhe seu progresso e continue de onde parou.
          </p>

          <div className="mt-8 flex flex-col items-stretch gap-3 sm:flex-row sm:items-center">
            {user ? (
              resumeLesson ? (
                <Button asChild size="lg" className="min-h-12 w-full justify-center gap-2 bg-primary px-6 text-primary-foreground shadow-lg shadow-primary/30 transition-all duration-250 hover:-translate-y-0.5 hover:bg-primary/90 gold-cta-glow ripple-button sm:w-auto">
                  <Link to="/aula/$lessonId" params={{ lessonId: resumeLesson.id }}>
                    <Play className="h-5 w-5 fill-current" />
                    Continuar de onde parei
                  </Link>
                </Button>
              ) : featuredFirstLesson ? (
                <Button asChild size="lg" className="min-h-12 w-full justify-center gap-2 bg-primary px-6 text-primary-foreground shadow-lg shadow-primary/30 transition-all duration-250 hover:-translate-y-0.5 hover:bg-primary/90 sm:w-auto">
                  <Link to="/aula/$lessonId" params={{ lessonId: featuredFirstLesson.id }}>
                    <Play className="h-5 w-5 fill-current" />
                    Começar a estudar
                  </Link>
                </Button>
              ) : (
                <a href="#catalogo" className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md bg-primary px-6 font-semibold text-primary-foreground sm:w-auto">
                  <BookOpen className="h-5 w-5" /> Ver catálogo
                </a>
              )
            ) : (
              <Button asChild size="lg" className="min-h-12 w-full justify-center gap-2 bg-primary px-6 text-primary-foreground shadow-lg shadow-primary/30 transition-all duration-250 hover:-translate-y-0.5 hover:bg-primary/90 sm:w-auto">
                <Link to="/auth" search={{ mode: "signup" }}>
                  <Play className="h-5 w-5 fill-current" />
                  Começar a estudar grátis
                </Link>
              </Button>
            )}
            <button type="button" aria-expanded={showHowItWorks} aria-controls="como-funciona" onClick={() => setShowHowItWorks((open) => !open)} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-md border border-ocean-glow/50 bg-ocean-deep/40 px-6 text-base font-medium text-foreground transition-all duration-250 hover:border-ocean-glow hover:bg-ocean-glow/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:w-auto">
              {showHowItWorks ? "Ocultar como funciona" : "Ver como funciona"}
            </button>
          </div>
          <div className="mt-8 flex flex-wrap gap-2 text-xs text-foreground/85">
            {courseSeriesList.length > 0 && <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 backdrop-blur"><BookOpen className="h-3.5 w-3.5 text-ocean-glow" /> {courseSeriesList.length} séries de estudo</span>}
            {podcastLessons.length > 0 && <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 backdrop-blur"><Headphones className="h-3.5 w-3.5 text-ocean-glow" /> {podcastLessons.length} podcasts</span>}
            {sermonLessons.length > 0 && <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 backdrop-blur"><Video className="h-3.5 w-3.5 text-ocean-glow" /> {sermonLessons.length} pregações</span>}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 backdrop-blur"><Sparkles className="h-3.5 w-3.5 text-gold-reward" /> Aprenda no seu ritmo</span>
          </div>
        </div>
      </section>

      <section ref={howItWorksRef} id="como-funciona" aria-labelledby="como-funciona-titulo" hidden={!showHowItWorks} className="mx-auto max-w-7xl scroll-mt-24 px-4 py-10 sm:px-6 sm:py-14">
        <div className="mx-auto mb-7 max-w-2xl text-center sm:mb-9">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ocean-glow">Seu caminho de aprendizado</p>
          <h2 id="como-funciona-titulo" className="mt-2 text-3xl font-bold text-foreground sm:text-4xl">Como funciona</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Um passo de cada vez, com espaço para aprender, refletir e celebrar cada conquista.
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { icon: BookOpen, title: "Escolha uma série de estudo", text: "Explore os temas e escolha por onde começar." },
            { icon: Play, title: "Assista sem sair do app", text: "A aula fica pertinho, sem perder o fio nem trocar de tela." },
            { icon: FileDown, title: "Anote no minuto exato da aula e exporte em PDF", text: "Guarde os aprendizados e leve suas anotações com você." },
            { icon: Award, title: "Ganhe medalhas e certificados", text: "Conclua séries de estudo para liberar certificados. Podcasts rendem medalhas especiais por escuta." },
          ].map(({ icon: Icon, title, text }, index) => (
            <article key={title} className="relative rounded-2xl border border-border/70 bg-gradient-to-b from-secondary/45 to-card/80 p-5 shadow-lg shadow-black/10 sm:p-6">
              <span className="absolute right-4 top-4 text-xs font-semibold tabular-nums text-muted-foreground/70">0{index + 1}</span>
              <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-gold-reward/25 bg-gold-reward/10 text-gold-reward">
                <Icon aria-hidden="true" className="h-5 w-5" />
              </span>
              <h3 className="mt-5 max-w-[16rem] pr-5 text-base font-semibold leading-snug text-foreground">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
            </article>
          ))}
        </div>

        <div className="mt-10">
          <div className="mb-4">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ocean-glow">Um caminho cheio de conquistas</p>
            <h3 className="mt-1 text-xl font-semibold text-foreground sm:text-2xl">Olha só o que espera por você</h3>
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <article aria-label="Prévia de medalha de exemplo" className="flex min-h-52 items-center gap-5 overflow-hidden rounded-2xl border border-gold-reward/25 bg-gradient-to-br from-gold-reward/10 via-card to-ocean-deep/70 p-5 sm:p-7">
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full border-4 border-amber-100/70 bg-gradient-to-br from-amber-200 via-gold-reward to-amber-700 text-ocean-deep shadow-[0_0_35px_rgba(212,168,87,0.22)]">
                <div className="absolute inset-1 rounded-full border border-ocean-deep/25" />
                <Award aria-hidden="true" className="h-11 w-11 drop-shadow-sm" />
                <span className="absolute -bottom-4 left-4 h-9 w-5 -rotate-12 rounded-b-md bg-gradient-to-b from-red-400 to-red-800" />
                <span className="absolute -bottom-4 right-4 h-9 w-5 rotate-12 rounded-b-md bg-gradient-to-b from-red-400 to-red-800" />
              </div>
              <div className="relative">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-gold-reward">Exemplo de conquista</p>
                <h4 className="mt-2 text-lg font-semibold text-foreground">Medalha de conclusão</h4>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Uma lembrança especial de cada série que você concluir.</p>
              </div>
            </article>

            <article aria-label="Prévia de certificado de exemplo" className="rounded-2xl border border-border/70 bg-gradient-to-br from-secondary/30 to-card p-4 sm:p-5">
              <div className="rounded-xl border border-gold-reward/50 bg-ocean-deep/50 p-1.5 shadow-inner">
                <div className="flex min-h-40 flex-col items-center justify-center border border-gold-reward/25 px-4 py-5 text-center">
                  <Sparkles aria-hidden="true" className="h-5 w-5 text-gold-reward" />
                  <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.24em] text-gold-reward">Exemplo de certificado</p>
                  <h4 className="mt-1 font-display text-xl font-semibold text-foreground">Certificado de Conclusão</h4>
                  <p className="mt-1 text-xs text-muted-foreground">Concedido a</p>
                  <p className="mt-0.5 font-display text-lg italic text-gold-reward">Seu nome</p>
                  <p className="mt-1 max-w-sm text-[11px] leading-relaxed text-muted-foreground">por concluir uma série de estudo bíblico na Escola Oceano Profundo de Deus</p>
                </div>
              </div>
            </article>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-14 px-4 pt-7 sm:px-6">
        <section id="catalogo" aria-label="Buscar conteúdo" className="sticky top-16 z-30 -mx-4 border-y border-border/60 bg-background/90 px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative w-full sm:max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                placeholder="Buscar séries, aulas ou podcasts..."
                aria-label="Buscar séries, aulas ou podcasts"
                className="h-11 w-full rounded-xl border border-border bg-card/80 pl-10 pr-10 text-base text-foreground sm:text-sm outline-none transition focus:border-ocean-glow/70 focus:ring-2 focus:ring-ocean-glow/20 placeholder:text-muted-foreground"
              />
              {searchText && (
                <button type="button" onClick={() => setSearchText("")} aria-label="Limpar busca" className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition hover:bg-secondary hover:text-foreground">
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <div className="flex gap-2 overflow-x-auto" aria-label="Filtrar conteúdo">
              {([
                ["all", "Tudo"],
                ["studies", "Estudos"],
                ["drawings", "Desenhos bíblicos"],
                ["podcasts", "Podcasts"],
                ["sermons", "Pregações"],
                ["live", "Ao Vivo"],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  aria-pressed={contentFilter === key}
                  onClick={() => setContentFilter(key)}
                  className={contentFilter === key
                    ? "shrink-0 rounded-full bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground shadow-md shadow-primary/20 transition"
                    : "shrink-0 rounded-full border border-border bg-card/60 px-4 py-2 text-xs font-medium text-muted-foreground transition hover:border-ocean-glow/40 hover:text-foreground"}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>
        {isLoading && (
          <div aria-label="Carregando séries" aria-busy="true" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => <div key={item} className="overflow-hidden rounded-2xl border border-border bg-card">
              <div className="skeleton-shimmer aspect-video bg-secondary/70" />
              <div className="space-y-3 p-4"><div className="skeleton-shimmer h-4 w-2/3 rounded bg-secondary/70" /><div className="skeleton-shimmer h-3 w-full rounded bg-secondary/50" /><div className="skeleton-shimmer h-1 w-full rounded bg-secondary/70" /></div>
            </div>)}
          </div>
        )}
        {isEmptyCatalog && (contentFilter === "all" || contentFilter === "studies") && (
          <section aria-labelledby="catalog-empty-title" className="rounded-2xl border border-ocean-glow/25 bg-gradient-to-br from-secondary/35 via-card to-ocean-deep/60 px-6 py-10 text-center sm:px-10 sm:py-14">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold-reward/40 bg-gold-reward/10 text-gold-reward"><BookOpen className="h-6 w-6" /></div>
            <h2 id="catalog-empty-title" className="mt-5 text-2xl font-semibold text-foreground">Novas séries em breve</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">Cadastre-se para ser avisado quando novos estudos estiverem disponíveis.</p>
            <Button asChild className="mt-6 min-h-11 bg-primary text-primary-foreground hover:bg-primary/90">
              <Link to="/auth" search={{ mode: "signup" }}>Cadastre-se para ser avisado</Link>
            </Button>
          </section>
        )}
        {(contentFilter === "all" || contentFilter === "studies") && renderSeriesShelf("Em destaque", featuredCatalogSeries)}
        {(contentFilter === "all" || contentFilter === "studies") && renderSeriesShelf("Recém-adicionadas", recentlyAddedSeries)}
        {(contentFilter === "live" || (contentFilter === "all" && liveLessons.length > 0)) && (
          <section id="ao-vivo" aria-label="Transmissões ao vivo" className="scroll-mt-24 animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className="mb-4 flex items-center gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-red-400"><span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />Transmissões da Escola</span>
              <p className="text-xs text-muted-foreground">Abra a transmissão e participe do chat.</p>
            </div>
            {liveLessons.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-red-500/25 bg-gradient-to-br from-red-500/5 via-card to-card px-6 py-10 text-center">
                <Video className="mx-auto h-10 w-10 text-red-400" />
                <h2 className="mt-4 text-lg font-semibold text-foreground">Nenhuma transmissão ao vivo agora</h2>
                <p className="mt-2 text-sm text-muted-foreground">Quando a próxima live começar, ela aparecerá aqui para você assistir dentro do app.</p>
              </div>
            ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {liveLessons.map((lesson) => (
                <Link key={lesson.id} to="/aula/$lessonId" params={{ lessonId: lesson.id }} className="group overflow-hidden rounded-2xl border border-red-500/20 bg-card transition hover:border-red-500/50 hover:shadow-lg hover:shadow-red-950/20">
                  <div className="relative aspect-video overflow-hidden bg-ocean-deep">
                    <img src={getLessonThumbnail(lesson)} alt={lesson.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                    <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" />YouTube</span>
                  </div>
                  <div className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0"><h3 className="truncate text-sm font-semibold text-foreground">{lesson.title}</h3><p className="mt-1 text-xs text-muted-foreground">Assista e comente</p></div>
                    <span className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-full bg-red-600 px-4 text-xs font-semibold text-white">Entrar</span>
                  </div>
                </Link>
              ))}
            </div>
            )}
          </section>
        )}

        {/* Continuar Assistindo */}
        {contentFilter !== "podcasts" && contentFilter !== "live" && visibleContinueWatching.length > 0 && (
          <section>
            <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-foreground sm:text-2xl">
              <Clock className="h-5 w-5 text-ocean-glow" />
              Continuar assistindo
            </h2>
            <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-3">
              {visibleContinueWatching.map(({ lesson, progress }) => {
                const pct = Math.min(
                  100,
                  Math.round((progress.watched_seconds / Math.max(1, progress.duration_seconds || lesson.duration_seconds)) * 100),
                );
                return (
                  <Link
                    key={lesson.id}
                    to="/aula/$lessonId"
                    params={{ lessonId: lesson.id }}
                    className="group relative w-[min(82vw,18rem)] shrink-0 snap-start overflow-hidden rounded-xl border border-border bg-card ocean-card-hover"
                  >
                    <div className="relative aspect-video overflow-hidden bg-ocean-deep">
                      <img
                        src={getLessonThumbnail(lesson)}
                        alt={lesson.title}
                        className="h-full w-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-ocean-deep/90 via-transparent to-transparent" />
                      <span className="absolute bottom-3 left-3 rounded-md bg-ocean-deep/90 px-2 py-0.5 text-xs font-medium text-ocean-glow">
                        Parou em {formatTimestamp(progress.watched_seconds)}
                      </span>
                    </div>
                    <div className="h-1 w-full bg-secondary">
                      <div className="h-full bg-ocean-glow transition-all" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="p-3.5">
                      <h3 className="line-clamp-1 text-sm font-semibold text-foreground">{lesson.title}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">{lesson.bible_verse_ref}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {(contentFilter === "all" || contentFilter === "podcasts") && visibleContinueListening.length > 0 && (
          <section aria-label="Continuar ouvindo podcasts" className="animate-in fade-in slide-in-from-bottom-2 duration-500">
            <div className="mb-4 flex items-end justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-ocean-glow">Sua escuta continua</p>
                <h2 className="mt-1 flex items-center gap-2 text-xl font-bold text-foreground sm:text-2xl">
                  <Headphones className="h-5 w-5 text-ocean-glow" />
                  Continuar ouvindo
                </h2>
              </div>
              <span className="text-xs text-muted-foreground">{visibleContinueListening.length} em andamento</span>
            </div>
            <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-3">
              {visibleContinueListening.map(({ lesson, progress }) => {
                const duration = Math.max(1, progress.duration_seconds || lesson.duration_seconds);
                const pct = Math.min(100, Math.round((progress.watched_seconds / duration) * 100));
                return (
                  <Link
                    key={lesson.id}
                    to="/aula/$lessonId"
                    params={{ lessonId: lesson.id }}
                    aria-label={`Continuar ouvindo ${lesson.title}`}
                    className="group relative w-[min(82vw,18rem)] shrink-0 snap-start overflow-hidden rounded-2xl border border-ocean-glow/20 bg-card ocean-card-hover"
                  >
                    <div className="relative aspect-video overflow-hidden bg-ocean-deep">
                      <img
                        src={getLessonThumbnail(lesson)}
                        alt={`Capa de ${lesson.title}`}
                        loading="lazy"
                        className="h-full w-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-ocean-deep/90 via-transparent to-transparent" />
                      <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-ocean-deep/75 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ocean-glow backdrop-blur">
                        Podcast
                      </span>
                      <span className="absolute bottom-3 left-3 rounded-md bg-ocean-deep/85 px-2 py-1 text-xs font-medium text-foreground backdrop-blur">
                        Parou em {formatTimestamp(progress.watched_seconds)}
                      </span>
                      <span className="absolute bottom-3 right-3 flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition-transform group-hover:scale-110">
                        <Play className="ml-0.5 h-4 w-4 fill-current" />
                      </span>
                    </div>
                    <div className="h-1 w-full bg-secondary">
                      <div className="h-full bg-ocean-glow transition-all duration-500" style={{ width: `${pct}%` }} />
                    </div>
                    <div className="p-3.5">
                      <h3 className="line-clamp-1 text-sm font-semibold text-foreground transition-colors group-hover:text-ocean-glow">{lesson.title}</h3>
                      <p className="mt-1 text-xs text-muted-foreground">{pct}% ouvido</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* Séries / Temporadas */}
        {contentFilter !== "podcasts" && (isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-56 animate-pulse rounded-xl bg-card/70" />
            ))}
          </div>
        ) : (
          visibleCourseSeries.map((series) => {
            const seriesLessons = lessonsList.filter((l) => l.series_id === series.id);
            const completedCount = seriesLessons.filter((l) => progressMap.get(l.id)?.completed).length;
            const isSeriesComplete = seriesLessons.length > 0 && completedCount === seriesLessons.length;
            const seriesProgress = seriesLessons.length > 0 ? Math.round((completedCount / seriesLessons.length) * 100) : 0;

            return (
              <section key={series.id} id={`serie-${series.id}`}>
                <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wider text-ocean-glow">
                      {series.subtitle || "Temporada"}
                    </p>
                    <h2 className="text-xl font-bold text-foreground sm:text-2xl">{series.title}</h2>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span>
                      {completedCount}/{seriesLessons.length} aulas concluídas
                    </span>
                    {isSeriesComplete && (isPodcastSeries(series.title) ? (
                      <Link to="/conquistas" className="inline-flex items-center gap-1 rounded-full bg-gold-reward/15 px-2.5 py-1 font-semibold text-gold-reward ring-1 ring-gold-reward/40">
                        <Award className="h-3.5 w-3.5" />
                        Medalhas por podcasts
                      </Link>
                    ) : seriesAwardsCertificate(series.title) ? (
                      <Link
                        to="/conquistas"
                        className="inline-flex items-center gap-1 rounded-full bg-gold-reward/15 px-2.5 py-1 font-semibold text-gold-reward ring-1 ring-gold-reward/40"
                      >
                        <Award className="h-3.5 w-3.5" />
                        Certificado liberado
                      </Link>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-ocean-glow/15 px-2.5 py-1 font-semibold text-ocean-glow ring-1 ring-ocean-glow/40">
                        <Sparkles className="h-3.5 w-3.5" />
                        XP conquistado
                      </span>
                    ))}
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(`Confira a série ${series.title} na Escola Oceano Profundo de Deus: ${PUBLIC_SITE_URL}/#serie-${series.id}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Compartilhar a série ${series.title} no WhatsApp`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full border border-emerald-500/35 px-3 text-xs font-semibold text-emerald-300 transition-colors hover:bg-emerald-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Share2 aria-hidden="true" className="h-3.5 w-3.5" />
                      WhatsApp
                    </a>
                  </div>
                </div>

                <div className="mb-4">
                  <div className="mb-1.5 flex items-center justify-between text-xs text-muted-foreground">
                    <span>Progresso da série</span><span>{seriesProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-secondary/80" role="progressbar" aria-label={`Progresso de ${series.title}`} aria-valuenow={seriesProgress} aria-valuemin={0} aria-valuemax={100}>
                    <div className="h-full bg-gold-reward transition-[width] duration-300" style={{ width: `${seriesProgress}%` }} />
                  </div>
                </div>

                {seriesLessons.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
                    As aulas desta série estarão disponíveis em breve.
                  </p>
                ) : (
                  <div className="flex gap-4 overflow-x-auto pb-3">
                    {seriesLessons.map((lesson) => {
                      const prog = progressMap.get(lesson.id);
                      const isDone = Boolean(prog?.completed);
                      const cardProgress = isDone ? 100 : Math.min(100, Math.round(((prog?.watched_seconds ?? 0) / Math.max(1, lesson.duration_seconds)) * 100));
                      return (
                        <Link
                          key={lesson.id}
                          to="/aula/$lessonId"
                          params={{ lessonId: lesson.id }}
                          className="group relative w-[min(82vw,18rem)] shrink-0 snap-start overflow-hidden rounded-2xl border border-border bg-card shadow-lg shadow-black/15 ocean-card-hover"
                        >
                          <div className="relative aspect-video overflow-hidden bg-ocean-deep">
                            <img
                              src={getLessonThumbnail(lesson)}
                              alt={lesson.title}
                              className="h-full w-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-105"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-ocean-deep/90 via-ocean-deep/20 to-transparent" />
                            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-ocean-deep/85 px-2 py-0.5 text-[11px] font-semibold text-ocean-glow">
                              <Sparkles className="h-3 w-3" />+{lesson.xp_reward} XP
                            </span>
                            {isDone && (
                              <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-primary/90 px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
                                <CheckCircle2 className="h-3 w-3" />
                                Concluída
                              </span>
                            )}
                            <span className="absolute bottom-2.5 right-2.5 rounded bg-ocean-deep/85 px-1.5 py-0.5 text-[11px] text-foreground">
                              {formatTimestamp(lesson.duration_seconds)}
                            </span>
                          </div>
                          <div className="h-1 w-full bg-secondary/80" role="progressbar" aria-label={`Progresso da aula`} aria-valuenow={cardProgress} aria-valuemin={0} aria-valuemax={100}><div className="h-full bg-gold-reward transition-[width] duration-300" style={{ width: `${cardProgress}%` }} /></div>
                          <div className="p-3.5">
                            <h3 className="line-clamp-1 text-sm font-semibold text-foreground group-hover:text-ocean-glow transition-colors">
                              {lesson.title}
                            </h3>
                            <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">{lesson.description}</p>
                            {lesson.bible_verse_ref && (
                              <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-ocean-glow/90">
                                <BookOpen className="h-3 w-3" />
                                {lesson.bible_verse_ref}
                              </p>
                            )}
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })
        ))}
                 {(contentFilter === "all" || contentFilter === "drawings") && <section id="desenhos-biblicos" className="scroll-mt-24">
           <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
             <div>
               <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-reward">Histórias para assistir em família</p>
               <h2 className="mt-1 flex items-center gap-2 text-2xl font-bold text-foreground sm:text-3xl">
                 <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold-reward/15 text-gold-reward"><BookOpen className="h-5 w-5" /></span>
                 Desenhos bíblicos
               </h2>
               <p className="mt-2 max-w-xl text-sm text-muted-foreground">Histórias da Bíblia em vídeo, em uma área própria separada das séries de estudo.</p>
             </div>
             {drawingLessons.length > 0 && <span className="rounded-full border border-gold-reward/25 bg-gold-reward/10 px-3 py-1 text-xs font-medium text-gold-reward">{drawingLessons.length} {drawingLessons.length === 1 ? "história" : "histórias"}</span>}
           </div>
           {visibleDrawingLessons.length === 0 ? (
             <div className="rounded-2xl border border-dashed border-gold-reward/25 bg-gradient-to-br from-gold-reward/5 via-card to-card p-8 text-center sm:p-10">
               <BookOpen className="mx-auto h-10 w-10 text-gold-reward" />
               <h3 className="mt-4 text-lg font-semibold text-foreground">{normalizedSearch ? "Nenhum desenho bíblico encontrado" : "Novos desenhos em breve"}</h3>
               <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{normalizedSearch ? "Tente outro termo de busca." : user && isAdmin ? "Cadastre um vídeo na área Desenhos bíblicos do painel." : "Novas histórias em vídeo estarão disponíveis em breve."}</p>
             </div>
           ) : (
             <div className="catalog-scroller flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-4">
               {visibleDrawingLessons.map((drawing) => (
                 <Link key={drawing.id} to="/aula/$lessonId" params={{ lessonId: drawing.id }} className="group relative w-72 shrink-0 overflow-hidden rounded-2xl border border-gold-reward/20 bg-card ocean-card-hover">
                   <div className="relative aspect-video overflow-hidden bg-ocean-deep">
                     <img src={getYouTubeThumbnail(drawing.youtube_id)} alt={"Capa do desenho bíblico: " + drawing.title} loading="lazy" className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105" />
                     <div className="absolute inset-0 bg-gradient-to-t from-ocean-deep/90 via-transparent to-transparent" />
                     <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-ocean-deep/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-gold-reward backdrop-blur">Desenho bíblico</span>
                     <span className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition-transform group-hover:scale-110"><Play className="ml-0.5 h-5 w-5 fill-current" /></span>
                   </div>
                   <div className="p-4">
                     <h3 className="line-clamp-1 font-semibold text-foreground transition-colors group-hover:text-gold-reward">{drawing.title}</h3>
                     <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{drawing.description || "Toque para assistir a esta história bíblica."}</p>
                   </div>
                 </Link>
               ))}
             </div>
           )}
         </section>}
{(!isEmptyCatalog || contentFilter === "podcasts") && (contentFilter === "all" || contentFilter === "podcasts") && <section id="podcasts" className="scroll-mt-24">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ocean-glow">Ouça dentro do app</p>
              <h2 className="mt-1 flex items-center gap-2 text-2xl font-bold text-foreground sm:text-3xl">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-ocean-glow">
                  <BookOpen className="h-5 w-5" />
                </span>
                Podcasts
              </h2>
              <p className="mt-2 max-w-xl text-sm text-muted-foreground">
                Conversas e mensagens para ouvir com calma, sem sair da Escola.
              </p>
            </div>
            {podcastLessons.length > 0 && <span className="rounded-full border border-ocean-glow/25 bg-ocean-glow/10 px-3 py-1 text-xs font-medium text-ocean-glow">
              {podcastLessons.length} {podcastLessons.length === 1 ? "episódio" : "episódios"}
            </span>}
          </div>
          {(normalizedSearch ? visiblePodcastLessons.length : podcastLessons.length) === 0 ? (
            <div className="rounded-2xl border border-dashed border-ocean-glow/30 bg-gradient-to-br from-primary/10 via-card to-card p-8 text-center sm:p-10">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-ocean-glow">
                <Play className="h-6 w-6" />
              </div>
              <h3 className="mt-4 text-lg font-semibold text-foreground">{normalizedSearch ? "Nenhum podcast encontrado" : "Novos podcasts em breve"}</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                {normalizedSearch ? "Tente outro termo de busca." : user && isAdmin ? "Adicione um link do YouTube no painel para publicar um episódio. A capa aparece automaticamente." : "Novos episódios estarão disponíveis em breve."}
              </p>
            </div>
          ) : (
            <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-4">
              {visiblePodcastLessons.map((podcast) => (
                <Link
                  key={podcast.id}
                  to="/aula/$lessonId"
                  params={{ lessonId: podcast.id }}
                  className="group relative w-72 shrink-0 overflow-hidden rounded-2xl border border-border/80 bg-card ocean-card-hover"
                >
                  <div className="relative aspect-video overflow-hidden bg-ocean-deep">
                    <img
                      src={getLessonThumbnail(podcast)}
                      alt={`Capa do podcast: ${podcast.title}`}
                      loading="lazy"
                      className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-ocean-deep/90 via-transparent to-transparent" />
                    <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-ocean-deep/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ocean-glow backdrop-blur">
                      Podcast
                    </span>
                    <span className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition-transform group-hover:scale-110">
                      <Play className="ml-0.5 h-5 w-5 fill-current" />
                    </span>
                  </div>
                  <div className="p-4">
                    <h3 className="line-clamp-1 font-semibold text-foreground transition-colors group-hover:text-ocean-glow">
                      {podcast.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                      {podcast.description || "Toque para ouvir este episódio."}
                    </p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>}
        {(!isEmptyCatalog || contentFilter === "sermons") && (contentFilter === "all" || contentFilter === "sermons") && <section id="pregacoes" className="scroll-mt-24">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ocean-glow">Mensagens em vídeo</p>
              <h2 className="mt-1 flex items-center gap-2 text-2xl font-bold text-foreground sm:text-3xl">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/15 text-ocean-glow"><Video className="h-5 w-5" /></span>
                Pregações
              </h2>
              <p className="mt-2 max-w-xl text-sm text-muted-foreground">Mensagens para assistir, organizadas por pregador e passagem bíblica.</p>
            </div>
            {sermonLessons.length > 0 && <span className="rounded-full border border-ocean-glow/25 bg-ocean-glow/10 px-3 py-1 text-xs font-medium text-ocean-glow">{sermonLessons.length} {sermonLessons.length === 1 ? "mensagem" : "mensagens"}</span>}
          </div>
          {(normalizedSearch ? visibleSermonLessons.length : sermonLessons.length) === 0 ? (
            <div className="rounded-2xl border border-dashed border-ocean-glow/30 bg-gradient-to-br from-primary/10 via-card to-card p-8 text-center sm:p-10">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/15 text-ocean-glow"><Video className="h-6 w-6" /></div>
              <h3 className="mt-4 text-lg font-semibold text-foreground">{normalizedSearch ? "Nenhuma pregação encontrada" : "Novas pregações em breve"}</h3>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">{normalizedSearch ? "Tente outro termo de busca." : user && isAdmin ? "Adicione uma mensagem do YouTube pelo painel. A capa será criada automaticamente." : "Novas mensagens estarão disponíveis em breve."}</p>
            </div>
          ) : (
            <div className="catalog-scroller flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth pb-4">
              {visibleSermonLessons.map((sermon) => (
                <Link key={sermon.id} to="/aula/$lessonId" params={{ lessonId: sermon.id }} className="group relative w-72 shrink-0 overflow-hidden rounded-2xl border border-border/80 bg-card ocean-card-hover">
                  <div className="relative aspect-video overflow-hidden bg-ocean-deep">
                    <img src={getLessonThumbnail(sermon)} alt={"Capa da pregação: " + sermon.title} loading="lazy" className="h-full w-full object-cover opacity-90 transition-transform duration-500 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-ocean-deep/90 via-transparent to-transparent" />
                    <span className="absolute left-3 top-3 rounded-full border border-white/15 bg-ocean-deep/70 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ocean-glow backdrop-blur">Pregação</span>
                    <span className="absolute bottom-3 right-3 flex h-11 w-11 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg shadow-primary/30 transition-transform group-hover:scale-110"><Play className="ml-0.5 h-5 w-5 fill-current" /></span>
                  </div>
                  <div className="p-4">
                    <h3 className="line-clamp-1 font-semibold text-foreground transition-colors group-hover:text-ocean-glow">{sermon.title}</h3>
                    {sermon.bible_verse_ref && <p className="mt-1 text-xs font-medium text-ocean-glow">{sermon.bible_verse_ref}</p>}
                    <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{sermon.description || "Toque para assistir a esta pregação."}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>}
        {normalizedSearch && ((contentFilter === "all" && visibleCourseSeries.length === 0 && visiblePodcastLessons.length === 0 && visibleSermonLessons.length === 0 && visibleDrawingLessons.length === 0 && liveLessons.length === 0) || (contentFilter === "studies" && visibleCourseSeries.length === 0) || (contentFilter === "drawings" && visibleDrawingLessons.length === 0) || (contentFilter === "podcasts" && visiblePodcastLessons.length === 0) || (contentFilter === "sermons" && visibleSermonLessons.length === 0) || (contentFilter === "live" && liveLessons.length === 0)) && (
          <p className="rounded-2xl border border-dashed border-border bg-card/40 p-8 text-center text-sm text-muted-foreground">Não encontramos conteúdo com “{searchText}”. Tente outra busca.</p>
        )}
      </div>
      <section id="quem-somos" aria-labelledby="quem-somos-titulo" className="mx-auto mt-16 max-w-4xl px-4 sm:px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ocean-glow">Quem somos</p>
          <h2 id="quem-somos-titulo" className="mt-2 text-3xl font-bold text-foreground sm:text-4xl">Uma escola para mergulhar na Palavra</h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground">
            Nossa missão é aproximar pessoas da Bíblia por meio de estudos simples, acolhedores e cheios de significado, sem deixar de explorar a profundidade da Palavra de Deus.
          </p>
          <div className="mt-6 rounded-2xl border border-border/70 bg-card/70 p-5 sm:p-6">
            <p className="text-xs font-semibold uppercase tracking-[0.15em] text-gold-reward">Uma mensagem do criador</p>
            <h3 className="mt-2 text-xl font-semibold text-foreground">{schoolProfile.name}</h3>
            <p className="mt-1 text-xs font-medium text-ocean-glow">{schoolProfile.age} · pastor desde 2019</p>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{schoolProfile.bio}</p>
          </div>
        </div>
      </section>

      <section id="depoimentos" aria-labelledby="depoimentos-titulo" className="mx-auto mt-16 max-w-7xl px-4 sm:px-6">
        <div className="mb-7 max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ocean-glow">Comunidade</p>
          <h2 id="depoimentos-titulo" className="mt-2 text-3xl font-bold text-foreground sm:text-4xl">O que dizem os alunos</h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Estes são textos de exemplo. Personalize os depoimentos antes de apresentar experiências reais da comunidade.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {sampleTestimonials.map((item, index) => (
            <article key={index} className="rounded-2xl border border-border/70 bg-gradient-to-b from-secondary/35 to-card/80 p-5 sm:p-6">
              <Quote aria-hidden="true" className="h-6 w-6 text-gold-reward" />
              <p className="mt-4 min-h-20 text-sm leading-relaxed text-foreground/90">“{item.quote}”</p>
              <div className="mt-5 border-t border-border/70 pt-4">
                <p className="font-semibold text-foreground">{item.author}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{item.context}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section id="perguntas-frequentes" aria-labelledby="faq-titulo" className="mx-auto mt-16 max-w-4xl scroll-mt-24 px-4 sm:px-6">
        <div className="mb-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ocean-glow">Estamos aqui para ajudar</p>
          <h2 id="faq-titulo" className="mt-2 text-3xl font-bold text-foreground sm:text-4xl">Perguntas frequentes</h2>
        </div>
        <div className="space-y-3">
          {faqItems.map((item) => (
            <details key={item.question} className="group rounded-2xl border border-border/70 bg-card/70 p-4 sm:p-5">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 font-semibold text-foreground [&::-webkit-details-marker]:hidden">
                {item.question}
                <ChevronDown aria-hidden="true" className="h-4 w-4 shrink-0 text-ocean-glow transition-transform duration-200 group-open:rotate-180" />
              </summary>
              <p className="mt-3 max-w-3xl pr-8 text-sm leading-relaxed text-muted-foreground">{item.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <footer id="contato" className="mt-20 border-t border-border/70 bg-gradient-to-b from-ocean-deep/20 to-ocean-deep/70">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1fr]">
          <div>
            <div className="flex items-center gap-2 text-foreground"><span className="brand-mark flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl p-0"><img src="/logo-escola.svg" alt="" className="h-full w-full rounded-xl object-cover" /></span><span className="font-display text-lg font-semibold">Escola Oceano Profundo de Deus</span></div>
            <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">Aprenda a Palavra com calma, profundidade e esperança.</p>
          </div>
          <div>
            <h2 className="font-semibold text-foreground">Fale com a escola</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2"><Mail aria-hidden="true" className="h-4 w-4 text-ocean-glow" />{footerPlaceholders.email}</li>
              <li className="flex items-center gap-2"><MessageCircle aria-hidden="true" className="h-4 w-4 text-ocean-glow" />{footerPlaceholders.whatsapp}</li>
            </ul>
          </div>
          <div>
            <h2 className="font-semibold text-foreground">Acompanhe</h2>
            <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
              <li className="flex items-center gap-2"><Instagram aria-hidden="true" className="h-4 w-4 text-ocean-glow" />{footerPlaceholders.instagram}</li>
              <li className="flex items-center gap-2"><Youtube aria-hidden="true" className="h-4 w-4 text-ocean-glow" />{footerPlaceholders.youtube}</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-border/60">
          <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-4 text-xs text-muted-foreground sm:px-6 md:flex-row md:items-center md:justify-between">
            <p>© {new Date().getFullYear()} Escola Oceano Profundo de Deus. Feito com <Heart aria-label="amor" className="inline h-3.5 w-3.5 text-gold-reward" /> para estudar a Palavra.</p>
            <nav aria-label="Informações legais" className="flex flex-wrap gap-x-5 gap-y-2">
              <a href="/politica-de-privacidade" className="transition-colors hover:text-foreground">Política de Privacidade</a>
              <a href="/termos-de-uso" className="transition-colors hover:text-foreground">Termos de Uso</a>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}
