import { NextResponse } from 'next/server';
import {
  createInteractionWithFallback,
  extractJsonFromInteraction,
  isGeminiConfigured
} from '@/lib/gemini/client';
import { IDENTIFY_PAPER_JSON_SCHEMA, normalizeIdentifiedPaper } from '@/lib/gradingSchema';

export const runtime = 'nodejs';

const MAX_FILE_BYTES = 15 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp'
]);

export async function POST(request) {
  try {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        { ok: false, error: 'GEMINI_API_KEY is not configured on the server.' },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || typeof file.arrayBuffer !== 'function') {
      return NextResponse.json(
        { ok: false, error: 'Please attach a past paper file to identify.' },
        { status: 400 }
      );
    }

    const mimeType = file.type || (file.name?.toLowerCase().endsWith('.pdf') ? 'application/pdf' : '');
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return NextResponse.json(
        { ok: false, error: `Unsupported file type (${mimeType || 'unknown'}).` },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { ok: false, error: 'File exceeds the 15 MB limit.' },
        { status: 400 }
      );
    }

    const boardHint = String(formData.get('boardHint') || 'Edexcel IAL').trim();
    const base64Data = Buffer.from(await file.arrayBuffer()).toString('base64');

    const mediaPart =
      mimeType === 'application/pdf'
        ? { type: 'document', data: base64Data, mime_type: 'application/pdf' }
        : { type: 'image', data: base64Data, mime_type: mimeType };

    const promptText = [
      'Inspect this exam answer sheet / past paper page and identify the exam metadata.',
      `File name hint: "${file.name}". User selected board hint: "${boardHint}".`,
      'Extract:',
      '- exam_board (e.g. CIE IGCSE, Edexcel IAL, CIE IAL, Edexcel IGCSE (O-Level), CIE O-Level)',
      '- subject (e.g. Computer Science, Physics, Mathematics, Chemistry)',
      '- year (4-digit integer if visible)',
      '- term (normalize May/June -> May, Oct/Nov -> Oct, Jan/Feb -> Jan)',
      '- paper_code (exact official code e.g. 0478/21, WPH13, WMA01, WCH12)',
      '- variant (unit or paper component e.g. P2, 21, U3, P1)',
      '- candidate_name (handwritten or printed candidate name if visible, else empty string)',
      'If paper_code or subject cannot be read with reasonable confidence, set found: false.'
    ].join('\n');

    const { interaction, model } = await createInteractionWithFallback({
      input: [mediaPart, { type: 'text', text: promptText }],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: IDENTIFY_PAPER_JSON_SCHEMA
      },
      store: false
    });

    const raw = extractJsonFromInteraction(interaction);
    const metadata = normalizeIdentifiedPaper(raw, boardHint);

    return NextResponse.json({
      ok: true,
      model,
      metadata
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to identify paper.' },
      { status: 500 }
    );
  }
}
