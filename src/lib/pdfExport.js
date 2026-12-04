import { isPdfPage, renderPdfUrlPage } from './pdfRenderer';

function sanitizeFileName(raw) {
  return String(raw || 'paper')
    .replace(/[^a-z0-9._-]+/gi, '_')
    .replace(/^_+|_+$/g, '') || 'paper';
}

function dataUrlToUint8Array(dataUrl) {
  const b64 = String(dataUrl || '').split(',')[1] || '';
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function packJpegsToPdfBlob(jpegPages = []) {
  const encoder = new TextEncoder();
  const chunks = [];
  let offset = 0;
  const offsets = [0];

  const pushStr = (str) => {
    const bytes = encoder.encode(str);
    chunks.push(bytes);
    offset += bytes.length;
  };
  const pushBytes = (bytes) => {
    chunks.push(bytes);
    offset += bytes.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const pageCount = jpegPages.length;
  const kidsRefs = [];
  for (let i = 0; i < pageCount; i += 1) {
    kidsRefs.push(`${3 + i * 3} 0 R`);
  }

  // Object 1: Catalog
  offsets[1] = offset;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Object 2: Pages
  offsets[2] = offset;
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [${kidsRefs.join(' ')}] /Count ${pageCount} >>\nendobj\n`);

  for (let i = 0; i < pageCount; i += 1) {
    const pg = jpegPages[i];
    const imgBytes = dataUrlToUint8Array(pg.dataUrl);
    const pxW = Math.max(1, Math.round(pg.width || 1240));
    const pxH = Math.max(1, Math.round(pg.height || 1754));
    // Scale page points cleanly so A4 width is ~595pt
    const ptW = 595.28;
    const ptH = Number(((pxH / pxW) * ptW).toFixed(2));

    const pageObjNum = 3 + i * 3;
    const contentObjNum = pageObjNum + 1;
    const imgObjNum = pageObjNum + 2;

    offsets[pageObjNum] = offset;
    pushStr(
      `${pageObjNum} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${ptW} ${ptH}] /Resources << /XObject << /Im0 ${imgObjNum} 0 R >> >> /Contents ${contentObjNum} 0 R >>\nendobj\n`
    );

    const streamCmd = `q\n${ptW} 0 0 ${ptH} 0 0 cm\n/Im0 Do\nQ\n`;
    offsets[contentObjNum] = offset;
    pushStr(
      `${contentObjNum} 0 obj\n<< /Length ${streamCmd.length} >>\nstream\n${streamCmd}endstream\nendobj\n`
    );

    offsets[imgObjNum] = offset;
    pushStr(
      `${imgObjNum} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pxW} /Height ${pxH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`
    );
    pushBytes(imgBytes);
    pushStr('\nendstream\nendobj\n');
  }

  const xrefOffset = offset;
  const totalObjs = 3 + pageCount * 3;
  pushStr(`xref\n0 ${totalObjs}\n0000000000 65535 f \n`);
  for (let idx = 1; idx < totalObjs; idx += 1) {
    pushStr(`${String(offsets[idx] || 0).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`);

  return new Blob(chunks, { type: 'application/pdf' });
}

function triggerBlobDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function loadImageElement(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (!String(src).startsWith('blob:') && !String(src).startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function drawTick(ctx, startX, startY, u, strokeColor, lineWidth) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.lineTo(startX + 9 * u, startY + 10 * u);
  ctx.lineTo(startX + 29 * u, startY - 10 * u);
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = lineWidth + 3.5 * u;
  ctx.stroke();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

function drawCross(ctx, startX, startY, u, strokeColor, lineWidth) {
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const size = 19 * u;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(startX, startY);
    ctx.lineTo(startX + size, startY + size);
    ctx.moveTo(startX + size, startY);
    ctx.lineTo(startX, startY + size);
  };
  path();
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = lineWidth + 3.5 * u;
  ctx.stroke();
  path();
  ctx.strokeStyle = strokeColor;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

export async function exportMarkedScriptPdf({
  pages = [],
  questions = [],
  totalPages = 1,
  headerLabel = 'SnapMark_Marked_Script'
}) {
  const count = Math.max(1, Number(totalPages) || pages.length || 1);
  const singlePdf =
    pages.length === 1 && isPdfPage(pages[0]) && pages[0]?.previewUrl ? pages[0] : null;
  const jpegPages = [];

  for (let pIdx = 0; pIdx < count; pIdx += 1) {
    const pg = pages[pIdx];
    let imgEl = null;

    try {
      if (pg?.isImage && pg?.previewUrl) {
        imgEl = await loadImageElement(pg.previewUrl);
      } else if (singlePdf?.previewUrl || (isPdfPage(pg) && pg?.previewUrl)) {
        const rendered = await renderPdfUrlPage(
          singlePdf?.previewUrl || pg.previewUrl,
          singlePdf ? pIdx + 1 : 1
        );
        if (rendered?.imageUrl) {
          imgEl = await loadImageElement(rendered.imageUrl);
        }
      }
    } catch {
      imgEl = null;
    }

    const W = imgEl?.naturalWidth > 0 ? imgEl.naturalWidth : 1240;
    const H = imgEl?.naturalHeight > 0 ? imgEl.naturalHeight : 1754;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    if (imgEl) {
      ctx.drawImage(imgEl, 0, 0, W, H);
    }

    // Draw ONLY correct/incorrect ticks/crosses & marks overlay (no bounding boxes or extra text)
    const u = Math.max(0.5, W / 600);
    const markFontSize = Math.round(30 * u);
    const contFontSize = Math.round(20 * u);
    const qMarkFontSize = Math.round(34 * u);
    const inkStrokeW = Math.max(2.5, 4 * u);
    const padX = 10 * u;
    const padY = 8 * u;
    const ink = '#e5484d';

    const pageOverlays = [];
    questions.forEach((q) => {
      if ((q.page || 0) === pIdx && Array.isArray(q.box)) {
        pageOverlays.push({ q, box: q.box, isCont: false });
      }
      (q.extraBoxes || []).forEach((eb) => {
        if ((eb?.page || 0) === pIdx && Array.isArray(eb.box)) {
          pageOverlays.push({ q, box: eb.box, isCont: true });
        }
      });
    });

    for (const { q, box, isCont } of pageOverlays) {
      const x = box[0] * W;
      const y = box[1] * H;
      const w = box[2] * W;
      const h = box[3] * H;

      if (q.needs_review) {
        ctx.save();
        ctx.font = `800 ${qMarkFontSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
        ctx.textAlign = 'right';
        ctx.textBaseline = 'alphabetic';
        const tx = x + w - padX;
        const ty = y + Math.min(h - padY, qMarkFontSize + 2 * u);
        ctx.lineWidth = Math.max(4, 6 * u);
        ctx.strokeStyle = 'rgba(255,255,255,0.92)';
        ctx.strokeText('?', tx, ty);
        ctx.fillStyle = '#f59e0b';
        ctx.fillText('?', tx, ty);
        ctx.restore();
        continue;
      }

      const markStr = isCont ? `↳ ${q.aw}/${q.av} (cont.)` : `${q.aw}/${q.av}`;
      const fSize = isCont ? contFontSize : markFontSize;

      ctx.save();
      ctx.font = `800 ${fSize}px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif`;
      const estMarkW = ctx.measureText(markStr).width;
      const markX = x + w - padX;
      const markY = y + h - padY;

      ctx.textAlign = 'right';
      ctx.textBaseline = 'alphabetic';
      ctx.lineWidth = Math.max(4, 6 * u);
      ctx.strokeStyle = 'rgba(255,255,255,0.94)';
      ctx.strokeText(markStr, markX, markY);
      ctx.fillStyle = ink;
      ctx.fillText(markStr, markX, markY);
      ctx.restore();

      if (!isCont) {
        const iconW = q.aw === q.av ? 29 * u : 19 * u;
        const compactRow = h < 96 * u;
        const iconX = compactRow
          ? Math.max(x + padX, markX - estMarkW - 14 * u - iconW)
          : Math.max(x + padX, x + w - padX - iconW - 4 * u);
        const iconY = compactRow
          ? Math.max(y + padY + 6 * u, markY - fSize * 0.48)
          : y + Math.min(h * 0.34, 18 * u);

        if (q.aw === q.av) {
          drawTick(ctx, iconX, iconY, u, ink, inkStrokeW);
        } else {
          drawCross(ctx, iconX, iconY - (compactRow ? 9 * u : 4 * u), u, ink, inkStrokeW);
        }
      }
    }

    jpegPages.push({
      dataUrl: canvas.toDataURL('image/jpeg', 0.9),
      width: W,
      height: H
    });
  }

  const blob = packJpegsToPdfBlob(jpegPages);
  triggerBlobDownload(blob, `SnapMark_Marked_${sanitizeFileName(headerLabel)}.pdf`);
}

