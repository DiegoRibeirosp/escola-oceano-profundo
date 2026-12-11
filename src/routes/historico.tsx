import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { History, Play, CheckCircle2, Clock, BookOpen } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { getLessonThumbnail } from "@/lib/videos";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/historico")({ component: StudyHistoryPage });

function formatDate(value: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function StudyHistoryPage() {
  const { user } = useAuth();
  const { data, isLoading, isError } = useQuery({
    queryKey: ["study-history", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const [{ data: progress, error: progressError }, { data: lessons, error: lessonsError }] = await Promise.all([
        supabase.from("lesson_progress").select("*").eq("user_id", user!.id).order("updated_at", { ascending: false }),
        supabase.from("lessons").select("*"),
      ]);
      if (progressError) throw progressError;
      if (lessonsError) throw lessonsError;
      const lessonsById = new Map((lessons ?? []).map((lesson) => [lesson.id, lesson]));
      return (progress ?? []).map((entry) => ({ progress: entry, lesson: lessonsById.get(entry.lesson_id) }))
        .filter((item): item is { progress: NonNullable<typeof item.progress>; lesson: NonNullable<typeof item.lesson> } => Boolean(item.lesson));
    },
  });

  const items = data ?? [];
  const completedCount = items.filter(({ progress }) => progress.completed).length;
  const inProgressCount = items.filter(({ progress }) => !progress.completed && progress.watched_seconds > 0).length;

  return <main className="mx-auto min-h-[70vh] max-w-7xl px-4 py-8 sm:px-6">
    <div className="mb-7 flex items-center gap-3">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-ocean-glow"><History className="h-6 w-6" /></span>
      <div><h1 className="text-3xl font-bold text-foreground">Histórico de Estudos</h1><p className="text-sm text-muted-foreground">Acompanhe suas aulas assistidas e retome de onde parou.</p></div>
    </div>
    <div className="mb-7 grid grid-cols-2 gap-3 sm:max-w-md">
      <div className="rounded-2xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Aulas concluídas</p><p className="mt-1 text-2xl font-bold text-gold-reward">{completedCount}</p></div>
      <div className="rounded-2xl border border-border bg-card p-4"><p className="text-xs text-muted-foreground">Em andamento</p><p className="mt-1 text-2xl font-bold text-ocean-glow">{inProgressCount}</p></div>
    </div>
    {!user ? <p className="rounded-xl border border-border p-6 text-muted-foreground">Entre na sua conta para consultar seu histórico.</p> :
      isLoading ? <p className="text-sm text-muted-foreground">Carregando seu histórico...</p> :
      isError ? <div className="rounded-xl border border-border p-6 text-sm text-muted-foreground">Não foi possível carregar seu histórico. Atualize a página para tentar novamente.</div> :
      items.length === 0 ? <section className="rounded-2xl border border-dashed border-border px-6 py-14 text-center"><BookOpen className="mx-auto mb-3 h-9 w-9 text-muted-foreground" /><h2 className="text-lg font-semibold text-foreground">Seu histórico ainda está vazio</h2><p className="mt-1 text-sm text-muted-foreground">Quando você começar a assistir a uma aula, ela aparecerá aqui.</p><Button asChild className="mt-5"><Link to="/">Explorar estudos</Link></Button></section> :
      <div className="space-y-3">{items.map(({ progress, lesson }) => {
        const duration = lesson.duration_seconds || 0;
        const pct = progress.completed ? 100 : duration > 0 ? Math.min(99, Math.round((progress.watched_seconds / duration) * 100)) : 0;
        return <article key={lesson.id} className="flex flex-col gap-3 overflow-hidden rounded-2xl border border-border bg-card p-3 sm:flex-row sm:items-center sm:gap-4">
          <Link to="/aula/$lessonId" params={{ lessonId: lesson.id }} className="relative block aspect-video w-full shrink-0 overflow-hidden rounded-xl bg-secondary sm:w-44">
            <img src={getLessonThumbnail(lesson)} alt="" loading="lazy" className="h-full w-full object-cover" />
            <span className="absolute inset-0 flex items-center justify-center bg-black/25 text-white"><Play className="h-8 w-8" /></span>
          </Link>
          <div className="min-w-0 flex-1">
            <h2 className="line-clamp-2 font-semibold text-foreground">{lesson.title}</h2>
            <p className="mt-1 text-xs text-muted-foreground">{lesson.bible_verse_ref || "Estudo bíblico"}</p>
            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">{progress.completed ? <CheckCircle2 className="h-3.5 w-3.5 text-gold-reward" /> : <Clock className="h-3.5 w-3.5 text-ocean-glow" />}{progress.completed ? "Concluída" : "Em andamento"}</span>
              <span>{pct}% assistido</span>
              <span>Último acesso: {formatDate(progress.updated_at)}</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary" role="progressbar" aria-label={`Progresso de ${lesson.title}`} aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-full rounded-full bg-gradient-to-r from-ocean-glow to-gold-reward" style={{ width: `${pct}%` }} /></div>
          </div>
          <Button asChild className="shrink-0 gap-2"><Link to="/aula/$lessonId" params={{ lessonId: lesson.id }}><Play className="h-4 w-4" />{progress.completed ? "Rever aula" : "Continuar"}</Link></Button>
        </article>;
      })}</div>}
  </main>;
}
