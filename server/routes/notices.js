const express = require('express');
const router = express.Router();
const { sql } = require('../db');
const { resolveCaller } = require('../lib/security');

// Must match the slugs in src/lib/departments.ts.
const VALID_DEPARTMENT_SLUGS = [
  'honours-english',
  'honours-political-science',
  'honours-sociology',
  'degree-ba',
  'degree-bss',
];

// Attachments travel as data URLs in the notice row, exactly like teacher
// profile photos. Keep the accepted types and size cap in step with
// src/lib/noticeAttachment.ts.
const ATTACHMENT_PATTERN = /^data:(image\/(?:png|jpeg|jpg|webp|gif)|application\/pdf);base64,([A-Za-z0-9+/=\s]+)$/;
const MAX_ATTACHMENT_BYTES = 6 * 1024 * 1024;

/**
 * Reads the optional attachment from a request body.
 * Returns nulls when there is none, throws a 400-worthy message otherwise.
 */
function parseAttachment(body) {
  const url = typeof body.attachmentUrl === 'string' ? body.attachmentUrl.trim() : '';
  if (!url) return { url: null, name: null, type: null };

  const match = ATTACHMENT_PATTERN.exec(url);
  if (!match) {
    throw new Error('Attachment must be a PNG, JPG, WebP, GIF image or a PDF');
  }
  const type = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const bytes = Math.floor((match[2].replace(/\s/g, '').length * 3) / 4);
  if (bytes > MAX_ATTACHMENT_BYTES) {
    throw new Error('Attachment is too large (max 6 MB)');
  }
  const fallbackName = type === 'application/pdf' ? 'notice.pdf' : 'notice-image';
  const name = String(body.attachmentName || '').trim().slice(0, 160) || fallbackName;
  return { url, name, type };
}

// GET /api/notices - every notice by default (the main board shows department
// notices too), ?department=slug for one department, ?board=main for only the
// college-wide notices.
router.get('/', async (req, res) => {
  try {
    const { department, board } = req.query;
    let rows;
    if (department) {
      if (!VALID_DEPARTMENT_SLUGS.includes(department)) {
        return res.status(400).json({ error: 'Invalid department' });
      }
      rows = await sql`SELECT * FROM notices WHERE department = ${department} ORDER BY published_date DESC, created_at DESC`;
    } else if (board === 'main') {
      rows = await sql`SELECT * FROM notices WHERE department IS NULL ORDER BY published_date DESC, created_at DESC`;
    } else {
      rows = await sql`SELECT * FROM notices ORDER BY published_date DESC, created_at DESC`;
    }
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/notices - create notice (principal anywhere; teacher on the main
// board with can_write_notice, or in an assigned department via department_staff)
router.post('/', async (req, res) => {
  try {
    const { title, content, category, noticeClass, department } = req.body;

    if (department && !VALID_DEPARTMENT_SLUGS.includes(department)) {
      return res.status(400).json({ error: 'Invalid department' });
    }

    // The principal may publish anywhere; a teacher needs notice access on the
    // main board, or membership of the department the notice targets.
    const caller = await resolveCaller(req, sql);
    let authorLabel;
    if (caller && caller.isPrincipal) {
      authorLabel = caller.teacher.full_name || 'Principal';
    } else if (caller && caller.isTeacher) {
      const actingTeacher = caller.teacher;
      if (department) {
        const member = await sql`SELECT id FROM department_staff WHERE department_slug = ${department} AND teacher_id = ${actingTeacher.teacher_id}`;
        if (member[0]) authorLabel = actingTeacher.full_name || actingTeacher.teacher_id;
      } else if (actingTeacher.can_write_notice) {
        authorLabel = actingTeacher.full_name || actingTeacher.teacher_id;
      }
    }
    if (!authorLabel) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    if (!title || !content) {
      return res.status(400).json({ error: 'Title and content required' });
    }

    let attachment;
    try {
      attachment = parseAttachment(req.body);
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }

    const rows = await sql`
      INSERT INTO notices (title, content, category, class, author, department, attachment_url, attachment_name, attachment_type)
      VALUES (
        ${title}, ${content}, ${category || 'general'}, ${noticeClass || null}, ${authorLabel}, ${department || null},
        ${attachment.url}, ${attachment.name}, ${attachment.type}
      )
      RETURNING *
    `;
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/notices/:id - delete notice (principal anything; teacher with
// can_write_notice, or an assigned teacher for their own department's notices)
router.delete('/:id', async (req, res) => {
  try {
    // The principal may delete anything; a teacher needs notice access, or
    // membership of the department that owns the notice.
    const caller = await resolveCaller(req, sql);
    let authorized = false;
    if (caller && caller.isPrincipal) {
      authorized = true;
    } else if (caller && caller.isTeacher) {
      const actingTeacher = caller.teacher;
      if (actingTeacher.can_write_notice) {
        authorized = true;
      } else {
        const target = await sql`SELECT department FROM notices WHERE id = ${req.params.id}`;
        const dept = target[0] && target[0].department;
        if (dept) {
          const member = await sql`SELECT id FROM department_staff WHERE department_slug = ${dept} AND teacher_id = ${actingTeacher.teacher_id}`;
          if (member[0]) authorized = true;
        }
      }
    }
    if (!authorized) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    await sql`DELETE FROM notices WHERE id = ${req.params.id}`;
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
