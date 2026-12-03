export const MAX_EXAM_PAGES = 30;

/**
 * Starts a live camera stream preferring the rear document camera on mobile.
 * Falls back to default camera if facingMode constraint is unsupported.
 */
export async function startCameraStream(facingMode = 'environment') {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('Camera access is not supported in this browser.');
  }

  try {
    return await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: facingMode },
        width: { ideal: 1920 },
        height: { ideal: 1080 }
      },
      audio: false
    });
  } catch (err) {
    if (err?.name === 'OverconstrainedError') {
      return await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: false
      });
    }
    throw err;
  }
}

export function stopCameraStream(stream) {
  if (!stream) return;
  stream.getTracks().forEach((track) => {
    try {
      track.stop();
    } catch {
      // Ignore track stop errors during cleanup.
    }
  });
}

/**
 * Applies grayscale conversion and histogram-based auto-contrast cleanup
 * to improve handwritten ink legibility against paper backgrounds.
 */
export function applyDocumentCleanup(imageData, { grayscale = true, autoContrast = true } = {}) {
  const data = imageData.data;
  const totalPixels = data.length / 4;
  if (!totalPixels || (!grayscale && !autoContrast)) {
    return imageData;
  }

  let low = 0;
  let high = 255;

  if (autoContrast) {
    const histogram = new Uint32Array(256);
    for (let i = 0; i < data.length; i += 4) {
      const lum = Math.round(0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2]);
      histogram[lum] += 1;
    }

    const lowTarget = totalPixels * 0.02;
    const highTarget = totalPixels * 0.98;
    let cumulative = 0;

    for (let v = 0; v < 256; v += 1) {
      cumulative += histogram[v];
      if (cumulative >= lowTarget) {
        low = v;
        break;
      }
    }

    cumulative = 0;
    for (let v = 0; v < 256; v += 1) {
      cumulative += histogram[v];
      if (cumulative >= highTarget) {
        high = v;
        break;
      }
    }

    // Lift paper white-point slightly while keeping dark ink crisp.
    high = Math.max(low + 20, Math.round(high * 0.96));
  }

  const span = Math.max(1, high - low);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    if (grayscale) {
      let lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      if (autoContrast) {
        lum = ((lum - low) / span) * 255;
      }
      const clamped = Math.max(0, Math.min(255, Math.round(lum)));
      data[i] = clamped;
      data[i + 1] = clamped;
      data[i + 2] = clamped;
    } else if (autoContrast) {
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const targetLum = Math.max(0, Math.min(255, ((lum - low) / span) * 255));
      const scale = lum > 1 ? targetLum / lum : 1;
      data[i] = Math.max(0, Math.min(255, Math.round(r * scale)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round(g * scale)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round(b * scale)));
    }
  }

  return imageData;
}

/**
 * Captures the current video frame, applies cleanup filters, and returns a
 * queued exam page object ready for multi-page grouping.
 */
export async function captureCleanedPage(
  videoEl,
  { grayscale = true, autoContrast = true, pageNumber = 1 } = {}
) {
  if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) {
    throw new Error('Camera feed is not ready yet.');
  }

  const maxDim = 1600;
  const ratio = Math.min(1, maxDim / Math.max(videoEl.videoWidth, videoEl.videoHeight));
  const width = Math.max(1, Math.round(videoEl.videoWidth * ratio));
  const height = Math.max(1, Math.round(videoEl.videoHeight * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(videoEl, 0, 0, width, height);

  if (grayscale || autoContrast) {
    const imgData = ctx.getImageData(0, 0, width, height);
    applyDocumentCleanup(imgData, { grayscale, autoContrast });
    ctx.putImageData(imgData, 0, 0);
  }

  const blob = await new Promise((resolve) => {
    canvas.toBlob((result) => resolve(result), 'image/jpeg', 0.88);
  });

  if (!blob) {
    throw new Error('Failed to encode captured page.');
  }

  const fileName = `SnapMark_Page_${String(pageNumber).padStart(2, '0')}.jpg`;
  const file = new File([blob], fileName, { type: 'image/jpeg' });
  const previewUrl = URL.createObjectURL(blob);

  return {
    id: `pg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    file,
    name: fileName,
    mimeType: 'image/jpeg',
    previewUrl,
    isImage: true,
    source: 'webcam',
    enhanced: { grayscale, autoContrast }
  };
}

export function buildQueuedPageFromFile(file, source = 'upload') {
  const isImage = Boolean(file?.type?.startsWith('image/'));
  const isPdf = file?.type === 'application/pdf' || /\.pdf$/i.test(file?.name || '');
  const mimeType = file?.type || (isPdf ? 'application/pdf' : 'application/octet-stream');
  const previewUrl =
    (isImage || isPdf) && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function'
      ? URL.createObjectURL(file)
      : null;

  return {
    id: `pg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    file,
    name: file.name,
    mimeType,
    previewUrl,
    isImage,
    source
  };
}

export function revokePagePreview(page) {
  if (page?.previewUrl && typeof page.previewUrl === 'string' && page.previewUrl.startsWith('blob:')) {
    try {
      URL.revokeObjectURL(page.previewUrl);
    } catch {
      // Ignore revoke errors.
    }
  }
}


/**
 * Compresses large phone/camera images client-side before upload so multi-page
 * submissions stay fast and within serverless body limits.
 */
export async function compressImageFile(file, { maxDim = 1600, quality = 0.82 } = {}) {
  if (!file || !file.type?.startsWith('image/') || file.size <= 450 * 1024) {
    return file;
  }
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return file;
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode image for compression.'));
      el.src = objectUrl;
    });

    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;
    if (!width || !height) return file;

    const ratio = Math.min(1, maxDim / Math.max(width, height));
    const targetW = Math.max(1, Math.round(width * ratio));
    const targetH = Math.max(1, Math.round(height * ratio));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const blob = await new Promise((resolve) => {
      canvas.toBlob((res) => resolve(res), 'image/jpeg', quality);
    });

    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, '');
    return new File([blob], `${baseName}.jpg`, { type: 'image/jpeg' });
  } catch {
    return file;
  } finally {
    try {
      URL.revokeObjectURL(objectUrl);
    } catch {
      // Ignore revoke errors.
    }
  }
}
