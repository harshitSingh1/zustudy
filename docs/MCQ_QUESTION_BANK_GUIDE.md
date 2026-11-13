# ZUSTUDY MCQ question bank

> Latest batch update: 300 authored questions (250 draft, 50 pending review), zero published. EN-VOC-001 now contains 50 questions; 56 topics remain empty and 2,800 questions remain. The progress figures below describe the earlier implementation snapshot. See [the current topic-by-topic progress report](MCQ_BANK_PROGRESS.json) and `content/mcqs/manifest.json` for current counts. No live import, migration, or editorial approval has been verified.

## Current delivery status — incomplete

The approved catalogue contains **62 active parent topics**, requiring **3,100 questions**. The repository currently contains **250 individually authored English/Hindi draft MCQs**, with 50 in each of QA-ARI-001, PK-IT-001, PK-IT-002, CK-HW-001, and CK-EMG-001. The other **57 topic files contain zero questions**, not fabricated samples. **2,850 questions remain to be authored.** Do not describe this bank as complete or ready for publication.

All 250 questions are AI-authored drafts. Structural validation, heuristic duplicate checks, and selected arithmetic checks do not constitute human review. Difficulty labels require editorial calibration, and distractor plausibility and bilingual equivalence require a qualified reviewer.

| Subject | Approved topics | Required MCQs | Authored MCQs |
| --- | ---: | ---: | ---: |
| Quantitative Aptitude | 30 | 1,500 | 50 |
| Verbal Reasoning | 10 | 500 | 0 |
| English | 6 | 300 | 0 |
| General Awareness | 6 | 300 | 0 |
| Professional Knowledge — IT Officer | 2 | 100 | 100 |
| Speed Maths | 4 | 200 | 0 |
| Computer Knowledge | 4 | 200 | 100 |
| Total | 62 | 3,100 | 250 |

The authored difficulty distribution is 75 easy, 125 medium, and 50 hard: 15/25/10 in each populated topic. These are provisional editorial labels. Every authored item has English and Hindi statements, four bilingual options, one shared answer letter, and explanations in both languages.

## Source of truth and catalogue

`content/mcqs/` is the sole content source. It contains `manifest.json`, `schema.json`, and seven subject directories. Every approved topic has a separate `<topic_code>.json` file. The schema describes the complete 50-question file contract. The manifest records both expected counts and actual counts, including zero counts for unfinished files.

The application catalogue in `src/services/questionBank/starterTaxonomy.ts`, enriched by `approvedCurriculum.ts`, determines IDs, names, and codes. Only active, nonarchived parent topics in QA, VR, EN, GA, PK, SM, and CK are included. Divisibility is an optional subtopic; science and Hindi are optional subjects. Retired non-IT Professional Knowledge records remain untouched. These exclusions explain why an older 65-topic reference must not be used to invent additional topics.

**Existing documentation discrepancy:** the QA arithmetic table in `TOPIC_CATALOGUE_AND_QUESTION_UPLOAD_GUIDE.md` associates several codes with different names from the application. For example, the actual `QA-ARI-004` topic is **Fractions and Decimals**, and `QA-ARI-006` is **Ratio and Proportion**. Existing application IDs, names, and code assignments are preserved. The table below is generated from the actual catalogue; it takes precedence for this bank. No database topic IDs have been renamed.

