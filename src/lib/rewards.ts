export function isDrawingBibleSeries(title: string): boolean {
  const normalized = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase("pt-BR");
  return normalized === "desenho biblico" || normalized === "desenhos biblicos";
}

export function isPodcastSeries(title: string): boolean {
  const normalized = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase("pt-BR");
  return normalized.includes("podcast");
}

export function isSermonSeries(title: string): boolean {
  const normalized = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase("pt-BR");
  // Compara pelo radical: o plural muda a vogal ("Pregações" vira
  // "pregacoes" e "Sermões" vira "sermoes"), então buscar por
  // "pregacao"/"sermao" não casava com o plural — e o painel cria a
  // série com o título "Pregações". O radical casa com singular e plural.
  return normalized.includes("pregac") || normalized.includes("serm");
}

export function isLiveBroadcastSeries(title: string): boolean {
  const normalized = title.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLocaleLowerCase("pt-BR");
  return normalized === "ao vivo";
}

export const PODCAST_MEDAL_MILESTONES = [
  { threshold: 3, key: "podcast-listener-3", title: "Ouvinte Atento" },
  { threshold: 10, key: "podcast-listener-10", title: "Mergulhador de Sabedoria" },
  { threshold: 25, key: "podcast-listener-25", title: "Guardião da Palavra" },
] as const;

export function seriesAwardsCertificate(title: string): boolean {
  return !isDrawingBibleSeries(title) && !isPodcastSeries(title) && !isSermonSeries(title) && !isLiveBroadcastSeries(title);
}

/**
 * Níveis da jornada com nomes bíblicos, aprovados pelo Diego.
 * O nível é o mesmo de sempre: 100 XP por nível
 * (nível = floor(total_xp / 100) + 1, calculado no perfil).
 * A partir do nível 6 o aluno continua como Atalaia.
 */
export interface BiblicalLevel {
  name: string;
  verse?: string;
  ref?: string;
}

export const BIBLICAL_LEVELS: BiblicalLevel[] = [
  { name: "Semente", verse: "A semente é a palavra de Deus", ref: "Lucas 8:11" },
  { name: "Discípulo" },
  { name: "Pescador de Homens", verse: "Eu vos farei pescadores de homens", ref: "Mateus 4:19" },
  { name: "Servo Fiel" },
  { name: "Soldado de Cristo", verse: "Sofre as aflições, como bom soldado de Jesus Cristo", ref: "2 Timóteo 2:3" },
  { name: "Atalaia" },
];

export function getBiblicalLevel(level: number): BiblicalLevel {
  const index = Math.min(Math.max(Math.floor(level) || 1, 1), BIBLICAL_LEVELS.length) - 1;
  return BIBLICAL_LEVELS[index] ?? BIBLICAL_LEVELS[0]!;
}
