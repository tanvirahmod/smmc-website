// One-time download links for testimonial PDFs.
//
// A row is created when a student sends their certificate to the college office
// on WhatsApp, downloaded once (and deleted at that moment), and swept after
// TESTIMONIAL_SHARE_TTL_HOURS regardless, so nothing lingers if it is never
// opened. Run: node migrations/add-testimonial-shares.mjs
import pg from 'pg';
const { Client } = pg;

import { connectionString } from './connection.mjs';

const migrationSQL = `
CREATE TABLE IF NOT EXISTS testimonial_shares (
  token text PRIMARY KEY,
  file_name text NOT NULL,
  pdf_base64 text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
);

CREATE INDEX IF NOT EXISTS testimonial_shares_expires_idx
  ON testimonial_shares (expires_at);
`;

async function run() {
  const client = new Client({ connectionString });
  try {
    await client.connect();
    await client.query(migrationSQL);
    console.log('testimonial_shares table ready');
  } catch (e) {
    console.error('Migration error:', e);
    process.exit(1);
  } finally {
    await client.end();
  }
}
run();