| Subject | Topic code | Actual topic name | Stable topic ID |
| --- | --- | --- | --- |
| QA | `QA-ARI-001` | Number System | `tax_topic_math_number_system` |
| QA | `QA-ARI-002` | Simplification | `tax_topic_math_simplification` |
| QA | `QA-ARI-003` | LCM and HCF | `tax_topic_math_lcm_hcf` |
| QA | `QA-ARI-004` | Fractions and Decimals | `tax_topic_math_fractions_decimals` |
| QA | `QA-ARI-005` | Percentage | `tax_topic_math_percentage` |
| QA | `QA-ARI-006` | Ratio and Proportion | `tax_topic_math_ratio` |
| QA | `QA-ARI-007` | Average | `tax_topic_math_average` |
| QA | `QA-ARI-008` | Profit and Loss | `tax_topic_math_profit_loss` |
| QA | `QA-ARI-009` | Simple and Compound Interest | `tax_topic_math_si_ci` |
| QA | `QA-ARI-010` | Time and Work | `tax_topic_math_time_work` |
| QA | `QA-ARI-011` | Pipes and Cisterns | `tax_topic_math_pipes_cisterns` |
| QA | `QA-ARI-012` | Time, Speed and Distance | `tax_topic_math_time_speed_distance` |
| QA | `QA-ARI-013` | Boats and Streams | `tax_topic_math_boats_streams` |
| QA | `QA-ARI-014` | Mixture and Alligation | `tax_topic_math_mixture_alligation` |
| QA | `QA-ARI-015` | Partnership | `tax_topic_math_partnership` |
| QA | `QA-ARI-016` | Problems on Ages | `tax_topic_math_ages` |
| QA | `QA-ALG-001` | Algebraic Identities | `tax_topic_math_algebra` |
| QA | `QA-ALG-002` | Linear Equations | `tax_topic_math_linear_equations` |
| QA | `QA-ALG-003` | Quadratic Equations | `tax_topic_math_quadratic_equations` |
| QA | `QA-ALG-004` | Polynomials | `tax_topic_math_polynomials` |
| QA | `QA-GEO-001` | Lines and Angles | `tax_topic_math_geometry` |
| QA | `QA-GEO-002` | Triangles | `tax_topic_math_triangles` |
| QA | `QA-GEO-003` | Circles | `tax_topic_math_circles` |
| QA | `QA-GEO-004` | Quadrilaterals | `tax_topic_math_quadrilaterals` |
| QA | `QA-GEO-005` | 2D Mensuration | `tax_topic_math_mensuration` |
| QA | `QA-GEO-006` | 3D Mensuration | `tax_topic_math_mensuration_3d` |
| QA | `QA-TRI-001` | Trigonometric Ratios | `tax_topic_math_trig_ratios` |
| QA | `QA-TRI-002` | Trigonometric Identities | `tax_topic_math_trig_identities` |
| QA | `QA-TRI-003` | Heights and Distances | `tax_topic_math_heights_distances` |
| QA | `QA-DI-001` | Tables, Bar Graphs, Line Charts & Pie Charts | `tax_topic_math_di` |
| VR | `VR-VER-001` | Analogy & Classification | `tax_topic_reas_analogy` |
| VR | `VR-VER-002` | Coding-Decoding | `tax_topic_reas_coding` |
| VR | `VR-VER-003` | Number & Alphanumeric Series | `tax_topic_reas_series` |
| VR | `VR-VER-004` | Order, Ranking & Position Test | `tax_topic_reas_order_ranking` |
| VR | `VR-VER-005` | Logical Venn Diagrams & Set Relations | `tax_topic_reas_venn_diagrams` |
| VR | `VR-LOG-001` | Blood Relations & Direction Sense | `tax_topic_reas_blood_relations` |
| VR | `VR-LOG-002` | Syllogism & Statement Conclusion | `tax_topic_reas_syllogism` |
| VR | `VR-LOG-003` | Coded & Mathematical Inequalities | `tax_topic_reas_inequality` |
| VR | `VR-LOG-004` | Statement, Assumptions & Course of Action | `tax_topic_reas_critical_reasoning` |
| VR | `VR-PUZ-001` | Seating Arrangement & Puzzles | `tax_topic_reas_seating` |
| EN | `EN-GRM-001` | Grammar & Error Detection | `tax_topic_eng_grammar` |
| EN | `EN-GRM-002` | Subject-Verb Agreement Rules | `tax_topic_eng_subject_verb` |
| EN | `EN-GRM-003` | Active-Passive Voice & Direct-Indirect Speech | `tax_topic_eng_voice_narration` |
| EN | `EN-VOC-001` | Vocabulary, Idioms & One-Word Substitution | `tax_topic_eng_vocabulary` |
| EN | `EN-VOC-002` | Idioms, Phrasal Verbs & Fixed Prepositions | `tax_topic_eng_idioms_phrases` |
| EN | `EN-REA-001` | Reading Comprehension & Sentence Improvement | `tax_topic_eng_comprehension` |
| GA | `GA-POL-001` | Indian Polity & Constitution | `tax_topic_ga_polity` |
| GA | `GA-HGE-001` | Indian History & Geography | `tax_topic_ga_history_geography` |
| GA | `GA-ECO-001` | Indian Economy & Financial Awareness | `tax_topic_ga_economy` |
| GA | `GA-HIS-001` | Ancient & Medieval Indian History | `tax_topic_ga_ancient_medieval_history` |
| GA | `GA-GEO-001` | Indian Physical Geography & River Systems | `tax_topic_ga_physical_geography` |
| GA | `GA-STA-001` | Static GK, National Parks & Indian Heritage | `tax_topic_ga_static_gk` |
| PK | `PK-IT-001` | DBMS, Software Engineering & Data Structures | `tax_topic_prof_it_so` |
| PK | `PK-IT-002` | Operating Systems & Computer Networks | `tax_topic_pk_os_networks` |
| SM | `SM-CAL-001` | Approximation, Squares, Cubes & Percentage Splits | `tax_topic_speed_approx` |
| SM | `SM-CAL-002` | Fraction-to-Percentage Rapid Splits | `tax_topic_sm_percentage_fractions_speed` |
| SM | `SM-SER-001` | Missing/Wrong Number Series & Quadratic Inequality | `tax_topic_speed_series_quad` |
| SM | `SM-ROOT-001` | Squares, Cubes & Roots Speed Tricks | `tax_topic_sm_squares_cubes_tricks` |
| CK | `CK-HW-001` | Hardware, Memory & Operating Systems | `tax_topic_comp_fundamentals` |
| CK | `CK-NET-001` | Networking, Internet & Cybersecurity | `tax_topic_comp_networking` |
| CK | `CK-OFF-001` | MS Office Suite & Productivity Shortcuts | `tax_topic_comp_office_productivity` |
| CK | `CK-EMG-001` | Cloud Computing, AI & Modern Digital Tech | `tax_topic_comp_emerging_tech` |

