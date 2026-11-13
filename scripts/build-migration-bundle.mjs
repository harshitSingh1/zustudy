import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const directory = resolve('supabase/migrations');
const sql = readdirSync(directory).filter((file) => file.endsWith('.sql')).sort()
  .map((file) => readFileSync(resolve(directory, file), 'utf8')).join('');
writeFileSync(resolve('docs/deployment/supabase_full_migration_bundle.sql'), sql);
