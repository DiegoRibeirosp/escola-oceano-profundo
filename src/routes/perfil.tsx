import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Flame,
  Lock,
  LogOut,
  Play,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { formatTimestamp } from "@/lib/youtube";
import { getLessonThumbnail } from "@/lib/videos";
import {
  getBiblicalLevel,
  isPodcastSeries,
  PODCAST_MEDAL_MILESTONES,
  seriesAwardsCertificate,
} from "@/lib/rewards";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/perfil")({ component: ProfilePage });

function formatWatchedTime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest > 0 ? `${hours}h${rest.toString().padStart(2, "0")}` : `${hours}h`;
}

function ProfilePage() {
  const { user, profile, isAdmin, signOut } = useAuth();
  const totalXp = profile?.total_xp ?? 0;
  const xpLevel = Math.floor(totalXp / 100) + 1;
  const levelProgress = totalXp % 100;
  const level = getBiblicalLevel(xpLevel);
  const nextLevel = getBiblicalLevel(xpLevel + 1);
  const initial = (profile?.full_name || user?.email || "E").trim().charAt(0).toUpperCase();

  const { data } = useQuery({
    queryKey: ["perfil-dados", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const [{ data: series }, { data: lessons }, { data: progress }, { data: badges }] =
        await Promise.all([
          supabase.from("series").select("*").order("sort_order", { ascending: true }),
          supabase.from("lessons").select("*").order("sort_order", { ascending: true }),
          supabase
            .from("lesson_progress")
            .select("*")
            .eq("user_id", user!.id)
            .order("updated_at", { ascending: false }),
          supabase.from("user_badges").select("*").eq("user_id", user!.id),
        ]);
      return {
        series: series ?? [],
        lessons: lessons ?? [],
        progress: progress ?? [],
        badges: badges ?? [],
      };
    },
  });

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <Award className="mx-auto h-12 w-12 text-gold-reward" />
        <h1 className="mt-4 text-3xl font-bold">Seu perfil</h1>
        <p className="mt-2 text-muted-foreground">
          Entre na sua conta para ver seu nível, sua sequência de estudos e suas conquistas.
        </p>
        <Button asChild className="mt-6">
          <Link to="/auth" search={{ mode: undefined }}>
            Entrar ou criar conta
          </Link>
        </Button>
      </div>
    );
  }

  const lessonsList = data?.lessons ?? [];
  const progressRows = data?.progress ?? [];
  const completedIds = new Set(progressRows.filter((p) => p.completed).map((p) => p.lesson_id));
  const completedCount = completedIds.size;
  const watchedSeconds = progressRows.reduce((sum, p) => sum + (p.watched_seconds ?? 0), 0);

  // Continuar assistindo: primeira aula iniciada e não concluída (a mais recente).
  const resumeRow = progressRows.find(
    (p) => !p.completed && (p.watched_seconds ?? 0) > 0,
  );
  const resumeLesson = resumeRow
    ? lessonsList.find((l) => l.id === resumeRow.lesson_id)
    : undefined;
  const resumeSeries = resumeLesson
    ? (data?.series ?? []).find((s) => s.id === resumeLesson.series_id)
    : undefined;
  const resumePct = resumeRow
    ? Math.min(
        100,
        Math.round(
          ((resumeRow.watched_seconds ?? 0) /
            Math.max(1, resumeRow.duration_seconds || resumeLesson?.duration_seconds || 0)) *
            100,
        ),
      )
    : 0;

  // Conquistas: medalhas por série concluída + medalhas de podcast.
  const certSeries = (data?.series ?? []).filter((s) => seriesAwardsCertificate(s.title));
  const seriesMedals = certSeries.map((series) => {
    const sLessons = lessonsList.filter((l) => l.series_id === series.id);
    const done = sLessons.filter((l) => completedIds.has(l.id)).length;
    const unlocked = sLessons.length > 0 && done === sLessons.length;
    const pct = sLessons.length > 0 ? Math.round((done / sLessons.length) * 100) : 0;
    return { series, done, total: sLessons.length, unlocked, pct };
  });
  const unlockedSeriesCount = seriesMedals.filter((m) => m.unlocked).length;
  const podcastSeries = (data?.series ?? []).find((s) => isPodcastSeries(s.title));
  const podcastLessons = podcastSeries
    ? lessonsList.filter((l) => l.series_id === podcastSeries.id)
    : [];
  const completedPodcastCount = podcastLessons.filter((l) => completedIds.has(l.id)).length;
  const podcastMedals = PODCAST_MEDAL_MILESTONES.map((milestone) => ({
    ...milestone,
    unlocked:
      (data?.badges ?? []).some((b) => b.badge_key === milestone.key) ||
      completedPodcastCount >= milestone.threshold,
    progress: Math.min(100, Math.round((completedPodcastCount / milestone.threshold) * 100)),
  }));
  const medalCount = (data?.badges ?? []).length + unlockedSeriesCount;

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 pb-20 sm:px-6">
      {/* Cartão do aluno */}
      <div className="overflow-hidden rounded-3xl border border-ocean-glow/20 bg-gradient-to-br from-[#0A1B33] via-[#0F4C5C] to-[#0A1B33] p-6 text-white sm:p-7">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-gold-reward/70 bg-gradient-to-br from-amber-200 via-gold-reward to-amber-700 text-3xl font-extrabold text-[#0A1B33]">
            {initial}
          </span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#A7E8D9]">
              Seu perfil
            </p>
            <h1 className="mt-1 truncate text-2xl font-bold">
              {profile?.full_name || "Estudante"}
            </h1>
            <p className="truncate text-sm text-white/70">{user.email}</p>
            {isAdmin && (
              <span className="mt-1 inline-block rounded-full bg-gold-reward/20 px-2 py-0.5 text-xs font-semibold text-gold-reward">
                Administrador
              </span>
            )}
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-white/10 px-3 py-1 text-sm font-bold">
            Nível {xpLevel} · {level.name}
          </span>
          <span className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-sm font-semibold">
            <Flame className="h-4 w-4 text-gold-reward" />
            {profile?.current_streak ?? 0} dias seguidos
          </span>
        </div>
        {level.verse && (
          <p className="mt-4 text-sm italic text-white/80">
            “{level.verse}” — {level.ref}
          </p>
        )}
      </div>

      {/* XP e próximo nível */}
      <section
        aria-label="Progresso de experiência"
        className="rounded-2xl border border-gold-reward/30 bg-gradient-to-r from-gold-reward/10 via-card to-secondary/35 p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[.16em] text-gold-reward">
              Sua jornada
            </p>
            <h2 className="mt-1 text-lg font-bold">
              Nível {xpLevel} — {level.name}
            </h2>
            <p className="mt-0.5 text-sm text-muted-foreground">
              Próximo nível: {nextLevel.name}
            </p>
          </div>
          <p className="text-sm font-semibold text-foreground">
            <span className="text-gold-reward">{totalXp} XP</span>
            <span className="text-muted-foreground">
              {" "}
              · {levelProgress}/100 XP para o próximo nível
            </span>
          </p>
        </div>
        <div
          className="mt-4 h-2.5 overflow-hidden rounded-full bg-secondary/80"
          role="progressbar"
          aria-label={`${levelProgress}% do nível atual concluído`}
          aria-valuenow={levelProgress}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div
            className="xp-progress-fill h-full rounded-full bg-gradient-to-r from-gold-reward to-amber-200"
            style={{ "--progress": String(levelProgress / 100) } as React.CSSProperties}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          Cada aula concluída aumenta seu XP e aproxima você do próximo nível.
        </p>
      </section>

      {/* Estatísticas */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-4">
          <Flame className="h-5 w-5 text-gold-reward" />
          <p className="mt-2 text-2xl font-bold">{profile?.current_streak ?? 0} dias</p>
          <p className="text-xs text-muted-foreground">
            Sequência atual · recorde {profile?.longest_streak ?? 0} dias
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <CheckCircle2 className="h-5 w-5 text-ocean-glow" />
          <p className="mt-2 text-2xl font-bold">{completedCount}</p>
          <p className="text-xs text-muted-foreground">Aulas concluídas</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <Clock className="h-5 w-5 text-ocean-glow" />
          <p className="mt-2 text-2xl font-bold">{formatWatchedTime(watchedSeconds)}</p>
          <p className="text-xs text-muted-foreground">Tempo assistido</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <Award className="h-5 w-5 text-gold-reward" />
          <p className="mt-2 text-2xl font-bold">{medalCount}</p>
          <p className="text-xs text-muted-foreground">Medalhas conquistadas</p>
        </div>
      </div>

      {/* Continuar assistindo */}
      {resumeLesson && resumeRow ? (
        <section aria-label="Continuar assistindo">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold">
            <Play className="h-5 w-5 text-ocean-glow" /> Continuar assistindo
          </h2>
          <Link
            to="/aula/$lessonId"
            params={{ lessonId: resumeLesson.id }}
            className="group block overflow-hidden rounded-2xl border border-border bg-card transition hover:border-gold-reward/50"
          >
            <div className="relative aspect-video overflow-hidden bg-[#0A1B33]">
              <img
                src={getLessonThumbnail(resumeLesson)}
                alt={resumeLesson.title}
                className="h-full w-full object-cover opacity-85 transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#0A1B33]/90 via-transparent to-transparent" />
              <span className="absolute bottom-3 left-3 rounded-md bg-[#0A1B33]/90 px-2 py-0.5 text-xs font-medium text-ocean-glow">
                Parou em {formatTimestamp(resumeRow.watched_seconds ?? 0)}
              </span>
            </div>
            <div className="h-1.5 w-full bg-secondary">
              <div className="h-full bg-gold-reward" style={{ width: `${resumePct}%` }} />
            </div>
            <div className="p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-ocean-glow">
                {resumeSeries?.title}
              </p>
              <h3 className="mt-1 font-bold">{resumeLesson.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {resumePct}% assistido · {resumeLesson.bible_verse_ref}
              </p>
            </div>
          </Link>
        </section>
      ) : (
        <section className="rounded-2xl border border-dashed border-border bg-card/50 p-6 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-ocean-glow" />
          <p className="mt-3 font-semibold">
            {completedCount > 0
              ? "Você concluiu todas as aulas que começou. Continue estudando!"
              : "Comece sua primeira aula e ela aparece aqui para continuar de onde parou."}
          </p>
          <Button asChild className="mt-4">
            <Link to="/">Ver séries de estudo</Link>
          </Button>
        </section>
      )}

      {/* Conquistas */}
      <section aria-label="Minhas conquistas">
        <div className="mb-3 flex items-end justify-between gap-3">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Award className="h-5 w-5 text-gold-reward" /> Minhas conquistas
          </h2>
          <Link to="/conquistas" className="text-sm font-semibold text-ocean-glow">
            Ver todas
          </Link>
        </div>
        {seriesMedals.length === 0 && podcastMedals.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-card/50 p-6 text-center text-sm text-muted-foreground">
            Conclua uma série de estudo ou ouça podcasts para ganhar suas primeiras medalhas.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {seriesMedals.slice(0, 4).map(({ series, done, total, unlocked, pct }) => (
              <div
                key={series.id}
                className={`flex items-center gap-3 rounded-2xl border p-4 ${
                  unlocked
                    ? "border-gold-reward/45 bg-gradient-to-br from-gold-reward/10 to-card"
                    : "border-border bg-card"
                }`}
              >
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 ${
                    unlocked
                      ? "border-amber-100/70 bg-gradient-to-br from-amber-200 via-gold-reward to-amber-700 text-[#0A1B33]"
                      : "border-border bg-secondary text-muted-foreground"
                  }`}
                >
                  {unlocked ? <Award className="h-6 w-6" /> : <Lock className="h-5 w-5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-semibold">{series.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    {unlocked
                      ? "Medalha conquistada"
                      : `${done}/${total} aulas · ${pct}%`}
                  </p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div
                      className={`h-full rounded-full ${unlocked ? "bg-gold-reward" : "bg-ocean-glow"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
            {podcastMedals.map((milestone) => (
              <div
                key={milestone.key}
                className={`flex items-center gap-3 rounded-2xl border p-4 ${
                  milestone.unlocked
                    ? "border-gold-reward/45 bg-gradient-to-br from-gold-reward/10 to-card"
                    : "border-border bg-card"
                }`}
              >
                <span
                  className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 ${
                    milestone.unlocked
                      ? "border-amber-100/70 bg-gradient-to-br from-amber-200 via-gold-reward to-amber-700 text-[#0A1B33]"
                      : "border-border bg-secondary text-muted-foreground"
                  }`}
                >
                  {milestone.unlocked ? <Award className="h-6 w-6" /> : <Lock className="h-5 w-5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="truncate font-semibold">{milestone.title}</h3>
                  <p className="text-xs text-muted-foreground">
                    {milestone.unlocked
                      ? "Medalha conquistada"
                      : `${completedPodcastCount}/${milestone.threshold} podcasts`}
                  </p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div
                      className={`h-full rounded-full ${milestone.unlocked ? "bg-gold-reward" : "bg-ocean-glow"}`}
                      style={{ width: `${milestone.progress}%` }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Níveis bíblicos */}
      <section aria-label="Níveis bíblicos" className="rounded-2xl border border-border bg-card p-5">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <TrendingUp className="h-5 w-5 text-gold-reward" /> Níveis da jornada
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          A cada 100 XP você sobe de nível e recebe um novo nome bíblico.
        </p>
        <ol className="mt-4 space-y-2">
          {[
            { level: 1, name: "Semente" },
            { level: 2, name: "Discípulo" },
            { level: 3, name: "Pescador de Homens" },
            { level: 4, name: "Servo Fiel" },
            { level: 5, name: "Soldado de Cristo" },
            { level: 6, name: "Atalaia" },
          ].map((item) => (
            <li
              key={item.level}
              className={`flex items-center justify-between rounded-xl px-3 py-2 text-sm ${
                xpLevel === item.level
                  ? "bg-gold-reward/15 font-bold text-gold-reward"
                  : xpLevel > item.level
                    ? "bg-secondary/60"
                    : "text-muted-foreground"
              }`}
            >
              <span>
                Nível {item.level} · {item.name}
              </span>
              <span className="text-xs">
                {xpLevel > item.level
                  ? "Conquistado"
                  : xpLevel === item.level
                    ? "Você está aqui"
                    : `${(item.level - 1) * 100} XP`}
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5" />
          A partir do nível 6, você continua como Atalaia e acumula XP.
        </p>
      </section>

      <Button variant="outline" onClick={() => void signOut()} className="min-h-11 gap-2">
        <LogOut className="h-4 w-4" />
        Sair da conta
      </Button>
    </div>
  );
}
