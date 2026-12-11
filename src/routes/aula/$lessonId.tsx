import { useCallback, useEffect, useRef, useState } from "react";

import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";

import { useQuery, useQueryClient } from "@tanstack/react-query";

import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  BookOpen,
  CheckCircle2,
  Clock,
  FileDown,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  MessageCircle,
  Send,
} from "lucide-react";

import { toast } from "sonner";

import { supabase } from "@/integrations/supabase/client";

import { useAuth } from "@/lib/auth";

import { formatTimestamp } from "@/lib/youtube";

import { exportNotesPdf } from "@/lib/pdf";

import { isLiveBroadcastSeries, isPodcastSeries, isSermonSeries, PODCAST_MEDAL_MILESTONES, seriesAwardsCertificate } from "@/lib/rewards";

import { YouTubeStudyPlayer, type YouTubePlayerHandle } from "@/components/YouTubeStudyPlayer";

import { NativeVideoStudyPlayer } from "@/components/NativeVideoStudyPlayer";

import { getSignedLessonVideoUrl } from "@/lib/videos.functions";

import { Button } from "@/components/ui/button";

import { Textarea } from "@/components/ui/textarea";

const BIBLE_BOOKS = "Gênesis|Êxodo|Levítico|Números|Deuteronômio|Josué|Juízes|Rute|1 Samuel|2 Samuel|1 Reis|2 Reis|1 Crônicas|2 Crônicas|Esdras|Neemias|Ester|Jó|Salmos|Provérbios|Eclesiastes|Cânticos|Isaías|Jeremias|Lamentações|Ezequiel|Daniel|Oseias|Joel|Amós|Obadias|Jonas|Miqueias|Naum|Habacuque|Sofonias|Ageu|Zacarias|Malaquias|Mateus|Marcos|Lucas|João|Atos|Romanos|1 Coríntios|2 Coríntios|Gálatas|Efésios|Filipenses|Colossenses|1 Tessalonicenses|2 Tessalonicenses|1 Timóteo|2 Timóteo|Tito|Filemom|Hebreus|Tiago|1 Pedro|2 Pedro|1 João|2 João|3 João|Judas|Apocalipse";

function extractBibleReferences(text: string): string[] {
  const normalizedBooks = BIBLE_BOOKS.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const normalizedText = text.normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const pattern = new RegExp("\\b(?:" + normalizedBooks + ")\\s+\\d{1,3}(?::\\d{1,3}(?:[-–]\\d{1,3})?)?\\b", "gi");
  return [...new Set((normalizedText.match(pattern) ?? []).map((ref) => ref.replace(/\s+/g, " ").trim()))];
}

type StudyNoteCategory = "Ponto principal" | "Dúvida" | "Aplicação prática" | "Oração";

function parseStudyNote(content: string): { category: string; content: string } {
  const match = content.match(/^\[(Ponto principal|Dúvida|Aplicação prática|Oração)\]\s*/i);
  return match
    ? { category: match[1] ?? "Anotação livre", content: content.slice(match[0].length).trim() }
    : { category: "Anotação livre", content: content.trim() };
}

