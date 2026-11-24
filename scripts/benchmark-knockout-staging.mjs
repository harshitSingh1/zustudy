// Staging-only concurrent read-only generation benchmark using an isolated pg installation.
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';
import { randomUUID } from 'node:crypto';

const project = 'imbswjnmzfvdpspaxsnb';
const host = process.env.ZUSTUDY_BENCH_HOST;
const password = process.env.ZUSTUDY_BENCH_PASSWORD;
const dependencyDir = process.env.ZUSTUDY_BENCH_DEPS;
if (!host || !/^[a-z0-9.-]+\.pooler\.supabase\.com$/.test(host) || !password || !dependencyDir) {
  throw new Error('Staging session pooler hostname, password and isolated dependency directory required.');
}
const { Client } = createRequire(join(dependencyDir, 'package.json'))('pg');
const options = {
  host, port: 5432, database: 'postgres', user: 'postgres.' + project, password,
  ssl: { rejectUnauthorized: true },
  connectionTimeoutMillis: 10000, statement_timeout: 10000, query_timeout: 12000,
  application_name: 'zustudy-staging-generator-benchmark'
};
const sql = `
WITH sample AS MATERIALIZED (
 SELECT public._knockout_v3_build_seeded_set($1,$2,ARRAY[]::text[]) AS questions
)
SELECT jsonb_array_length(questions)=15
 AND (SELECT count(DISTINCT q->>'template') FROM jsonb_array_elements(questions) q)=15
 AND (SELECT count(*) FROM jsonb_array_elements(questions) q WHERE q->>'subject'='SM')=5
 AND (SELECT count(*) FROM jsonb_array_elements(questions) q WHERE q->>'subject'='QA')=6
 AND (SELECT count(*) FROM jsonb_array_elements(questions) q WHERE q->>'subject'='VR')=4 AS valid
FROM sample`;
const makeClient = () => {
  const client = new Client(options);
  client.on('error', e => { console.error('Connection error:', e.code || e.message); });
  return client;
};
async function phase(count) {
  const clients = Array.from({length: count}, makeClient);
  const latencies = [];
  let failed = 0, stop = false;
  try {
    const setup = await Promise.allSettled(clients.map(async c => {
      await c.connect();
      await c.query('SET SESSION CHARACTERISTICS AS TRANSACTION READ ONLY');
      const { rows } = await c.query("SELECT current_setting('default_transaction_read_only')='on' AS readonly, EXISTS (SELECT 1 FROM supabase_migrations.schema_migrations WHERE version='20261124000015') AND to_regprocedure('public._knockout_v3_build_seeded_set(text,integer,text[])') IS NOT NULL AS installed");
      if (!rows[0]?.readonly || !rows[0]?.installed) throw new Error('Read-only or migration guard failed');
    }));
    const bad = setup.find(r => r.status === 'rejected');
    if (bad) throw bad.reason;
    const start = performance.now(), deadline = start + 15000;
    await Promise.all(clients.map(async c => {
      while (!stop && performance.now() < deadline) {
        const t = performance.now();
        try {
          const { rows } = await c.query(sql, ['load:' + randomUUID(), Math.floor(Math.random()*2301)]);
          if (rows[0]?.valid !== true) throw new Error('Invalid match blueprint');
          latencies.push(performance.now()-t);
        } catch(e) {
          failed++; stop = true;
          console.error('Benchmark query failed:', e.code || e.message);
        }
      }
    }));
    const elapsed = (performance.now()-start)/1000;
    const sorted = latencies.sort((a,b) => a-b);
    const percentile = p => sorted.length ? Number(sorted[Math.ceil(p*sorted.length)-1].toFixed(2)) : null;
    const result = {
      concurrent_clients: count, seconds: Number(elapsed.toFixed(2)),
      successful_blueprints: sorted.length, failed_queries: failed,
      blueprints_per_second: Number((sorted.length/elapsed).toFixed(2)),
      mean_ms: sorted.length ? Number((sorted.reduce((a,b)=>a+b,0)/sorted.length).toFixed(2)) : null,
      p50_ms: percentile(.5), p95_ms: percentile(.95), max_ms: percentile(1)
    };
    console.log(JSON.stringify(result));
    if (failed || !sorted.length) throw new Error('Benchmark phase failed');
  } finally {
    await Promise.allSettled(clients.map(c=>c.end()));
  }
}
try {
  for (const count of [1,5,10]) await phase(count);
  console.log('PASS: concurrent read-only generation benchmark');
} catch(e) {
  console.error('Benchmark stopped:', e.message);
  process.exitCode = 1;
}
