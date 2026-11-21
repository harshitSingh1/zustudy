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
  // PostgreSQL supports both $ and tagged $name$ dollar-quoted bodies.
  // Check the matching delimiters independently; tagged bodies avoid
  // accidental function-body splitting in migration tooling.
  if (/\b(?:AS|DO)\s+\$(?!\$|[A-Za-z_])/i.test(contents)) {
    errors.push('found invalid single-dollar function body delimiter');
  }
  const dollarTokens = contents.match(/\$\$|\$[A-Za-z_][A-Za-z0-9_]*\$/g) ?? [];
  const tokenCounts = new Map();
  for (const token of dollarTokens) {
    tokenCounts.set(token, (tokenCounts.get(token) ?? 0) + 1);
  }
  for (const [token, count] of tokenCounts) {
    if (count % 2 !== 0) {
      errors.push('unbalanced ' + token + ' quote delimiter');
    }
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
