import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Bookmark, BookmarkX, Play } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { getLessonThumbnail } from "@/lib/videos";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/minha-lista")({ component: MyListPage });

function MyListPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const savedIds = (user?.user_metadata?.saved_lesson_ids as string[] | undefined) ?? [];
  const { data: lessons = [], isLoading } = useQuery({
    queryKey: ["my-list-lessons", savedIds.join(",")],
    enabled: Boolean(user),
    queryFn: async () => {
      if (!savedIds.length) return [];
      const { data, error } = await supabase.from("lessons").select("*").in("id", savedIds);
      if (error) throw error;
      return data ?? [];
    },
  });
  async function remove(id: string) {
    if (!user) return;
    const next = savedIds.filter((savedId) => savedId !== id);
    const { error } = await supabase.auth.updateUser({ data: { saved_lesson_ids: next } });
    if (error) { toast.error("Não foi possível remover este conteúdo."); return; }
    await queryClient.invalidateQueries({ queryKey: ["my-list-lessons"] });
    toast.success("Conteúdo removido da Minha Lista.");
  }
  return <main className="mx-auto min-h-[70vh] max-w-7xl px-4 py-8 sm:px-6">
    <div className="mb-8 flex items-center gap-3">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/15 text-ocean-glow"><Bookmark className="h-6 w-6" /></span>
      <div><h1 className="text-3xl font-bold text-foreground">Minha Lista</h1><p className="text-sm text-muted-foreground">Conteúdos que você guardou para assistir depois.</p></div>
    </div>
    {!user ? <p className="rounded-xl border border-border p-6 text-muted-foreground">Entre na sua conta para acessar seus conteúdos salvos.</p> :
      isLoading ? <p className="text-muted-foreground">Carregando sua lista...</p> :
      lessons.length === 0 ? <section className="rounded-2xl border border-dashed border-border px-6 py-14 text-center"><Bookmark className="mx-auto mb-3 h-9 w-9 text-muted-foreground" /><h2 className="text-lg font-semibold">Sua lista está vazia</h2><p className="mt-1 text-sm text-muted-foreground">Abra uma aula e toque em “Salvar na Minha Lista”.</p><Button asChild className="mt-5"><Link to="/">Explorar conteúdos</Link></Button></section> :
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">{lessons.map((lesson) => <article key={lesson.id} className="overflow-hidden rounded-2xl border border-border bg-card">
        <Link to="/aula/$lessonId" params={{ lessonId: lesson.id }} className="group block">
          <div className="relative aspect-video bg-secondary"><img src={getLessonThumbnail(lesson)} alt="" loading="lazy" className="h-full w-full object-cover" /><span className="absolute inset-0 flex items-center justify-center bg-black/30 text-white opacity-0 transition group-hover:opacity-100"><Play className="h-8 w-8" /></span></div>
          <div className="p-3"><h2 className="line-clamp-2 text-sm font-semibold text-foreground">{lesson.title}</h2><p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{lesson.bible_verse_ref || "Estudo bíblico"}</p></div>
        </Link>
        <div className="px-3 pb-3"><Button variant="ghost" size="sm" className="w-full gap-2 text-muted-foreground" onClick={() => remove(lesson.id)}><BookmarkX className="h-4 w-4" />Remover</Button></div>
      </article>)}</div>}
  </main>;
}