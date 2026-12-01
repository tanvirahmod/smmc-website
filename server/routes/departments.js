const express = require('express');
const router = express.Router();
const { sql } = require('../db');
const { requirePrincipal } = require('../lib/security');

// Must match the slugs in src/lib/departments.ts.
const VALID_DEPARTMENTS = [
  'honours-english',
  'honours-political-science',
  'honours-sociology',
  'degree-ba',
  'degree-bss',
];

// Principal authentication comes from ../lib/security so it understands
// session tokens as well as legacy body credentials.

// GET /api/departments/staff - list assignments (?department=slug, ?teacherId=)
router.get('/staff', async (req, res) => {
  try {
    const { department, teacherId } = req.query;
    let rows;
    if (department && teacherId) {
      rows = await sql`SELECT * FROM department_staff WHERE department_slug = ${department} AND teacher_id = ${teacherId} ORDER BY role ASC`;
    } else if (department) {
      rows = await sql`SELECT * FROM department_staff WHERE department_slug = ${department} ORDER BY role ASC`;
    } else if (teacherId) {
      rows = await sql`SELECT * FROM department_staff WHERE teacher_id = ${teacherId} ORDER BY department_slug ASC`;
    } else {
      rows = await sql`SELECT * FROM department_staff ORDER BY department_slug ASC, role ASC`;
    }
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/departments/staff - assign head/member (principal only)
router.post('/staff', async (req, res) => {
  try {
    const { principalId, principalPassword, teacherId, departmentSlug, role } = req.body;
    if (!(await requirePrincipal(req, sql))) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!VALID_DEPARTMENTS.includes(departmentSlug)) {
      return res.status(400).json({ error: 'Invalid department' });
    }
    if (role !== 'head' && role !== 'member') {
      return res.status(400).json({ error: 'Role must be head or member' });
    }
    const teacherRows = await sql`SELECT * FROM teachers WHERE teacher_id = ${teacherId}`;
    if (!teacherRows[0]) return res.status(404).json({ error: 'Teacher not found' });

    const rows = await sql`
      INSERT INTO department_staff (department_slug, teacher_id, role)
      VALUES (${departmentSlug}, ${teacherId}, ${role})
      ON CONFLICT (department_slug, teacher_id)
      DO UPDATE SET role = ${role}
      RETURNING *
    `;
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PUT /api/departments/staff - replace one department's assignments (principal only).
// The dashboard used to delete every row and re-insert them one request at a
// time, so a failure halfway left the department empty. This replaces the whole
// set in one transaction: the department keeps its old staff if anything fails.
router.put('/staff', async (req, res) => {
  try {
    if (!(await requirePrincipal(req, sql))) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    const { departmentSlug, headTeacherId, memberTeacherIds } = req.body || {};
    if (!VALID_DEPARTMENTS.includes(departmentSlug)) {
      return res.status(400).json({ error: 'Invalid department' });
    }

    const head = String(headTeacherId || '').trim();
    const members = Array.isArray(memberTeacherIds)
      ? memberTeacherIds.map((id) => String(id || '').trim()).filter(Boolean)
      : [];

    // One head at most; nobody is stored twice; the head can't also be a member.
    const wanted = [];
    if (head) wanted.push({ teacher_id: head, role: 'head' });
    for (const id of members) {
      if (id !== head && !wanted.some((w) => w.teacher_id === id)) {
        wanted.push({ teacher_id: id, role: 'member' });
      }
    }

    // Refuse unknown teachers before the existing assignments are touched.
    const ids = wanted.map((w) => w.teacher_id);
    if (ids.length > 0) {
      const found = await sql`SELECT teacher_id FROM teachers WHERE teacher_id = ANY(${ids}::text[])`;
      const foundIds = new Set(found.map((r) => r.teacher_id));
      const missing = ids.filter((id) => !foundIds.has(id));
      if (missing.length > 0) {
        return res.status(404).json({ error: `Teacher not found: ${missing.join(', ')}` });
      }
    }

    const roles = wanted.map((w) => w.role);
    const [, , saved] = await sql.transaction((txn) => [
      // Drop the assignments that are no longer wanted (keeps created_at on the rest).
      txn`
        DELETE FROM department_staff
        WHERE department_slug = ${departmentSlug}
          AND NOT (teacher_id = ANY(${ids}::text[]))
      `,
      txn`
        INSERT INTO department_staff (department_slug, teacher_id, role)
        SELECT ${departmentSlug}, w.teacher_id, w.role
        FROM unnest(${ids}::text[], ${roles}::text[]) AS w(teacher_id, role)
        ON CONFLICT (department_slug, teacher_id)
        DO UPDATE SET role = EXCLUDED.role
      `,
      txn`SELECT * FROM department_staff WHERE department_slug = ${departmentSlug} ORDER BY role ASC`,
    ]);
    res.json(saved);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// DELETE /api/departments/staff - remove assignment (principal only)
router.delete('/staff', async (req, res) => {
  try {
    const { teacherId, departmentSlug } = req.body || {};
    if (!(await requirePrincipal(req, sql))) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    if (!VALID_DEPARTMENTS.includes(departmentSlug)) {
      return res.status(400).json({ error: 'Invalid department' });
    }
    await sql`DELETE FROM department_staff WHERE department_slug = ${departmentSlug} AND teacher_id = ${teacherId}`;
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
