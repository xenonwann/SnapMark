'use client';

import { useEffect, useRef, useState } from 'react';
import {
  MAX_EXAM_PAGES,
  captureCleanedPage,
  revokePagePreview,
  startCameraStream,
  stopCameraStream
} from '@/lib/webcamScanner';

export default function WebcamScannerModal({
  isOpen,
  existingCount,
  onClose,
  onAddPages,
  onShowToast
}) {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const capturedRef = useRef([]);

  const [facingMode, setFacingMode] = useState('environment');
  const [grayscale, setGrayscale] = useState(true);
  const [autoContrast, setAutoContrast] = useState(true);
  const [capturedPages, setCapturedPages] = useState([]);
  const [cameraError, setCameraError] = useState('');
  const [cameraReady, setCameraReady] = useState(false);
  const [flashing, setFlashing] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [retryNonce, setRetryNonce] = useState(0);

  useEffect(() => {
    capturedRef.current = capturedPages;
  }, [capturedPages]);

  useEffect(() => {
    if (!isOpen) return;

    let cancelled = false;
    setCameraError('');
    setCameraReady(false);

    (async () => {
      try {
        const stream = await startCameraStream(facingMode);
        if (cancelled) {
          stopCameraStream(stream);
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        if (!cancelled) {
          setCameraError(
            err?.message ||
              'Unable to access camera. Check browser permissions or upload files instead.'
          );
        }
      }
    })();

    return () => {
      cancelled = true;
      stopCameraStream(streamRef.current);
      streamRef.current = null;
    };
  }, [isOpen, facingMode, retryNonce]);

  if (!isOpen) return null;

  const totalAfterAdd = existingCount + capturedPages.length;
  const remainingSlots = Math.max(0, MAX_EXAM_PAGES - totalAfterAdd);

  const handleCloseDiscard = () => {
    capturedRef.current.forEach(revokePagePreview);
    setCapturedPages([]);
    stopCameraStream(streamRef.current);
    streamRef.current = null;
    onClose();
  };

  const handleCapture = async () => {
    if (remainingSlots <= 0) {
      onShowToast(`Maximum ${MAX_EXAM_PAGES} pages per submission reached.`);
      return;
    }
    if (!videoRef.current || !cameraReady || capturing) return;

    setCapturing(true);
    try {
      const pageNumber = existingCount + capturedPages.length + 1;
      const page = await captureCleanedPage(videoRef.current, {
        grayscale,
        autoContrast,
        pageNumber
      });
      setFlashing(true);
      setTimeout(() => setFlashing(false), 180);
      setCapturedPages((prev) => [...prev, page]);
    } catch (err) {
      onShowToast(err?.message || 'Could not capture frame.');
    } finally {
      setCapturing(false);
    }
  };

  const handleRemoveCaptured = (id) => {
    setCapturedPages((prev) => {
      const target = prev.find((p) => p.id === id);
      if (target) revokePagePreview(target);
      return prev.filter((p) => p.id !== id);
    });
  };

  const handleCommit = () => {
    if (!capturedPages.length) {
      handleCloseDiscard();
      return;
    }
    const toAdd = [...capturedPages];
    setCapturedPages([]);
    stopCameraStream(streamRef.current);
    streamRef.current = null;
    onAddPages(toAdd);
    onClose();
  };

  return (
    <div className="scanner-modal-backdrop" onClick={handleCloseDiscard}>
      <div className="scanner-modal" onClick={(e) => e.stopPropagation()}>
        <div className="scanner-modal-head">
          <div>
            <div style={{ fontWeight: 800, fontSize: '1.08rem' }}>Live Webcam Document Scanner</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
              Capture up to {MAX_EXAM_PAGES} pages ({totalAfterAdd} / {MAX_EXAM_PAGES} queued)
            </div>
          </div>
          <button type="button" className="secondary-btn qbtn" onClick={handleCloseDiscard}>
            ✕ Close
          </button>
        </div>

        <div className={`scanner-video-wrap${grayscale ? ' grayscale-preview' : ''}`}>
          {cameraError ? (
            <div className="scanner-error-box">
              <div style={{ fontSize: '1.5rem' }}>📷</div>
              <div style={{ fontWeight: 700 }}>{cameraError}</div>
              <div style={{ fontSize: '0.82rem', color: '#c4ccc7', maxWidth: 420 }}>
                Allow camera access in your browser address bar, or close this scanner and upload
                PNG/JPG/PDF files directly.
              </div>
              <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  className="primary-btn"
                  style={{ padding: '9px 16px', fontSize: '0.85rem' }}
                  onClick={() => setRetryNonce((n) => n + 1)}
                >
                  Retry Camera
                </button>
                <button type="button" className="secondary-btn qbtn" onClick={handleCloseDiscard}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                onLoadedMetadata={() => setCameraReady(true)}
              />
              <div className="scanner-frame-guide" />
              <div className={`scanner-flash${flashing ? ' active' : ''}`} />
            </>
          )}
        </div>

        <div className="scanner-controls">
          <div className="scanner-toggles">
            <button
              type="button"
              className={`pill-tab${grayscale ? ' active' : ''}`}
              onClick={() => setGrayscale((v) => !v)}
            >
              Grayscale: {grayscale ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              className={`pill-tab${autoContrast ? ' active' : ''}`}
              onClick={() => setAutoContrast((v) => !v)}
            >
              Auto-Contrast: {autoContrast ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              className="secondary-btn qbtn"
              onClick={() =>
                setFacingMode((m) => (m === 'environment' ? 'user' : 'environment'))
              }
            >
              🔄 Flip Camera
            </button>
          </div>

          <button
            type="button"
            className="primary-btn"
            style={{ padding: '10px 20px', fontSize: '0.9rem' }}
            disabled={!cameraReady || Boolean(cameraError) || remainingSlots <= 0 || capturing}
            onClick={handleCapture}
          >
            {capturing
              ? 'Capturing...'
              : remainingSlots <= 0
              ? `Limit Reached (${MAX_EXAM_PAGES}/${MAX_EXAM_PAGES})`
              : `Capture Page (${totalAfterAdd} / ${MAX_EXAM_PAGES})`}
          </button>
        </div>

        {capturedPages.length > 0 && (
          <div className="scanner-strip">
            {capturedPages.map((pg, idx) => (
              <div className="scanner-strip-item" key={pg.id}>
                <img src={pg.previewUrl} alt={pg.name} />
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary)' }}>
                  P{existingCount + idx + 1}
                </span>
                <button
                  type="button"
                  className="scanner-strip-remove"
                  onClick={() => handleRemoveCaptured(pg.id)}
                  title="Remove captured page"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button type="button" className="secondary-btn qbtn" onClick={handleCloseDiscard}>
            Cancel
          </button>
          <button
            type="button"
            className="primary-btn"
            style={{ padding: '10px 20px', fontSize: '0.9rem' }}
            disabled={capturedPages.length === 0}
            onClick={handleCommit}
          >
            Add {capturedPages.length} Page{capturedPages.length === 1 ? '' : 's'} to Submission
          </button>
        </div>
      </div>
    </div>
  );
}