## File and question contract

Each topic envelope has `schemaVersion: 1`, `subject_id`, `subject_name`, `topic_id`, `topic_code`, `topic_name`, `question_count`, and `questions`. Files are standard JSON and can be uploaded to the existing Admin Center JSON importer, which already accepts a versioned `questions` envelope.

Every question uses the existing flat bilingual CSV contract:

```csv
question_id,topic_code,question_type,difficulty,exam_codes,question_en,question_hi,option_a_en,option_a_hi,option_b_en,option_b_hi,option_c_en,option_c_hi,option_d_en,option_d_hi,correct_option,explanation_en,explanation_hi,status
```

JSON `exam_codes` is a nonempty array; CSV uses the existing pipe-delimited representation. No column names changed. `question_type` is always `single_correct_mcq`. Answer letters are A–D. IDs follow `<existing-topic-code>-Q001` through `-Q050`; never recycle an ID for an unrelated question or renumber published material. Use `draft` for new AI-authored questions. The application also supports `pending_review`, `approved`, and `published`.

`src/services/questionBank/mcqBank.ts` validates the common contract and adapts it to the existing `QuestionRecord`: type `single_choice`, option IDs `opt_a`–`opt_d`, existing subject/topic relationships, source attribution, and bilingual fields. Both languages share the same answer ID. Numeric notation and executable SQL may remain identical in Hindi choices. Hinglish uses English educational content.

## Authoring and validation

Edit the topic JSON directly. Cover distinct syllabus subskills and use plausible distractors. Include all reading passages within their question; reasoning must be entirely text-based. Check the English and Hindi independently for meaning, ambiguity, and answer equivalence. A reviewer must assess whether exactly one option is substantively correct; a structural validator cannot prove that for arbitrary natural-language content.

