import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ShieldCheck, Plus, Trash2, Video, Layers, Headphones, BookOpen, ImageUp, Images, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { extractYouTubeId, getYouTubeThumbnail } from "@/lib/youtube";
import { isDrawingBibleSeries, isLiveBroadcastSeries, isSermonSeries } from "@/lib/rewards";
import { getSeriesCoverUrl, isExternalCoverUrl, resolveSeriesCoverUrls, STUDY_COVER_MAX_BYTES, STUDY_COVER_TYPES, STUDY_COVERS_BUCKET } from "@/lib/covers";
import { getLessonThumbnail, getLessonVideoExtension, isUploadedLesson, LESSON_VIDEO_MAX_BYTES, LESSON_VIDEO_TYPES, LESSON_VIDEOS_BUCKET, validateLessonVideoFile } from "@/lib/videos";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Painel Admin — Escola Oceano Profundo de Deus" },
      { name: "description", content: "Gerencie séries, vídeos enviados, aulas do YouTube e versículos bíblicos." },
      { property: "og:title", content: "Painel Admin — Escola Oceano Profundo de Deus" },
      { property: "og:description", content: "Gerencie séries, envie vídeos pelo celular e cadastre aulas." },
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
  const [lessonSource, setLessonSource] = useState<"youtube" | "upload">("upload");
  const [lessonVideoFile, setLessonVideoFile] = useState<File | null>(null);
  const [creatingLesson, setCreatingLesson] = useState(false);
  const [lessonDesc, setLessonDesc] = useState("");
  const [verseRef, setVerseRef] = useState("");
  const [verseText, setVerseText] = useState("");
  const [xpReward, setXpReward] = useState("100");
  const [podcastTitle, setPodcastTitle] = useState("");
  const [podcastUrl, setPodcastUrl] = useState("");
  const [podcastDescription, setPodcastDescription] = useState("");
  const [sermonTitle, setSermonTitle] = useState("");
  const [sermonUrl, setSermonUrl] = useState("");
  const [sermonPreacher, setSermonPreacher] = useState("");
  const [sermonVerse, setSermonVerse] = useState("");
  const [sermonDescription, setSermonDescription] = useState("");
  const [liveTitle, setLiveTitle] = useState("");
  const [liveUrl, setLiveUrl] = useState("");
  const [liveDescription, setLiveDescription] = useState("");
  const [drawingTitle, setDrawingTitle] = useState("");
  const [drawingUrl, setDrawingUrl] = useState("");
  const [drawingDescription, setDrawingDescription] = useState("");
  const [activeAdminTab, setActiveAdminTab] = useState<"series" | "lessons" | "live" | "podcasts" | "sermons" | "drawings" | "covers">("series");
  const [uploadingCoverId, setUploadingCoverId] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ["admin-catalog"],
    enabled: isAdmin,
    queryFn: async () => {
      const [{ data: series }, { data: lessons }] = await Promise.all([
        supabase.from("series").select("*").order("sort_order", { ascending: true }),
        supabase.from("lessons").select("*").order("sort_order", { ascending: true }),
      ]);
      return { series: await resolveSeriesCoverUrls(series ?? []), lessons: lessons ?? [] };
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
          <Link to="/auth" search={{ mode: undefined }}>Ir para o login</Link>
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
    if (!targetSeries || !lessonTitle.trim()) {
      toast.error("Preencha a série e o título da aula.");
      return;
    }

    const usingUpload = lessonSource === "upload";
    if (!usingUpload && !lessonUrl.trim()) {
      toast.error("Informe o link do vídeo no YouTube.");
      return;
    }
    if (usingUpload && !lessonVideoFile) {
      toast.error("Escolha um vídeo do seu celular ou computador.");
      return;
    }

    const youtubeId = usingUpload ? "" : extractYouTubeId(lessonUrl);
    if (!usingUpload && !/^[a-zA-Z0-9_-]{11}$/.test(youtubeId)) {
      toast.error("Esse link não parece ser um vídeo válido do YouTube.");
      return;
    }
    if (usingUpload && lessonVideoFile) {
      const validationError = validateLessonVideoFile(lessonVideoFile);
      if (validationError) {
        toast.error(validationError);
        return;
      }
    }

    setCreatingLesson(true);
    let uploadedPath = "";
    try {
      if (usingUpload && lessonVideoFile) {
        const extension = getLessonVideoExtension(lessonVideoFile.type);
        if (!extension) throw new Error("Formato de vídeo não suportado.");
        uploadedPath = `${targetSeries}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from(LESSON_VIDEOS_BUCKET)
          .upload(uploadedPath, lessonVideoFile, { contentType: lessonVideoFile.type, upsert: false });
        if (uploadError) throw uploadError;
      }

      const { error } = await supabase.from("lessons").insert({
        series_id: targetSeries,
        title: lessonTitle.trim(),
        description: lessonDesc.trim(),
        youtube_id: youtubeId,
        video_path: usingUpload ? uploadedPath : null,
        bible_verse_ref: verseRef.trim(),
        bible_verse_text: verseText.trim(),
        xp_reward: Math.max(10, Number(xpReward) || 100),
        sort_order: (data?.lessons.filter((lesson) => lesson.series_id === targetSeries).length ?? 0) + 1,
      });
      if (error) throw error;

      setLessonTitle("");
      setLessonUrl("");
      setLessonVideoFile(null);
      setLessonDesc("");
      setVerseRef("");
      setVerseText("");
      toast.success(usingUpload ? "Vídeo enviado e aula publicada!" : "Aula do YouTube adicionada!");
      await queryClient.invalidateQueries({ queryKey: ["admin-catalog"] });
      await queryClient.invalidateQueries({ queryKey: ["catalog"] });
    } catch (error) {
      if (uploadedPath) await supabase.storage.from(LESSON_VIDEOS_BUCKET).remove([uploadedPath]);
      toast.error(error instanceof Error ? error.message : "Não foi possível publicar a aula.");
    } finally {
      setCreatingLesson(false);
    }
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

  async function handleCreateDrawing(e: React.FormEvent) {
    e.preventDefault();
    if (!drawingTitle.trim() || !drawingUrl.trim()) {
      toast.error("Informe o título e o link do desenho bíblico.");
      return;
    }
    const youtubeId = extractYouTubeId(drawingUrl);
    if (!/^[a-zA-Z0-9_-]{11}$/.test(youtubeId)) {
      toast.error("Esse link não parece ser um vídeo válido do YouTube.");
      return;
    }

    let drawingSeriesId = data?.series.find((series) => isDrawingBibleSeries(series.title))?.id;
    if (!drawingSeriesId) {
      const { data: createdSeries, error: seriesError } = await supabase.from("series").insert({
        title: "Desenho bíblico",
        subtitle: "Histórias bíblicas em vídeo",
        description: "Desenhos bíblicos para assistir em família.",
        badge_name: "Amigo das Histórias Bíblicas",
        sort_order: (data?.series.length ?? 0) + 1,
      }).select("id").single();
      if (seriesError || !createdSeries) {
        toast.error(seriesError?.message || "Não foi possível preparar a área de desenhos bíblicos.");
        return;
      }
      drawingSeriesId = createdSeries.id;
    }

    const { error } = await supabase.from("lessons").insert({
      series_id: drawingSeriesId,
      title: drawingTitle.trim(),
      description: drawingDescription.trim(),
      youtube_id: youtubeId,
      bible_verse_ref: "",
      bible_verse_text: "",
      xp_reward: 0,
      sort_order: (data?.lessons.filter((lesson) => lesson.series_id === drawingSeriesId).length ?? 0) + 1,
    });
    if (error) {
      toast.error(error.message);
      return;
    }

    setDrawingTitle("");
    setDrawingUrl("");
    setDrawingDescription("");
    toast.success("Desenho bíblico publicado na área dedicada.");
    await queryClient.invalidateQueries({ queryKey: ["admin-catalog"] });
    await queryClient.invalidateQueries({ queryKey: ["catalog"] });
  }

  async function handleCreateLive(e: React.FormEvent) {
    e.preventDefault();
    if (!liveTitle.trim() || !liveUrl.trim()) {
      toast.error("Informe o título e o link da transmissão no YouTube.");
      return;
    }
    const youtubeId = extractYouTubeId(liveUrl);
    if (!/^[a-zA-Z0-9_-]{11}$/.test(youtubeId)) {
      toast.error("Informe o link de uma live ou vídeo válido do YouTube.");
      return;
    }
    let liveSeriesId = data?.series.find((series) => isLiveBroadcastSeries(series.title))?.id;
    if (!liveSeriesId) {
      const { data: createdSeries, error: seriesError } = await supabase.from("series").insert({
        title: "Ao Vivo",
        subtitle: "Transmissões ao vivo",
        description: "Lives da Escola Oceano Profundo de Deus.",
        badge_name: "Participante da Live",
        sort_order: (data?.series.length ?? 0) + 1,
      }).select("id").single();
      if (seriesError || !createdSeries) {
        toast.error(seriesError?.message || "Não foi possível preparar a aba Ao Vivo.");
        return;
      }
      liveSeriesId = createdSeries.id;
    }
    const { error } = await supabase.from("lessons").insert({
      series_id: liveSeriesId,
      title: liveTitle.trim(),
      description: liveDescription.trim(),
      youtube_id: youtubeId,
      bible_verse_ref: "",
      bible_verse_text: "",
      xp_reward: 0,
      sort_order: (data?.lessons.filter((lesson) => lesson.series_id === liveSeriesId).length ?? 0) + 1,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    setLiveTitle("");
    setLiveUrl("");
    setLiveDescription("");
    toast.success("Transmissão cadastrada e visível na aba Ao Vivo.");
    await queryClient.invalidateQueries({ queryKey: ["admin-catalog"] });
    await queryClient.invalidateQueries({ queryKey: ["catalog"] });
  }

  async function handleCreateSermon(e: React.FormEvent) {
    e.preventDefault();
    if (!sermonTitle.trim() || !sermonUrl.trim()) {
      toast.error("Informe o título e o link do YouTube.");
      return;
    }
    const youtubeId = extractYouTubeId(sermonUrl);
    if (!/^[a-zA-Z0-9_-]{11}$/.test(youtubeId)) {
      toast.error("Esse link não parece ser um vídeo válido do YouTube.");
      return;
    }
    let sermonSeriesId = data?.series.find((series) => isSermonSeries(series.title))?.id;
    if (!sermonSeriesId) {
      const { data: createdSeries, error: seriesError } = await supabase.from("series").insert({
        title: "Pregações",
        subtitle: "Mensagens em vídeo",
        description: "Pregações da Escola Oceano Profundo de Deus.",
        badge_name: "Mensageiro da Palavra",
        sort_order: (data?.series.length ?? 0) + 1,
      }).select("id").single();
      if (seriesError || !createdSeries) {
        toast.error(seriesError?.message || "Não foi possível preparar a aba Pregações.");
        return;
      }
      sermonSeriesId = createdSeries.id;
    }
    const sermonDescriptionText = [
      sermonPreacher.trim() ? "Pregador: " + sermonPreacher.trim() : "",
      sermonDescription.trim(),
    ].filter(Boolean).join(" · ");
    const { error } = await supabase.from("lessons").insert({
      series_id: sermonSeriesId,
      title: sermonTitle.trim(),
      description: sermonDescriptionText,
      youtube_id: youtubeId,
      bible_verse_ref: sermonVerse.trim(),
      bible_verse_text: "",
      xp_reward: 50,
      sort_order: (data?.lessons.filter((lesson) => lesson.series_id === sermonSeriesId).length ?? 0) + 1,
    });
    if (error) {
      toast.error(error.message);
      return;
    }
    setSermonTitle("");
    setSermonUrl("");
    setSermonPreacher("");
    setSermonVerse("");
    setSermonDescription("");
    toast.success("Pregação adicionada! A capa do YouTube foi gerada automaticamente.");
    await queryClient.invalidateQueries({ queryKey: ["admin-catalog"] });
    await queryClient.invalidateQueries({ queryKey: ["catalog"] });
  }

  async function handleCoverUpload(seriesId: string, file: File | undefined) {
    if (!file || !user) return;
    if (!STUDY_COVER_TYPES.includes(file.type as (typeof STUDY_COVER_TYPES)[number])) {
      toast.error("Escolha uma imagem JPG, PNG ou WebP.");
      return;
    }
    if (file.size > STUDY_COVER_MAX_BYTES) {
      toast.error("A capa deve ter no máximo 5 MB.");
      return;
    }

    setUploadingCoverId(seriesId);
    const previousCover = seriesList.find((series) => series.id === seriesId)?.cover_url || "";
    const extension = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const coverPath = `${seriesId}/${crypto.randomUUID()}.${extension}`;

    try {
      const { error: uploadError } = await supabase.storage
        .from(STUDY_COVERS_BUCKET)
        .upload(coverPath, file, { contentType: file.type, upsert: false });
      if (uploadError) throw uploadError;

      const { error: updateError } = await supabase.from("series").update({ cover_url: coverPath }).eq("id", seriesId);
      if (updateError) {
        await supabase.storage.from(STUDY_COVERS_BUCKET).remove([coverPath]);
        throw updateError;
      }

      if (previousCover && !isExternalCoverUrl(previousCover)) {
        await supabase.storage.from(STUDY_COVERS_BUCKET).remove([previousCover]);
      }

      toast.success("Capa atualizada! Ela já aparece no catálogo.");
      await queryClient.invalidateQueries({ queryKey: ["admin-catalog"] });
      await queryClient.invalidateQueries({ queryKey: ["catalog"] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível enviar a capa.");
    } finally {
      setUploadingCoverId(null);
    }
  }

  async function handleRemoveCover(seriesId: string) {
    const previousCover = seriesList.find((series) => series.id === seriesId)?.cover_url || "";
    if (!previousCover) return;

    const { error } = await supabase.from("series").update({ cover_url: "" }).eq("id", seriesId);
    if (error) {
      toast.error("Não foi possível remover a capa.");
      return;
    }
    if (!isExternalCoverUrl(previousCover)) {
      await supabase.storage.from(STUDY_COVERS_BUCKET).remove([previousCover]);
    }
    toast.success("Capa removida. O catálogo voltou a usar a imagem do YouTube.");
    await queryClient.invalidateQueries({ queryKey: ["admin-catalog"] });
    await queryClient.invalidateQueries({ queryKey: ["catalog"] });
  }

  async function handleDeleteLesson(id: string) {
    const lesson = lessonsList.find((item) => item.id === id);
    const { error } = await supabase.from("lessons").delete().eq("id", id);
    if (error) {
      toast.error("Não foi possível remover a aula.");
      return;
    }
    if (lesson?.video_path) await supabase.storage.from(LESSON_VIDEOS_BUCKET).remove([lesson.video_path]);
    toast.success("Aula removida.");
    await queryClient.invalidateQueries({ queryKey: ["admin-catalog"] });
    await queryClient.invalidateQueries({ queryKey: ["catalog"] });
  }

  async function handleDeleteSeries(id: string) {
    const videoPaths = lessonsList
      .filter((lesson) => lesson.series_id === id && lesson.video_path)
      .map((lesson) => lesson.video_path!);
    const { error } = await supabase.from("series").delete().eq("id", id);
    if (error) {
      toast.error("Não foi possível remover a série.");
      return;
    }
    if (videoPaths.length > 0) await supabase.storage.from(LESSON_VIDEOS_BUCKET).remove(videoPaths);
    toast.success("Série removida.");
    await queryClient.invalidateQueries({ queryKey: ["admin-catalog"] });
    await queryClient.invalidateQueries({ queryKey: ["catalog"] });
  }

  const seriesList = data?.series ?? [];
  const lessonsList = data?.lessons ?? [];
  const drawingSeriesRow = seriesList.find((series) => isDrawingBibleSeries(series.title));
  const drawingVideos = lessonsList.filter((lesson) => lesson.series_id === drawingSeriesRow?.id);

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-10 sm:px-6 pb-20">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ocean-glow">Administração</p>
        <h1 className="mt-1 text-3xl font-bold">Gerenciar Séries e Aulas</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted-foreground">Para publicar uma live com chat, crie uma série chamada <strong>Ao Vivo</strong> e adicione o link da transmissão do YouTube como aula. O chat aparece no computador enquanto a live está ativa. No celular, os alunos abrem a live no YouTube para comentar.</p>
      </div>

      <div role="tablist" aria-label="Áreas da administração" className="flex w-full max-w-full gap-1 overflow-x-auto rounded-2xl border border-border bg-card/70 p-1.5 shadow-lg shadow-black/10 sm:w-fit">
        <button
          type="button"
          role="tab"
          aria-selected={activeAdminTab === "series"}
          onClick={() => setActiveAdminTab("series")}
          className={activeAdminTab === "series" ? "flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground shadow-md transition sm:px-4" : "flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground sm:px-4"}
        >
          <Layers className="h-4 w-4" /> Séries
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeAdminTab === "lessons"}
          onClick={() => setActiveAdminTab("lessons")}
          className={activeAdminTab === "lessons" ? "flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground shadow-md transition sm:px-4" : "flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground sm:px-4"}
        >
          <Video className="h-4 w-4" /> Aulas
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeAdminTab === "live"}
          onClick={() => setActiveAdminTab("live")}
          className={activeAdminTab === "live" ? "flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground shadow-md transition sm:px-4" : "flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground sm:px-4"}
        >
          <Video className="h-4 w-4" /> Ao vivo
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeAdminTab === "podcasts"}
          onClick={() => setActiveAdminTab("podcasts")}
          className={activeAdminTab === "podcasts" ? "flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground shadow-md transition sm:px-4" : "flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground sm:px-4"}
        >
          <Headphones className="h-4 w-4" /> Podcasts
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeAdminTab === "sermons"}
          onClick={() => setActiveAdminTab("sermons")}
          className={activeAdminTab === "sermons" ? "flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground shadow-md transition sm:px-4" : "flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground sm:px-4"}
        >
          <BookOpen className="h-4 w-4" /> Pregações
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeAdminTab === "drawings"}
          onClick={() => setActiveAdminTab("drawings")}
          className={activeAdminTab === "drawings" ? "flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground shadow-md transition sm:px-4" : "flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground sm:px-4"}
        >
          <BookOpen className="h-4 w-4" /> Desenhos bíblicos
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeAdminTab === "covers"}
          onClick={() => setActiveAdminTab("covers")}
          className={activeAdminTab === "covers" ? "flex min-h-11 shrink-0 items-center gap-2 rounded-xl bg-primary px-3 text-sm font-semibold text-primary-foreground shadow-md transition sm:px-4" : "flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground sm:px-4"}
        >
          <Images className="h-4 w-4" /> Capas
        </button>
      </div>

      {activeAdminTab === "covers" && (
        <section role="tabpanel" aria-label="Capas dos estudos" className="space-y-6">
          <div className="overflow-hidden rounded-3xl border border-ocean-glow/25 bg-gradient-to-br from-primary/15 via-card to-ocean-deep/70 p-6 shadow-xl shadow-black/15 sm:p-8">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ocean-glow/15 text-ocean-glow ring-1 ring-ocean-glow/30"><ImageUp className="h-6 w-6" /></span>
            <h2 className="mt-4 text-2xl font-bold">Deixe cada estudo com a sua cara</h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">Envie uma imagem horizontal para cada série. A prévia mostra como a capa ficará nos cards modernos do catálogo.</p>
            <p className="mt-3 text-xs font-medium text-ocean-glow">JPG, PNG ou WebP • até 5 MB • recomendado 1280 × 720</p>
          </div>

          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {seriesList.map((series) => {
              const firstLesson = lessonsList.find((lesson) => lesson.series_id === series.id);
              const coverUrl = getSeriesCoverUrl(series) || (firstLesson ? getLessonThumbnail(firstLesson) : "");
              const isUploading = uploadingCoverId === series.id;
              return (
                <article key={series.id} className="group overflow-hidden rounded-2xl border border-border bg-card shadow-lg shadow-black/15 transition duration-300 hover:-translate-y-1 hover:border-ocean-glow/45">
                  <div className="relative aspect-video overflow-hidden bg-gradient-to-br from-secondary via-ocean-deep to-background">
                    {coverUrl ? <img src={coverUrl} alt={`Capa atual de ${series.title}`} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" /> : <div className="flex h-full items-center justify-center text-ocean-glow"><Images className="h-12 w-12 opacity-60" /></div>}
                    <div className="absolute inset-0 bg-gradient-to-t from-ocean-deep/95 via-transparent to-transparent" />
                    <span className="absolute bottom-3 left-3 rounded-full border border-ocean-glow/25 bg-ocean-deep/80 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-ocean-glow backdrop-blur">{series.cover_url ? "Capa personalizada" : "Capa automática"}</span>
                  </div>
                  <div className="p-4">
                    <h3 className="truncate text-lg font-bold">{series.title}</h3>
                    <p className="mt-1 truncate text-xs text-muted-foreground">{series.subtitle || "Série de estudo"}</p>
                    <Button asChild variant="outline" className="mt-4 min-h-11 w-full cursor-pointer gap-2 border-ocean-glow/35 hover:border-ocean-glow hover:bg-ocean-glow/10" disabled={isUploading}>
                      <label>
                        {isUploading ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <ImageUp className="h-4 w-4" />}
                        {isUploading ? "Enviando capa..." : series.cover_url ? "Trocar capa" : "Enviar capa"}
                        <input
                          type="file"
                          className="sr-only"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={isUploading}
                          onChange={(event) => {
                            const file = event.target.files?.[0];
                            event.target.value = "";
                            void handleCoverUpload(series.id, file);
                          }}
                        />
                      </label>
                    </Button>
                    {series.cover_url && (
                      <Button type="button" variant="ghost" className="mt-1 min-h-10 w-full text-xs text-muted-foreground hover:text-destructive" disabled={isUploading} onClick={() => void handleRemoveCover(series.id)}>
                        Remover capa personalizada
                      </Button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {activeAdminTab !== "covers" && <>
      <div className="grid gap-8 lg:grid-cols-2">
        {/* New Series */}
        {activeAdminTab === "series" && (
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
        )}

        {/* New Lesson */}
        {activeAdminTab === "lessons" && (
        <form onSubmit={handleCreateLesson} className="space-y-4 rounded-2xl border border-border bg-card p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Video className="h-5 w-5 text-ocean-glow" />
            Nova Aula
          </h2>
          <p className="text-sm leading-relaxed text-muted-foreground">Envie um vídeo direto do celular ou use um link do YouTube. Nos dois casos, a aula roda dentro do app.</p>
          <div className="space-y-1.5">
            <Label htmlFor="lSeries">Série</Label>
            <select
              id="lSeries"
              value={lessonSeriesId || seriesList.find((s) => !isDrawingBibleSeries(s.title))?.id || ""}
              onChange={(e) => setLessonSeriesId(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm"
            >
              {seriesList.filter((s) => !isDrawingBibleSeries(s.title)).map((s) => (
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
          <div className="space-y-2">
            <Label>Origem do vídeo</Label>
            <div className="grid grid-cols-2 gap-2 rounded-xl bg-background/70 p-1.5">
              <button type="button" aria-pressed={lessonSource === "upload"} onClick={() => setLessonSource("upload")} className={lessonSource === "upload" ? "min-h-11 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground shadow-md" : "min-h-11 rounded-lg px-3 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"}>
                Enviar vídeo
              </button>
              <button type="button" aria-pressed={lessonSource === "youtube"} onClick={() => setLessonSource("youtube")} className={lessonSource === "youtube" ? "min-h-11 rounded-lg bg-primary px-3 text-sm font-semibold text-primary-foreground shadow-md" : "min-h-11 rounded-lg px-3 text-sm text-muted-foreground hover:bg-secondary hover:text-foreground"}>
                Link do YouTube
              </button>
            </div>
          </div>
          {lessonSource === "youtube" ? (
            <div className="space-y-1.5">
              <Label htmlFor="lUrl">Link ou ID do vídeo no YouTube</Label>
              <Input id="lUrl" value={lessonUrl} onChange={(e) => setLessonUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." />
            </div>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="lVideo">Vídeo da aula</Label>
              <label htmlFor="lVideo" className="flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-ocean-glow/45 bg-ocean-glow/5 px-4 py-4 text-center transition hover:bg-ocean-glow/10">
                <Video className="mb-2 h-6 w-6 text-ocean-glow" />
                <span className="text-sm font-semibold text-foreground">{lessonVideoFile ? lessonVideoFile.name : "Escolher vídeo do celular"}</span>
                <span className="mt-1 text-xs text-muted-foreground">{lessonVideoFile ? `${(lessonVideoFile.size / 1024 / 1024).toFixed(1)} MB` : `MP4, MOV, M4V ou WebM • até ${Math.round(LESSON_VIDEO_MAX_BYTES / 1024 / 1024)} MB`}</span>
              </label>
              <input
                key={lessonVideoFile ? `${lessonVideoFile.name}-${lessonVideoFile.lastModified}` : "no-lesson-video"}
                id="lVideo"
                type="file"
                className="sr-only"
                accept={LESSON_VIDEO_TYPES.join(",")}
                onChange={(event) => setLessonVideoFile(event.target.files?.[0] ?? null)}
              />
              <p className="text-xs text-muted-foreground">Para abrir em qualquer aparelho, prefira MP4. O envio pode levar alguns minutos; mantenha esta página aberta.</p>
            </div>
          )}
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
          <Button type="submit" className="min-h-11 w-full gap-1.5" disabled={creatingLesson}>
            {creatingLesson ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
            {creatingLesson && lessonSource === "upload" ? "Enviando vídeo... não feche a página" : "Publicar Aula"}
          </Button>
        </form>
        )}
        {activeAdminTab === "live" && (
        <form onSubmit={handleCreateLive} className="space-y-4 rounded-2xl border border-red-500/25 bg-gradient-to-br from-red-500/10 via-card to-card p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Video className="h-5 w-5 text-red-400" />Nova Transmissão ao Vivo</h2>
          <p className="text-sm text-muted-foreground">Cole o link da sua live do YouTube. A transmissão aparecerá na aba Ao Vivo, onde os alunos poderão assistir e comentar.</p>
          <div className="space-y-1.5"><Label htmlFor="liveTitle">Título da transmissão</Label><Input id="liveTitle" value={liveTitle} onChange={(e) => setLiveTitle(e.target.value)} placeholder="Ex: Estudo ao vivo — Salmo 23" required /></div>
          <div className="space-y-1.5"><Label htmlFor="liveUrl">Link da live no YouTube</Label><Input id="liveUrl" value={liveUrl} onChange={(e) => setLiveUrl(e.target.value)} placeholder="https://youtube.com/live/..." required /></div>
          <div className="space-y-1.5"><Label htmlFor="liveDesc">Descrição (opcional)</Label><Textarea id="liveDesc" value={liveDescription} onChange={(e) => setLiveDescription(e.target.value)} rows={2} placeholder="Tema, horário ou passagem bíblica" /></div>
          {liveUrl.trim() && /^[a-zA-Z0-9_-]{11}$/.test(extractYouTubeId(liveUrl)) && (
            <div className="overflow-hidden rounded-xl border border-border bg-background">
              <img src={getYouTubeThumbnail(extractYouTubeId(liveUrl))} alt="Prévia da capa da transmissão" className="aspect-video w-full object-cover" />
              <p className="px-3 py-2 text-xs text-muted-foreground">Prévia da transmissão do YouTube</p>
            </div>
          )}
          <Button type="submit" className="w-full gap-1.5 bg-red-600 text-white hover:bg-red-700"><Plus className="h-4 w-4" />Publicar na aba Ao Vivo</Button>
        </form>
        )}
        {activeAdminTab === "podcasts" && (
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
        )}
        {activeAdminTab === "sermons" && (
        <form onSubmit={handleCreateSermon} className="space-y-4 rounded-2xl border border-gold-reward/25 bg-gradient-to-br from-gold-reward/10 via-card to-card p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold"><BookOpen className="h-5 w-5 text-gold-reward" />Nova Pregação (YouTube)</h2>
          <p className="text-sm text-muted-foreground">A capa vem automaticamente do YouTube. Informe pregador, tema e passagem para ajudar os alunos a encontrar a mensagem.</p>
          <div className="space-y-1.5"><Label htmlFor="sermonTitle">Título da pregação</Label><Input id="sermonTitle" value={sermonTitle} onChange={(e) => setSermonTitle(e.target.value)} placeholder="Ex: A fé que vence o medo" required /></div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label htmlFor="sermonPreacher">Pregador</Label><Input id="sermonPreacher" value={sermonPreacher} onChange={(e) => setSermonPreacher(e.target.value)} placeholder="Nome do pastor ou pregador" /></div>
            <div className="space-y-1.5"><Label htmlFor="sermonVerse">Passagem bíblica</Label><Input id="sermonVerse" value={sermonVerse} onChange={(e) => setSermonVerse(e.target.value)} placeholder="Ex: Salmo 23" /></div>
          </div>
          <div className="space-y-1.5"><Label htmlFor="sermonUrl">Link do YouTube</Label><Input id="sermonUrl" value={sermonUrl} onChange={(e) => setSermonUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." required /></div>
          <div className="space-y-1.5"><Label htmlFor="sermonDesc">Tema ou descrição</Label><Textarea id="sermonDesc" value={sermonDescription} onChange={(e) => setSermonDescription(e.target.value)} rows={2} placeholder="Qual é a mensagem principal?" /></div>
          {sermonUrl.trim() && /^[a-zA-Z0-9_-]{11}$/.test(extractYouTubeId(sermonUrl)) && (
            <div className="overflow-hidden rounded-xl border border-border bg-background">
              <img src={getYouTubeThumbnail(extractYouTubeId(sermonUrl))} alt="Prévia da capa automática da pregação" className="aspect-video w-full object-cover" />
              <p className="px-3 py-2 text-xs text-muted-foreground">Prévia automática da capa do YouTube</p>
            </div>
          )}
          <Button type="submit" className="w-full gap-1.5"><Plus className="h-4 w-4" />Adicionar Pregação</Button>
        </form>
        )}
      </div>

        {activeAdminTab === "drawings" && (
          <form onSubmit={handleCreateDrawing} className="space-y-4 rounded-2xl border border-gold-reward/25 bg-gradient-to-br from-gold-reward/10 via-card to-card p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold"><BookOpen className="h-5 w-5 text-gold-reward" />Novo desenho bíblico</h2>
            <p className="text-sm text-muted-foreground">Cadastre histórias bíblicas em vídeo. Elas aparecem em uma área própria do catálogo, separadas das séries de estudo.</p>
            <div className="space-y-1.5"><Label htmlFor="drawingTitle">Título do desenho</Label><Input id="drawingTitle" value={drawingTitle} onChange={(e) => setDrawingTitle(e.target.value)} placeholder="Ex: Davi e Golias" required /></div>
            <div className="space-y-1.5"><Label htmlFor="drawingUrl">Link do YouTube</Label><Input id="drawingUrl" value={drawingUrl} onChange={(e) => setDrawingUrl(e.target.value)} placeholder="https://youtube.com/watch?v=..." required /></div>
            <div className="space-y-1.5"><Label htmlFor="drawingDescription">Descrição curta</Label><Textarea id="drawingDescription" value={drawingDescription} onChange={(e) => setDrawingDescription(e.target.value)} rows={2} placeholder="Uma frase para apresentar a história" /></div>
            {drawingUrl.trim() && /^[a-zA-Z0-9_-]{11}$/.test(extractYouTubeId(drawingUrl)) && (
              <div className="overflow-hidden rounded-xl border border-border bg-background">
                <img src={getYouTubeThumbnail(extractYouTubeId(drawingUrl))} alt="Prévia da capa automática do desenho bíblico" className="aspect-video w-full object-cover" />
                <p className="px-3 py-2 text-xs text-muted-foreground">Prévia automática da capa do YouTube</p>
              </div>
            )}
            <Button type="submit" className="w-full gap-1.5"><Plus className="h-4 w-4" />Publicar desenho bíblico</Button>
          </form>
        )}
      {activeAdminTab === "drawings" && (
        <section aria-label="Desenhos bíblicos publicados" className="space-y-3 rounded-2xl border border-gold-reward/20 bg-card p-5">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Desenhos bíblicos publicados</h2>
            <span className="text-xs text-muted-foreground">{drawingVideos.length} {drawingVideos.length === 1 ? "vídeo" : "vídeos"}</span>
          </div>
          {drawingVideos.length === 0 ? <p className="text-sm text-muted-foreground">Os vídeos cadastrados aparecerão aqui.</p> : (
            <div className="space-y-2">
              {drawingVideos.map((drawing) => (
                <div key={drawing.id} className="flex items-center justify-between gap-3 rounded-xl bg-secondary/40 px-3 py-2.5">
                  <span className="min-w-0 truncate text-sm font-medium">{drawing.title}</span>
                  <Button type="button" variant="ghost" size="sm" aria-label={"Remover " + drawing.title} className="shrink-0 text-destructive" onClick={() => void handleDeleteLesson(drawing.id)}><Trash2 className="h-4 w-4" /></Button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
      {/* Catalog overview */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold">Séries e Aulas Cadastradas</h2>
        <div className="space-y-4">
          {seriesList.filter((s) => !isDrawingBibleSeries(s.title)).map((s) => (
            <div key={s.id} className="rounded-2xl border border-border bg-card p-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold text-foreground">{s.title}</h3>
                  <p className="text-xs text-muted-foreground">{s.subtitle}</p>
                </div>
                <Button size="sm" variant="ghost" aria-label={`Remover série ${s.title}`} onClick={() => void handleDeleteSeries(s.id)} className="text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
              <div className="mt-3 space-y-2">
                {lessonsList
                  .filter((l) => l.series_id === s.id)
                  .map((l) => (
                    <div key={l.id} className="flex items-center justify-between rounded-lg bg-secondary/40 px-3 py-2 text-sm">
                      <span className="truncate">
                        {l.title} <span className="text-xs text-ocean-glow">({isUploadedLesson(l) ? "Vídeo enviado" : l.youtube_id})</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleDeleteLesson(l.id)}
                        className="text-muted-foreground hover:text-destructive"
                        aria-label={`Remover aula ${l.title}`}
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
      </>}
    </div>
  );
}