import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookOpen, Clapperboard, Play, Search, Sparkles, Star } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Input } from "@/components/ui/input";
import { getLessonThumbnail } from "@/lib/videos";
import { isDrawingBibleSeries } from "@/lib/rewards";

export const Route = createFileRoute("/kids")({
  head: () => ({
    meta: [
      { title: "Sala Kids — Escola Oceano Profundo de Deus" },
      { name: "description", content: "Assista a histórias e desenhos bíblicos em uma área especial para crianças." },
    ],
  }),
  component: KidsPage,
});

const colors = [
  "from-pink-400 to-orange-300",
  "from-sky-400 to-emerald-300",
  "from-violet-400 to-pink-300",
  "from-amber-300 to-lime-300",
];

function normalize(value: string) {
  return value.normalize("NFD").replace(/[\\u0300-\\u036f]/g, "").toLocaleLowerCase("pt-BR");
}

function KidsPage() {
  const [search, setSearch] = useState("");
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ["kids-lessons"],
    queryFn: async () => {
      const [{ data: series, error: seriesError }, { data: lessons, error: lessonsError }] = await Promise.all([
        supabase.from("series").select("id,title,subtitle,description"),
        supabase.from("lessons").select("*").order("sort_order", { ascending: true }),
      ]);

      if (seriesError) throw seriesError;
      if (lessonsError) throw lessonsError;

      const drawingSeries = (series ?? []).filter((item) => isDrawingBibleSeries(item.title));
      const drawingIds = new Set(drawingSeries.map((item) => item.id));
      return {
        series: drawingSeries,
        lessons: (lessons ?? []).filter((lesson) => drawingIds.has(lesson.series_id)),
      };
    },
    staleTime: 60_000,
  });

  const filteredSeries = useMemo(() => {
    if (!data) return [];
    const term = normalize(search.trim());
    return data.series
      .map((series) => ({
        ...series,
        lessons: data.lessons.filter((lesson) => lesson.series_id === series.id)
          .filter((lesson) => !term || normalize([lesson.title, lesson.description ?? "", series.title].join(" ")).includes(term)),
      }))
      .filter((series) => series.lessons.length > 0);
  }, [data, search]);

  const totalLessons = data?.lessons.length ?? 0;

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 pb-16 sm:py-10">
      <section className="relative mb-8 overflow-hidden rounded-[2rem] bg-gradient-to-br from-sky-500 via-blue-600 to-indigo-700 px-5 py-9 text-center text-white shadow-2xl shadow-blue-950/20 sm:px-10 sm:py-12">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 h-52 w-52 rounded-full bg-cyan-300/20 blur-2xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-20 -left-10 h-56 w-56 rounded-full bg-fuchsia-300/20 blur-2xl" />
        <div className="relative mx-auto flex max-w-2xl flex-col items-center">
          <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-sky-100">
            <Sparkles className="h-4 w-4" /> Aprender brincando
          </span>
          <div className="mb-3 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 shadow-inner ring-1 ring-white/20">
            <Star className="h-9 w-9 fill-yellow-300 text-yellow-300" />
          </div>
          <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">Sala Kids</h1>
          <p className="mt-3 max-w-lg text-base leading-relaxed text-blue-50 sm:text-lg">
            Histórias da Bíblia em desenho para conhecer os personagens, aprender a Palavra e crescer na fé.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3 text-sm font-semibold">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2"><Clapperboard className="h-4 w-4" /> Desenhos bíblicos</span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2"><BookOpen className="h-4 w-4" /> {totalLessons} {totalLessons === 1 ? "episódio" : "episódios"}</span>
          </div>
        </div>
      </section>

      <section className="mb-8">
        <label htmlFor="kids-search" className="mb-2 block text-sm font-semibold text-foreground">Encontre uma história</label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="kids-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Buscar por Davi, Noé, Daniel..."
            className="h-12 rounded-2xl border-border bg-card pl-10 text-base"
          />
        </div>
      </section>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-label="Carregando desenhos">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="overflow-hidden rounded-3xl border border-border bg-card p-2">
              <div className="aspect-video animate-pulse rounded-2xl bg-secondary" />
              <div className="mx-3 my-4 h-5 animate-pulse rounded bg-secondary" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div role="alert" className="rounded-3xl border border-destructive/30 bg-destructive/5 p-6 text-center">
          <p className="font-semibold text-foreground">Não foi possível carregar os desenhos agora.</p>
          <p className="mt-2 text-sm text-muted-foreground">{error instanceof Error ? error.message : "Tente novamente em alguns instantes."}</p>
        </div>
      ) : filteredSeries.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card/60 px-5 py-12 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary text-muted-foreground">
            <BookOpen className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-foreground">{search.trim() ? "Nenhuma história encontrada" : "Novas histórias em breve"}</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            {search.trim() ? "Tente outro nome ou palavra para encontrar seu desenho bíblico." : "Estamos preparando novos desenhos bíblicos para a Sala Kids."}
          </p>
          {search.trim() && <button type="button" onClick={() => setSearch("")} className="mt-4 text-sm font-semibold text-primary underline underline-offset-4">Limpar busca</button>}
        </div>
      ) : (
        <div className="space-y-10">
          {filteredSeries.map((series, seriesIndex) => (
            <section key={series.id} aria-labelledby={`kids-series-${series.id}`}>
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Coleção bíblica</p>
                  <h2 id={`kids-series-${series.id}`} className="mt-1 text-xl font-bold text-foreground sm:text-2xl">{series.title}</h2>
                  {series.description && <p className="mt-1 max-w-2xl text-sm text-muted-foreground">{series.description}</p>}
                </div>
                <span className="shrink-0 rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-muted-foreground">
                  {series.lessons.length} {series.lessons.length === 1 ? "história" : "histórias"}
                </span>
              </div>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {series.lessons.map((lesson, lessonIndex) => {
                  const color = colors[(seriesIndex + lessonIndex) % colors.length];
                  return (
                    <Link
                      key={lesson.id}
                      to="/aula/$lessonId"
                      params={{ lessonId: lesson.id }}
                      aria-label={`Assistir: ${lesson.title}`}
                      className={`group block overflow-hidden rounded-3xl bg-gradient-to-br ${color} p-2 shadow-lg transition duration-300 hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40`}
                    >
                      <div className="relative aspect-video overflow-hidden rounded-2xl bg-slate-900/10">
                        <img src={getLessonThumbnail(lesson)} alt={lesson.title} loading="lazy" className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/55 via-transparent to-transparent" />
                        <span className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-white/95 text-blue-600 shadow-xl transition-transform duration-300 group-hover:scale-110">
                          <Play className="ml-1 h-6 w-6 fill-current" />
                        </span>
                        <span className="absolute bottom-3 left-3 rounded-full bg-slate-950/65 px-2.5 py-1 text-[11px] font-bold text-white">Assistir agora</span>
                      </div>
                      <div className="px-3 py-3">
                        <h3 className="line-clamp-2 text-center text-lg font-extrabold leading-snug text-slate-950">{lesson.title}</h3>
                        {lesson.description && <p className="mt-1 line-clamp-2 text-center text-xs font-medium text-slate-900/75">{lesson.description}</p>}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </main>
  );
}