After editing:

```powershell
npm run catalogue:mcqs
npm run validate:mcqs
npm test -- --run tests/mcqBank.test.ts
```

`catalogue:mcqs` preserves authored files, creates missing catalogue files, and synchronizes the manifest and JSON Schema. `validate:mcqs` exits nonzero for any incomplete topic or mandatory defect. **It currently fails because 57 topics are empty.** Do not relax the completeness checks to obtain a green result.

Checks include real-catalogue membership, exact 50 count, 15/25/10 distribution, declared counts, strict record fields and four options, stable unique IDs, language/explanation coverage, valid answer letters, duplicate options, manifest paths, and unlisted topic files. Near-duplicate detection compares normalized token overlap in both languages and masks changed numbers. It is a screening heuristic; it can miss semantic duplicates and flag legitimate similarities. No automated pass authorizes publication.

`scripts/verify-mcq-arithmetic.ts` independently checks selected SQL-count, scheduling, FIFO, addressing, capacity, transmission-time, and cloud-cost answers and their distractors against calculations. New numerical questions need corresponding independent verification. Other answers remain subject to editorial verification.

## Subject → Topic → Practice

The existing `questionRepository` composes the local repository, existing Supabase hybrid repository, and topic bank adapter. Broad dashboard/discovery queries do not fetch the JSON bank. Selecting a topic in Practice requests only that topic through `getPublishedForPractice(taxonomy, {topicId})`. Topic IDs and codes must both match, including subject ownership. Empty topics never borrow questions from neighboring topics, and no sample questions are fabricated as fallback content.

The Vite publication plugin emits only `status: published` records at `mcq-bank/<topic_code>.json`. Draft records never enter those public assets or the initial JavaScript bundle. The current all-draft bank therefore emits no public question files. The loader requests revalidation; the service worker uses NetworkFirst caching for up to eight previously visited published topics for 24 hours. Rebuild/redeploy when publishing local-file changes. Online Supabase records use the existing published-only query and local-first cache.

The shared inline component displays one question at a time, four choices, difficulty, feedback, explanations, and navigation. It uses the existing practice store and attempt engine, immutable question snapshots, repository saves, and finalization pipeline. A saved topic workspace attempt resumes its cursor and checked answer after returning. The response is saved before feedback appears. A synchronous submission lock and checked-item guard prevent repeated clicks from counting twice. Completing the session uses the existing idempotent finalization and XP path; starting a deliberate new practice session is a separate attempt.

## Supabase import and security

**No live import or migration has been executed.** The repository has no verified deployment connection for this task. Question content is not uploaded automatically at app startup.

Apply `supabase/migrations/20261113000001_mcq_bank_admin_import.sql` through the normal authorized deployment process. It adds permanent topic-code support where needed, extends the existing status constraint to accept the application workflow, and adds question read/insert/update policies restricted to the existing `is_admin()` function. RLS remains enabled; student attempts, XP, foreign keys, and ownership policies are unchanged. The older extension SQL references columns absent from the initial schema; do not substitute it blindly for this migration.

The deployed taxonomy must already contain the real subjects/topics and permanent codes. The migration backfills codes from existing `payload.topicCode` or an already canonical `code`; it does not invent replacement IDs or insert new curricula. Missing codes or conflicting relationships stop the import and must be reconciled with the approved taxonomy first.

```powershell
npm run import:mcqs
# After the whole bank passes validation and authorized environment credentials are set:
npm run import:mcqs -- --execute
```

