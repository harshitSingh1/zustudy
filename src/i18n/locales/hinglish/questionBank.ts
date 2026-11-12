import type { enQuestionBank } from '@/i18n/locales/en/questionBank';

export const hinglishQuestionBank: Record<keyof typeof enQuestionBank, string> = {
  'nav.questionBank': 'Question Bank Studio',
  'routeMeta.questionBank.description':
    'Competitive exam questions, taxonomy, bulk imports aur review workflows manage karein.',
  'routeMeta.questionEditor.description':
    'Competitive exam questions banayein, edit karein, validate karein aur publish karein.',
  'routeMeta.questionImport.description':
    'CSV aur JSON datasets ka bulk import/export, validation aur duplicate detection.',
  'routeMeta.questionReview.description':
    'Submitted questions review karein, approve karein, reject karein ya publish karein.',
  'routeMeta.questionTaxonomy.description':
    'Global subjects, hierarchical topics, subtopics aur exam categories organize karein.',

  'questionBank.studio.title': 'Question Bank Admin Studio',
  'questionBank.studio.subtitle':
    'ZUSTUDY competitive exam preparation ke liye central content pipeline aur question repository.',
  'questionBank.studio.localPrototypeNotice':
    'Local Admin Prototype Workspace: Content changes is device par locally persist hote hain. Role-based server authorization backend phase mein enforce hoga.',

  // Sub-navigation
  'questionBank.tabs.overview': 'Overview & Analytics',
  'questionBank.tabs.browser': 'Question Browser',
  'questionBank.tabs.create': 'Sawal Jodein',
  'questionBank.tabs.import': 'Bulk Import / Export',
  'questionBank.tabs.review': 'Review Queue',
  'questionBank.tabs.taxonomy': 'Taxonomy Manager',

  // Stats
  'questionBank.stats.total': 'Total Questions',
  'questionBank.stats.published': 'Published',
  'questionBank.stats.draft': 'Drafts',
  'questionBank.stats.pendingReview': 'Review Pending',
  'questionBank.stats.approved': 'Approved',
  'questionBank.stats.rejected': 'Rejected',
  'questionBank.stats.archived': 'Archived',
  'questionBank.stats.sampleCount': 'Sample Questions',

  // Quick Actions & Sample Seeding
  'questionBank.actions.addQuestion': 'Sawal Jodein',
  'questionBank.actions.bulkImport': 'Bulk Import',
  'questionBank.actions.reviewQueue': 'Review Queue',
  'questionBank.actions.manageTaxonomy': 'Taxonomy Manage Karein',
  'questionBank.actions.browseQuestions': 'Question Bank Browse Karein',
  'questionBank.actions.loadSampleBank': 'Sample Questions Load Karein (24 Qs)',
  'questionBank.actions.publishSampleBank': 'Sample Questions Approve & Publish Karein',
  'questionBank.sample.bannerTitle': 'Original ZUSTUDY Sample Question Bank',
  'questionBank.sample.bannerDescription':
    'Maths, Reasoning, English, General Awareness, Computer, Science aur Hindi ke 24 illustrative exam questions load karein.',
  'questionBank.sample.seededFeedback':
    '{added} sample questions load ho gaye ({skipped} pehle se the).',

  // Breakdown sections
  'questionBank.breakdown.bySubject': 'Subject Ke Aadhar Par Questions',
  'questionBank.breakdown.byExam': 'Competitive Exam Ke Aadhar Par Questions',
  'questionBank.breakdown.byDifficulty': 'Difficulty Distribution',
  'questionBank.breakdown.recentImports': 'Recent Import Batches',
  'questionBank.breakdown.recentlyEdited': 'Haal Hi Mein Update Kiye Gaye',
  'questionBank.breakdown.noImportsYet': 'Abhi tak koi bulk import run nahi hua.',
  'questionBank.breakdown.noQuestionsYet':
    'Question bank abhi khali hai. Shuru karne ke liye sawal jodein, bulk import karein ya sample bank load karein.',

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
    'Question statement, explanation, tag ya question ID se search karein...',
  'questionBank.browser.filterSubject': 'Sabhi Subjects',
  'questionBank.browser.filterTopic': 'Sabhi Topics',
  'questionBank.browser.filterExam': 'Sabhi Exams',
  'questionBank.browser.filterDifficulty': 'Sabhi Difficulties',
  'questionBank.browser.filterType': 'Sabhi Question Types',
  'questionBank.browser.filterLanguage': 'Sabhi Bhashayein',
  'questionBank.browser.filterStatus': 'Sabhi Statuses',
  'questionBank.browser.includeArchived': 'Archived Dikhayein',
  'questionBank.browser.sortByUpdated': 'Haal Hi Mein Updated',
  'questionBank.browser.sortByCreated': 'Haal Hi Mein Created',
  'questionBank.browser.sortByDifficulty': 'Difficulty',
  'questionBank.browser.sortByMarks': 'Marks',
  'questionBank.browser.resetFilters': 'Filters Reset Karein',
  'questionBank.browser.selectedCount': '{count} chune gaye',
  'questionBank.browser.bulkSubmitReview': 'Review Ke Liye Submit Karein',
  'questionBank.browser.bulkApprove': 'Selected Approve Karein',
  'questionBank.browser.bulkPublish': 'Selected Publish Karein',
  'questionBank.browser.bulkArchive': 'Selected Archive Karein',
  'questionBank.browser.edit': 'Edit Karein',
  'questionBank.browser.duplicate': 'Duplicate Karein',
  'questionBank.browser.archive': 'Archive Karein',
  'questionBank.browser.restoreDraft': 'Draft Mein Move Karein',
  'questionBank.browser.deleteConfirm':
    'Kya aap sach mein is question ko permanently delete karna chahte hain? History maintain karne ke liye archive karna behtar hai.',

  // Question Editor
  'questionBank.editor.createTitle': 'Naya Question Banayein',
  'questionBank.editor.editTitle': 'Question Edit Karein',
  'questionBank.editor.sectionContent': '1. Question Content & Formatting',
  'questionBank.editor.sectionOptions': '2. Answer Options',
  'questionBank.editor.sectionAnswer': '3. Sahi Answer Configuration',
  'questionBank.editor.sectionExplanation': '4. Explanation & Step-by-Step Solution',
  'questionBank.editor.sectionTaxonomy': '5. Subject & Topic Classification',
  'questionBank.editor.sectionExam': '6. Competitive Exam Metadata',
  'questionBank.editor.sectionScoring': '7. Marks, Difficulty & Solving Time',
  'questionBank.editor.sectionSource': '8. Source & Licensing',
  'questionBank.editor.sectionWorkflow': '9. Review & Publishing Workflow',
  'questionBank.editor.livePreview': 'Live Question Preview',
  'questionBank.editor.statementLabel': 'Question Statement',
  'questionBank.editor.statementPlaceholder':
    'Poora question statement yahan likhein...',
  'questionBank.editor.latexLabel': 'Mathematical / LaTeX Expression (Optional)',
  'questionBank.editor.languageLabel': 'Question Language',
  'questionBank.editor.typeLabel': 'Question Type',
  'questionBank.editor.addOption': 'Option Jodein',
  'questionBank.editor.removeOption': 'Option Hatayein',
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
  'questionBank.editor.saveDraft': 'Draft Save Karein',
  'questionBank.editor.submitReview': 'Review Ke Liye Submit Karein',
  'questionBank.editor.publishNow': 'Question Publish Karein',
  'questionBank.editor.cancel': 'Wapas Question Bank',

  // Validation messages
  'questionBank.validation.answerKindMismatch':
    'Answer configuration chune gaye question type se match nahi karti.',
  'questionBank.validation.duplicateOptionId':
    'Har option ka unique identifier hona zaroori hai.',
  'questionBank.validation.minOptionsRequired':
    'Kam se kam 2 answer options zaroori hain.',
  'questionBank.validation.invalidCorrectOptionId':
    'Chuna gaya correct option kisi bhi maujuda option ID se match nahi karta.',
  'questionBank.validation.minCorrectOptionsRequired':
    'Kam se kam ek sahi option select karein.',
  'questionBank.validation.negativeMarksExceedMarks':
    'Negative marks positive marks se zyada nahi ho sakte.',

  // Import & Export
  'questionBank.import.title': 'Bulk CSV & JSON Import Pipeline',
  'questionBank.import.subtitle':
    'Question datasets ko validate karein, preview dekhein aur safely import karein.',
  'questionBank.import.formatCsv': 'CSV Format',
  'questionBank.import.formatJson': 'JSON Format (Schema v1)',
  'questionBank.import.mode.import_as_draft': 'Draft Ke Roop Mein Import (Recommended)',
  'questionBank.import.mode.add_new': 'Sirf Naye Jodein (Purane Chhodein)',
  'questionBank.import.mode.skip_duplicates': 'Sabhi Duplicates Skip Karein',
  'questionBank.import.mode.update_existing': 'ID Ya Match Se Update Karein',
  'questionBank.import.previewButton': 'Validate & Generate Import Preview',
  'questionBank.import.executeButton': 'Validated Import Execute Karein',
  'questionBank.import.exportCsvButton': 'Filtered Data CSV Mein Export Karein',
  'questionBank.import.exportJsonButton': 'Filtered Data JSON Mein Export Karein',
  'questionBank.import.loadSampleCsv': 'Sample CSV Template Load Karein',
  'questionBank.import.loadSampleJson': 'Sample JSON Envelope Load Karein',

  // Review Queue
  'questionBank.review.title': 'Content Review & Publishing Queue',
  'questionBank.review.subtitle':
    'Students ko dikhane se pehle accuracy, explanations aur classification verify karein.',
  'questionBank.review.approve': 'Approve Karein',
  'questionBank.review.publish': 'Approve & Publish Karein',
  'questionBank.review.reject': 'Reason Ke Sath Reject Karein',
  'questionBank.review.returnToDraft': 'Draft Mein Wapas Bhejein',

  // Taxonomy
  'questionBank.taxonomy.title': 'Subject, Topic & Exam Taxonomy Manager',
  'questionBank.taxonomy.subtitle':
    'Global content hierarchy jise student workspaces ke sath optionally map kiya ja sakta hai.',
};
