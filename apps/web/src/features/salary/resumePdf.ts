/** Extracts text from a PDF in the browser. Lines are rebuilt from pdf.js end-of-line markers so section headings survive. */
export async function extractPdfText(file: File): Promise<{ text: string; pages: number }> {
  const [pdfjs, worker] = await Promise.all([import('pdfjs-dist'), import('pdfjs-dist/build/pdf.worker.min.mjs?url')]);
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default;
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) });
  const doc = await task.promise;
  const out: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    let line = '';
    for (const item of content.items) {
      if (!('str' in item)) continue;
      line += item.str;
      if (item.hasEOL) {
        out.push(line);
        line = '';
      } else if (item.str && !line.endsWith(' ')) line += ' ';
    }
    if (line.trim()) out.push(line);
  }
  const pages = doc.numPages;
  await task.destroy();
  return { text: out.map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n'), pages };
}
