"use client";

/**
 * Dependency-free binary PDF 1.4 generator for written CareNest clinical documents
 * (prescriptions and consultation notes). Escapes all text literals safely without
 * rendering untrusted HTML.
 */

function escapePdfText(value: string): string {
  // Normalize non-ASCII characters to safe ASCII equivalents for Helvetica Type1 encoding
  const ascii = value.replace(/[^\x20-\x7E]/g, " ");
  return ascii
    .replace(/\\/g, "\\\\")
    .replace(/\(/g, "\\(")
    .replace(/\)/g, "\\)");
}

function wrapTextLines(text: string, maxCharsPerLine: number): string[] {
  const rawParagraphs = text.replace(/\r\n/g, "\n").split("\n");
  const lines: string[] = [];

  for (const paragraph of rawParagraphs) {
    const trimmed = paragraph.trimEnd();
    if (!trimmed) {
      lines.push("");
      continue;
    }

    const words = trimmed.split(/\s+/);
    let current = "";
    for (const word of words) {
      if (!current) {
        current = word;
      } else if (current.length + 1 + word.length <= maxCharsPerLine) {
        current = `${current} ${word}`;
      } else {
        lines.push(current);
        current = word;
      }
      while (current.length > maxCharsPerLine) {
        lines.push(current.slice(0, maxCharsPerLine));
        current = current.slice(maxCharsPerLine);
      }
    }
    if (current) {
      lines.push(current);
    }
  }

  return lines;
}

export interface ClinicalPdfOptions {
  title: string;
  subtitle: string;
  doctorName: string;
  patientName: string;
  appointmentDate: string;
  appointmentTime: string;
  bodyText: string;
  footerNote?: string;
  filename: string;
}

export function buildClinicalPdfBlob(options: ClinicalPdfOptions): Blob {
  const pageWidth = 595; // A4 width in pt
  const pageHeight = 842; // A4 height in pt
  const marginLeft = 50;
  const startY = 785;
  const lineHeight = 16;
  const maxLinesPerPage = 42;

  const headerLines: Array<{ text: string; bold?: boolean }> = [
    { text: "CARENEST TELEHEALTH PLATFORM", bold: true },
    { text: options.title.toUpperCase(), bold: true },
    { text: options.subtitle },
    { text: "--------------------------------------------------------------------------------" },
    { text: `Doctor: ${options.doctorName}` },
    { text: `Patient: ${options.patientName}` },
    { text: `Consultation: ${options.appointmentDate} (${options.appointmentTime})` },
    { text: "--------------------------------------------------------------------------------" },
    { text: "" },
  ];

  const wrappedBody = wrapTextLines(options.bodyText, 78).map((line) => ({
    text: line,
    bold: false,
  }));

  const footerLines: Array<{ text: string; bold?: boolean }> = options.footerNote
    ? [
        { text: "" },
        { text: "--------------------------------------------------------------------------------" },
        { text: options.footerNote },
      ]
    : [];

  const allLines = [...headerLines, ...wrappedBody, ...footerLines];
  const pages: Array<Array<{ text: string; bold?: boolean }>> = [];

  for (let i = 0; i < allLines.length; i += maxLinesPerPage) {
    pages.push(allLines.slice(i, i + maxLinesPerPage));
  }
  if (pages.length === 0) {
    pages.push([{ text: options.title, bold: true }]);
  }

  // Object IDs:
  // 1 = Catalog, 2 = Pages, 3 = Regular Font, 4 = Bold Font
  // Then each page i has: pageObjId = 5 + i*2, contentObjId = 6 + i*2
  const objects: string[] = [];
  const pageObjIds: number[] = [];

  objects.push("1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n");
  objects.push(""); // placeholder for object 2 (/Pages)
  objects.push(
    "3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n",
  );
  objects.push(
    "4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>\nendobj\n",
  );

  for (let pageIdx = 0; pageIdx < pages.length; pageIdx++) {
    const pageObjId = 5 + pageIdx * 2;
    const contentObjId = pageObjId + 1;
    pageObjIds.push(pageObjId);

    const streamCommands: string[] = ["BT"];
    let y = startY;
    for (const line of pages[pageIdx]) {
      const font = line.bold ? "/F2 11 Tf" : "/F1 10.5 Tf";
      streamCommands.push(
        `${font} 1 0 0 1 ${marginLeft} ${y} Tm (${escapePdfText(line.text)}) Tj`,
      );
      y -= lineHeight;
    }
    streamCommands.push("ET");
    const stream = streamCommands.join("\n");

    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth} ${pageHeight}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`,
    );
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}\nendstream\nendobj\n`,
    );
  }

  objects[1] = `2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pageObjIds.length} >>\nendobj\n`;

  let pdf = "%PDF-1.4\n";
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(pdf.length);
    pdf += obj;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += "0000000000 65535 f \n";
  for (let i = 1; i < offsets.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`;

  return new Blob([pdf], { type: "application/pdf" });
}

export function downloadClinicalPdf(options: ClinicalPdfOptions): void {
  const blob = buildClinicalPdfBlob(options);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = options.filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
