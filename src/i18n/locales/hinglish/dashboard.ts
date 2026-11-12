import type { enDashboard } from '@/i18n/locales/en/dashboard';

export const hinglishDashboard: Record<keyof typeof enDashboard, string> = {
  'dashboard.greeting.morning': 'Good morning, {name}!',
  'dashboard.greeting.afternoon': 'Good afternoon, {name}!',
  'dashboard.greeting.evening': 'Good evening, {name}!',
  'dashboard.greeting.subtitle': 'Chaliye aaj ke din ko productive banate hain.',
  'dashboard.welcome.examGoalsLabel': 'Target Exams',
  'dashboard.welcome.exploringExams': 'Exam options explore kar rahe hain',
  'dashboard.welcome.generalFocus': 'General Academic Focus',
  'dashboard.welcome.dailyTargetLabel': 'Daily Target',
  'dashboard.welcome.sessionRhythmLabel': 'Session Rhythm',
  'dashboard.welcome.sessionRhythmValue': '{focus}m focus · {break}m break',
  'dashboard.welcome.dailyProgressAria': 'Daily study target completion',
  'dashboard.welcome.editProfile': 'Academic Profile edit karein',
  'dashboard.welcome.incompleteTitle': 'Apni ZUSTUDY academic profile complete karein',
  'dashboard.welcome.incompleteBody':
    'Apne target exams, subjects aur daily routine batayein taaki hum aapke study targets personalize kar sakein.',
  'dashboard.welcome.incompleteProgress': '{percent}% profile setup complete',
  'dashboard.welcome.completeNowCta': 'Onboarding complete karein',
  'dashboard.welcome.resumeCta': 'Profile setup resume karein',

  'dashboard.hero.eyebrow': "TODAY'S STUDY GOAL",
  'dashboard.hero.startStudyingCta': 'Start Studying',
  'dashboard.hero.completedPercent': '{percent}% completed',
  'dashboard.hero.remainingLabel': 'Daily target pura karne ke liye {remaining} baaki',

  'dashboard.profileCompletion.band0_24': 'Chaliye aapki study profile start karte hain.',
  'dashboard.profileCompletion.band25_49':
    'Aap ek behtar study routine ki strong foundation bana rahe hain.',
  'dashboard.profileCompletion.band50_74':
    'Aap achhi progress kar rahe hain. Kuch aur details aapke experience ko personalize karne mein madad karengi.',
  'dashboard.profileCompletion.band75_99':
    'Almost complete hai. ZUSTUDY ka pura fayda uthane ke liye apni profile complete karein.',
  'dashboard.profileCompletion.band100':
    'Aapki academic profile complete hai. Ab aap ZUSTUDY ka pura fayda uthane ke liye ready hain.',
  'dashboard.profileCompletion.nextLabel': 'Agla step',
  'dashboard.profileCompletion.next.identity': 'Apna full name aur display name add karein',
  'dashboard.profileCompletion.next.examinations': 'Apna target exam add karein',
  'dashboard.profileCompletion.next.education': 'Apni education details complete karein',
  'dashboard.profileCompletion.next.subjects': 'Apne subjects select karein',
  'dashboard.profileCompletion.next.availability': 'Apna daily study time set karein',
  'dashboard.profileCompletion.next.preferences': 'Apni study preferences complete karein',
  'dashboard.profileCompletion.continueSetupCta': 'Setup continue karein',
  'dashboard.profileCompletion.completeProfileCta': 'Profile complete karein',
  'dashboard.profileCompletion.completedTitle': 'Aapki ZUSTUDY academic profile complete hai',
  'dashboard.profileCompletion.celebrationBadge': '100% Profile Complete',
  'dashboard.profileCompletion.statusLabel': 'Profile setup progress',

  'dashboard.overview.title': "Aaj ka Study Overview",
  'dashboard.overview.subtitle':
    'Planned schedule vs actual recorded study time, kabhi mix ya fake nahi kiya jata.',
  'dashboard.overview.plannedDuration': 'Planned Duration',
  'dashboard.overview.plannedHint': 'Aaj timetable mein scheduled (Goal: {goal})',
  'dashboard.overview.actualDuration': 'Actual Recorded Time',
  'dashboard.overview.actualSplit': 'Timer: {timer} · Manual: {manual}',
  'dashboard.overview.remainingTime': 'Goal ke liye baaki',
  'dashboard.overview.remainingHint': 'Aapke {goal} daily target ke liye required',
  'dashboard.overview.goalReached': 'Daily target complete ho gaya!',
  'dashboard.overview.completedSessions': 'Completed Sessions',
  'dashboard.overview.completedSessionsHint': 'Verified focus aur manual logs',
  'dashboard.overview.pendingSessions': 'Pending Sessions',
  'dashboard.overview.pendingSessionsHint': 'Aaj ke scheduled blocks baaki hain',
  'dashboard.overview.targetCompletion': 'Daily Target Completion',
  'dashboard.overview.targetCompletionHint': 'Aaj {target} mein se {actual} recorded',
  'dashboard.overview.honestyBadge': 'Real Student Data Only',

  'dashboard.timetable.title': "Today's Study Plan",
  'dashboard.timetable.subtitle':
    'Chronological order mein aaj ke scheduled study sessions.',
  'dashboard.timetable.viewFull': 'Full Timetable',
  'dashboard.timetable.status.planned': 'Planned',
  'dashboard.timetable.status.in_progress': 'In Progress',
  'dashboard.timetable.status.completed': 'Completed',
  'dashboard.timetable.status.missed': 'Missed',
  'dashboard.timetable.startSession': 'Session shuru karein',
  'dashboard.timetable.openSession': 'Kholein',
  'dashboard.timetable.plannedBadge': 'Planned: {duration}',
  'dashboard.timetable.emptyTitle': 'Aaj ke liye abhi koi study session scheduled nahi hai',
  'dashboard.timetable.emptyDescription':
    'Aaj ke liye ek simple plan banayein ya abhi padhai shuru karein.',
  'dashboard.timetable.createScheduleCta': 'Study Schedule banayein',
  'dashboard.timetable.quickFocusCta': 'Focus Session shuru karein',

  'dashboard.subjects.title': 'Your Subjects',
  'dashboard.subjects.subtitle':
    'Apne exam subjects ki daily progress track karein aur kisi bhi subject ki padhai shuru karein.',
  'dashboard.subjects.manageAll': 'View all subjects',
  'dashboard.subjects.dailyTarget': 'Daily Target',
  'dashboard.subjects.recordedToday': 'Aaj recorded',
  'dashboard.subjects.openWorkspace': 'Study Subject',
  'dashboard.subjects.priority.high': 'High Priority',
  'dashboard.subjects.priority.medium': 'Medium Priority',
  'dashboard.subjects.priority.low': 'Low Priority',
  'dashboard.subjects.category.competitive': 'Competitive',
  'dashboard.subjects.category.college': 'College',
  'dashboard.subjects.category.school': 'School',
  'dashboard.subjects.category.custom': 'Custom',
  'dashboard.subjects.emptyTitle': 'Abhi profile mein koi subject add nahi hua hai',
  'dashboard.subjects.emptyDescription':
    'Subject-wise daily progress track karne ke liye apni profile mein competitive ya college/school subjects add karein.',
  'dashboard.subjects.addSubjectsCta': 'Onboarding mein subjects chunein',

  'dashboard.quickActions.title': 'Quick Actions',
  'dashboard.quickActions.subtitle': 'Direct apne study tools aur workspaces par jayein.',
  'dashboard.quickActions.startFocus.title': 'Focus Session shuru karein',
  'dashboard.quickActions.startFocus.desc': 'Distraction-free study timer launch karein',
  'dashboard.quickActions.viewTimetable.title': 'Timetable dekhein',
  'dashboard.quickActions.viewTimetable.desc': 'Daily aur weekly study blocks dekhein',
  'dashboard.quickActions.manageSubjects.title': 'Subjects manage karein',
  'dashboard.quickActions.manageSubjects.desc': 'Syllabus topics aur priorities organize karein',
  'dashboard.quickActions.openPractice.title': 'Practice Arena kholein',
  'dashboard.quickActions.openPractice.desc': 'Topic-wise questions aur quizzes solve karein',
  'dashboard.quickActions.viewProgress.title': 'Progress dekhein',
  'dashboard.quickActions.viewProgress.desc': 'Subject hours aur accuracy trends analyze karein',
  'dashboard.quickActions.reviewGoals.title': "Aaj ke Goals review karein",
  'dashboard.quickActions.reviewGoals.desc': 'Daily targets aur study motivation check karein',

  'dashboard.goals.title': 'Weekly Progress',
  'dashboard.goals.subtitle':
    'Aapki 7-day study activity, weekly goal progress aur active study streak.',
  'dashboard.goals.viewProgressCta': 'View Progress',
  'dashboard.goals.dailyTarget': 'Daily Study Target',
  'dashboard.goals.weeklyTarget': 'Weekly Study Target',
  'dashboard.goals.weeklyProgress': 'Is hafte {target} mein se {actual} recorded',
  'dashboard.goals.streakLabel': 'Current Streak',
  'dashboard.goals.streakCount': '{count} din ki streak',
  'dashboard.goals.streakEmpty': '0 din · Aaj apna pehla session record karein',
  'dashboard.goals.weeklyActivityTitle': "Is hafte ki study activity",
  'dashboard.goals.scheduledDay': 'Scheduled study day',
  'dashboard.goals.restDay': 'Rest / buffer day',
  'dashboard.goals.primaryGoalLabel': 'Main Academic Goal',
  'dashboard.goals.targetRankLabel': 'Target Score / Rank',
  'dashboard.goals.editGoalsCta': 'Goals update karein',
  'dashboard.goals.reviewModalTitle': "Aaj ke Goals aur study commitment",
  'dashboard.goals.reviewModalDescription':
    'Apne active academic targets aur daily study breakdown ko review karein.',

  'dashboard.practiceAndRevision.title': 'Quick Practice & Revision',
  'dashboard.practiceAndRevision.subtitle':
    'Topic-wise questions solve karein ya apni mistake notebook se revision karein.',

  'dashboard.motivation.eyebrow': 'Study Insight',
  'dashboard.motivation.personalNoteLabel': 'Aapka personal reminder',
  'dashboard.motivation.tipIncomplete':
    'Apni academic profile complete karein taaki ZUSTUDY aapke daily targets ko exam timeline ke sath align kar sake.',
  'dashboard.motivation.tipZeroProgress':
    'Sabse mushkil kaam pehle 15 minute shuru karna hota hai. Apna highest priority subject chunein aur ek focused block start karein.',
  'dashboard.motivation.tipInProgress':
    'Last minute ki hadbadi se daily steady momentum better hota hai. Har focused session aapko exam ke paas le jata hai.',
  'dashboard.motivation.tipCompleted':
    'Shaandar consistency! Aapne aaj ka daily study target complete kar liya hai. Key notes revise karein aur achha rest lein.',
};
