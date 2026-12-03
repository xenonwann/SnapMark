'use client';

let pdfJsPromise = null;
const pdfDocCache = new Map();
const pdfPageImageCache = new Map();

export function isPdfFile(file) {
  if (!file) return false;
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
}

export function isPdfPage(page) {
  if (!page) return false;
  return page.mimeType === 'application/pdf' || /\.pdf$/i.test(page.name || '');
}

export async function loadPdfJs() {
  if (typeof window === 'undefined') {
    throw new Error('PDF rendering is only supported in the browser.');
  }
  if (!pdfJsPromise) {
    pdfJsPromise = import('pdfjs-dist').then((mod) => {
      const pdfjs = mod?.GlobalWorkerOptions ? mod : mod?.default || mod;
      if (pdfjs?.GlobalWorkerOptions) {
        pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';
      }
      return pdfjs;
    });
  }
  return pdfJsPromise;
}

export async function renderPdfPageToCanvas(pdfDoc, pageNumber = 1, maxDim = 1400) {
  const safeNum = Math.min(pdfDoc.numPages, Math.max(1, Number(pageNumber) || 1));
  const page = await pdfDoc.getPage(safeNum);
  const baseViewport = page.getViewport({ scale: 1 });
  const maxSide = Math.max(baseViewport.width || 1, baseViewport.height || 1);
  const effectiveMaxDim = pdfDoc.numPages > 16 ? Math.min(maxDim, 1150) : maxDim;
  const scale = Math.max(0.5, Math.min(2.5, effectiveMaxDim / maxSide));
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(viewport.width));
  canvas.height = Math.max(1, Math.round(viewport.height));

  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  await page.render({ canvas, viewport }).promise;
  if (typeof page.cleanup === 'function') {
    page.cleanup();
  }
  return canvas;
}

export async function renderPdfFileToQueuedPages(file, { maxPages = 30 } = {}) {
  if (!file) return [];
  const pdfjs = await loadPdfJs();
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
  const pdfDoc = await loadingTask.promise;

  try {
    const totalToRender = Math.min(pdfDoc.numPages, Math.max(1, maxPages));
    const quality = pdfDoc.numPages > 16 ? 0.72 : 0.8;
    const baseName = (file.name || 'document').replace(/\.pdf$/i, '');
    const queued = [];

    for (let pageNum = 1; pageNum <= totalToRender; pageNum += 1) {
      const canvas = await renderPdfPageToCanvas(pdfDoc, pageNum, 1400);
      const blob = await new Promise((resolve) => {
        canvas.toBlob((res) => resolve(res), 'image/jpeg', quality);
      });
      if (!blob) {
        throw new Error(`Failed to render PDF page ${pageNum}.`);
      }

      const padded = String(pageNum).padStart(2, '0');
      const pageFileName = `${baseName}_p${padded}.jpg`;
      const pageFile = new File([blob], pageFileName, { type: 'image/jpeg' });
      const previewUrl = URL.createObjectURL(blob);

      queued.push({
        id: `pg-${Date.now()}-${pageNum}-${Math.random().toString(36).slice(2, 7)}`,
        file: pageFile,
        name: pageFileName,
        mimeType: 'image/jpeg',
        previewUrl,
        isImage: true,
        source: 'pdf'
      });
    }

    return queued;
  } finally {
    try {
      await pdfDoc.destroy();
    } catch {
      // Ignore cleanup errors.
    }
  }
}

async function getPdfDocumentFromUrl(pdfUrl) {
  if (pdfDocCache.has(pdfUrl)) {
    return pdfDocCache.get(pdfUrl);
  }

  const docPromise = (async () => {
    const pdfjs = await loadPdfJs();
    const res = await fetch(pdfUrl);
    if (!res.ok) {
      throw new Error(`Could not fetch PDF (${res.status}).`);
    }
    const buf = await res.arrayBuffer();
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buf) });
    return loadingTask.promise;
  })().catch((err) => {
    pdfDocCache.delete(pdfUrl);
    throw err;
  });

  pdfDocCache.set(pdfUrl, docPromise);
  return docPromise;
}

export async function renderPdfUrlPage(pdfUrl, pageNumber = 1, { maxDim = 1400 } = {}) {
  if (!pdfUrl) throw new Error('Missing PDF URL.');
  const pdfDoc = await getPdfDocumentFromUrl(pdfUrl);
  const clampedPage = Math.min(pdfDoc.numPages, Math.max(1, Number(pageNumber) || 1));
  const cacheKey = `${pdfUrl}::${clampedPage}`;

  if (pdfPageImageCache.has(cacheKey)) {
    return {
      imageUrl: pdfPageImageCache.get(cacheKey),
      numPages: pdfDoc.numPages
    };
  }

  const canvas = await renderPdfPageToCanvas(pdfDoc, clampedPage, maxDim);
  const imageUrl = canvas.toDataURL('image/jpeg', 0.84);
  pdfPageImageCache.set(cacheKey, imageUrl);

  return {
    imageUrl,
    numPages: pdfDoc.numPages
  };
}
