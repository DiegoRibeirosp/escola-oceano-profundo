import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, Plus, Trash2, Video, Layers, Headphones } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { extractYouTubeId, getYouTubeThumbnail } from "@/lib/youtube";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Painel Admin — Escola Oceano Profundo de Deus" },
      { name: "description", content: "Gerencie séries, aulas do YouTube e versículos bíblicos." },
      { property: "og:title", content: "Painel Admin — Escola Oceano Profundo de Deus" },
      { property: "og:description", content: "Gerencie séries e aulas do YouTube." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AdminPage,
});

function AdminPage() {
  const { user, isAdmin, loading } = useAuth();
  const queryClient = useQueryClient();

  const [seriesTitle, setSeriesTitle] = useState("");
  const [seriesSubtitle, setSeriesSubtitle] = useState("");
  const [seriesDesc, setSeriesDesc] = useState("");
  const [seriesBadge, setSeriesBadge] = useState("");

  const [lessonSeriesId, setLessonSeriesId] = useState("");
  const [lessonTitle, setLessonTitle] = useState("");
  const [lessonUrl, setLessonUrl] = useState("");
  const [lessonDesc, setLessonDesc] = useState("");
  const [verseRef, setVerseRef] = useState("");
  const [verseText, setVerseText] = useState("");
  const [xpReward, setXpReward] = useState("100");
  const [podcastTitle, setPodcastTitle] = useState("");
  const [podcastUrl, setPodcastUrl] = useState("");
  const [podcastDescription, setPodcastDescription] = useState("");

  const { data } = useQuery({
    queryKey: ["admin-catalog"],
    enabled: isAdmin,
    queryFn: async () => {
      const [{ data: series }, { data: lessons }] = await Promise.all([
        supabase.from("series").select("*").order("sort_order", { ascending: true }),
        supabase.from("lessons").select("*").order("sort_order", { ascending: true }),
      ]);
      return { series: series ?? [], lessons: lessons ?? [] };
    },
  });

  if (loading) return <div className="mx-auto max-w-5xl px-4 py-12 text-muted-foreground">Verificando acesso...</div>;

  if (!user || !isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <ShieldCheck className="mx-auto h-12 w-12 text-ocean-glow" />
        <h1 className="mt-4 text-2xl font-bold">Área restrita ao Administrador</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Entre com uma conta que tenha permissão de administrador para gerenciar séries e aulas.
        </p>
        <Button asChild className="mt-6">
          <Link to="/auth">Ir para o login</Link>
        </Button>
      </div>
    );
  }

  async function handleCreateSeries(e: React.FormEvent) {
    e.preventDefault();
    if (!seriesTitle.trim()) return;
    const { error } = await supabase.from("series").insert({
      title: seriesTitle.trim(),
      subtitle: seriesSubtitle.trim(),
      description: seriesDesc.trim(),
      badge_name: seriesBadge.trim() || `Medalha ${seriesTitle.trim()}`,
      sort_order: (data?.series.length ?? 0) + 1,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    setSeriesTitle("");
    setSeriesSubtitle("");
    setSeriesDesc("");
    setSeriesBadge("");
    toast.success("Série criada!");
    await queryClient.invalidateQueries({ queryKey: ["admin-catalog"] });
    await queryClient.invalidateQueries({ queryKey: ["catalog"] });
  }

  async function handleCreateLesson(e: React.FormEvent) {
    e.preventDefault();
    const targetSeries = lessonSeriesId || data?.series[0]?.id;
    if (!targetSeries || !lessonTitle.trim() || !lessonUrl.trim()) {
      toast.error("Preencha série, título e link do YouTube.");
      return;
    }
    const ytId = extractYouTubeId(lessonUrl);
    const xp = Math.max(10, Number(xpReward) || 100);
    const { error } = await supabase.from("lessons").insert({
      series_id: targetSeries,
      title: lessonTitle.trim(),
      description: lessonDesc.trim(),
      youtube_id: ytId,
      bible_verse_ref: verseRef.trim(),
      bible_verse_text: verseText.trim(),
      xp_reward: xp,
      sort_order: (data?.lessons.filter((l) => l.series_id === targetSeries).length ?? 0) + 1,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    setLessonTitle("");
    setLessonUrl("");
    setLessonDesc("");
    setVerseRef("");
    setVerseText("");
    toast.success("Aula adicionada!");
    await queryClient.invalidateQueries({ queryKey: ["admin-catalog"] });
    await queryClient.invalidateQueries({ queryKey: ["catalog"] });
  }

  async function handleCreatePodcast(e: React.FormEvent) {
    e.preventDefault();
    if (!podcastTitle.trim() || !podcastUrl.trim()) {
      toast.error("Informe o título e o link do YouTube.");
      return;
    }

    const youtubeId = extractYouTubeId(podcastUrl);
    if (!/^[a-zA-Z0-9_-]{11}$/.test(youtubeId)) {
      toast.error("Esse link não parece ser um vídeo válido do YouTube.");
      return;
    }

    let podcastSeriesId = data?.series.find((series) => series.title.trim().toLowerCase() === "podcasts")?.id;
    if (!podcastSeriesId) {
      const { data: createdSeries, error: seriesError } = await supabase
        .from("series")
        .insert({
          title: "Podcasts",
          subtitle: "Conversas e mensagens",
          description: "Podcasts para ouvir dentro da Escola Oceano Profundo.",
          badge_name: "Ouvinte do Oceano",
          sort_order: (data?.series.length ?? 0) + 1,
        })
        .select("id")
        .single();
      if (seriesError || !createdSeries) {
        toast.error(seriesError?.message || "Não foi possível preparar a aba Podcasts.");
        return;
      }
      podcastSeriesId = createdSeries.id;
    }

    const { error } = await supabase.from("lessons").insert({
      series_id: podcastSeriesId,
      title: podcastTitle.trim(),
      description: podcastDescription.trim(),
      youtube_id: youtubeId,
      bible_verse_ref: "",
      bible_verse_text: "",
      xp_reward: 0,
      sort_order: (data?.lessons.filter((lesson) => lesson.series_id === podcastSeriesId).length ?? 0) + 1,
    });
    if (error) {
      toast.error(error.message);
      return;
    }

    setPodcastTitle("");
    setPodcastUrl("");
    setPodcastDescription("");
    toast.success("Podcast adicionado! A capa do YouTube foi gerada automaticamente.");
    await queryClient.invalidateQueries({ queryKey: ["admin-catalog"] });
    await queryClient.invalidateQueries({ queryKey: ["catalog"] });
  }

  async function handleDeleteLesson(id: string) {
    await supabase.from("lessons").delete().eq("id", id);
    toast.success("Aula removida.");
    await queryClient.invalidateQueries({ queryKey: ["admin-catalog"] });
    await queryClient.invalidateQueries({ queryKey: ["catalog"] });
  }

  async function handleDeleteSeries(id: string) {
    await supabase.from("series").delete().eq("id", id);
    toast.success("Série removida.");
    await queryClient.invalidateQueries({ queryKey: ["admin-catalog"] });
    await queryClient.invalidateQueries({ queryKey: ["catalog"] });
  }

  const seriesList = data?.series ?? [];
  const lessonsList = data?.lessons ?? [];

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6 pb-20">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ocean-glow">Administração</p>
        <h1 className="mt-1 text-3xl font-bold">Gerenciar Séries e Aulas</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Para publicar uma live com chat, crie uma série chamada <strong>Ao Vivo</strong> e adicione o link da transmissão do YouTube como aula. O chat aparece no computador enquanto a live está ativa. No celular, os alunos abrem a live no YouTube para comentar.</p>
      </div>

      <div className="grid gap-8 lg:grid-cols-2">
        {/* New Series */}
        <form onSubmit={handleCreateSeries} className="space-y-4 rounded-2xl border border-border bg-card p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Layers className="h-5 w-5 text-ocean-glow" />
            Nova Série / Temporada
          </h2>
          <div className="space-y-1.5">
            <Label htmlFor="sTitle">Nome da Série</Label>
            <Input id="sTitle" value={seriesTitle} onChange={(e) => setSeriesTitle(e.target.value)} placeholder="Ex: Evangelho de João" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sSub">Subtítulo / Temporada</Label>
            <Input id="sSub" value={seriesSubtitle} onChange={(e) => setSeriesSubtitle(e.target.value)} placeholder="Ex: Temporada 4 • A Luz do Mundo" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sBadge">Nome da Medalha ao concluir</Label>
            <Input id="sBadge" value={seriesBadge} onChange={(e) => setSeriesBadge(e.target.value)} placeholder="Ex: Discípulo Amado" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sDesc">Descrição</Label>
            <Textarea id="sDesc" value={seriesDesc} onChange={(e) => setSeriesDesc(e.target.value)} rows={2} />
          </div>
          <Button type="submit" className="w-full gap-1.5">
            <Plus className="h-4 w-4" />
            Criar Série
          </Button>
        </form>

        {/* New Lesson */}
        <form onSubmit={handleCreateLesson} className="space-y-4 rounded-2xl border border-border bg-card p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Video className="h-5 w-5 text-ocean-glow" />
            Nova Aula (YouTube)
          </h2>
          <div className="space-y-1.5">
            <Label htmlFor="lSeries">Série</Label>
            <select
              id="lSeries"
              value={lessonSeriesId || seriesList[0]?.id || ""}
              onChange={(e) => setLessonSeriesId(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
            >
              {seriesList.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lTitle">Título da Aula</Label>
            <Input id="lTitle" value={lessonTitle} onChange={(e) => setLessonTitle(e.target.value)} placeholder="Ex: Aula 1: O Verbo se fez carne" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lUrl">Link ou ID do vídeo no YouTube</Label>
            <Input id="lUrl" value={lessonUrl} onChange={(e) => setLessonUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." required />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="lVerse">Versículo (referência)</Label>
              <Input id="lVerse" value={verseRef} onChange={(e) => setVerseRef(e.target.value)} placeholder="João 1:1-14" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="lXp">Recompensa (XP)</Label>
              <Input id="lXp" type="number" min={10} value={xpReward} onChange={(e) => setXpReward(e.target.value)} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lVerseText">Texto do versículo (sai no PDF)</Label>
            <Textarea id="lVerseText" value={verseText} onChange={(e) => setVerseText(e.target.value)} rows={2} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="lDesc">Resumo da aula</Label>
            <Input id="lDesc" value={lessonDesc} onChange={(e) => setLessonDesc(e.target.value)} />
          </div>
          <Button type="submit" className="w-full gap-1.5">
            <Plus className="h-4 w-4" />
            Adicionar Aula
          </Button>
        </form>
        <form onSubmit={handleCreatePodcast} className="space-y-4 rounded-2xl border border-ocean-glow/25 bg-gradient-to-br from-primary/10 via-card to-card p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Headphones className="h-5 w-5 text-ocean-glow" />
            Novo Podcast (YouTube)
          </h2>
          <p className="text-sm text-muted-foreground">
            Cole o link do vídeo. A imagem do card será criada automaticamente com a capa do YouTube.
          </p>
          <div className="space-y-1.5">
            <Label htmlFor="pTitle">Nome do episódio</Label>
            <Input id="pTitle" value={podcastTitle} onChange={(e) => setPodcastTitle(e.target.value)} placeholder="Ex: Conversa sobre fé e esperança" required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pUrl">Link do YouTube</Label>
            <Input id="pUrl" value={podcastUrl} onChange={(e) => setPodcastUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." required />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pDesc">Descrição curta</Label>
            <Textarea id="pDesc" value={podcastDescription} onChange={(e) => setPodcastDescription(e.target.value)} rows={2} placeholder="Sobre o que é este episódio?" />
          </div>
          {podcastUrl.trim() && /^[a-zA-Z0-9_-]{11}$/.test(extractYouTubeId(podcastUrl)) && (
            <div className="overflow-hidden rounded-xl border border-border bg-background">
              <img src={getYouTubeThumbnail(extractYouTubeId(podcastUrl))} alt="Prévia da capa automática do podcast" className="aspect-video w-full object-cover" />
              <p className="px-3 py-2 text-xs text-muted-foreground">Prévia automática da capa do YouTube</p>
            </div>
          )}
          <Button type="submit" className="w-full gap-1.5">
            <Plus className="h-4 w-4" />
            Adicionar Podcast
          </Button>
        </form>
      </div>

      {/* Catalog overview */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold">Séries e Aulas Cadastradas</h2>
        <div className="space-y-4">
          {seriesList.map((s) => (
            <div key={s.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-foreground">{s.title}</h3>
                  <p className="text-xs text-muted-foreground">{s.subtitle}</p>
                </div>
                <Button size="sm" variant="ghost" onClick={() => void handleDeleteSeries(s.id)} className="text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-3 space-y-2">
                {lessonsList
                  .filter((l) => l.series_id === s.id)
                  .map((l) => (
                    <div key={l.id} className="flex items-center justify-between rounded-lg bg-secondary/40 px-3 py-2 text-sm">
                      <span className="truncate">
                        {l.title} <span className="text-xs text-ocean-glow">({l.youtube_id})</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleDeleteLesson(l.id)}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label="Remover aula"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}