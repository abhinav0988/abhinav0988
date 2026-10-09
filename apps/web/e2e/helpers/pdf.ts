/** Builds small, standards-conforming PDFs in memory (correct xref offsets) so fixtures need no binary files. */
function assemble(objects: string[]): Buffer {
  let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n';
  const offsets: number[] = [];
  objects.forEach((body, i) => {
    offsets.push(Buffer.byteLength(out, 'latin1'));
    out += `${i + 1} 0 obj\n${body}\nendobj\n`;
  });
  const xref = Buffer.byteLength(out, 'latin1');
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (const o of offsets) out += `${String(o).padStart(10, '0')} 00000 n \n`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return Buffer.from(out, 'latin1');
}

const esc = (s: string) => s.replace(/[\\()]/g, (c) => `\\${c}`);

/** A one-page PDF with real, extractable text — one line per entry. */
export function textPdf(lines: string[]): Buffer {
  const stream = ['BT', '/F1 10 Tf', '14 TL', '40 800 Td', ...lines.map((l) => `(${esc(l)}) Tj T*`), 'ET'].join('\n');
  return assemble([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>',
    `<< /Length ${Buffer.byteLength(stream, 'latin1')} >>\nstream\n${stream}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ]);
}

/** A valid PDF whose page only contains drawn shapes — what a scanned resume looks like to a text extractor. */
export function imageOnlyPdf(): Buffer {
  const stream = '0.8 g\n40 600 515 200 re f\n0 g\n60 700 200 20 re f';
  return assemble([
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R >>',
    `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
  ]);
}

/** Starts like a PDF but the body is garbage and the cross-reference table is missing. */
export function corruptPdf(): Buffer {
  return Buffer.concat([Buffer.from('%PDF-1.7\n1 0 obj\n<< /Type /Catal'), Buffer.from(Array.from({ length: 512 }, (_, i) => (i * 37) % 256))]);
}

export const RESUME_LINES = [
  'QA Candidate',
  'Node.js Backend Developer with 3 years of experience',
  'WORK EXPERIENCE',
  'Backend Developer, Acme Corp - Jan 2023 - Present',
  'Built REST APIs in Node.js, Express and TypeScript used in production.',
  'Optimised MongoDB queries and added indexes; wrote Jest unit tests; implemented JWT auth.',
  'PROJECTS',
  'Chat app (personal project): Socket.IO with Redis pub/sub and RabbitMQ workers.',
  'SKILLS',
  'AWS (basics), Docker (basics), PostgreSQL, Git',
  'EDUCATION',
  'B.Tech, 2022',
];
