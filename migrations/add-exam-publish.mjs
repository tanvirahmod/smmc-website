// Result publishing for the public /hsc-result page.
//
// An exam's marks are staff-only until the principal publishes it, which flips
// is_published and stamps published_at. Run:
//   node migrations/add-exam-publish.mjs
import pg from 'pg';
const { Client } = pg;

import { connectionString } from './connection.mjs';

const migrationSQL = `
ALTER TABLE exams ADD COLUMN IF NOT EXISTS is_published boolean NOT NULL DEFAULT false;
ALTER TABLE exams ADD COLUMN IF NOT EXISTS published_at timestamptz;
`;

const client = new Client({ connectionString });

try {
  await client.connect();
  await client.query(migrationSQL);
  const { rows } = await client.query(
    `SELECT column_name, data_type, column_default FROM information_schema.columns WHERE table_name = 'exams' ORDER BY ordinal_position`
  );
  console.log('Migration applied. exams columns now:');
  for (const r of rows) console.log(` - ${r.column_name} (${r.data_type})`);
} catch (err) {
  console.error('Migration failed:', err);
  process.exitCode = 1;
} finally {
  await client.end();
}
