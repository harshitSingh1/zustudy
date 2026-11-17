#!/usr/bin/env node
/**
 * ZUSTUDY League Question Bank Verification & Idempotent Seeder
 * Usage:
 *   node scripts/seed-league-questions.mjs           # Verify all 100 Speed Maths + 80 League Season Qs
 *   node scripts/seed-league-questions.mjs --seed    # Also upsert into Supabase if SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY are set
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ts = require('typescript');

function loadTsModule(relPath) {
  const fullPath = path.resolve(process.cwd(), relPath);
  const src = fs.readFileSync(fullPath, 'utf-8');
  const transpiled = ts.transpileModule(src, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
      esModuleInterop: true,
    },
  });
  const mod = { exports: {} };
  const sandboxRequire = (id) => {
    if (id.startsWith('@/')) {
      return {};
    }
    return require(id);
  };
  const wrapper = new Function('exports', 'require', 'module', transpiled.outputText);
  wrapper(mod.exports, sandboxRequire, mod);
  return mod.exports;
}

async function main() {
  const koMod = loadTsModule('src/services/league/seeds/knockoutSpeedMaths100.ts');
  const seasonMod = loadTsModule('src/services/league/seeds/leagueSeasonStarterBanks.ts');

  const knockoutQuestions = koMod.buildKnockoutSpeedMaths100Seed();
  const integrity = koMod.verifySpeedMathsQuestionBankIntegrity(knockoutQuestions);
  const seasonQuestions = seasonMod.buildIndependentLeagueQuestionBanksSeed();

  const difficultyCounts = { easy: 0, medium: 0, hard: 0 };
  const categories = {};
  for (const q of knockoutQuestions) {
    difficultyCounts[q.difficulty] = (difficultyCounts[q.difficulty] || 0) + 1;
    categories[q.category] = (categories[q.category] || 0) + 1;
  }

  console.log('=== ZUSTUDY LEAGUE QUESTION BANK AUDIT ===');
  console.log(`1v1 Speed Maths Bank: ${integrity.total} questions (valid: ${integrity.valid})`);
  if (!integrity.valid) {
    console.error('Integrity errors:', integrity.errors);
    process.exit(1);
  }
  console.log('Difficulty Distribution (1v1):', difficultyCounts);
  console.log('Categories (1v1):', categories);

  const weekly = seasonQuestions.filter((q) => q.bankId === 'weekly_league');
  const biweekly = seasonQuestions.filter((q) => q.bankId === 'biweekly_league');
  console.log(`Weekly League Bank: ${weekly.length} independent MCQs`);
  console.log(`Biweekly League Bank: ${biweekly.length} independent MCQs`);

  const shouldSeedRemote = process.argv.includes('--seed');
  if (shouldSeedRemote) {
    const supabaseUrl = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
    const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !serviceKey) {
      console.log(
        'Skipping remote Supabase upsert: SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY not configured in environment.',
      );
      return;
    }

    const { createClient } = await import('@supabase/supabase-js');
    const supabase = createClient(supabaseUrl, serviceKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const allQuestions = [...knockoutQuestions, ...seasonQuestions];
    const nowIso = new Date().toISOString();

    for (const q of allQuestions) {
      const dbId = `${q.bankId}__${q.questionId}`;
      const { error: qErr } = await supabase.from('league_questions').upsert(
        {
          id: dbId,
          bank_id: q.bankId,
          external_question_id: q.questionId,
          category: q.category,
          difficulty: q.difficulty,
          correct_option: q.correctOption,
          status: q.status,
          published_at: q.publishedAt ?? nowIso,
        },
        { onConflict: 'bank_id,external_question_id' },
      );
      if (qErr) throw qErr;

      const { error: tErr } = await supabase
        .from('league_question_translations')
        .upsert(
          [
            {
              question_id: dbId,
              lang: 'en',
              statement: q.question.en,
              explanation: q.explanation.en,
            },
            {
              question_id: dbId,
              lang: 'hi',
              statement: q.question.hi,
              explanation: q.explanation.hi,
            },
          ],
          { onConflict: 'question_id,lang' },
        );
      if (tErr) throw tErr;

      const optionRows = ['A', 'B', 'C', 'D'].map((letter) => ({
        question_id: dbId,
        option_letter: letter,
        text_en: q.options[letter].en,
        text_hi: q.options[letter].hi,
      }));
      const { error: oErr } = await supabase
        .from('league_question_options')
        .upsert(optionRows, { onConflict: 'question_id,option_letter' });
      if (oErr) throw oErr;
    }

    console.log(`Successfully idempotently upserted ${allQuestions.length} bilingual league questions into Supabase.`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