Without `--execute`, the command is read-only. Set `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and a current administrator `SUPABASE_ADMIN_ACCESS_TOKEN` in the shell. Never commit tokens or use a service-role key in client code. The script calls `is_admin()` and relies on database RLS. Incomplete or invalid banks are rejected before any database connection or write.

The importer resolves deployed IDs from permanent topic codes and verifies subject relationships. Stable question IDs prevent duplicate inserts. Matching unchanged drafts are skipped; changed drafts use optimistic version checks. Reviewed, published, archived, or differently related existing questions are preserved. New content always imports as draft. It reports inserted, updated, skipped, and failed counts. Neither the importer nor the migration writes attempts or progress. Concurrent publication cannot be silently demoted by a draft update.

## Review and publishing

Use the existing Admin Center importer/editor and review queue to inspect drafts. Check answer accuracy, Hindi equivalence, distractors, difficulty, concept coverage, originality, and sources. Structural validity does not set `reviewedAt` or `reviewedBy`. The new bank adapter does not fabricate reviewer names or approval dates.

For repository publication, an authorized reviewer updates the reviewed JSON records to published and redeploys the build. For Supabase publication, use an authorized administrator update through the existing database workflow with the appropriate review metadata; local Admin Studio changes alone must not be assumed to have reached Supabase. Existing repository code does not implement a new live admin publishing transport in this task. Verify remote status and the student published-only query before claiming live publication. Keep the JSON source synchronized with reviewed remote changes.

## Reference basis and review limits

Original questions were authored for this task, rather than copied from a question bank. Stable reference families checked on 13 November 2026 include:

- [PostgreSQL transaction isolation](https://www.postgresql.org/docs/current/sql-set-transaction.html) and [constraint behavior](https://www.postgresql.org/docs/17/sql-set-constraints.html): transaction and integrity concepts. Product-specific behavior must not be generalized to every DBMS.
- [RFC 1918](https://www.rfc-editor.org/info/rfc1918/) and [IPv6 RFC 8200](https://www.rfc-editor.org/info/rfc8200/): private addressing and IPv6 foundations. The address notation item should additionally be checked against IPv6 text-representation guidance during review.
- [Microsoft virtual address spaces](https://learn.microsoft.com/en-us/windows-hardware/drivers/gettingstarted/virtual-address-spaces) and [memory limits](https://learn.microsoft.com/en-us/windows/win32/memory/memory-limits-for-Windows-releases): address-space size versus physical memory and PAE caveats.
- [NIST SP 800-145](https://www.nist.gov/publications/nist-definition-cloud-computing): cloud characteristics, service models, and deployment models.
- [NIST AI 600-1](https://nvlpubs.nist.gov/nistpubs/ai/NIST.AI.600-1.pdf): generative AI confabulation, privacy, and bias risk categories.

These sources provide a development basis, not a record of manual verification of every question. No current-affairs or changing officeholder questions have been authored. Factual, linguistic, originality, and difficulty review remains outstanding for **all 250 drafts**.

## Implementation verification

- The latest bank validation reports 62 files, 250 bilingual records, 75/125/50 difficulty labels, zero exact duplicates, and zero heuristic near-duplicates. All implemented arithmetic checks pass. The command exits nonzero with 114 completeness/distribution errors for 57 empty topics.
- Focused practice/curriculum/workspace/backend/admin coverage: 64 tests passed across five files. The eight dedicated MCQ tests also pass. After adding bounded network reads, the 20 dedicated loader/backend tests passed together. These runs cover 72 distinct tests across six files; overlapping backend tests are not counted twice.
- Lint completed with zero errors and 16 warnings. TypeScript checking reports 154 repository errors; the repository does not have a clean typecheck.
- The final production build passed, including service-worker generation. Vite reports an existing large-chunk warning. No draft bank questions were emitted into public question assets or the application JavaScript.
- Broader suite attempts were interrupted after stalls and reported failures in authentication, planner, and focus flows. They do not establish a successful full-suite run. Migration-chain expectations and the consolidated deployment bundle were updated for the eighth migration and pass the focused admin checks.
- Live Supabase migration, import, publication, and browser testing were not performed. Student publication remains gated; all 250 authored records are draft.

The requested complete 3,100-question bank is **not delivered**. Required follow-up is to author the remaining 2,850 questions, calibrate/review all content, pass whole-bank validation, resolve the repository checks, and execute/verify the authorized deployment and import.