function buildStudySummary(notes: Array<{ timestamp_seconds: number; content: string }>) {
  const seen = new Set<string>();
  const points = notes
    .filter((note) => note.content.trim())
    .sort((a, b) => a.timestamp_seconds - b.timestamp_seconds)
    .filter((note) => {
      const parsed = parseStudyNote(note.content);
      const key = `${parsed.category}:${parsed.content.toLocaleLowerCase("pt-BR")}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 6)
    .map((note) => ({ timestamp_seconds: note.timestamp_seconds, ...parseStudyNote(note.content) }));
  const references = extractBibleReferences(notes.map((note) => note.content).join(" "));
  return { points, references };
}

export const Route = createFileRoute("/aula/$lessonId")({
  head: () => ({
    meta: [
      { title: "Sala de Estudo — Escola Oceano Profundo de Deus" },
      { name: "description", content: "Assista à aula bíblica, faça anotações com minuto do vídeo e exporte em PDF." },
      { property: "og:title", content: "Sala de Estudo — Escola Oceano Profundo de Deus" },
      { property: "og:description", content: "Assista à aula bíblica e salve anotações com minuto exato." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: LessonPage,
});

function LessonPage() {
  const { lessonId } = Route.useParams();
  const { user, profile, refreshProfile } = useAuth();
  const queryClient = useQueryClient();
  const playerRef = useRef<YouTubePlayerHandle | null>(null);
  const lastSavedSecRef = useRef(0);
  const lastAttemptSecRef = useRef(0);
  const progressSaveInFlightRef = useRef(false);
  const pendingProgressSaveRef = useRef<{ watchedSeconds: number; durationSeconds: number; force: boolean } | null>(null);
  const saveFailureToastShownRef = useRef(false);
  const completionInFlightRef = useRef(false);
  const [currentSec, setCurrentSec] = useState(0);
  const currentSecRef = useRef(0);
  const [noteText, setNoteText] = useState("");
  const [noteCategory, setNoteCategory] = useState<StudyNoteCategory>("Ponto principal");
  const [savingNote, setSavingNote] = useState(false);
  const [noteSaved, setNoteSaved] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [commentKind, setCommentKind] = useState<"depoimento" | "duvida">("depoimento");
  const [sendingComment, setSendingComment] = useState(false);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [studySummary, setStudySummary] = useState<ReturnType<typeof buildStudySummary> | null>(null);
  const [chatDomain, setChatDomain] = useState("");
  const [rewardBanner, setRewardBanner] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [nextCountdown, setNextCountdown] = useState<number | null>(null);
  const savedLessonIds = (user?.user_metadata?.saved_lesson_ids as string[] | undefined) ?? [];
  const isSaved = savedLessonIds.includes(lessonId);
  async function toggleSavedLesson() {
    if (!user) { toast.error("Entre na sua conta para salvar conteúdos."); return; }
    const nextIds = isSaved ? savedLessonIds.filter((id) => id !== lessonId) : [...savedLessonIds, lessonId];
    const { error } = await supabase.auth.updateUser({ data: { saved_lesson_ids: nextIds } });
    if (error) { toast.error("Não foi possível atualizar sua lista."); return; }
    toast.success(isSaved ? "Removido da Minha Lista." : "Adicionado à Minha Lista.");
  }
  const navigateToLesson = useNavigate();

  useEffect(() => {
    setChatDomain(window.location.hostname);
  }, []);

  const { data: lessonData, isLoading } = useQuery({
    queryKey: ["lesson", lessonId],
    queryFn: async () => {
      const { data: lesson } = await supabase.from("lessons").select("*").eq("id", lessonId).maybeSingle();
      if (!lesson) return null;
      const [{ data: series }, { data: siblings }] = await Promise.all([
        supabase.from("series").select("*").eq("id", lesson.series_id).maybeSingle(),
        supabase.from("lessons").select("*").eq("series_id", lesson.series_id).order("sort_order", { ascending: true }),
      ]);
      const videoUrl = lesson.video_path ? await getSignedLessonVideoUrl({ data: { lessonId: lesson.id } }) : "";
      return { lesson, series, siblings: siblings ?? [], videoUrl };
    },
  });

  const { data: progress } = useQuery({
    queryKey: ["lesson-progress", user?.id, lessonId],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from("lesson_progress")
        .select("*")
        .eq("user_id", user!.id)
        .eq("lesson_id", lessonId)
        .maybeSingle();
      return data ?? null;
    },
  });

  const { data: notes = [] } = useQuery({
    queryKey: ["lesson-notes", user?.id, lessonId],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data } = await supabase
        .from("lesson_notes")
        .select("*")
        .eq("user_id", user!.id)
        .eq("lesson_id", lessonId)
        .order("timestamp_seconds", { ascending: true });
      return data ?? [];
    },
  });

  const { data: comments = [] } = useQuery({
    queryKey: ["lesson-comments", lessonId],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const { data, error } = await supabase
        .from("lesson_comments")
        .select("*")
        .eq("lesson_id", lessonId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });

  async function handleAddComment(event: React.FormEvent) {
    event.preventDefault();
    if (!user) { toast.error("Entre na sua conta para participar."); return; }
    if (commentText.trim().length < 3) { toast.error("Escreva pelo menos 3 caracteres."); return; }
    setSendingComment(true);
    try {
      const { error } = await supabase.from("lesson_comments").insert({
        lesson_id: lessonId, user_id: user.id, kind: commentKind, content: commentText.trim(),
      });
      if (error) throw error;
      setCommentText("");
      toast.success("Sua participação foi publicada.");
      await queryClient.invalidateQueries({ queryKey: ["lesson-comments", lessonId] });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível publicar.");
    } finally { setSendingComment(false); }
  }

  async function handleToggleCommentVisibility(commentId: string, hidden: boolean) {
    const { error } = await supabase.from("lesson_comments").update({ is_hidden: hidden, updated_at: new Date().toISOString() }).eq("id", commentId);
    if (error) { toast.error("Não foi possível atualizar a visibilidade."); return; }
    toast.success(hidden ? "Comentário ocultado." : "Comentário publicado novamente.");
    await queryClient.invalidateQueries({ queryKey: ["lesson-comments", lessonId] });
  }

  async function handleDeleteComment(commentId: string) {
    const { error } = await supabase.from("lesson_comments").delete().eq("id", commentId);
    if (error) { toast.error("Não foi possível excluir o comentário."); return; }
    toast.success("Comentário excluído.");
    await queryClient.invalidateQueries({ queryKey: ["lesson-comments", lessonId] });
  }

  async function handleAdminReply(commentId: string) {
    if (!user) return;
    const reply = (replyDrafts[commentId] ?? "").trim();
    if (!reply) return;
    const { error } = await supabase.from("lesson_comments").update({ admin_reply: reply, updated_at: new Date().toISOString() }).eq("id", commentId);
    if (error) { toast.error("Não foi possível responder."); return; }
    toast.success("Resposta publicada.");
    await queryClient.invalidateQueries({ queryKey: ["lesson-comments", lessonId] });
  }

  useEffect(() => {
    setRewardBanner(null);
    currentSecRef.current = 0;
    setCurrentSec(0);
    lastSavedSecRef.current = 0;
    lastAttemptSecRef.current = 0;
    pendingProgressSaveRef.current = null;
    saveFailureToastShownRef.current = false;
    completionInFlightRef.current = false;
  }, [lessonId]);

  const persistProgress = useCallback(async (cur: number, dur: number, force = false) => {
    if (!user?.id || !lessonData?.lesson) return;
    const watchedSeconds = Math.max(0, Math.floor(cur));
    if (watchedSeconds <= 0) return;
    const durationSeconds = Math.max(1, Math.floor(dur || lessonData.lesson.duration_seconds));
    if (progressSaveInFlightRef.current) {
      const pending = pendingProgressSaveRef.current;
      pendingProgressSaveRef.current = {
        watchedSeconds,
        durationSeconds,
        force: force || Boolean(pending?.force),
      };
      return;
    }
    if (force ? watchedSeconds === lastSavedSecRef.current : Math.abs(watchedSeconds - lastAttemptSecRef.current) < 5) {
      return;
    }
    progressSaveInFlightRef.current = true;
    lastAttemptSecRef.current = watchedSeconds;
    try {
      const { error } = await supabase.from("lesson_progress").upsert(
        {
          user_id: user.id,
          lesson_id: lessonData.lesson.id,
          watched_seconds: watchedSeconds,
          duration_seconds: durationSeconds,
          completed: Boolean(progress?.completed),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,lesson_id" },
      );
      if (error) {
        if (!saveFailureToastShownRef.current) {
          toast.error("Não foi possível salvar seu progresso. Verifique sua conexão e tente novamente.");
          saveFailureToastShownRef.current = true;
        }
        return;
      }
      lastSavedSecRef.current = watchedSeconds;
      saveFailureToastShownRef.current = false;
      await queryClient.invalidateQueries({ queryKey: ["progress", user.id] });
    } finally {
      progressSaveInFlightRef.current = false;
      const pending = pendingProgressSaveRef.current;
      pendingProgressSaveRef.current = null;
      if (
        pending &&
        (pending.force || Math.abs(pending.watchedSeconds - lastAttemptSecRef.current) >= 5)
      ) {
        void persistProgress(pending.watchedSeconds, pending.durationSeconds, pending.force);
      }
    }
  }, [user?.id, lessonData?.lesson, progress?.completed, queryClient]);

  const completeLesson = useCallback(async () => {
    if (!user || !lessonData?.lesson) return;
    const lesson = lessonData.lesson;
    const alreadyCompleted = Boolean(progress?.completed);
    const actualDuration = Math.max(1, Math.floor(playerRef.current?.getDuration() || lesson.duration_seconds || 1));
    const { error: progressError } = await supabase.from("lesson_progress").upsert(
      {
        user_id: user.id,
        lesson_id: lesson.id,
        watched_seconds: Math.max(Math.floor(currentSec), actualDuration),
        duration_seconds: actualDuration,
        completed: true,
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,lesson_id" },
    );
    if (progressError) {
      toast.error("Não foi possível salvar a conclusão da aula.");
      return;
    }
    lastSavedSecRef.current = actualDuration;
    lastAttemptSecRef.current = actualDuration;
    if (!alreadyCompleted && profile) {
      const today = new Date().toISOString().slice(0, 10);
      const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
      const nextStreak =
        profile.last_study_date === today
          ? Math.max(1, profile.current_streak)
          : profile.last_study_date === yesterday
            ? profile.current_streak + 1
            : 1;
      await supabase
        .from("profiles")
        .update({
          total_xp: profile.total_xp + lesson.xp_reward,
          current_streak: nextStreak,
          longest_streak: Math.max(profile.longest_streak, nextStreak),
          last_study_date: today,
          updated_at: new Date().toISOString(),
        })
        .eq("id", user.id);
      // Check if all lessons in this series are now completed
      const siblingIds = lessonData.siblings.map((s) => s.id);
      const { data: doneRows } = await supabase
        .from("lesson_progress")
        .select("lesson_id")
        .eq("user_id", user.id)
        .eq("completed", true)
        .in("lesson_id", siblingIds);
      let msg = `Aula concluída! Você ganhou +${lesson.xp_reward} XP e está em ${nextStreak} dia(s) de sequência!`;
      const awardsCertificate = lessonData.series ? seriesAwardsCertificate(lessonData.series.title) : false;
      const isPodcast = Boolean(lessonData.series && isPodcastSeries(lessonData.series.title));
      const isSermon = Boolean(lessonData.series && isSermonSeries(lessonData.series.title));
      const isLiveBroadcast = Boolean(lessonData.series && isLiveBroadcastSeries(lessonData.series.title));
      if (isPodcast && lessonData.series && doneRows) {
        const eligibleMilestones = PODCAST_MEDAL_MILESTONES.filter((milestone) => doneRows.length >= milestone.threshold);
        if (eligibleMilestones.length > 0) {
          const keys = eligibleMilestones.map((milestone) => milestone.key);
          const { data: earnedBadges } = await supabase.from("user_badges").select("badge_key").eq("user_id", user.id).in("badge_key", keys);
          const earnedKeys = new Set((earnedBadges ?? []).map((badge) => badge.badge_key));
          const newMilestones = eligibleMilestones.filter((milestone) => !earnedKeys.has(milestone.key));
          if (newMilestones.length > 0) {
            await supabase.from("user_badges").upsert(
              newMilestones.map((milestone) => ({
                user_id: user.id,
                series_id: lessonData.series!.id,
                badge_key: milestone.key,
                badge_title: milestone.title,
              })),
              { onConflict: "user_id,badge_key" },
            );
            msg = `Medalha de podcast conquistada: ${newMilestones.map((milestone) => `"${milestone.title}"`).join(", ")}! Você concluiu ${doneRows.length} podcasts e ganhou +${lesson.xp_reward} XP.`;
          }
        }
      } else if (lessonData.series && awardsCertificate && doneRows && doneRows.length >= siblingIds.length) {
        const badgeTitle = lessonData.series.badge_name || `Mestre em ${lessonData.series.title}`;
        await supabase.from("user_badges").upsert(
          {
            user_id: user.id,
            series_id: lessonData.series.id,
            badge_key: `series-${lessonData.series.id}`,
            badge_title: badgeTitle,
          },
          { onConflict: "user_id,badge_key" },
        );
        msg = `Parabéns! Módulo "${lessonData.series.title}" concluído! Medalha "${badgeTitle}" e Certificado em PDF liberados!`;
      } else if (lessonData.series && !awardsCertificate && !isPodcast && !isSermon && !isLiveBroadcast && doneRows && doneRows.length >= siblingIds.length) {
        msg = `Parabéns! Você concluiu "${lessonData.series.title}" e ganhou +${lesson.xp_reward} XP nesta aula!`;
      }
      setRewardBanner(msg);
      toast.success(msg);
      await refreshProfile();
    } else {
      toast.success("Aula marcada como concluída!");
    }
    await queryClient.invalidateQueries({ queryKey: ["lesson-progress", user.id, lessonId] });
    await queryClient.invalidateQueries({ queryKey: ["progress", user.id] });
  }, [user, lessonData, progress?.completed, currentSec, profile, refreshProfile, queryClient, lessonId]);

  useEffect(() => {
    if (rewardBanner?.includes("Medalha")) navigator.vibrate?.(80);
  }, [rewardBanner]);

  const nextLesson = (() => {
    const list = lessonData?.siblings ?? [];
    const idx = list.findIndex((l) => l.id === lessonId);
    return idx >= 0 ? list[idx + 1] : undefined;
  })();

  useEffect(() => setNextCountdown(null), [lessonId]);

  useEffect(() => {
    if (nextCountdown === null || !nextLesson) return;
    if (nextCountdown <= 0) {
      setNextCountdown(null);
      void navigateToLesson({ to: "/aula/$lessonId", params: { lessonId: nextLesson.id } });
      return;
    }
    const t = window.setTimeout(() => setNextCountdown((c) => (c === null ? null : c - 1)), 1000);
    return () => window.clearTimeout(t);
  }, [nextCountdown, nextLesson, navigateToLesson]);

  const triggerCompleteLesson = useCallback(() => {
    if (completionInFlightRef.current) return;
    completionInFlightRef.current = true;
    void completeLesson()
      .catch(() => toast.error("Não foi possível concluir a aula. Tente novamente."))
      .finally(() => {
        completionInFlightRef.current = false;
      });
  }, [completeLesson]);

  useEffect(() => {
    const flushProgress = () => {
      const player = playerRef.current;
      const current = player?.getCurrentTime() ?? currentSecRef.current;
      const duration = player?.getDuration() ?? lessonData?.lesson?.duration_seconds ?? 0;
      void persistProgress(current, duration, true);
    };
    const flushWhenHidden = () => {
      if (document.visibilityState === "hidden") flushProgress();
    };
    window.addEventListener("pagehide", flushProgress);
    document.addEventListener("visibilitychange", flushWhenHidden);
    return () => {
      window.removeEventListener("pagehide", flushProgress);
      document.removeEventListener("visibilitychange", flushWhenHidden);
      flushProgress();
    };
  }, [persistProgress, lessonData?.lesson?.duration_seconds]);

  const handleTimeUpdate = useCallback(
    (cur: number, dur: number) => {
      currentSecRef.current = cur;
      setCurrentSec(cur);
      if (!user || !lessonData?.lesson) return;
      if (dur > 0 && cur / dur >= 0.9 && !progress?.completed) {
        triggerCompleteLesson();
        return;
      }
      void persistProgress(cur, dur);
    },
    [user, lessonData?.lesson, progress?.completed, persistProgress, triggerCompleteLesson],
  );

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    if (!user) {
      toast.error("Entre na sua conta para salvar anotações.");
      return;
    }
    if (!noteText.trim()) return;
    setSavingNote(true);
    try {
      const sec = Math.floor(playerRef.current?.getCurrentTime() ?? currentSec);
      const { error } = await supabase.from("lesson_notes").insert({
        user_id: user.id,
        lesson_id: lessonId,
        timestamp_seconds: sec,
        content: `[${noteCategory}] ${noteText.trim()}`,
      });
      if (error) throw error;
      setNoteText("");
      setStudySummary(null);
      setNoteSaved(true);
      window.setTimeout(() => setNoteSaved(false), 1600);
      toast.success(`Anotação salva em ${formatTimestamp(sec)}`);
      await queryClient.invalidateQueries({ queryKey: ["lesson-notes", user.id, lessonId] });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro ao salvar anotação.");
    } finally {
      setSavingNote(false);
    }
  }

  async function handleDeleteNote(id: string) {
    setStudySummary(null);
    await supabase.from("lesson_notes").delete().eq("id", id);
    await queryClient.invalidateQueries({ queryKey: ["lesson-notes", user?.id, lessonId] });
  }

  if (isLoading) {
    return <div className="mx-auto max-w-7xl px-4 py-12 text-muted-foreground">Carregando aula...</div>;
  }

  if (!lessonData?.lesson) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold">Aula não encontrada</h1>
        <Button asChild className="mt-4">
          <Link to="/">Voltar ao catálogo</Link>
        </Button>
      </div>
    );
  }

  const { lesson, series, siblings } = lessonData;
  const isLiveSeries = series?.title.trim().toLocaleLowerCase("pt-BR") === "ao vivo";
  const liveChatUrl = chatDomain && lesson.youtube_id ?
`https://www.youtube.com/live_chat?v=${lesson.youtube_id}&embed_domain=${encodeURIComponent(chatDomain)}` : "";

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 pb-20">
      <Link to="/" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-ocean-glow">
        <ArrowLeft className="h-4 w-4" />
        Voltar para {series?.title || "o catálogo"}
      </Link>
      <div className="mb-5 flex flex-wrap items-center gap-2">
        {user && <Button type="button" variant="outline" size="sm" onClick={toggleSavedLesson} className="gap-2">{isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}{isSaved ? "Salvo na Minha Lista" : "Salvar na Minha Lista"}</Button>}
        <Button asChild type="button" variant="ghost" size="sm"><Link to="/minha-lista">Minha Lista</Link></Button>
      </div>

      {rewardBanner && (
        <div className={rewardBanner.includes("Medalha") ? "medal-celebration relative mb-5 flex items-center gap-3 overflow-hidden rounded-2xl border border-gold-reward/50 bg-gold-reward/15 p-4 text-gold-reward reward-pop" : "relative mb-5 flex items-center gap-3 overflow-hidden rounded-2xl border border-gold-reward/50 bg-gold-reward/15 p-4 text-gold-reward reward-pop"}>
          {rewardBanner.includes("Medalha") && <span className="celebration-particles" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ "--confetti-index": i, "--confetti-x": ((i % 2 ? 1 : -1) * (16 + i * 5)) + "px", "--confetti-color": ["#D4A857", "#68C7C8", "#F2F6FA"][i % 3] } as React.CSSProperties} />)}</span>}
          <Trophy className={rewardBanner.includes("Medalha") ? "celebration-medal relative z-10 h-8 w-8 shrink-0" : "relative z-10 h-6 w-6 shrink-0"} />
          <p className="relative z-10 text-sm font-semibold">{rewardBanner}</p>
        </div>
      )}

      {rewardBanner?.includes("Medalha") && (
        <div className="series-celebration-overlay" role="dialog" aria-modal="true" aria-labelledby="series-reward-title">
          <section className="series-celebration-card relative overflow-hidden rounded-3xl border border-gold-reward/50 bg-gradient-to-br from-ocean-deep via-card to-secondary p-7 text-center shadow-2xl sm:p-10">
            <span className="celebration-particles" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={{ "--confetti-index": i, "--confetti-x": ((i % 2 ? 1 : -1) * (20 + i * 4)) + "px", "--confetti-color": ["#D4A857", "#68C7C8", "#F2F6FA"][i % 3] } as React.CSSProperties} />)}</span>
            <span className="series-reward-medal relative mx-auto flex h-24 w-24 items-center justify-center rounded-full border-4 border-amber-100/70 bg-gradient-to-br from-amber-200 via-gold-reward to-amber-700 text-ocean-deep shadow-[0_0_42px_rgba(212,168,87,.4)]"><Trophy className="h-12 w-12" /></span>
            <p className="relative mt-7 text-xs font-bold uppercase tracking-[.2em] text-gold-reward">Nova conquista</p>
            <h2 id="series-reward-title" className="relative mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl">{rewardBanner?.includes("podcast") ? "Nova medalha de podcast!" : "Série concluída!"}</h2>
            <p className="relative mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">{rewardBanner}</p>
            <div className="relative mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Button asChild className="min-h-12 bg-gold-reward text-ocean-deep hover:bg-gold-reward/90"><Link to="/conquistas">{rewardBanner?.includes("podcast") ? "Ver minhas medalhas" : "Ver meu certificado"}</Link></Button>
              <Button variant="outline" onClick={() => setRewardBanner(null)} className="min-h-12">Continuar estudando</Button>
            </div>
          </section>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-3">
          {user ? null : (
            <p className="mx-auto mb-4 max-w-4xl rounded-xl border border-ocean-glow/25 bg-primary/10 px-4 py-3 text-sm text-muted-foreground">
              Entre na sua conta para salvar seu progresso e retomar o vídeo depois.
            </p>
          )}
          <div className="mx-auto w-full">
            {lesson.video_path ? (
              lessonData.videoUrl ? (
                <NativeVideoStudyPlayer
                  ref={playerRef}
                  src={lessonData.videoUrl}
                  title={lesson.title}
                  initialSeconds={progress?.watched_seconds ?? 0}
                playbackRate={playbackRate}
                  onTimeUpdate={handleTimeUpdate}
                  onPause={() => {
                    const player = playerRef.current;
                    void persistProgress(player?.getCurrentTime() ?? currentSec, player?.getDuration() ?? lesson.duration_seconds, true);
                  }}
                  onEnded={() => {
                  triggerCompleteLesson();
                  if (nextLesson) setNextCountdown(5);
                }}
                />
              ) : (
                <div className="mx-auto flex aspect-video w-[82vw] max-w-[42rem] items-center justify-center rounded-2xl border border-border bg-ocean-deep p-6 text-center text-sm text-muted-foreground sm:w-full">
                  Não foi possível carregar o vídeo enviado. Atualize a página para tentar novamente.
                </div>
              )
            ) : (
              <YouTubeStudyPlayer
                ref={playerRef}
                videoId={lesson.youtube_id}
                initialSeconds={progress?.watched_seconds ?? 0}
                playbackRate={playbackRate}
                onTimeUpdate={handleTimeUpdate}
                onPause={() => {
                  const player = playerRef.current;
                  void persistProgress(player?.getCurrentTime() ?? currentSec, player?.getDuration() ?? lesson.duration_seconds, true);
                }}
                onEnded={() => {
                  triggerCompleteLesson();
                  if (nextLesson) setNextCountdown(5);
                }}
              />
            )}
            {nextCountdown !== null && nextLesson && (
              <div className="mx-auto mt-3 flex max-w-[42rem] items-center justify-between gap-3 rounded-2xl border border-ocean-glow/40 bg-primary/15 p-4 reward-pop">
                <div className="min-w-0">
                  <p className="text-xs uppercase tracking-wider text-ocean-glow">Próxima aula em {nextCountdown}s</p>
                  <p className="truncate text-sm font-semibold text-foreground">{nextLesson.title}</p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button size="sm" variant="secondary" onClick={() => setNextCountdown(null)}>Cancelar</Button>
                  <Button size="sm" onClick={() => setNextCountdown(0)}>Assistir agora</Button>
                </div>
              </div>
            )}
            <div className="mx-auto mt-3 flex max-w-[42rem] flex-wrap items-center gap-2" role="group" aria-label="Velocidade do vídeo">
              <span className="text-xs text-muted-foreground">Velocidade:</span>
              {[0.75, 1, 1.25, 1.5, 2].map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => setPlaybackRate(rate)}
                  aria-pressed={playbackRate === rate}
                  className={`rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${playbackRate === rate ? "border-ocean-glow bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-ocean-glow/50"}`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Lesson details */}
        <div className="space-y-6 lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ocean-glow">
                {series?.title} • {series?.subtitle}
              </p>
              <h1 className="mt-1 text-2xl font-bold leading-tight text-foreground sm:text-3xl">{lesson.title}</h1>
              <p className="mt-2 text-sm text-muted-foreground">{lesson.description}</p>
            </div>
            {user ? (
              <Button
                onClick={triggerCompleteLesson}
                variant={progress?.completed ? "secondary" : "default"}
                className="gap-2 shrink-0"
              >
                <CheckCircle2 className="h-4 w-4" />
                {progress?.completed ? "Aula concluída" : `Concluir aula (+${lesson.xp_reward} XP)`}
              </Button>
            ) : (
              <Button asChild size="sm">
                <Link to="/auth" search={{ mode: undefined }}>Entrar para ganhar XP</Link>
              </Button>
            )}
          </div>

          {(lesson.bible_verse_ref || lesson.bible_verse_text) && (
            <div className="rounded-2xl border border-ocean-glow/30 bg-primary/10 p-5">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-ocean-glow">
                <BookOpen className="h-4 w-4" />
                Versículo Estudado — {lesson.bible_verse_ref}
              </div>
              {lesson.bible_verse_text && (
                <p className="mt-2 font-display text-base italic text-foreground">"{lesson.bible_verse_text}"</p>
              )}
            </div>
          )}

        </div>

        {/* Right: Timestamped Notes + PDF Export */}
        <aside className="flex min-w-0 flex-col rounded-2xl border border-border bg-card p-4 sm:p-5">
          {isLiveSeries && (
            <section className="mb-5 rounded-2xl border border-red-500/25 bg-red-500/5 p-3 sm:p-4" aria-label="Comentários ao vivo do YouTube">
              <div className="mb-3 flex items-start justify-between gap-3">
                <div><h2 className="flex items-center gap-2 text-sm font-bold text-foreground"><span className="h-2 w-2 animate-pulse rounded-full bg-red-500" />Comentários ao vivo</h2><p className="mt-1 text-xs text-muted-foreground">O chat fica disponível enquanto a transmissão estiver ativa e os comentários estiverem habilitados.</p></div>
              </div>
              {liveChatUrl ? <iframe src={liveChatUrl} title="Comentários ao vivo do YouTube" className="hidden h-[420px] w-full rounded-xl border border-border bg-background md:block" referrerPolicy="strict-origin-when-cross-origin" /> : <div className="hidden h-[420px] items-center justify-center rounded-xl border border-border bg-background text-sm text-muted-foreground md:flex">Carregando chat...</div>}
              <div className="rounded-xl border border-border bg-background p-4 text-center md:hidden">
                <p className="text-sm text-foreground">Os comentários ao vivo aparecem na versão para computador.</p>
                <p className="mt-1 text-xs text-muted-foreground">A transmissão continua aqui, nesta página — você não precisa sair do app.</p>
              </div>
            </section>
          )}
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="text-lg font-bold text-foreground">Caderno de Estudo Guiado</h2>
              <p className="text-xs leading-relaxed text-muted-foreground">Organiza o que você anotar por minuto e categoria. Não ouve nem resume o vídeo sozinho.</p>
            </div>
            <Button
              size="sm"
              variant="secondary"
              className="gap-1.5"
              onClick={() =>
                exportNotesPdf({
                  studentName: profile?.full_name || user?.email || "Aluno",
                  seriesTitle: series?.title || "Estudo Bíblico",
                  lessonTitle: lesson.title,
                  verseRef: lesson.bible_verse_ref,
                  verseText: lesson.bible_verse_text,
                  notes: notes.map((note) => ({ ...note, ...parseStudyNote(note.content) })),
                  summary: (studySummary ?? buildStudySummary(notes)).points,
                  references: [...new Set([lesson.bible_verse_ref, ...(studySummary ?? buildStudySummary(notes)).references].filter(Boolean))],
                })
              }
            >
              <FileDown className="h-4 w-4 text-ocean-glow" />
              PDF
            </Button>
          </div>

          <Button
            type="button"
            size="sm"
            variant="outline"
            className="mt-4 w-full gap-2"
            disabled={notes.length === 0}
            onClick={() => setStudySummary(buildStudySummary(notes))}
          >
            <Sparkles className="h-4 w-4 text-ocean-glow" />
            Organizar minhas anotações
          </Button>

          {studySummary && (
            <div className="mt-3 space-y-3 rounded-xl border border-primary/20 bg-primary/5 p-4">
              <h3 className="text-sm font-semibold text-foreground">Revisão das suas anotações</h3>
              <p className="-mt-2 text-xs text-muted-foreground">Em ordem de tempo e baseada somente no que você registrou.</p>
              <ol className="space-y-2 text-sm text-muted-foreground">
                {studySummary.points.map((point, index) => (
                  <li key={index} className="flex gap-2">
                    <span className="shrink-0 font-medium text-ocean-glow">{index + 1}.</span>
                    <span><button type="button" className="mr-1 text-xs text-ocean-glow underline" onClick={() => playerRef.current?.seekTo(point.timestamp_seconds)}>{formatTimestamp(point.timestamp_seconds)}</button><span className="mr-1 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-medium text-foreground">{point.category}</span>{point.content}</span>
                  </li>
                ))}
              </ol>
              <div className="border-t border-border/70 pt-2 text-xs">
                <span className="font-semibold text-foreground">Referências encontradas: </span>
                {[...new Set([lesson.bible_verse_ref, ...studySummary.references].filter(Boolean))].length ? [...new Set([lesson.bible_verse_ref, ...studySummary.references].filter(Boolean))].join(" · ") : "nenhuma referência citada nas anotações"}
                <p className="mt-1 text-muted-foreground">Referências encontradas no que você anotou e no versículo cadastrado para esta aula.</p>
              </div>
            </div>
          )}

          <form onSubmit={handleAddNote} className="mt-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span className="flex items-center gap-1 text-ocean-glow font-medium">
                <Clock className="h-3.5 w-3.5" />
                Minuto atual: {formatTimestamp(currentSec)}
              </span>
              <span>Salva com o minuto exato</span>
            </div>
            <label className="block space-y-1.5 text-xs font-medium text-muted-foreground">
              Tipo da anotação
              <select
                value={noteCategory}
                onChange={(event) => setNoteCategory(event.target.value as StudyNoteCategory)}
                className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground outline-none focus:border-ocean-glow/70 focus:ring-2 focus:ring-ocean-glow/20"
              >
                <option value="Ponto principal">Ponto principal</option>
                <option value="Dúvida">Dúvida</option>
                <option value="Aplicação prática">Aplicação prática</option>
                <option value="Oração">Oração</option>
              </select>
            </label>
            <Textarea
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder={user ? "O que você aprendeu neste momento? Anote também o capítulo e versículo, se aparecerem." : "Entre na sua conta para fazer anotações."}
              rows={3}
              className="text-base sm:text-sm"
              disabled={!user}
            />
            <Button type="submit" disabled={!user || savingNote || !noteText.trim()} className="ripple-button w-full gap-1.5">
              {noteSaved ? <CheckCircle2 className="h-4 w-4 text-gold-reward reward-pop" /> : <Plus className="h-4 w-4" />}
              {noteSaved ? "Anotação salva" : "Salvar anotação em " + formatTimestamp(currentSec)}
            </Button>
          </form>

          <div className="mt-5 flex-1 space-y-2.5 overflow-y-auto max-h-[360px] pr-1 sm:max-h-[460px]">
            {notes.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-4 text-center text-xs text-muted-foreground">
                Comece registrando o ponto principal, uma dúvida, uma aplicação prática ou uma oração. Anote também o livro, capítulo e versículo quando forem mencionados.
              </p>
            ) : (
              notes.map((n) => (
                <div key={n.id} className="rounded-xl border border-border/80 bg-secondary/40 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => playerRef.current?.seekTo(n.timestamp_seconds)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-full bg-primary/20 px-3 text-xs font-semibold text-ocean-glow transition-colors hover:bg-primary/35"
                    >
                      <Sparkles className="h-3 w-3" />
                      {formatTimestamp(n.timestamp_seconds)}
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteNote(n.id)}
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition hover:bg-secondary hover:text-destructive"
                      aria-label="Excluir anotação"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {(() => { const parsed = parseStudyNote(n.content); return (<><span className="inline-flex rounded-full bg-secondary px-2 py-1 text-[10px] font-semibold text-ocean-glow">{parsed.category}</span><p className="mt-2 whitespace-pre-wrap text-sm text-foreground">{parsed.content}</p></>); })()}
                </div>
              ))
            )}
          </div>
        </aside>

        <section className="space-y-4 rounded-2xl border border-border bg-card p-5 sm:p-6 lg:col-span-2">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold"><MessageCircle className="h-5 w-5 text-ocean-glow" />Comentários, depoimentos e dúvidas</h2>
            <p className="mt-1 text-sm text-muted-foreground">Compartilhe o que aprendeu ou envie uma pergunta sobre este estudo.</p>
          </div>
          {user ? (
            <form onSubmit={handleAddComment} className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={() => setCommentKind("depoimento")} className={commentKind === "depoimento" ? "rounded-full bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground" : "rounded-full bg-secondary px-3 py-2 text-xs text-muted-foreground"}>Depoimento</button>
                <button type="button" onClick={() => setCommentKind("duvida")} className={commentKind === "duvida" ? "rounded-full bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground" : "rounded-full bg-secondary px-3 py-2 text-xs text-muted-foreground"}>Dúvida</button>
              </div>
              <Textarea value={commentText} onChange={(event) => setCommentText(event.target.value)} rows={3} maxLength={2000} placeholder={commentKind === "duvida" ? "Qual é a sua dúvida sobre este estudo?" : "Conte o que Deus falou com você por meio deste estudo..."} />
              <Button type="submit" disabled={sendingComment || commentText.trim().length < 3} className="gap-2"><Send className="h-4 w-4" />{sendingComment ? "Publicando..." : "Publicar participação"}</Button>
            </form>
          ) : <p className="rounded-xl bg-secondary/50 p-4 text-sm text-muted-foreground">Entre na sua conta para deixar um depoimento ou dúvida.</p>}
          <div className="space-y-3">
            {comments.length === 0 ? <p className="text-sm text-muted-foreground">Ainda não há participações neste estudo.</p> : comments.map((comment) => (
              <article key={comment.id} className="rounded-xl border border-border/80 bg-background p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{comment.author_name || "Aluno"}</p>
                  <span className="rounded-full bg-secondary px-2.5 py-1 text-[10px] font-semibold uppercase text-ocean-glow">{comment.kind === "duvida" ? "Dúvida" : "Depoimento"}</span>
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm text-foreground">{comment.content}</p>
                {comment.admin_reply && <div className="mt-3 rounded-lg border border-primary/20 bg-primary/5 p-3"><p className="text-xs font-semibold text-ocean-glow">Resposta da administração</p><p className="mt-1 whitespace-pre-wrap text-sm">{comment.admin_reply}</p></div>}
                {isAdmin && <div className="mt-3 space-y-2">
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => void handleToggleCommentVisibility(comment.id, !comment.is_hidden)}>{comment.is_hidden ? "Publicar comentário" : "Ocultar comentário"}</Button>
                    <Button size="sm" variant="ghost" className="text-destructive" onClick={() => void handleDeleteComment(comment.id)}>Excluir</Button>
                  </div><Textarea rows={2} value={replyDrafts[comment.id] ?? comment.admin_reply ?? ""} onChange={(event) => setReplyDrafts((current) => ({ ...current, [comment.id]: event.target.value }))} placeholder="Responder como administrador..." /><Button size="sm" variant="outline" onClick={() => void handleAdminReply(comment.id)}>Salvar resposta</Button></div>}
              </article>
            ))}
          </div>
        </section>

        {/* Episodes in same series */}
          <div className="space-y-3 lg:col-span-2 lg:col-start-1">
            <h2 className="text-lg font-bold text-foreground">Aulas deste módulo</h2>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {siblings.map((ep) => (
                <Link
                  key={ep.id}
                  to="/aula/$lessonId"
                  params={{ lessonId: ep.id }}
                  className={`flex items-center justify-between rounded-xl border p-3.5 transition-colors ${
                    ep.id === lesson.id
                      ? "border-ocean-glow bg-primary/15 text-foreground"
                      : "border-border bg-card hover:border-ocean-glow/50"
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <p className="truncate text-sm font-semibold">{ep.title}</p>
                    <p className="text-xs text-muted-foreground">{ep.bible_verse_ref}</p>
                  </div>
                  <span className="shrink-0 text-xs text-ocean-glow">+{ep.xp_reward} XP</span>
                </Link>
              ))}
            </div>
          </div>
      </div>
    </div>
  );
}
