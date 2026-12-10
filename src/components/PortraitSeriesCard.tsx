import { BookOpen, Clock, Monitor } from "lucide-react";

type PortraitSeriesCardProps = {
  title: string;
  coverUrl: string;
  lessonCount: number;
  /** Soma real da duração das aulas da série, em segundos. */
  totalSeconds: number;
  completedCount: number;
  /** Progresso do aluno na série, de 0 a 100. */
  pct: number;
  /** O acesso aos estudos disponíveis é gratuito (ver FAQ da home). */
  isFree?: boolean;
};

/** Formata a duração total real da série: "10 HORAS", "1 HORA" ou "45 MIN". */
function formatTotalDuration(totalSeconds: number): string | null {
  if (totalSeconds <= 0) return null;
  const hours = totalSeconds / 3600;
  if (hours >= 1) {
    const rounded = Math.round(hours);
    return rounded === 1 ? "1 HORA" : `${rounded} HORAS`;
  }
  const minutes = Math.round(totalSeconds / 60);
  return minutes <= 1 ? "1 MIN" : `${minutes} MIN`;
}

/**
 * Cartão de série em formato retrato (~2:3), como uma capa de curso:
 * a capa ocupa quase todo o cartão e, sobre ela, ficam o título grande,
 * a duração total, a quantidade de aulas e o selo dourado de curso grátis.
 * Não há contador de visualizações: o catálogo não tem esse dado.
 */
export function PortraitSeriesCard({
  title,
  coverUrl,
  lessonCount,
  totalSeconds,
  completedCount,
  pct,
  isFree = true,
}: PortraitSeriesCardProps) {
  const durationLabel = formatTotalDuration(totalSeconds);
  const lessonsLabel = lessonCount === 1 ? "1 AULA" : `${lessonCount} AULAS`;

  return (
    <div className="relative aspect-[2/3] w-full overflow-hidden rounded-2xl border border-border bg-ocean-deep shadow-lg shadow-black/15 ocean-card-hover">
      {coverUrl ? (
        <img
          src={coverUrl}
          alt={`Capa da série ${title}`}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-secondary via-ocean-deep to-background text-ocean-glow">
          <BookOpen className="h-10 w-10 opacity-80" />
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-ocean-deep via-ocean-deep/45 to-transparent" />

      <span className="absolute left-2 top-2 rounded-full border border-white/15 bg-ocean-deep/75 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-gold-reward sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[10px]">
        Série
      </span>

      {isFree && (
        <span
          aria-label="Curso grátis"
          className="absolute right-2 top-2 flex h-11 w-11 rotate-12 items-center justify-center rounded-full bg-gradient-to-br from-amber-200 via-[#d4a857] to-amber-700 text-center text-[7px] font-extrabold leading-tight text-ocean-deep shadow-lg ring-2 ring-amber-100/70 sm:right-3 sm:top-3 sm:h-14 sm:w-14 sm:text-[8px]"
        >
          CURSO
          <br />
          GRÁTIS
        </span>
      )}

      <div className="absolute inset-x-0 bottom-0 p-2.5 sm:p-3.5">
        <h3 className="font-extrabold uppercase leading-tight text-white drop-shadow-md line-clamp-3 text-sm sm:text-lg">
          {title}
        </h3>

        <div className="mt-2 space-y-1 text-[10px] font-semibold text-white/95 sm:text-xs">
          {durationLabel && (
            <p className="flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {durationLabel}
            </p>
          )}
          <p className="flex items-center gap-1.5">
            <Monitor className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {lessonCount > 0 ? lessonsLabel : "Aulas em breve"}
          </p>
        </div>

        {lessonCount > 0 && (
          <div className="mt-2.5">
            <div className="flex items-center justify-between text-[10px] text-white/85">
              <span>
                {completedCount}/{lessonCount} aulas
              </span>
              <span>{pct}%</span>
            </div>
            <div
              className="mt-1 h-1 w-full overflow-hidden rounded-full bg-white/25"
              role="progressbar"
              aria-label={`Progresso de ${title}`}
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div className="h-full bg-gold-reward" style={{ width: `${pct}%` }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
