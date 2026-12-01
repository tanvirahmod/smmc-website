/**
 * Uploads a finished testimonial PDF so it can travel over WhatsApp.
 *
 * `wa.me` links cannot attach files, so the certificate is posted to the API,
 * which answers with a one-time path. The row behind that path is deleted when
 * the file is downloaded and, regardless, 48 hours after the upload — an
 * unopened link does not linger.
 */
import { buildTestimonialPDF, testimonialFileName, type TestimonialData } from './testimonial';

const API_BASE = import.meta.env.VITE_API_BASE || '/api';

export type TestimonialShare = {
  /** Absolute clickable link to the one-time download page. */
  url: string;
  expiresAt: string;
};

/** Base64 for a PDF of a few hundred kilobytes, without blowing the call stack. */
function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  const chunk = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)));
  }
  return btoa(binary);
}

export async function shareTestimonialPDF(data: TestimonialData): Promise<TestimonialShare> {
  const doc = await buildTestimonialPDF(data);
  const payload = toBase64(doc.output('arraybuffer') as ArrayBuffer);

  const response = await fetch(`${API_BASE}/testimonials`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileName: testimonialFileName(data), pdf: payload }),
  });

  const body = (await response.json().catch(() => null)) as
    | { path?: string; expiresAt?: string; error?: string }
    | null;

  if (!response.ok || !body?.path) {
    throw new Error(body?.error || 'Could not prepare the certificate link.');
  }

  return {
    url: new URL(body.path, window.location.origin).toString(),
    expiresAt: body.expiresAt || '',
  };
}
