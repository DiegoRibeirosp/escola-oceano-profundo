export function isDrawingBibleSeries(title: string): boolean {
  const normalized = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .toLocaleLowerCase("pt-BR");

  return normalized === "desenho biblico" || normalized === "desenhos biblicos";
}

export function seriesAwardsCertificate(title: string): boolean {
  return !isDrawingBibleSeries(title);
}
