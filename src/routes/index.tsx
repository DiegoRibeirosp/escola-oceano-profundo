import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Play, CheckCircle2, Clock, Award, Sparkles, BookOpen } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { formatTimestamp, getYouTubeThumbnail } from "@/lib/youtube";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Escola Oceano Profundo de Deus — Catálogo de Estudo Bíblico" },
      {
        name: "description",
        content: "Assista às séries bíblicas sem sair do app, faça anotações com minuto da aula e conquiste medalhas e certificados.",
      },
      { property: "og:title", content: "Escola Oceano Profundo de Deus" },
      {
        property: "og:description",
        content: "Estudo bíblico em vídeo estilo Netflix com séries, anotações em PDF, medalhas e certificados.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { user } = useAuth();

  const { data: catalog, isLoading } = useQuery({
    queryKey: ["catalog"],
    queryFn: async () => {
      const [{ data: series }, { data: lessons }] = await Promise.all([
        supabase.from("series").select("*").order("sort_order", { ascending: true }),
        supabase.from("lessons").select("*").order("sort_order", { ascending: true }),
      ]);
      return { series: series ?? [], lessons: lessons ?? [] };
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

  const seriesList = catalog?.series ?? [];
  const lessonsList = catalog?.lessons ?? [];
  const progressMap = new Map((progressRows ?? []).map((p) => [p.lesson_id, p]));

  const featuredSeries = seriesList.find((s) => s.is_featured) ?? seriesList[0];
  const featuredFirstLesson = featuredSeries
    ? lessonsList.find((l) => l.series_id === featuredSeries.id)
    : undefined;

  const continueWatching = (progressRows ?? [])
    .filter((p) => !p.completed && p.watched_seconds > 0)
    .map((p) => ({
      progress: p,
      lesson: lessonsList.find((l) => l.id === p.lesson_id),
    }))
    .filter((item): item is { progress: NonNullable<typeof item.progress>; lesson: NonNullable<typeof item.lesson> } => Boolean(item.lesson));

  return (
    <div className="pb-20">
      {/* Full-bleed animated deep-ocean hero */}
      <section className="relative overflow-hidden border-b border-border/50 bg-gradient-to-b from-ocean-deep via-background to-background">
        <div className="pointer-events-none absolute -top-24 left-1/4 h-96 w-96 rounded-full bg-primary/20 blur-3xl ocean-float" />
        <div className="pointer-events-none absolute -bottom-24 right-1/4 h-80 w-80 rounded-full bg-ocean-glow/15 blur-3xl ocean-pulse" />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20">
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-ocean-glow">
            Escola Oceano Profundo de Deus
          </p>
          <h1 className="mt-3 max-w-3xl text-4xl font-bold tracking-tight text-foreground sm:text-6xl">
            {featuredSeries ? featuredSeries.title : "Mergulhe na Palavra"}
          </h1>
          <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
            {featuredSeries?.description ||
              "Estude as Escrituras em séries organizadas, salve anotações no minuto exato da aula e conquiste medalhas e certificados."}
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {featuredFirstLesson ? (
              <Button asChild size="lg" className="gap-2 bg-primary text-primary-foreground shadow-lg shadow-primary/30 hover:bg-primary/90">
                <Link to="/aula/$lessonId" params={{ lessonId: featuredFirstLesson.id }}>
                  <Play className="h-5 w-5 fill-current" />
                  Assistir Agora
                </Link>
              </Button>
            ) : null}
            <Button asChild size="lg" variant="secondary" className="gap-2">
              <Link to="/conquistas">
                <Award className="h-5 w-5 text-gold-reward" />
                Minhas Medalhas e Certificados
              </Link>
            </Button>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-12 px-4 pt-10 sm:px-6">
        {/* Continuar Assistindo */}
        {continueWatching.length > 0 && (
          <section>
            <h2 className="mb-4 flex items-center gap-2 text-xl font-bold text-foreground sm:text-2xl">
              <Clock className="h-5 w-5 text-ocean-glow" />
              Continuar assistindo
            </h2>
            <div className="flex gap-4 overflow-x-auto pb-3">
              {continueWatching.map(({ lesson, progress }) => {
                const pct = Math.min(
                  100,
                  Math.round((progress.watched_seconds / Math.max(1, progress.duration_seconds || lesson.duration_seconds)) * 100),
                );
                return (
                  <Link
                    key={lesson.id}
                    to="/aula/$lessonId"
                    params={{ lessonId: lesson.id }}
                    className="group relative w-72 shrink-0 overflow-hidden rounded-xl border border-border bg-card ocean-card-hover"
                  >
                    <div className="relative aspect-video overflow-hidden bg-ocean-deep">
                      <img
                        src={getYouTubeThumbnail(lesson.youtube_id)}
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

        {/* Séries / Temporadas */}
        {isLoading ? (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-56 animate-pulse rounded-xl bg-card/70" />
            ))}
          </div>
        ) : (
          seriesList.map((series) => {
            const seriesLessons = lessonsList.filter((l) => l.series_id === series.id);
            const completedCount = seriesLessons.filter((l) => progressMap.get(l.id)?.completed).length;
            const isSeriesComplete = seriesLessons.length > 0 && completedCount === seriesLessons.length;

            return (
              <section key={series.id}>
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
                    {isSeriesComplete && (
                      <Link
                        to="/conquistas"
                        className="inline-flex items-center gap-1 rounded-full bg-gold-reward/15 px-2.5 py-1 font-semibold text-gold-reward ring-1 ring-gold-reward/40"
                      >
                        <Award className="h-3.5 w-3.5" />
                        Certificado liberado
                      </Link>
                    )}
                  </div>
                </div>

                {seriesLessons.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground">
                    Nenhuma aula cadastrada neste módulo ainda.
                  </p>
                ) : (
                  <div className="flex gap-4 overflow-x-auto pb-3">
                    {seriesLessons.map((lesson) => {
                      const prog = progressMap.get(lesson.id);
                      const isDone = Boolean(prog?.completed);
                      return (
                        <Link
                          key={lesson.id}
                          to="/aula/$lessonId"
                          params={{ lessonId: lesson.id }}
                          className="group relative w-72 shrink-0 overflow-hidden rounded-xl border border-border bg-card ocean-card-hover"
                        >
                          <div className="relative aspect-video overflow-hidden bg-ocean-deep">
                            <img
                              src={getYouTubeThumbnail(lesson.youtube_id)}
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
        )}
      </div>
    </div>
  );
}
