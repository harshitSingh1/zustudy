import { readdirSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const migrationDirectory = 'supabase/migrations';
const bundlePath = 'docs/deployment/supabase_full_migration_bundle.sql';
const migrationFiles = readdirSync(migrationDirectory)
  .filter((file) => /^\d{14}_.+\.sql$/.test(file))
  .sort();
if (migrationFiles.length === 0) {
  throw new Error('No SQL migration files found; refusing to modify bundle.');
}

const generated = migrationFiles
  .map((file) => readFileSync(join(migrationDirectory, file), 'utf8'))
  .join('');
const current = (() => {
  try { return readFileSync(bundlePath, 'utf8'); }
  catch (err) { if (err?.code === 'ENOENT') return null; throw err; }
})();
const checkOnly = process.argv.includes('--check');
if (checkOnly) {
  if (current !== generated) {
    console.error('FAIL: Consolidated SQL bundle is out of sync with ' + migrationFiles.length + ' migrations.');
    process.exitCode = 1;
  } else {
    console.log('PASS: Consolidated SQL bundle matches all ' + migrationFiles.length + ' migrations.');
  }
} else {
  mkdirSync(dirname(bundlePath), { recursive: true });
  writeFileSync(bundlePath, generated, 'utf8');
  console.log('Generated SQL bundle from ' + migrationFiles.length + ' migrations.');
  console.log('This script did not execute SQL or connect to any database.');
}
