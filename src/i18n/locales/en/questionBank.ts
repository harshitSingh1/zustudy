export const enQuestionBank = {
  'nav.questionBank': 'Question Bank Studio',
  'routeMeta.questionBank.description':
    'Manage competitive exam questions, taxonomy, bulk imports, and review workflows.',
  'routeMeta.questionEditor.description':
    'Create, edit, validate, and publish competitive exam questions.',
  'routeMeta.questionImport.description':
    'Bulk import and export CSV and JSON question datasets with validation and duplicate detection.',
  'routeMeta.questionReview.description':
    'Review, approve, reject, and publish submitted questions.',
  'routeMeta.questionTaxonomy.description':
    'Organize global subjects, hierarchical topics, subtopics, and competitive exam categories.',

  'questionBank.studio.title': 'Question Bank Admin Studio',
  'questionBank.studio.subtitle':
    'Central content pipeline and question repository for ZUSTUDY competitive exam preparation.',
  'questionBank.studio.localPrototypeNotice':
    'Local Admin Prototype Workspace: Content changes are persisted locally on this device. Role-based server authorization will be enforced in the backend phase.',

  // Sub-navigation
  'questionBank.tabs.overview': 'Overview & Analytics',
  'questionBank.tabs.browser': 'Question Browser',
  'questionBank.tabs.create': 'Add Question',
  'questionBank.tabs.import': 'Bulk Import / Export',
  'questionBank.tabs.review': 'Review Queue',
  'questionBank.tabs.taxonomy': 'Taxonomy Manager',

  // Stats
  'questionBank.stats.total': 'Total Questions',
  'questionBank.stats.published': 'Published',
  'questionBank.stats.draft': 'Drafts',
  'questionBank.stats.pendingReview': 'Awaiting Review',
  'questionBank.stats.approved': 'Approved',
  'questionBank.stats.rejected': 'Rejected',
  'questionBank.stats.archived': 'Archived',
  'questionBank.stats.sampleCount': 'Sample Questions',

  // Quick Actions & Sample Seeding
  'questionBank.actions.addQuestion': 'Add Question',
  'questionBank.actions.bulkImport': 'Bulk Import',
  'questionBank.actions.reviewQueue': 'Review Queue',
  'questionBank.actions.manageTaxonomy': 'Manage Taxonomy',
  'questionBank.actions.browseQuestions': 'Browse Question Bank',
  'questionBank.actions.loadSampleBank': 'Load Sample Question Bank (24 Questions)',
  'questionBank.actions.publishSampleBank': 'Approve & Publish Sample Questions',
  'questionBank.sample.bannerTitle': 'Original ZUSTUDY Sample Question Bank',
  'questionBank.sample.bannerDescription':
    'Load 24 original illustrative competitive exam questions across Mathematics, Reasoning, English, General Awareness, Computer Awareness, Science, and Hindi.',
  'questionBank.sample.seededFeedback':
    'Loaded {added} sample questions ({skipped} already present).',

  // Breakdown sections
  'questionBank.breakdown.bySubject': 'Questions by Subject',
  'questionBank.breakdown.byExam': 'Questions by Competitive Exam',
  'questionBank.breakdown.byDifficulty': 'Difficulty Distribution',
  'questionBank.breakdown.recentImports': 'Recent Import Batches',
  'questionBank.breakdown.recentlyEdited': 'Recently Updated Questions',
  'questionBank.breakdown.noImportsYet': 'No bulk imports have been executed yet.',
  'questionBank.breakdown.noQuestionsYet':
    'The question bank is currently empty. Add a question, run a bulk import, or load the sample question bank to get started.',

  // Question Types
  'questionBank.type.single_choice': 'Single Choice (MCQ)',
  'questionBank.type.multiple_select': 'Multiple Select (MSQ)',
  'questionBank.type.true_false': 'True / False',
  'questionBank.type.numerical': 'Numerical Value',
  'questionBank.type.fill_blank': 'Fill in the Blank',
  'questionBank.type.short_answer': 'Short Answer (Descriptive)',

  // Difficulty
  'questionBank.difficulty.easy': 'Easy',
  'questionBank.difficulty.medium': 'Medium',
  'questionBank.difficulty.hard': 'Hard',

  // Status
  'questionBank.status.draft': 'Draft',
  'questionBank.status.pending_review': 'Pending Review',
  'questionBank.status.approved': 'Approved',
  'questionBank.status.published': 'Published',
  'questionBank.status.rejected': 'Rejected',
  'questionBank.status.archived': 'Archived',

  // Browser & Filters
  'questionBank.browser.searchPlaceholder':
    'Search by question statement, explanation, tag, or question ID...',
  'questionBank.browser.filterSubject': 'All Subjects',
  'questionBank.browser.filterTopic': 'All Topics',
  'questionBank.browser.filterExam': 'All Exams',
  'questionBank.browser.filterDifficulty': 'All Difficulties',
  'questionBank.browser.filterType': 'All Question Types',
  'questionBank.browser.filterLanguage': 'All Languages',
  'questionBank.browser.filterStatus': 'All Statuses',
  'questionBank.browser.includeArchived': 'Show Archived',
  'questionBank.browser.sortByUpdated': 'Recently Updated',
  'questionBank.browser.sortByCreated': 'Recently Created',
  'questionBank.browser.sortByDifficulty': 'Difficulty',
  'questionBank.browser.sortByMarks': 'Marks',
  'questionBank.browser.resetFilters': 'Reset Filters',
  'questionBank.browser.selectedCount': '{count} selected',
  'questionBank.browser.bulkSubmitReview': 'Submit Selected for Review',
  'questionBank.browser.bulkApprove': 'Approve Selected',
  'questionBank.browser.bulkPublish': 'Publish Selected',
  'questionBank.browser.bulkArchive': 'Archive Selected',
  'questionBank.browser.edit': 'Edit',
  'questionBank.browser.duplicate': 'Duplicate',
  'questionBank.browser.archive': 'Archive',
  'questionBank.browser.restoreDraft': 'Move to Draft',
  'questionBank.browser.deleteConfirm':
    'Are you sure you want to permanently delete this question? Archiving is recommended to preserve historical attempt references.',

  // Question Editor
  'questionBank.editor.createTitle': 'Create New Question',
  'questionBank.editor.editTitle': 'Edit Question',
  'questionBank.editor.sectionContent': '1. Question Content & Formatting',
  'questionBank.editor.sectionOptions': '2. Answer Options',
  'questionBank.editor.sectionAnswer': '3. Correct Answer Configuration',
  'questionBank.editor.sectionExplanation': '4. Explanation & Step-by-Step Solution',
  'questionBank.editor.sectionTaxonomy': '5. Subject & Topic Classification',
  'questionBank.editor.sectionExam': '6. Competitive Exam Metadata',
  'questionBank.editor.sectionScoring': '7. Marks, Difficulty & Solving Time',
  'questionBank.editor.sectionSource': '8. Source, Provenance & Licensing',
  'questionBank.editor.sectionWorkflow': '9. Review & Publishing Workflow',
  'questionBank.editor.livePreview': 'Live Question Preview',
  'questionBank.editor.statementLabel': 'Question Statement',
  'questionBank.editor.statementPlaceholder':
    'Enter the complete question statement...',
  'questionBank.editor.latexLabel': 'Mathematical / LaTeX Expression (Optional)',
  'questionBank.editor.languageLabel': 'Question Language',
  'questionBank.editor.typeLabel': 'Question Type',
  'questionBank.editor.addOption': 'Add Option',
  'questionBank.editor.removeOption': 'Remove Option',
  'questionBank.editor.explanationLabel': 'Detailed Explanation',
  'questionBank.editor.solutionStepsLabel': 'Additional Solution Steps (Optional)',
  'questionBank.editor.subjectLabel': 'Subject',
  'questionBank.editor.topicLabel': 'Topic',
  'questionBank.editor.subtopicLabel': 'Subtopic (Optional)',
  'questionBank.editor.examsLabel': 'Target Competitive Exams',
  'questionBank.editor.examNameLabel': 'Specific Exam Name / Shift (Optional)',
  'questionBank.editor.examYearLabel': 'Exam Year (Optional)',
  'questionBank.editor.difficultyLabel': 'Difficulty Level',
  'questionBank.editor.marksLabel': 'Positive Marks',
  'questionBank.editor.negativeMarksLabel': 'Negative Marks',
  'questionBank.editor.estimatedSecondsLabel': 'Estimated Time (Seconds)',
  'questionBank.editor.tagsLabel': 'Tags (comma-separated)',
  'questionBank.editor.sourceNameLabel': 'Content Source / Attribution',
  'questionBank.editor.licenseTypeLabel': 'Usage License',
  'questionBank.editor.saveDraft': 'Save as Draft',
  'questionBank.editor.submitReview': 'Submit for Review',
  'questionBank.editor.publishNow': 'Publish Question',
  'questionBank.editor.cancel': 'Back to Question Bank',

  // Validation messages
  'questionBank.validation.answerKindMismatch':
    'Answer configuration does not match the selected question type.',
  'questionBank.validation.duplicateOptionId':
    'Each option must have a unique identifier.',
  'questionBank.validation.minOptionsRequired':
    'At least 2 answer options are required.',
  'questionBank.validation.invalidCorrectOptionId':
    'The selected correct option does not match any existing option ID.',
  'questionBank.validation.minCorrectOptionsRequired':
    'Select at least one correct option.',
  'questionBank.validation.negativeMarksExceedMarks':
    'Negative marks cannot exceed positive marks.',

  // Import & Export
  'questionBank.import.title': 'Bulk CSV & JSON Import Pipeline',
  'questionBank.import.subtitle':
    'Validate, preview, detect duplicates, and safely ingest question datasets.',
  'questionBank.import.formatCsv': 'CSV Format',
  'questionBank.import.formatJson': 'JSON Format (Schema v1)',
  'questionBank.import.mode.import_as_draft': 'Import as Draft (Recommended Default)',
  'questionBank.import.mode.add_new': 'Add New Only (Skip Existing)',
  'questionBank.import.mode.skip_duplicates': 'Skip All Duplicates',
  'questionBank.import.mode.update_existing': 'Update Existing by ID / Exact Match',
  'questionBank.import.previewButton': 'Validate & Generate Import Preview',
  'questionBank.import.executeButton': 'Execute Validated Import',
  'questionBank.import.exportCsvButton': 'Export Filtered to CSV',
  'questionBank.import.exportJsonButton': 'Export Filtered to JSON',
  'questionBank.import.loadSampleCsv': 'Load Sample CSV Template',
  'questionBank.import.loadSampleJson': 'Load Sample JSON Envelope',

  // Review Queue
  'questionBank.review.title': 'Content Review & Publishing Queue',
  'questionBank.review.subtitle':
    'Verify question accuracy, explanations, taxonomy classification, and licensing before publishing to students.',
  'questionBank.review.approve': 'Approve',
  'questionBank.review.publish': 'Approve & Publish',
  'questionBank.review.reject': 'Reject with Reason',
  'questionBank.review.returnToDraft': 'Return to Draft',

  // Taxonomy
  'questionBank.taxonomy.title': 'Subject, Topic & Exam Taxonomy Manager',
  'questionBank.taxonomy.subtitle':
    'Global content hierarchy independent of individual student workspaces, with optional student subject key mapping.',
} as const;
