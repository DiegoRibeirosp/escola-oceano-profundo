import { createFileRoute, Link } from "@tanstack/react-router";
import { CircleUserRound, Award, Flame, Sparkles, LogOut } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/perfil")({ component: ProfilePage });

function ProfilePage() {
  const { user, profile, signOut } = useAuth();
  const totalXp = profile?.total_xp ?? 0;
  const xpLevel = Math.floor(totalXp / 100) + 1;
  const levelProgress = totalXp % 100;
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <div className="flex items-center gap-4 rounded-3xl border border-ocean-glow/20 bg-gradient-to-br from-secondary/50 to-card p-6">
        <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/15 text-gold-reward"><CircleUserRound className="h-9 w-9" /></span>
        <div className="min-w-0"><p className="text-xs font-semibold uppercase tracking-[.18em] text-ocean-glow">Seu perfil</p><h1 className="mt-1 truncate text-2xl font-bold">{profile?.full_name || "Estudante"}</h1><p className="truncate text-sm text-muted-foreground">{user?.email}</p></div>
      </div>
      <section aria-label="Progresso de experiência" className="rounded-2xl border border-gold-reward/30 bg-gradient-to-r from-gold-reward/10 via-card to-secondary/35 p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="text-xs font-semibold uppercase tracking-[.16em] text-gold-reward">Sua jornada</p><h2 className="mt-1 text-lg font-bold">Nível {xpLevel}</h2></div>
          <p className="text-sm font-semibold text-foreground"><span className="text-gold-reward">{totalXp} XP</span><span className="text-muted-foreground"> · {levelProgress}/100 XP para o próximo nível</span></p>
        </div>
        <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-secondary/80" role="progressbar" aria-label={levelProgress + "% do nível atual concluído"} aria-valuenow={levelProgress} aria-valuemin={0} aria-valuemax={100}>
          <div className="xp-progress-fill h-full rounded-full bg-gradient-to-r from-gold-reward to-amber-200" style={{ "--progress": String(levelProgress / 100) } as React.CSSProperties} />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Cada aula concluída aumenta seu XP e aproxima você do próximo nível.</p>
      </section>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-border bg-card p-5"><Flame className="h-5 w-5 text-gold-reward"/><p className="mt-3 text-2xl font-bold">{profile?.current_streak ?? 0} dias</p><p className="text-xs text-muted-foreground">Sequência atual</p></div>
        <div className="rounded-2xl border border-border bg-card p-5"><Sparkles className="h-5 w-5 text-ocean-glow"/><p className="mt-3 text-2xl font-bold">{profile?.total_xp ?? 0} XP</p><p className="text-xs text-muted-foreground">Experiência</p></div>
        <Link to="/conquistas" className="rounded-2xl border border-border bg-card p-5 transition hover:border-gold-reward/50"><Award className="h-5 w-5 text-gold-reward"/><p className="mt-3 text-lg font-semibold">Minhas conquistas</p><p className="text-xs text-muted-foreground">Medalhas e certificados</p></Link>
      </div>
      <Button variant="outline" onClick={() => void signOut()} className="min-h-11 gap-2"><LogOut className="h-4 w-4"/>Sair da conta</Button>
    </div>
  );
}
