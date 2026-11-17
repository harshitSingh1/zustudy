import type { enPractice } from '@/i18n/locales/en/practice';

export const hinglishPractice: Record<keyof typeof enPractice, string> = {
  // Hero & Landing
  'practice.arena.title': 'Practice Arena',
  'practice.arena.subtitle':
    'Topic-wise questions, timed quizzes aur instant explanations ke sath competitive exams ki taiyari majboot karein.',
  'practice.arena.startPracticing': 'Practice Shuru Karein',
  'practice.arena.configureSession': 'Session Configure Karein',
  'practice.arena.historyButton': 'Practice History',
  'practice.arena.openAdminBank': 'Question Bank Manage Karein',
  'practice.arena.loadStarterQuestions': '24 Starter Questions Load Karein',
  'practice.arena.starterLoadedToast':
    '{count} published starter questions Practice Arena mein load ho gaye.',

  // Hero Stats
  'practice.stats.availableQuestions': 'Published Questions',
  'practice.stats.availableSubjects': 'Active Subjects',
  'practice.stats.availableExams': 'Competitive Exams',
  'practice.stats.questionsAttempted': 'Total Attempted Questions',
  'practice.stats.overallAccuracy': 'Overall Accuracy',
  'practice.stats.completedQuizzes': 'Poore Kiye Gaye Sessions',
  'practice.stats.noAttemptsYet': 'Abhi koi attempt nahi hua',

  // Active Attempt Banner
  'practice.activeBanner.title': 'In-Progress Practice Session Mila',
  'practice.activeBanner.subtitle':
    '{title} · {answered}/{total} answered · Status: {status}',
  'practice.activeBanner.resume': 'Session Resume Karein',
  'practice.activeBanner.abandon': 'Chhodein (Abandon)',

  // Practice Modes
  'practice.modes.sectionTitle': 'Practice Mode Chunein',
  'practice.modes.sectionSubtitle':
    'Quick set se shuru karein, specific topic par dhyan dein ya real exam timing simulate karein.',
  'practice.mode.quick_practice.title': 'Quick Practice',
  'practice.mode.quick_practice.desc':
    'Chhota untimed session turant answer feedback aur step-by-step explanations ke sath.',
  'practice.mode.quick_practice.cta': 'Quick Practice Shuru Karein',
  'practice.mode.topic_practice.title': 'Topic-Wise Practice',
  'practice.mode.topic_practice.desc':
    'Subject select karein, topics browse karein aur ek ek concept par command banayein.',
  'practice.mode.topic_practice.cta': 'Topics Browse Karein',
  'practice.mode.exam_practice.title': 'Exam-Wise Practice',
  'practice.mode.exam_practice.desc':
    'Target competitive exam (SSC, Banking, Railways, Defence wagera) ke hisaab se questions filter karein.',
  'practice.mode.exam_practice.cta': 'Exam Chunein',
  'practice.mode.timed_quiz.title': 'Timed Quiz',
  'practice.mode.timed_quiz.desc':
    'Precision timer ke countdown mein questions solve karein aur submit karke analytics dekhein.',
  'practice.mode.timed_quiz.cta': 'Timed Quiz Setup Karein',
  'practice.mode.mixed_practice.title': 'Mixed Practice',
  'practice.mode.mixed_practice.desc':
    'Multiple subjects aur balanced difficulty levels ko ek sath mix karke practice karein.',
  'practice.mode.mixed_practice.cta': 'Mixed Set Banayein',
  'practice.mode.weak_area_practice.title': 'Weak-Area Practice',
  'practice.mode.weak_area_practice.desc':
    'Un subjects aur topics ke questions jahan aapki pichhli accuracy kam rahi thi.',
  'practice.mode.weak_area_practice.cta': 'Weak Areas Practice Karein',
  'practice.mode.retry_incorrect.title': 'Retry Incorrect',
  'practice.mode.retry_incorrect.desc':
    'Pichhle session mein galat hue questions ko dobara try karein.',

  // Discovery
  'practice.discovery.examsTitle': 'Competitive Exam Discovery',
  'practice.discovery.examsSubtitle':
    'Available published practice questions wali exam categories.',
  'practice.discovery.allCategories': 'Sabhi Categories',
  'practice.discovery.category.ssc': 'SSC',
  'practice.discovery.category.banking': 'Banking',
  'practice.discovery.category.railway': 'Railway',
  'practice.discovery.category.state_govt': 'State Government',
  'practice.discovery.category.police': 'Police',
  'practice.discovery.category.defence': 'Defence',
  'practice.discovery.category.teaching': 'Teaching',
  'practice.discovery.category.civil_services': 'Civil Services',
  'practice.discovery.category.other': 'Anya Competitive Exams',
  'practice.discovery.practiceExam': 'Exam Practice Karein',
  'practice.discovery.subjectsTitle': 'Subject & Topic Discovery',
  'practice.discovery.subjectsSubtitle':
    'Subjects dekhein, difficulty distribution samjhein aur specific topics practice karein.',
  'practice.discovery.searchPlaceholder': 'Subjects ya topics search karein...',
  'practice.discovery.questionsCount': '{count} questions',
  'practice.discovery.topicsCount': '{count} topics',
  'practice.discovery.attemptedLabel': 'Attempted: {count}',
  'practice.discovery.accuracyLabel': 'Accuracy: {pct}%',
  'practice.discovery.exploreTopics': 'Topics Dekhein',
  'practice.discovery.startSubjectPractice': 'Subject Practice Karein',
  'practice.discovery.noPublishedTitle': 'Abhi koi published questions nahi hain',
  'practice.discovery.noPublishedDesc':
    'Question Bank mein abhi koi published questions nahi hain. Practice shuru karne ke liye starter questions load karein ya Admin Studio se publish karein.',
  'practice.discovery.emptySubjectDesc':
    'Is subject ya topic ke liye abhi practice content available nahi hai. Neeche diya koi doosra subject try karein.',
  'practice.discovery.backToArena': 'Wapas Practice Arena',
  'practice.discovery.backToSubject': 'Subject par wapas',
  'practice.discovery.openWorkspace': 'Subject Workspace Kholein',
  'practice.discovery.subtopicsLabel': 'Subtopics',
  'practice.discovery.practiceTopicCta': 'Topic Practice Karein',

  // Setup Dialog / Page
  'practice.setup.title': 'Practice Session Configure Karein',
  'practice.setup.subtitle':
    'Content filters, question count, timing mode aur feedback preferences chunein.',
  'practice.setup.sessionTitleLabel': 'Session Title',
  'practice.setup.examLabel': 'Competitive Exam Filter',
  'practice.setup.allExams': 'Sabhi Competitive Exams',
  'practice.setup.subjectsLabel': 'Subjects',
  'practice.setup.allSubjects': 'Sabhi Available Subjects',
  'practice.setup.topicLabel': 'Topic',
  'practice.setup.allTopics': 'Subject Ke Sabhi Topics',
  'practice.setup.subtopicLabel': 'Subtopic',
  'practice.setup.allSubtopics': 'Sabhi Subtopics',
  'practice.setup.difficultyLabel': 'Difficulty Level',
  'practice.setup.difficulty.mixed': 'Mixed (Balanced)',
  'practice.setup.difficulty.easy': 'Easy',
  'practice.setup.difficulty.medium': 'Medium',
  'practice.setup.difficulty.hard': 'Hard',
  'practice.setup.questionTypesLabel': 'Question Types (sab ke liye khali chhodein)',
  'practice.setup.languageLabel': 'Question Content Bhasha',
  'practice.setup.language.all': 'Sabhi Bhashayein (English & Hindi)',
  'practice.setup.language.en': 'Sirf English',
  'practice.setup.language.hi': 'Sirf Hindi',
  'practice.setup.questionCountLabel': 'Questions Ki Sankhya',
  'practice.setup.customCountPlaceholder': 'Custom count',
  'practice.setup.timingModeLabel': 'Timing Mode',
  'practice.setup.timing.untimed': 'Untimed Practice (Bina timer)',
  'practice.setup.timing.timed': 'Timed Countdown Quiz',
  'practice.setup.durationMinutesLabel': 'Quiz Duration (Minutes)',
  'practice.setup.pausePolicyLabel': 'Pause Policy',
  'practice.setup.pause.allowed': 'Pause Allow Karein',
  'practice.setup.pause.disabled': 'Strict Exam Mode (Pause nahi hoga)',
  'practice.setup.feedbackModeLabel': 'Answer Feedback Mode',
  'practice.setup.feedback.immediate': 'Immediate Feedback (Har sawal ke baad)',
  'practice.setup.feedback.review_at_end': 'Review at End (Final submission ke baad)',
  'practice.setup.shuffleQuestions': 'Questions ka order shuffle karein',
  'practice.setup.shuffleOptions': 'Options ka order shuffle karein',
  'practice.setup.excludeAttempted': 'Pehle attempt kiye questions na dikhayein',
  'practice.setup.eligiblePoolBadge': '{count} available published questions',
  'practice.setup.zeroEligibleWarning':
    'In filters ke sath koi published questions match nahi hue. Filters thode broad karke dobara dekhein.',
  'practice.setup.fewerQuestionsNote':
    'Aapne {requested} questions mange the, lekin filters se {available} hi match hue. Session mein sabhi {available} questions shamil honge.',
  'practice.setup.scoringRulesTitle': 'Scoring & Timing Rules',
  'practice.setup.scoringRulesDesc':
    'Har question par configured positive aur negative marks milte hain. Unanswered sawal par 0 marks rehte hain. Multiple-select mein sabhi sahi options chunnay par hi poore marks milte hain.',
  'practice.setup.startSessionBtn': 'Practice Session Shuru Karein ({count} Qs)',

  // Active Quiz Session
  'practice.session.questionCounter': 'Question {current} / {total}',
  'practice.session.marksBadge': '+{marks} marks',
  'practice.session.negativeMarksBadge': '-{neg} negative',
  'practice.session.noNegativeBadge': 'Koi negative marking nahi',
  'practice.session.untimedBadge': 'Untimed Practice',
  'practice.session.timeRemaining': 'Bacha Hua Time',
  'practice.session.elapsedTime': 'Beeta Hua Time',
  'practice.session.pausedBanner':
    'Session paused hai. Sawal dekhne aur answer karne ke liye timer resume karein.',
  'practice.session.otherTabBanner':
    'Yeh quiz attempt doosre browser tab mein active hai. Yahan answers edit karne ke liye takeover karein.',
  'practice.session.takeOverBtn': 'Is Tab Mein Take Over Karein',
  'practice.session.saveAndNext': 'Save & Next',
  'practice.session.previousQuestion': 'Pichhla',
  'practice.session.nextQuestion': 'Agla',
  'practice.session.clearResponse': 'Response Clear Karein',
  'practice.session.markForReview': 'Mark for Review',
  'practice.session.unmarkReview': 'Marked for Review',
  'practice.session.checkAnswerBtn': 'Answer Check Karein',
  'practice.session.showHintBtn': 'Hint Dekhein',
  'practice.session.hintTitle': 'Concept Hint',
  'practice.session.submitQuizBtn': 'Quiz Submit Karein',
  'practice.session.pauseBtn': 'Pause',
  'practice.session.resumeBtn': 'Resume',
  'practice.session.exitAndSaveBtn': 'Save & Exit',
  'practice.session.navigatorTitle': 'Question Navigator',
  'practice.session.palette.not_visited': 'Dekha Nahi Gaya',
  'practice.session.palette.visited_unanswered': 'Dekha Magar Answer Nahi Kiya',
  'practice.session.palette.answered': 'Answer Kiya',
  'practice.session.palette.marked_for_review': 'Review Ke Liye Marked',
  'practice.session.palette.answered_marked_for_review': 'Answered & Marked',
  'practice.session.multipleSelectHint':
    'Sabhi sahi options chunein. Poore marks ke liye har sahi option select hona zaroori hai.',
  'practice.session.numericalPlaceholder': 'Numerical value enter karein (jaise 42 ya 3.14)',
  'practice.session.fillBlankPlaceholder': 'Apna exact answer yahan type karein...',
  'practice.session.shortAnswerPlaceholder': 'Apna structured answer yahan likhein...',
  'practice.session.shortAnswerNotice':
    'Is short-answer sawal ko submission ke baad answer rubric ke sath self/manual review karna hoga.',
  'practice.session.submitConfirmTitle': 'Practice Session Submit Karein?',
  'practice.session.submitConfirmDesc':
    'Aapne {total} mein se {answered} questions answer kiye hain ({unanswered} unanswered, {review} marked for review). Submit karne ke baad answers lock ho jayenge.',
  'practice.session.confirmSubmitNow': 'Confirm & Submit Karein',
  'practice.session.keepPracticing': 'Wapas Questions Par Jayein',
  'practice.session.timeExpiredToast':
    'Time khatam ho gaya! Aapke latest saved answers automatically submit ho gaye.',

  // Immediate Feedback Card
  'practice.feedback.correctTitle': 'Sahi Answer!',
  'practice.feedback.incorrectTitle': 'Galat Answer',
  'practice.feedback.unansweredTitle': 'Answer Nahi Kiya',
  'practice.feedback.manualReviewTitle': 'Manual Rubric Review Ke Liye Saved',
  'practice.feedback.yourAnswer': 'Aapka Answer',
  'practice.feedback.correctAnswer': 'Sahi Answer / Rubric',
  'practice.feedback.explanation': 'Explanation',
  'practice.feedback.solutionSteps': 'Step-by-Step Solution',

  // Results Page
  'practice.results.title': 'Practice Result & Performance Analysis',
  'practice.results.provisionalBadge': 'Provisional Score (Manual Review Pending)',
  'practice.results.expiredBadge': 'Timer Expiry Par Auto-Submitted',
  'practice.results.completedBadge': 'Complete Hua',
  'practice.results.netScore': 'Net Score',
  'practice.results.accuracy': 'Accuracy',
  'practice.results.scorePercentage': 'Marks Percentage',
  'practice.results.attempted': 'Attempted',
  'practice.results.correct': 'Sahi (Correct)',
  'practice.results.incorrect': 'Galat (Incorrect)',
  'practice.results.unanswered': 'Unanswered',
  'practice.results.pendingManual': 'Manual Review Pending',
  'practice.results.marksEarned': 'Positive Marks Mile',
  'practice.results.negativeDeducted': 'Negative Marks Kate',
  'practice.results.timeTaken': 'Total Lagbhag Time',
  'practice.results.avgTimePerQuestion': 'Avg Time / Attempted Q',
  'practice.results.breakdownTitle': 'Detailed Performance Breakdown',
  'practice.results.bySubjectTab': 'Subject Ke Aadhar Par',
  'practice.results.byTopicTab': 'Topic Ke Aadhar Par',
  'practice.results.byDifficultyTab': 'Difficulty Ke Aadhar Par',
  'practice.results.byTypeTab': 'Question Type Ke Aadhar Par',
  'practice.results.questionReviewTitle': 'Question-by-Question Review',
  'practice.results.filterAll': 'Sabhi ({count})',
  'practice.results.filterCorrect': 'Sahi ({count})',
  'practice.results.filterIncorrect': 'Galat ({count})',
  'practice.results.filterUnanswered': 'Unanswered ({count})',
  'practice.results.practiceAgain': 'Dobara Practice Karein',
  'practice.results.retryIncorrect': 'Galat Hue Questions Retry Karein ({count})',
  'practice.results.practiceTopic': 'Yeh Topic Practice Karein',
  'practice.results.backToArena': 'Practice Arena',
  'practice.results.viewHistory': 'Practice History Dekhein',

  // Practice History
  'practice.history.title': 'Practice History & Past Attempts',
  'practice.history.subtitle':
    'Pichhle quiz reports review karein, accuracy trends track karein ya unfinished sessions resume karein.',
  'practice.history.searchPlaceholder': 'Quiz title, subject, topic ya exam se search karein...',
  'practice.history.statusAll': 'Sabhi Statuses',
  'practice.history.statusCompleted': 'Complete Hua',
  'practice.history.statusExpired': 'Timer Expired',
  'practice.history.statusInProgress': 'In Progress / Paused',
  'practice.history.statusAbandoned': 'Abandoned',
  'practice.history.emptyTitle': 'Abhi tak koi practice attempt record nahi hua',
  'practice.history.emptyDesc':
    'Apna performance record banane ke liye Practice Arena mein Quick Practice ya Timed Quiz complete karein.',
  'practice.history.viewReport': 'Result Dekhein',
  'practice.history.resumeAttempt': 'Resume Karein',
  'practice.history.abandonAttempt': 'Chhodein (Abandon)',

  // Dashboard, Workspace & Progress Integrations
  'practice.dashboard.cardTitle': 'Practice Arena Overview',
  'practice.dashboard.cardSubtitle':
    'Recent quiz accuracy aur daily questions practice (focused study time se alag tracked).',
  'practice.dashboard.attemptedToday': 'Aaj Ke Questions',
  'practice.dashboard.recentAccuracy': 'Overall Accuracy',
  'practice.dashboard.availableQuestions': 'Published Bank',
  'practice.dashboard.recentQuizLabel': 'Latest Quiz',
  'practice.dashboard.noRecentQuiz': 'Abhi koi quiz complete nahi hua',
  'practice.dashboard.openArenaCta': 'Practice Arena Kholein',
  'practice.workspace.sectionTitle': 'Subject Practice & Topic Drills',
  'practice.workspace.sectionSubtitle':
    'Is subject ke published questions solve karein (study timer totals ko affect kiye bina).',
  'practice.progress.sectionTitle': 'Practice Arena & Quiz Performance',
  'practice.progress.sectionSubtitle':
    'Question attempts, quiz accuracy aur score trends (focused study hours se bilkul alag).',
  'routeMeta.practiceSetup.description': 'Apne practice session filters aur timing configure karein.',
  'routeMeta.practiceSession.description': 'Active practice quiz session.',
  'routeMeta.practiceResults.description': 'Detailed quiz score aur question review.',
  'routeMeta.practiceHistory.description': 'Historical quiz attempts aur performance log.',
};