function wrapTextLines(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  if (words.length === 0) return ['—'];
  const lines = [];
  let line = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${line} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      line = candidate;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

function drawSnapMarkWatermark(ctx, W, H) {
  ctx.save();
  ctx.fillStyle = 'rgba(56, 199, 72, 0.085)';
  ctx.font = '800 184px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.translate(W / 2, H / 2);
  ctx.rotate(-Math.PI / 6);
  ctx.fillText('SnapMark', 0, 0);
  ctx.restore();
}

export async function exportQuestionReportPdf({ activeResult, summary }) {
  const W = 1240;
  const H = 1754;
  const margin = 72;
  const cardWidth = W - margin * 2;
  const contentWidth = cardWidth - 44;
  const questions = activeResult?.questions || [];

  const createFreshPage = () => {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, W, H);
    drawSnapMarkWatermark(ctx, W, H);
    return { canvas, ctx };
  };

  const pageObjs = [];
  let cur = createFreshPage();
  let cursorY = 74;

  // Report Header
  const ctx0 = cur.ctx;
  ctx0.fillStyle = '#259632';
  ctx0.font = '800 18px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx0.fillText('SNAPMARK QUESTION REPORT', margin, cursorY);
  cursorY += 36;

  ctx0.fillStyle = '#141916';
  ctx0.font = '800 32px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx0.fillText(activeResult?.titleLabel || activeResult?.headerLabel || 'Graded Paper', margin, cursorY);
  cursorY += 32;

  ctx0.fillStyle = '#5a655e';
  ctx0.font = '600 20px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  ctx0.fillText(
    `${activeResult?.candidateLabel || 'CANDIDATE: STUDENT'}  •  Score: ${summary.awarded}/${summary.available} (${summary.percent}%)  •  Grade: ${summary.grade}`,
    margin,
    cursorY
  );
  cursorY += 22;

  ctx0.strokeStyle = '#d8e0db';
  ctx0.lineWidth = 2;
  ctx0.beginPath();
  ctx0.moveTo(margin, cursorY);
  ctx0.lineTo(W - margin, cursorY);
  ctx0.stroke();
  cursorY += 30;

  for (const q of questions) {
    const hasMistake = !q.needs_review && q.aw < q.av;
    const isFlagged = Boolean(q.needs_review);
    const measureCtx = cur.ctx;

    measureCtx.font = '600 19px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const ansLines = wrapTextLines(measureCtx, `Your answer: ${q.ans || '—'}`, contentWidth);
    const correctLines = wrapTextLines(measureCtx, `Correct: ${q.correct || '—'}`, contentWidth);
    const whyLines = wrapTextLines(measureCtx, q.why || '', contentWidth);

    const cardHeight =
      58 + (ansLines.length + correctLines.length + whyLines.length) * 26 + 44;

    if (cursorY + cardHeight > H - margin) {
      pageObjs.push(cur);
      cur = createFreshPage();
      cursorY = margin;
    }

    const ctx = cur.ctx;
    const fillBg = isFlagged
      ? 'rgba(245, 158, 11, 0.11)'
      : hasMistake
        ? 'rgba(229, 72, 77, 0.09)'
        : 'rgba(56, 199, 72, 0.06)';
    const borderCol = isFlagged ? '#f59e0b' : hasMistake ? '#e5484d' : '#c8d6cd';
    const accentBar = isFlagged ? '#f59e0b' : hasMistake ? '#e5484d' : '#259632';

    ctx.fillStyle = fillBg;
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(margin, cursorY, cardWidth, cardHeight, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = accentBar;
    ctx.fillRect(margin, cursorY + 8, 6, cardHeight - 16);

    const textX = margin + 22;
    let y = cursorY + 34;

    ctx.fillStyle = '#141916';
    ctx.font = '800 22px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    const titleStr = `Q${q.label || q.n}: ${q.title || ''}`;
    ctx.fillText(titleStr.slice(0, 72), textX, y);

    ctx.textAlign = 'right';
    ctx.fillStyle = isFlagged ? '#b45309' : hasMistake ? '#e5484d' : '#259632';
    ctx.fillText(
      `${q.aw === q.av ? '✓' : '✗'} ${q.aw}/${q.av}${isFlagged ? '?' : ''}`,
      margin + cardWidth - 20,
      y
    );
    ctx.textAlign = 'left';

    y += 32;
    ctx.fillStyle = '#2d3530';
    ctx.font = '600 19px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    for (const line of [...ansLines, ...correctLines, ...whyLines]) {
      ctx.fillText(line, textX, y);
      y += 26;
    }

    y += 6;
    ctx.fillStyle = '#5a655e';
    ctx.font = '700 17px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
    ctx.fillText(`Topic: ${q.topic || 'General'}`, textX, y);

    cursorY += cardHeight + 18;
  }

  pageObjs.push(cur);

  const jpegPages = pageObjs.map((p) => ({
    dataUrl: p.canvas.toDataURL('image/jpeg', 0.9),
    width: W,
    height: H
  }));

  const blob = packJpegsToPdfBlob(jpegPages);
  triggerBlobDownload(
    blob,
    `SnapMark_Report_${sanitizeFileName(activeResult?.headerLabel || 'Report')}.pdf`
  );
}
