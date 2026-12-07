import { describe, expect, it } from "vitest";
import { isDrawingBibleSeries, seriesAwardsCertificate } from "@/lib/rewards";

describe("Recompensas do Desenho bíblico", () => {
  it("não libera certificado para o catálogo Desenho bíblico", () => {
    expect(seriesAwardsCertificate("Desenho bíblico")).toBe(false);
    expect(seriesAwardsCertificate("DESENHO BÍBLICO")).toBe(false);
  });

  it("mantém certificados nas outras séries", () => {
    expect(seriesAwardsCertificate("Evangelho de João")).toBe(true);
  });

  it("reconhece o Desenho bíblico sem depender de acentos ou plural", () => {
    expect(isDrawingBibleSeries("desenho biblico")).toBe(true);
    expect(isDrawingBibleSeries("Desenhos Bíblicos")).toBe(true);
  });
});
