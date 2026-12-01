'use strict';

/**
 * One-time WhatsApp hand-off for testimonial PDFs.
 *
 * WhatsApp links (`wa.me`) can only prefill text, so the certificate travels as
 * a short link:
 *
 *   POST /api/testimonials          upload the PDF, get a token
 *   GET  /api/testimonials/:token   a small page with a Download button
 *   GET  /api/testimonials/:token/file  the PDF itself, deleted as it is served
 *
 * Nothing is kept around: the row is removed when the file is downloaded, and a
 * hard TTL removes it 48 hours after upload whether or not the link was ever
 * opened. An unopened link therefore cannot outlive the window.
 */

const express = require('express');
const crypto = require('node:crypto');
const router = express.Router();
const { sql } = require('../db');

/** Hard ceiling: a row never survives longer than this after upload. */
const TTL_HOURS = 48;
/** Keep in step with the 10 MB JSON body limit in app.js (base64 adds ~33%). */
const MAX_PDF_BYTES = 7 * 1024 * 1024;
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{20,64}$/;
const DATA_URL_PREFIX = /^data:application\/pdf;(?:name=[^;]*;)?base64,/i;

const escapeHtml = (value) =>
  String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** Deletes every row whose window has passed. Cheap enough to run per request. */
async function sweepExpired() {
  await sql`DELETE FROM testimonial_shares WHERE expires_at <= now()`;
}

// A simple per-address upload cap: the endpoint is public by design (a student
// has no account), and each upload stores a few hundred kilobytes.
const UPLOADS_PER_HOUR = 12;
const uploads = new Map(); // ip -> { count, resetAt }

function allowUpload(req) {
  const now = Date.now();
  for (const [key, entry] of uploads) {
    if (entry.resetAt <= now) uploads.delete(key);
  }
  const key = (req.ip || req.socket?.remoteAddress || 'unknown').trim();
  const entry = uploads.get(key);
  if (!entry || entry.resetAt <= now) {
    uploads.set(key, { count: 1, resetAt: now + 60 * 60 * 1000 });
    return { allowed: true };
  }
  if (entry.count >= UPLOADS_PER_HOUR) {
    return { allowed: false, retryAfterSeconds: Math.ceil((entry.resetAt - now) / 1000) };
  }
  entry.count += 1;
  return { allowed: true };
}

