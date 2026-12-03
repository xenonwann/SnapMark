import { ANSWER_SHEETS_BUCKET } from './config';

function getFileExtension(file) {
  const name = file?.name || '';
  const fromName = name.includes('.') ? name.split('.').pop().toLowerCase() : '';
  if (fromName && /^[a-z0-9]+$/.test(fromName)) return fromName;

  if (file?.type === 'application/pdf') return 'pdf';
  if (file?.type === 'image/png') return 'png';
  if (file?.type === 'image/webp') return 'webp';
  return 'jpg';
}

export async function uploadAnswerSheetPage(
  supabase,
  { userId, submissionId, pageIndex, file }
) {
  if (!supabase) throw new Error('Supabase client is not configured.');
  const ext = getFileExtension(file);
  const pageNum = String(pageIndex + 1).padStart(2, '0');
  const storagePath = `${userId}/${submissionId}/page-${pageNum}.${ext}`;

  const { error } = await supabase.storage
    .from(ANSWER_SHEETS_BUCKET)
    .upload(storagePath, file, {
      contentType: file.type || 'application/octet-stream',
      upsert: true
    });

  if (error) throw error;
  return storagePath;
}

export async function uploadAnswerSheetBatch(
  supabase,
  { userId, submissionId, queuedPages }
) {
  const capped = (queuedPages || []).slice(0, 30);
  const uploaded = [];

  for (let i = 0; i < capped.length; i += 1) {
    const page = capped[i];
    const storagePath = await uploadAnswerSheetPage(supabase, {
      userId,
      submissionId,
      pageIndex: i,
      file: page.file
    });
    uploaded.push({
      pageIndex: i,
      storagePath,
      fileName: page.name,
      mimeType: page.mimeType || page.file?.type || 'application/octet-stream',
      source: page.source || 'upload'
    });
  }

  return uploaded;
}

export async function getSignedPageUrl(supabase, storagePath, expiresIn = 3600) {
  if (!supabase || !storagePath) return null;
  const { data, error } = await supabase.storage
    .from(ANSWER_SHEETS_BUCKET)
    .createSignedUrl(storagePath, expiresIn);

  if (error) throw error;
  return data?.signedUrl || null;
}

export async function deleteSubmissionFiles(supabase, storagePaths = []) {
  if (!supabase || !storagePaths.length) return;
  const { error } = await supabase.storage
    .from(ANSWER_SHEETS_BUCKET)
    .remove(storagePaths);
  if (error) throw error;
}
