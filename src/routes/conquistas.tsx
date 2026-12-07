import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Award, Flame, Sparkles, FileDown, CheckCircle2, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import { exportCertificatePdf } from "@/lib/pdf";
import { isPodcastSeries, PODCAST_MEDAL_MILESTONES, seriesAwardsCertificate } from "@/lib/rewards";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/conquistas")({
  head: () => ({
    meta: [
      { title: "Conquistas e Certificados — Escola Oceano Profundo de Deus" },
      { name: "description", content: "Acompanhe sua sequência de estudos, medalhas conquistadas e baixe certificados em PDF." },
      { property: "og:title", content: "Conquistas e Certificados — Escola Oceano Profundo de Deus" },
      { property: "og:description", content: "Medalhas por série concluída, sequência de dias e certificado em PDF." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: ConquistasPage,
});

function ConquistasPage() {
  const { user, profile } = useAuth();

  const { data } = useQuery({
    queryKey: ["conquistas", user?.id],
    enabled: Boolean(user?.id),
    queryFn: async () => {
      const [{ data: series }, { data: lessons }, { data: progress }, { data: badges }] = await Promise.all([
        supabase.from("series").select("*").order("sort_order", { ascending: true }),
        supabase.from("lessons").select("*"),
        supabase.from("lesson_progress").select("*").eq("user_id", user!.id).eq("completed", true),
        supabase.from("user_badges").select("*").eq("user_id", user!.id),
      ]);
      return {
        series: series ?? [],
        lessons: lessons ?? [],
        completedIds: new Set((progress ?? []).map((p) => p.lesson_id)),
        badges: badges ?? [],
      };
    },
  });

  if (!user) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <Award className="mx-auto h-12 w-12 text-gold-reward" />
        <h1 className="mt-4 text-3xl font-bold">Suas Medalhas e Certificados</h1>
        <p className="mt-2 text-muted-foreground">
          Entre na sua conta para acompanhar sua sequência de dias, acumular XP e baixar certificados em PDF.
        </p>
        <Button asChild className="mt-6">
          <Link to="/auth" search={{ mode: undefined }}>Entrar ou criar conta</Link>
        </Button>
      </div>
    );
  }

  const seriesList = (data?.series ?? []).filter((series) => seriesAwardsCertificate(series.title));
  const lessonsList = data?.lessons ?? [];
  const completedIds = data?.completedIds ?? new Set<string>();
  const podcastSeries = (data?.series ?? []).find((series) => isPodcastSeries(series.title));
  const podcastLessons = podcastSeries ? lessonsList.filter((lesson) => lesson.series_id === podcastSeries.id) : [];
  const completedPodcastCount = podcastLessons.filter((lesson) => completedIds.has(lesson.id)).length;
  const earnedBadgeKeys = new Set((data?.badges ?? []).map((badge) => badge.badge_key));

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-10 pb-20 sm:px-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ocean-glow">Jornada do Aluno</p>
        <h1 className="mt-1 text-3xl font-bold sm:text-4xl">Medalhas, Sequência e Certificados</h1>
      </div>

      {/* Stats band */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-gold-reward">
            <Flame className="h-5 w-5 animate-pulse" />
            <span className="text-xs font-semibold uppercase tracking-wider">Sequência Atual</span>
          </div>
          <p className="mt-2 text-3xl font-bold">{profile?.current_streak ?? 0} dias</p>
          <p className="mt-1 text-xs text-muted-foreground">Recorde: {profile?.longest_streak ?? 0} dias</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-ocean-glow">
            <Sparkles className="h-5 w-5" />
            <span className="text-xs font-semibold uppercase tracking-wider">Experiência Total</span>
          </div>
          <p className="mt-2 text-3xl font-bold">{profile?.total_xp ?? 0} XP</p>
          <p className="mt-1 text-xs text-muted-foreground">{completedIds.size} aula(s) concluída(s)</p>
        </div>

        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-gold-reward">
            <Award className="h-7 w-7 drop-shadow-sm" />
            <span className="text-xs font-semibold uppercase tracking-wider">Medalhas</span>
          </div>
          <p className="mt-2 text-3xl font-bold">{data?.badges.length ?? 0}</p>
          <p className="mt-1 text-xs text-muted-foreground">Conclua séries e ouça podcasts</p>
        </div>
      </div>

      {/* Podcast listening medals */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold sm:text-2xl">Medalhas por Podcasts</h2>
          <p className="mt-1 text-sm text-muted-foreground">Ouça os episódios até o fim para ganhar XP e desbloquear medalhas. Podcasts não geram certificados.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {PODCAST_MEDAL_MILESTONES.map((milestone) => {
            const unlocked = earnedBadgeKeys.has(milestone.key) || completedPodcastCount >= milestone.threshold;
            const progress = Math.min(100, Math.round((completedPodcastCount / milestone.threshold) * 100));
            return (
              <article key={milestone.key} className={`flex items-center gap-4 rounded-2xl border p-5 ${unlocked ? "border-gold-reward/45 bg-gradient-to-br from-gold-reward/10 to-card" : "border-border bg-card/70"}`}>
                <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-2 ${unlocked ? "border-amber-100/70 bg-gradient-to-br from-amber-200 via-gold-reward to-amber-700 text-ocean-deep shadow-lg shadow-gold-reward/20" : "border-border bg-gradient-to-br from-secondary to-ocean-deep text-muted-foreground"}`}>
                  {unlocked ? <Award className="h-7 w-7" /> : <Lock className="h-5 w-5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold">{milestone.title}</h3>
                  <p className="mt-1 text-xs text-muted-foreground">{completedPodcastCount}/{milestone.threshold} podcasts concluídos</p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div className={`h-full rounded-full ${unlocked ? "bg-gold-reward" : "bg-ocean-glow"}`} style={{ width: `${progress}%` }} />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Series Medals & Certificates */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold sm:text-2xl">Medalhas e Certificados por Módulo</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {seriesList.map((series) => {
            const sLessons = lessonsList.filter((l) => l.series_id === series.id);
            const doneCount = sLessons.filter((l) => completedIds.has(l.id)).length;
            const unlocked = sLessons.length > 0 && doneCount === sLessons.length;
            const pct = sLessons.length > 0 ? Math.round((doneCount / sLessons.length) * 100) : 0;

            return (
              <div
                key={series.id}
                className={`certificate-reveal flex flex-col justify-between rounded-2xl border p-5 shadow-lg shadow-black/10 transition-all duration-250 hover:-translate-y-1 ${
                  unlocked
                    ? "border-gold-reward/50 bg-gradient-to-b from-gold-reward/10 to-card"
                    : "border-border bg-card"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`relative flex h-14 w-14 items-center justify-center rounded-full border shadow-inner ${
                        unlocked ? "medal-coin border-amber-100/70 bg-gradient-to-br from-amber-200 via-gold-reward to-amber-700 text-ocean-deep shadow-gold-reward/30" : "border-border bg-gradient-to-br from-secondary to-ocean-deep text-muted-foreground"
                      }`} aria-label={unlocked ? "Medalha conquistada" : "Medalha bloqueada"}
                    >
                      {unlocked ? <Award className="h-7 w-7 drop-shadow-sm" /> : <Lock className="h-5 w-5" />}
                    </span>
                    <span className="text-xs font-semibold text-muted-foreground">
                      {doneCount}/{sLessons.length} aulas ({pct}%)
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold">{series.title}</h3>
                  <p className="mt-1 text-xs text-ocean-glow">{series.badge_name || `Medalha ${series.title}`}</p>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-secondary">
                    <div className="progress-fill bg-ocean-glow" style={{ "--progress": String(pct / 100) } as React.CSSProperties} />
                  </div>
                </div>

                <div className="mt-5">
                  {unlocked ? (
                    <Button
                      className="w-full gap-2 bg-gold-reward text-ocean-deep hover:bg-gold-reward/90"
                      onClick={() =>
                        exportCertificatePdf({
                          studentName: profile?.full_name || user.email || "Aluno",
                          seriesTitle: series.title,
                          badgeName: series.badge_name || `Medalha ${series.title}`,
                          completedDate: new Date().toLocaleDateString("pt-BR"),
                        })
                      }
                    >
                      <FileDown className="h-4 w-4" />
                      Baixar Certificado PDF
                    </Button>
                  ) : (
                    <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Conclua todas as aulas para liberar o certificado
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        {seriesList.length === 0 && (
          <p className="rounded-2xl border border-dashed border-border bg-card/50 p-6 text-center text-sm text-muted-foreground">
            As séries de estudo elegíveis aparecerão aqui. Podcasts liberam medalhas por escuta, sem certificado.
          </p>
        )}
      </section>
    </div>
  );
}