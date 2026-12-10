/**
 * One-off: copies images from the old disk uploads folder to Cloudflare R2, then points
 * the database at the new URLs. Safe to re-run: objects already in R2 are skipped and the
 * URL rewrite only touches rows that still use the old prefix.
 *
 *   npm run storage:migrate-uploads -- --dry-run     (server, compiled)
 *   npm run storage:migrate-uploads
 *
 * Env (from .env): DATABASE_URL, R2_*, plus
 *   UPLOADS_DIR         old folder, e.g. /var/www/ghumo-northeast/api/shared/uploads
 *   OLD_UPLOADS_URL     old public prefix, default https://api.ghumone.com/uploads
 */
import 'dotenv/config';
import {
  HeadObjectCommand,
  NotFound,
  PutObjectCommand,
} from '@aws-sdk/client-s3';
import { readdir, readFile } from 'node:fs/promises';
import { extname, join, relative, sep } from 'node:path';
import { Pool } from 'pg';
import {
  createR2Client,
  IMMUTABLE_CACHE,
  joinUrl,
} from '../../modules/storage/storage.service.js';

const TYPES: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
};

function env(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`${name} is not set`);
  return v;
}

async function* walk(dir: string): AsyncGenerator<string> {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (entry.isFile()) yield full;
  }
}

async function main() {
  const dryRun = process.argv.includes('--dry-run');
  const uploadsDir = env('UPLOADS_DIR');
  const bucket = env('R2_BUCKET');
  const oldPrefix = joinUrl(
    process.env.OLD_UPLOADS_URL || 'https://api.ghumone.com/uploads',
    '',
  );
  const newPrefix = joinUrl(env('R2_PUBLIC_BASE_URL'), 'uploads/');
  const s3 = createR2Client({
    endpoint: env('R2_ENDPOINT'),
    accessKeyId: env('R2_ACCESS_KEY_ID'),
    secretAccessKey: env('R2_SECRET_ACCESS_KEY'),
  });

  let copied = 0;
  let skipped = 0;
  for await (const file of walk(uploadsDir)) {
    const type = TYPES[extname(file).toLowerCase()];
    if (!type) continue;
    const key = `uploads/${relative(uploadsDir, file).split(sep).join('/')}`;
    try {
      await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
      skipped++;
      continue;
    } catch (err) {
      if (!(err instanceof NotFound)) throw err;
    }
    console.log(`${dryRun ? '[dry-run] ' : ''}upload ${key}`);
    if (!dryRun) {
      await s3.send(
        new PutObjectCommand({
          Bucket: bucket,
          Key: key,
          Body: await readFile(file),
          ContentType: type,
          CacheControl: IMMUTABLE_CACHE,
        }),
      );
    }
    copied++;
  }
  console.log(`• Files: ${copied} to upload, ${skipped} already in R2`);

  const pool = new Pool({ connectionString: env('DATABASE_URL') });
  try {
    const like = `${oldPrefix}%`;
    const targets = [
      { table: 'destinations', column: 'image_url' },
      { table: 'trip_images', column: 'url' },
    ];
    for (const { table, column } of targets) {
      const sql = dryRun
        ? `SELECT count(*)::int AS n FROM ${table} WHERE ${column} LIKE $1`
        : `UPDATE ${table} SET ${column} = $2 || substr(${column}, length($3) + 1) WHERE ${column} LIKE $1`;
      const params = dryRun ? [like] : [like, newPrefix, oldPrefix];
      const res = await pool.query<{ n: number }>(sql, params);
      const n = dryRun ? res.rows[0].n : res.rowCount;
      console.log(
        `• ${table}.${column}: ${n} row(s) ${dryRun ? 'would be ' : ''}rewritten`,
      );
    }
  } finally {
    await pool.end();
  }
  console.log(dryRun ? 'Dry run only — nothing changed.' : 'Done.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
