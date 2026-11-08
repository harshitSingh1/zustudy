# ZUSTUDY — Question Bank Backend Foundation

## 1. Published-Only Access Rule
- `fetchPublishedQuestionsFromSupabase()` in `src/services/repositories/supabase/supabaseQuestionRepository.ts` queries `public.questions` with `.eq('status', 'published')` and enforces a client-side verification filter, ensuring `draft`, `in_review`, `rejected`, and `archived` questions are never exposed to practice queries.
- Supports pagination (`page`, `pageSize`), deterministic ordering (`updated_at DESC, id ASC`), and delta sync (`updatedSince`).

## 2. Safe Local Cache Merging
- `mergeRemotePublishedQuestions()` merges remote published questions into the local cache without ever overwriting locally authored `draft` or `in_review` questions created in Admin Studio.
