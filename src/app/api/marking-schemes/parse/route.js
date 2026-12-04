import { NextResponse } from 'next/server';
import {
  createInteractionWithFallback,
  extractJsonFromInteraction,
  isGeminiConfigured
} from '@/lib/gemini/client';
import { MARKING_SCHEME_JSON_SCHEMA, normalizeParsedScheme } from '@/lib/markingScheme';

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
    const multiFiles = formData
      .getAll('pages')
      .filter((entry) => entry && typeof entry.arrayBuffer === 'function');
    const singleFile = formData.get('file');
    const files =
      multiFiles.length > 0
        ? multiFiles.slice(0, 30)
        : singleFile && typeof singleFile.arrayBuffer === 'function'
          ? [singleFile]
          : [];

    if (files.length === 0) {
      return NextResponse.json(
        { ok: false, error: 'Please upload a marking scheme PDF or image file.' },
        { status: 400 }
      );
    }

    const mediaParts = [];
    for (const file of files) {
      const mimeType =
        file.type || (file.name?.toLowerCase().endsWith('.pdf') ? 'application/pdf' : '');
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        return NextResponse.json(
          {
            ok: false,
            error: `Unsupported file type (${mimeType || 'unknown'}). Upload PDF, PNG, JPG, or WebP.`
          },
          { status: 400 }
        );
      }

      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { ok: false, error: `File "${file.name || 'upload'}" exceeds the 15 MB limit.` },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      const base64Data = Buffer.from(arrayBuffer).toString('base64');
      mediaParts.push(
        mimeType === 'application/pdf'
          ? { type: 'document', data: base64Data, mime_type: 'application/pdf' }
          : { type: 'image', data: base64Data, mime_type: mimeType }
      );
    }

    const hints = {
      exam_board: String(formData.get('examBoard') || '').trim(),
      subject: String(formData.get('subject') || '').trim(),
      year: String(formData.get('year') || '').trim(),
      term: String(formData.get('term') || '').trim(),
      paper_code: String(formData.get('paperCode') || '').trim(),
      variant: String(formData.get('variant') || '').trim()
    };

    const promptText = [
      'You are an expert CIE / Edexcel exam marking scheme parser.',
      'Extract the complete structured marking scheme from the attached document/image(s).',
      'Rules:',
      '1. Extract EVERY question and sub-question shown across all provided pages (keep order and exact question labels like 1, 2(a)(i), 3(b)).',
      '2. For each question, extract max_marks, concise descriptive title, syllabus topic/chapter, complete model_answer, atomic marking_points (code such as M1/A1/B1, description, marks), and examiner_notes.',
      '3. Ensure total_marks equals the sum of all question max_marks.',
      hints.exam_board || hints.paper_code || hints.subject
        ? `User hints (override only if unclear in document): exam_board="${hints.exam_board}", subject="${hints.subject}", year="${hints.year}", term="${hints.term}", paper_code="${hints.paper_code}", variant="${hints.variant}".`
        : ''
    ]
      .filter(Boolean)
      .join('\n');

    const { interaction, model } = await createInteractionWithFallback({
      input: [...mediaParts, { type: 'text', text: promptText }],
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: MARKING_SCHEME_JSON_SCHEMA
      },
      store: false
    });

    const rawJson = extractJsonFromInteraction(interaction);
    const scheme = normalizeParsedScheme(rawJson, {
      ...hints,
      is_verified: false,
      source_type: 'custom_parsed'
    });

    return NextResponse.json({
      ok: true,
      model,
      fileName: files[0].name,
      pageCount: files.length,
      scheme
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to parse marking scheme.' },
      { status: 500 }
    );
  }
}
