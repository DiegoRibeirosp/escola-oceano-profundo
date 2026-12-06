import { jsPDF } from "jspdf";
import { formatTimestamp } from "./youtube";

export interface NotePdfInput {
  studentName: string;
  seriesTitle: string;
  lessonTitle: string;
  verseRef: string;
  verseText: string;
  notes: Array<{ timestamp_seconds: number; content: string; category?: string }>;
  summary?: Array<{ timestamp_seconds: number; content: string; category?: string }>;
  references?: string[];
}

export function exportNotesPdf(input: NotePdfInput): void {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Deep ocean header band
  doc.setFillColor(10, 32, 66);
  doc.rect(0, 0, pageWidth, 42, "F");

  doc.setTextColor(125, 211, 252);
  doc.setFontSize(10);
  doc.text("ESCOLA OCEANO PROFUNDO DE DEUS", 16, 14);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(18);
  doc.text(input.lessonTitle, 16, 25);

  doc.setTextColor(186, 230, 253);
  doc.setFontSize(10);
  doc.text(`Série: ${input.seriesTitle}  •  Aluno: ${input.studentName}`, 16, 34);

  let y = 52;

  if (input.verseRef || input.verseText) {
    doc.setFillColor(232, 244, 252);
    const verseLines = doc.splitTextToSize(
      input.verseText ? `"${input.verseText}"` : "",
      pageWidth - 40,
    );
    const boxHeight = 14 + verseLines.length * 5.5;
    doc.roundedRect(16, y, pageWidth - 32, boxHeight, 3, 3, "F");

    doc.setTextColor(12, 74, 110);
    doc.setFontSize(11);
    doc.text(`Versículo Estudado — ${input.verseRef}`, 21, y + 8);

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(10);
    if (verseLines.length > 0) {
      doc.text(verseLines, 21, y + 15);
    }
    y += boxHeight + 10;
  }

  if (input.summary?.length) {
    if (y + 18 > 280) { doc.addPage(); y = 20; }
    doc.setTextColor(12, 74, 110);
    doc.setFontSize(13);
    doc.text("Revisão das anotações", 16, y);
    y += 5;
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(8.5);
    doc.text("Organizada por minuto e categoria a partir do que o aluno registrou.", 16, y);
    y += 7;
    for (const [index, point] of input.summary.entries()) {
      const pointText = point.category ? `[${point.category}] ${point.content}` : point.content;
      const lines = doc.splitTextToSize(pointText, pageWidth - 52);
      const neededHeight = Math.max(10, lines.length * 5 + 4);
      if (y + neededHeight > 280) { doc.addPage(); y = 20; }
      doc.setTextColor(14, 116, 144);
      doc.setFontSize(9);
      doc.text(`${index + 1}. ${formatTimestamp(point.timestamp_seconds)}`, 16, y);
      doc.setTextColor(15, 23, 42);
      doc.setFontSize(10.5);
      doc.text(lines, 43, y);
      y += neededHeight + 3;
    }
    y += 4;
  }

  if (input.references?.length) {
    if (y + 18 > 280) { doc.addPage(); y = 20; }
    doc.setTextColor(12, 74, 110);
    doc.setFontSize(12);
    doc.text("Referências bíblicas", 16, y);
    y += 7;
    doc.setTextColor(30, 41, 59);
    doc.setFontSize(10);
    const referenceLines = doc.splitTextToSize(input.references.join("  •  "), pageWidth - 32);
    doc.text(referenceLines, 16, y);
    y += referenceLines.length * 5 + 8;
  }

  doc.setTextColor(12, 74, 110);
  doc.setFontSize(13);
  doc.text("Minhas Anotações", 16, y);
  y += 8;

  if (input.notes.length === 0) {
    doc.setTextColor(100, 116, 139);
    doc.setFontSize(10);
    doc.text("Nenhuma anotação registrada nesta aula.", 16, y);
  } else {
    for (const note of input.notes) {
      const noteText = note.category ? `[${note.category}] ${note.content}` : note.content;
      const lines = doc.splitTextToSize(noteText, pageWidth - 52);
      const neededHeight = Math.max(10, lines.length * 5.5 + 4);
      if (y + neededHeight > 280) {
        doc.addPage();
        y = 20;
      }
      doc.setFillColor(14, 116, 144);
      doc.roundedRect(16, y - 4, 18, 6.5, 1.5, 1.5, "F");
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(8.5);
      doc.text(formatTimestamp(note.timestamp_seconds), 18.5, y + 0.5);

      doc.setTextColor(15, 23, 42);
      doc.setFontSize(10.5);
      doc.text(lines, 38, y);
      y += neededHeight + 3;
    }
  }

  const safeFile = input.lessonTitle.toLowerCase().replace(/[^a-z0-9]+/gi, "-").slice(0, 40);
  doc.save(`anotacoes-${safeFile || "aula"}.pdf`);
}

export interface CertificatePdfInput {
  studentName: string;
  seriesTitle: string;
  badgeName: string;
  completedDate: string;
}

export function exportCertificatePdf(input: CertificatePdfInput): void {
  const doc = new jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
  const w = doc.internal.pageSize.getWidth();
  const h = doc.internal.pageSize.getHeight();

  // Deep ocean background
  doc.setFillColor(8, 26, 56);
  doc.rect(0, 0, w, h, "F");

  // Outer & inner luminous borders
  doc.setDrawColor(56, 189, 248);
  doc.setLineWidth(1.5);
  doc.rect(10, 10, w - 20, h - 20);

  doc.setDrawColor(234, 179, 8);
  doc.setLineWidth(0.6);
  doc.rect(14, 14, w - 28, h - 28);

  doc.setTextColor(125, 211, 252);
  doc.setFontSize(13);
  doc.text("ESCOLA OCEANO PROFUNDO DE DEUS", w / 2, 36, { align: "center" });

  doc.setTextColor(250, 204, 21);
  doc.setFontSize(30);
  doc.text("CERTIFICADO DE CONCLUSÃO", w / 2, 56, { align: "center" });

  doc.setTextColor(224, 242, 254);
  doc.setFontSize(13);
  doc.text("Certificamos com alegria que", w / 2, 78, { align: "center" });

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(26);
  doc.text(input.studentName || "Estudante da Palavra", w / 2, 96, { align: "center" });

  doc.setTextColor(186, 230, 253);
  doc.setFontSize(13);
  doc.text("concluiu com dedicação todas as aulas do módulo", w / 2, 114, { align: "center" });

  doc.setTextColor(56, 189, 248);
  doc.setFontSize(22);
  doc.text(input.seriesTitle, w / 2, 130, { align: "center" });

  if (input.badgeName) {
    doc.setTextColor(250, 204, 21);
    doc.setFontSize(12);
    doc.text(`Medalha conquistada: ${input.badgeName}`, w / 2, 144, { align: "center" });
  }

  doc.setTextColor(148, 163, 184);
  doc.setFontSize(11);
  doc.text(`Emitido em ${input.completedDate}`, w / 2, 172, { align: "center" });
  doc.text("Escola Oceano Profundo de Deus • Estudo Bíblico", w / 2, 182, { align: "center" });

  const safeFile = input.seriesTitle.toLowerCase().replace(/[^a-z0-9]+/gi, "-").slice(0, 40);
  doc.save(`certificado-${safeFile || "modulo"}.pdf`);
}