// Notice attachments (one image or PDF per notice, stored as a data URL).
// Run: node migrations/add-notice-attachments.mjs
import pg from 'pg';
const { Client } = pg;

import { connectionString } from './connection.mjs';

const migrationSQL = `
ALTER TABLE notices ADD COLUMN IF NOT EXISTS attachment_url text;
ALTER TABLE notices ADD COLUMN IF NOT EXISTS attachment_name text;
ALTER TABLE notices ADD COLUMN IF NOT EXISTS attachment_type text;
`;

async function run() {
  const client = new Client({ connectionString });
  try {
    await client.connect();
    await client.query(migrationSQL);
    console.log('notices attachment columns ready');
  } catch (e) {
    console.error('Migration error:', e);
    process.exit(1);
  } finally {
    await client.end();
  }
}
run();
