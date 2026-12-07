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
  return normalized.includes("pregacao") || normalized.includes("sermao");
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
