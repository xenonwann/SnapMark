const DB_NAME = 'snapmark_local_pages_v1';
const STORE_NAME = 'submission_pages';
const DB_VERSION = 1;

function openDb() {
  if (typeof window === 'undefined' || !window.indexedDB) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME, { keyPath: 'submissionId' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function resolvePageBlob(pg) {
  if (pg?.file instanceof Blob) return pg.file;
  if (pg?.previewUrl && typeof fetch === 'function') {
    try {
      const res = await fetch(pg.previewUrl);
      if (res.ok) return await res.blob();
    } catch {
      return null;
    }
  }
  return null;
}

export async function saveLocalSubmissionPages(submissionId, queuedPages = []) {
  if (!submissionId || !Array.isArray(queuedPages) || queuedPages.length === 0) return;
  const serialized = [];
  for (const pg of queuedPages) {
    const blob = await resolvePageBlob(pg);
    serialized.push({
      id: pg.id,
      name: pg.name || 'page',
      mimeType: pg.mimeType || blob?.type || 'image/jpeg',
      isImage: Boolean(pg.isImage),
      blob: blob || null
    });
  }

  const db = await openDb();
  if (!db) return;

  await new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put({ submissionId, pages: serialized });
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadLocalSubmissionPages(submissionId) {
  if (!submissionId) return null;
  const db = await openDb();
  if (!db) return null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(submissionId);
      req.onsuccess = () => {
        db.close();
        const record = req.result;
        if (!record || !Array.isArray(record.pages)) {
          resolve(null);
          return;
        }
        const hydrated = record.pages.map((pg) => {
          const previewUrl =
            pg.blob instanceof Blob ? URL.createObjectURL(pg.blob) : null;
          return {
            id: pg.id,
            name: pg.name,
            mimeType: pg.mimeType,
            isImage: pg.isImage,
            previewUrl
          };
        });
        resolve(hydrated);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export async function deleteLocalSubmissionPages(submissionId) {
  if (!submissionId) return;
  const db = await openDb();
  if (!db) return;

  await new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(submissionId);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}