function page(title, message, extra = '') {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex,nofollow" />
<title>${escapeHtml(title)}</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body {
    margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
    padding: 24px; background: #f3f6f4;
    font: 16px/1.55 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; color: #22303a;
  }
  .card {
    width: 100%; max-width: 430px; background: #fff; border: 1px solid #e2e9e4;
    border-radius: 16px; padding: 26px 22px; box-shadow: 0 10px 30px rgba(4, 58, 43, 0.08);
    text-align: center;
  }
  .crest { width: 56px; height: 56px; object-fit: contain; margin: 0 auto 10px; display: block; }
  h1 { font-size: 17px; margin: 0 0 6px; color: #043a2b; }
  p { margin: 0 0 14px; color: #5b6873; font-size: 14px; }
  .name { font-size: 13px; color: #22303a; word-break: break-all; margin-bottom: 16px; }
  a.btn {
    display: inline-block; padding: 12px 22px; border-radius: 10px; background: #047857;
    color: #fff; font-weight: 600; text-decoration: none; font-size: 15px;
  }
  a.btn:hover { background: #036347; }
  .note { margin: 16px 0 0; font-size: 12px; color: #8a949c; }
</style>
</head>
<body>
  <main class="card">
    <img class="crest" src="/logo.png" alt="" />
    <h1>${escapeHtml(title)}</h1>
    ${message}
    ${extra}
  </main>
</body>
</html>`;
}

// POST /api/testimonials — store the PDF, return its one-time path.
router.post('/', async (req, res) => {
  try {
    const limit = allowUpload(req);
    if (!limit.allowed) {
      res.set('Retry-After', String(limit.retryAfterSeconds));
      return res.status(429).json({ error: 'Too many certificate uploads from this connection. Please try again later.' });
    }

    const raw = typeof req.body?.pdf === 'string' ? req.body.pdf.trim() : '';
    if (!raw) return res.status(400).json({ error: 'The PDF file is required' });

    const base64 = raw.replace(DATA_URL_PREFIX, '').replace(/\s/g, '');
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(base64)) {
      return res.status(400).json({ error: 'The PDF file is not valid base64 data' });
    }
    // Length is checked before decoding so a huge upload is rejected early.
    const bytes = Math.floor((base64.length * 3) / 4);
    if (bytes > MAX_PDF_BYTES) {
      return res.status(413).json({ error: 'The PDF is too large to share (max 7 MB)' });
    }

    const fileName = String(req.body?.fileName || 'testimonial.pdf').trim().slice(0, 160) || 'testimonial.pdf';
    const token = crypto.randomBytes(24).toString('base64url');
    const expiresAt = new Date(Date.now() + TTL_HOURS * 60 * 60 * 1000).toISOString();

    // The hard TTL is enforced on the way in as well as on the way out: any
    // expired row is dropped before a new one is added.
    await sweepExpired();
    await sql`
      INSERT INTO testimonial_shares (token, file_name, pdf_base64, expires_at)
      VALUES (${token}, ${fileName}, ${base64}, ${expiresAt})
    `;

    res.set('Cache-Control', 'no-store');
    res.json({ token, path: `/api/testimonials/${token}`, expiresAt });
  } catch (err) {
    console.error('[testimonials] upload failed:', err);
    res.status(500).json({ error: 'Could not prepare the certificate link. Please try again.' });
  }
});

// GET /api/testimonials/:token — the page holding the Download button.
router.get('/:token', async (req, res) => {
  const { token } = req.params;
  res.set('Cache-Control', 'no-store');
  res.type('html');

  if (!TOKEN_PATTERN.test(token)) {
    return res.status(404).send(page('Link not found', '<p>This certificate link is not valid.</p>'));
  }

  try {
    await sweepExpired();
    const rows = await sql`
      SELECT file_name, expires_at FROM testimonial_shares
      WHERE token = ${token} AND expires_at > now()
    `;
    const row = rows[0];
    if (!row) {
      return res.status(410).send(
        page(
          'Link expired',
          `<p>This certificate link is no longer available. ${TTL_HOURS} hours after it was created it is deleted automatically, and it can also be used only once.</p>`
        )
      );
    }

    const expiry = new Date(row.expires_at).toLocaleString('en-GB', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Dhaka',
    });

    return res.send(
      page(
        'Student testimonial',
        `<p>Your certificate is ready to open.</p>
         <p class="name">${escapeHtml(row.file_name)}</p>`,
        `<a class="btn" href="/api/testimonials/${encodeURIComponent(token)}/file">Open the PDF</a>
         <p class="note">This link works once and is deleted after the download. Unopened, it expires on ${escapeHtml(expiry)} (Dhaka time).</p>`
      )
    );
  } catch (err) {
    console.error('[testimonials] link lookup failed:', err);
    return res.status(500).send(page('Something went wrong', '<p>Please try again in a moment.</p>'));
  }
});

// GET /api/testimonials/:token/file — serve the bytes and remove the row.
router.get('/:token/file', async (req, res) => {
  const { token } = req.params;
  res.set('Cache-Control', 'no-store');

  if (!TOKEN_PATTERN.test(token)) {
    return res.status(404).type('html').send(page('Link not found', '<p>This certificate link is not valid.</p>'));
  }

  try {
    // One statement does the single-use check and the deletion, so two requests
    // racing for the same link cannot both receive the file.
    const rows = await sql`
      DELETE FROM testimonial_shares
      WHERE token = ${token} AND expires_at > now()
      RETURNING file_name, pdf_base64
    `;
    const row = rows[0];
    if (!row) {
      return res.status(410).type('html').send(
        page(
          'Link expired',
          '<p>This certificate link has already been used or has expired. Ask the student to send a fresh one.</p>'
        )
      );
    }

    const buffer = Buffer.from(row.pdf_base64, 'base64');
    res.set('Content-Type', 'application/pdf');
    res.set('Content-Length', String(buffer.length));
    res.set('Content-Disposition', `inline; filename="testimonial.pdf"`);
    return res.send(buffer);
  } catch (err) {
    console.error('[testimonials] download failed:', err);
    return res.status(500).type('html').send(page('Something went wrong', '<p>Please try again in a moment.</p>'));
  }
});

// Any other expired row is swept by the routes above; expose the policy so the
// client can tell the student what to expect.
router.get('/', (req, res) => {
  res.json({ ttlHours: TTL_HOURS });
});

module.exports = router;
