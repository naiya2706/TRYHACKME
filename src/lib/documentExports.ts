import type { BriefRecord } from '../hooks/useBriefStore';
import { toMarkdown } from './exporters';

function exportFilename(title: string, extension: 'pdf' | 'docx'): string {
  const slug =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'project-brief';
  return `${slug}.${extension}`;
}

export async function exportBriefPdf(brief: BriefRecord): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const document = new jsPDF({ unit: 'pt', format: 'a4' });
  const margin = 48;
  const pageWidth = document.internal.pageSize.getWidth();
  const pageHeight = document.internal.pageSize.getHeight();
  let y = 48;

  const write = (text: string, size = 10, bold = false) => {
    document.setFont('helvetica', bold ? 'bold' : 'normal');
    document.setFontSize(size);
    const lines = document.splitTextToSize(text, pageWidth - margin * 2) as string[];
    for (const line of lines) {
      if (y > pageHeight - 48) {
        document.addPage();
        y = 48;
      }
      document.text(line, margin, y);
      y += size * 1.35;
    }
  };

  write(brief.title || 'Project Brief', 18, true);
  y += 8;
  write(`Completeness: ${brief.completeness}%`, 12, true);
  y += 8;

  for (const line of toMarkdown(brief).split('\n')) {
    const heading = /^## (.+)$/.exec(line);
    if (heading) {
      y += 10;
      write(heading[1], 13, true);
    } else if (line.trim()) {
      write(line.replace(/^[-*] /, '• '), 10);
    }
  }

  document.save(exportFilename(brief.title, 'pdf'));
}

export async function exportBriefDocx(brief: BriefRecord): Promise<void> {
  const {
    Document,
    HeadingLevel,
    Packer,
    Paragraph,
    TextRun,
  } = await import('docx');
  const markdownLines = toMarkdown(brief).split('\n');
  const children = [
    new Paragraph({
      text: brief.title || 'Project Brief',
      heading: HeadingLevel.TITLE,
    }),
    new Paragraph({
      children: [
        new TextRun({
          text: `Completeness: ${brief.completeness}%`,
          bold: true,
        }),
      ],
    }),
  ];

  for (const line of markdownLines) {
    if (/^# /.test(line)) continue;
    const heading = /^## (.+)$/.exec(line);
    if (heading) {
      children.push(
        new Paragraph({
          text: heading[1],
          heading: HeadingLevel.HEADING_1,
        })
      );
    } else if (line.trim()) {
      children.push(
        new Paragraph({
          children: [new TextRun(line.replace(/^[-*] /, '• '))],
        })
      );
    }
  }

  const doc = new Document({
    creator: 'BriefReady',
    title: brief.title,
    sections: [{ properties: {}, children }],
  });
  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = exportFilename(brief.title, 'docx');
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
