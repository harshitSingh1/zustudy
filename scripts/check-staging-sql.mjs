import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const directory = 'supabase/migrations';
const files = readdirSync(directory).filter(name =>
  /^202611210000(?:0[1-9]|[12][0-9])_.*\.sql$/.test(name)
);
let failed = false;
for (const file of files) {
  const contents = readFileSync(join(directory, file), 'utf8');
  const errors = [];
  // Detect an unmatched single-dollar delimiter before any remote push.
  if (/\b(?:AS|DO)\s+\$(?!\$)/i.test(contents)) {
    errors.push('found single-dollar function body delimiter (expected $$)');
  }
  const dollarTokens = contents.match(/\$\$/g) ?? [];
  if (dollarTokens.length % 2 !== 0) {
    errors.push('unbalanced $$ quote delimiter');
  }
  if (!/^\s*BEGIN\s*;/mi.test(contents) || !/^\s*COMMIT\s*;/mi.test(contents)) {
    errors.push('missing transaction BEGIN/COMMIT');
  }
  if (errors.length) {
    failed = true;
    console.error(file + ': ' + errors.join('; '));
  } else {
    console.log('PASS ' + file);
  }
}
if (!files.length) {
  console.error('No repair migrations found');
  process.exit(1);
}
if (failed) process.exit(1);
console.log('Validated ' + files.length + ' staging repair migration wrappers');
